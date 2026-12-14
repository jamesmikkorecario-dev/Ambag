import { analyzeAxe } from "./axe";
import { createServerClient } from "@supabase/ssr";
import type { Page } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { group as homeCopy } from "../src/lib/app-content";
import { expense } from "../src/lib/app-content-expense";
import { formatCentavos } from "../src/lib/money/format";
import { org } from "../src/lib/app-content-org";

// Needs local Supabase (`npx supabase start`) with the R4 migration applied, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

/** Signs a user up with a password (no magic link) and returns their API client plus the session cookies for the browser. */
async function signUp(name: string, stamp: string) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
    },
  });
  const { error } = await adminSignUp(sb, { email: `e2e-org-${stamp}-${name.toLowerCase()}@example.com`, password: "password123", options: { data: { full_name: name } } });
  expect(error).toBeNull();
  await sb.auth.getSession();
  return { sb, cookies: [...jar].map(([name, value]) => ({ name, value })) };
}

const axe = async (page: Page) =>
  expect((await analyzeAxe(page)).violations).toEqual([]);
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** Opens a tab and waits out the panel crossfade, so axe never measures a half-transparent panel. */
async function openTab(page: Page, name: string) {
  await page.getByRole("tab", { name }).click();
  await expect(page.getByRole("tabpanel")).toHaveCSS("opacity", "1");
}

test("approvals, budgets and dues in an org group", async ({ browser, page }, info) => {
  test.setTimeout(150_000);
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const ana = await signUp("Ana", stamp);
  const ben = await signUp("Ben", stamp);

  // Ana owns an org group: approvals from ₱1,000, a ₱5,000 Food budget, Ben joins as a member.
  const { data: created, error } = await ana.sb.from("groups").insert({ name: `Org ${stamp}`, kind: "org" }).select("id").single();
  expect(error).toBeNull();
  const groupId = created!.id as string;
  expect((await ana.sb.rpc("set_approval_threshold", { p_group: groupId, p_amount: 100000 })).error).toBeNull();
  expect((await ana.sb.from("budgets").insert({ group_id: groupId, category: "Food", amount: 500000 })).error).toBeNull();
  const { data: token } = await ana.sb.rpc("create_invite", { p_group: groupId });
  expect((await ben.sb.rpc("accept_invite", { p_token: token! })).error).toBeNull();

  const baseURL = info.project.use.baseURL!;
  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = info.project.use;
  const anaCtx = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  await prepare(anaCtx);
  await anaCtx.addCookies(ana.cookies.map((c) => ({ ...c, url: baseURL })));
  const anaPage = await anaCtx.newPage();
  await page.context().addCookies(ben.cookies.map((c) => ({ ...c, url: baseURL })));
  const home = `/app/groups/${groupId}`;
  const title = `Lunch ${stamp}`;

  // Ben adds a ₱1,500 Food expense: it waits for approval and is not in anyone's balance yet.
  await page.goto(`${home}/expenses/new`);
  await page.getByLabel(expense.titleLabel).fill(title);
  await page.getByLabel(expense.amountLabel).fill("1500");
  await page.getByRole("combobox", { name: org.expenseCategoryLabel }).click();
  await page.getByRole("option", { name: "Food" }).click();
  await page.getByRole("button", { name: expense.save }).click();
  await expect(page).toHaveURL(new RegExp(`${home}$`));
  await expect(page.getByText(org.badges.pending)).toBeVisible();
  await expect(page.getByText(homeCopy.even)).toBeVisible();
  await expect(page.getByRole("link", { name: org.entry })).toBeVisible();

  // Ben sees his own pending expense but has no approve button; he can't edit the threshold.
  await page.goto(`${home}/org`);
  await openTab(page, org.tabs[2]);
  await expect(page.getByText(org.approvals.waitingTitle(1))).toBeVisible();
  await expect(page.getByText(org.approvals.yours)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(0);
  await expect(page.getByText(org.approvals.thresholdNow(100000))).toBeVisible();

  // Ana reviews it: the confirm step names the amount, then it counts and the Food budget moves.
  await anaPage.goto(`${home}/org`);
  await expect(anaPage.getByRole("heading", { level: 1, name: org.title })).toBeVisible();
  await expect(anaPage.getByText(org.budgets.spentOf(0, 500000, 0))).toBeVisible();
  await axe(anaPage);
  await openTab(anaPage, org.tabs[2]);
  await expect(anaPage.getByText(org.approvals.waitingTitle(1))).toBeVisible();
  await expect(anaPage.getByLabel(org.approvals.thresholdLabel)).toHaveValue("1000.00");
  await axe(anaPage);
  await anaPage.getByRole("button", { name: org.approvals.approveLabel(title, 150000) }).click();
  await expect(anaPage.getByText(org.approvals.approvePrompt(150000, "Ben"))).toBeVisible();
  await anaPage.getByRole("button", { name: org.approvals.approveYes }).click();
  await expect(anaPage.getByText(org.approvals.emptyTitle)).toBeVisible();
  await openTab(anaPage, org.tabs[0]);
  await expect(anaPage.getByText(org.budgets.spentOf(150000, 500000, 30))).toBeVisible();
  await expect(anaPage.getByRole("meter", { name: org.budgets.meterLabel("Food") })).toHaveAttribute("aria-valuenow", "150000");
  expect(await noHScroll(anaPage)).toBe(true);

  await page.goto(home);
  await expect(page.getByText(org.badges.pending)).toHaveCount(0);
  await expect(page.getByText(homeCopy.owed(formatCentavos(75000)))).toBeVisible();

  // Dues: Ana adds one and marks Ben paid; Ben sees his own status.
  await openTab(anaPage, org.tabs[1]);
  await expect(anaPage.getByText(org.dues.emptyTitle)).toBeVisible();
  await anaPage.getByLabel(org.dues.titleLabel).fill("Semester dues");
  await anaPage.getByLabel(org.dues.amountLabel).fill("500");
  await anaPage.getByRole("button", { name: org.dues.create }).click();
  await anaPage.getByRole("button", { name: /Semester dues/ }).click();
  await expect(anaPage.getByText(org.dues.paidCount(0, 2))).toBeVisible();
  await anaPage.getByRole("button", { name: org.dues.markPaidLabel("Ben") }).click();
  await expect(anaPage.getByText(org.dues.paidCount(1, 2))).toBeVisible();
  await expect(anaPage.getByText(org.dues.collected(50000))).toBeVisible();
  await axe(anaPage);
  // Un-marking asks first and names the amount.
  await anaPage.getByRole("button", { name: org.dues.markUnpaidLabel("Ben") }).click();
  await expect(anaPage.getByText(org.dues.markUnpaidPrompt("Ben", 50000))).toBeVisible();
  await anaPage.getByRole("button", { name: org.dues.markUnpaidYes }).click();
  await expect(anaPage.getByText(org.dues.paidCount(0, 2))).toBeVisible();
  await anaPage.getByRole("button", { name: org.dues.markPaidLabel("Ben") }).click();
  await expect(anaPage.getByText(org.dues.paidCount(1, 2))).toBeVisible();

  await page.goto(`${home}/org`);
  await openTab(page, org.tabs[1]);
  await expect(page.getByText(org.dues.mine.paid)).toBeVisible();
  await axe(page);
  await anaCtx.close();
});
