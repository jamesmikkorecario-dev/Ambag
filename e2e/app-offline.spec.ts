import { createServerClient } from "@supabase/ssr";
import type { Page } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { expense } from "../src/lib/app-content-expense";
import { offline as copy } from "../src/lib/app-content-offline";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars (service workers need the production build).
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

/** Password sign-up (no magic link, so any port works); returns the API client and the session cookies for the browser. */
async function signUp(stamp: string) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
    },
  });
  const { error } = await adminSignUp(sb, { email: `e2e-offline-${stamp}@example.com`, password: "password123", options: { data: { full_name: "Ana" } } });
  expect(error).toBeNull();
  await sb.auth.getSession();
  return { sb, cookies: [...jar].map(([name, value]) => ({ name, value })) };
}

const cached = (page: Page, path: string) => page.evaluate(async (p) => !!(await caches.match(new URL(p, location.origin).href)), path);

test("manifest is served with installable icons", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Ambag", short_name: "Ambag", start_url: "/app", scope: "/", display: "standalone" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect((await request.get("/sw.js")).ok()).toBe(true);
});

test("an expense added offline is queued, survives a reload, and syncs when the connection returns", async ({ browser, browserName }, info) => {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const ana = await signUp(stamp);
  const name = `Trip ${stamp}`;
  const { data: group, error } = await ana.sb.from("groups").insert({ name }).select("id").single();
  expect(error).toBeNull();
  const home = `/app/groups/${group!.id}`;
  const newExpense = `${home}/expenses/new`;

  const baseURL = info.project.use.baseURL!;
  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = info.project.use;
  const ctx = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  await prepare(ctx);
  await ctx.addCookies(ana.cookies.map((c) => ({ ...c, url: baseURL })));
  const page = await ctx.newPage();

  // Warm the cache online: the worker only sees pages loaded after it took control.
  await page.goto(home);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto(newExpense);
  await expect(page.getByRole("heading", { name: expense.newTitle })).toBeVisible();
  await page.goto(home);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect.poll(async () => (await cached(page, home)) && (await cached(page, newExpense))).toBe(true);

  await ctx.setOffline(true);
  await expect(page.getByText(copy.banner)).toBeVisible();

  // A page never opened before falls back to the offline page. Playwright's Firefox leaves the worker's own fetch()
  // online under setOffline (the page's fetch fails, the worker's returns 200), so the fallback cannot be reached there.
  if (browserName !== "firefox") {
    await page.goto(`${home}/members`);
    await expect(page.getByRole("heading", { name: copy.page.title })).toBeVisible();
  }

  // Add an expense: it is saved on the phone and the group comes back from the cache.
  await page.goto(newExpense);
  const title = `Offline dinner ${stamp}`;
  await page.getByLabel(expense.titleLabel).fill(title);
  await page.getByLabel(expense.amountLabel, { exact: true }).fill("450");
  await page.getByRole("button", { name: expense.save }).click();
  await expect(page).toHaveURL(home);
  await expect(page.getByText(copy.queued)).toBeVisible();
  await expect(page.getByText(copy.banner)).toBeVisible();
  await expect(page.getByText(copy.pending(1))).toBeVisible();
  const waiting = page.getByRole("list", { name: copy.waitingTitle });
  await expect(waiting.getByText(title)).toBeVisible();
  await expect(waiting.getByText(copy.waiting)).toBeVisible();

  // Still there after a reload with no network.
  await page.reload();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText(copy.pending(1))).toBeVisible();
  await expect(waiting.getByText(title)).toBeVisible();

  // Back online: it syncs by itself and shows up from the server.
  await ctx.setOffline(false);
  // Playwright's Firefox never fires `online` on a page that loaded while offline; the Sync now button is the manual route.
  if (browserName === "firefox") await page.getByRole("button", { name: copy.syncNow }).click();
  await expect(page.getByText(copy.pending(1))).toBeHidden();
  await expect(page.getByText(copy.banner)).toBeHidden();
  await expect(waiting).toBeHidden();
  await expect(page.getByRole("list", { name: "Expenses" }).getByText(title)).toBeVisible();
  const { data: rows } = await ana.sb.from("expenses").select("title, total").eq("group_id", group!.id);
  expect(rows).toEqual([{ title, total: 45000 }]);
  await ctx.close();
});
