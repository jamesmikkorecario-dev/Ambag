import { createServerClient } from "@supabase/ssr";
import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { appNav, group } from "../src/lib/app-content";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");
test.setTimeout(90_000);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

/** Signs in a fresh user who owns one group; returns its page path. */
async function signedInWithGroup(page: Page, info: TestInfo) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const email = `e2e-resp-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  expect((await adminSignUp(sb, { email, password: "password123" })).error).toBeNull();
  const { data, error } = await sb.from("groups").insert({ name: "Responsive trip" }).select("id").single();
  expect(error).toBeNull();
  await page.context().addCookies([...jar].map(([name, value]) => ({ name, value, url: info.project.use.baseURL! })));
  return `/app/groups/${data!.id}`;
}

const navBox = async (page: Page) => (await page.getByRole("navigation", { name: appNav.label }).boundingBox())!;

test("nav is the bottom bar on phones, an icon rail on tablets and the sidebar on desktops", async ({ page }, info) => {
  const path = await signedInWithGroup(page, info);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  let box = await navBox(page);
  expect(box.y).toBeGreaterThan(700);
  expect(box.width).toBeGreaterThan(300);

  await page.setViewportSize({ width: 820, height: 1180 });
  box = await navBox(page);
  expect(box.x).toBeLessThan(40);
  expect(box.width).toBeLessThan(100);
  expect(box.y).toBeLessThan(200);
  expect(box.height).toBeGreaterThan(box.width);
  // One theme toggle, still reachable beside the rail.
  await expect(page.getByRole("button", { name: "Toggle dark theme" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Toggle dark theme" })).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  box = await navBox(page);
  expect(box.width).toBeGreaterThan(180);
});

test("group page puts balances beside expenses on desktop and stacks them on tablet", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(await signedInWithGroup(page, info));
  const expenses = (await page.getByRole("heading", { name: group.expensesTitle, exact: true }).boundingBox())!;
  const balances = (await page.getByRole("heading", { name: group.peopleTitle }).boundingBox())!;
  expect(balances.x).toBeGreaterThan(expenses.x + 400);
  expect(balances.y).toBeLessThan(expenses.y + 100);

  await page.setViewportSize({ width: 820, height: 1180 });
  const heading = (name: string) => page.getByRole("heading", { name, exact: true }).boundingBox();
  expect((await heading(group.peopleTitle))!.y).toBeGreaterThan((await heading(group.expensesTitle))!.y + 20);
});
