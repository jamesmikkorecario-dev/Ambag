import { createServerClient } from "@supabase/ssr";
import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { appNav, groupSearch, groups, utang } from "../src/lib/app-content";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");
test.setTimeout(90_000);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

/** Signs in a fresh user with 20 groups: the list is taller than any test viewport and the search field shows. */
async function signedIn(page: Page, info: TestInfo) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const email = `e2e-tabs-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  expect((await adminSignUp(sb, { email, password: "password123" })).error).toBeNull();
  const names = Array.from({ length: 20 }, (_, i) => ({ name: `Grupo ${String(i + 1).padStart(2, "0")}` }));
  expect((await sb.from("groups").insert(names)).error).toBeNull();
  await page.context().addCookies([...jar].map(([name, value]) => ({ name, value, url: info.project.use.baseURL! })));
}

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: appNav.label }).getByRole("link", { name });
const yOf = (page: Page) => page.evaluate(() => window.scrollY);
const scrollPage = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await expect.poll(() => yOf(page)).toBeGreaterThan(y - 5);
  return yOf(page);
};
const expectScrollNear = (page: Page, y: number) => expect.poll(async () => Math.abs((await yOf(page)) - y), { timeout: 5000 }).toBeLessThan(40);

test("tabs remember scroll, search and the Utang sub-tab; tapping the active tab goes to the top", async ({ page }, info) => {
  await signedIn(page, info);
  await page.goto("/app/groups");
  const field = page.getByRole("searchbox", { name: groupSearch.label });
  const items = page.getByRole("list", { name: groups.title }).getByRole("listitem");
  await expect(items).toHaveCount(20);

  // Scroll is remembered per tab root; a first visit to another tab starts at the top.
  const y = await scrollPage(page, 700);
  await tab(page, appNav.utang).click();
  await expect(page.getByRole("heading", { level: 1, name: utang.title })).toBeVisible();
  expect(await yOf(page)).toBe(0);
  await tab(page, appNav.groups).click();
  await expect(items).toHaveCount(20);
  await expectScrollNear(page, y);

  // Tapping the tab you are on scrolls to the top.
  await tab(page, appNav.groups).click();
  await expect.poll(() => yOf(page)).toBe(0);

  // From a page under Groups, the tab goes to the list at the scroll it was left at.
  const y2 = await scrollPage(page, 500);
  await items.nth(5).getByRole("link").evaluate((a: HTMLElement) => a.click());
  await expect(page).toHaveURL(/\/app\/groups\/[0-9a-f-]{36}$/);
  await tab(page, appNav.groups).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(items).toHaveCount(20);
  await expectScrollNear(page, y2);

  // The search survives a round trip, with the filtered list.
  await field.fill("Grupo 07");
  await expect(items).toHaveCount(1);
  await tab(page, appNav.profile).click();
  await expect(page).toHaveURL(/\/app\/profile$/);
  await tab(page, appNav.groups).click();
  await expect(field).toHaveValue("Grupo 07");
  await expect(items).toHaveCount(1);

  // So does the Utang sub-tab.
  await tab(page, appNav.utang).click();
  await page.getByRole("tab", { name: utang.tabs[1] }).click();
  await expect(page.getByRole("tab", { name: utang.tabs[1] })).toHaveAttribute("aria-selected", "true");
  await tab(page, appNav.groups).click();
  await expect(items).toHaveCount(1);
  await tab(page, appNav.utang).click();
  await expect(page.getByRole("tab", { name: utang.tabs[1] })).toHaveAttribute("aria-selected", "true");
});
