import AxeBuilder from "@axe-core/playwright";
import { createServerClient } from "@supabase/ssr";
import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import { settle as copy } from "../src/lib/app-content-settle";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

// Local-dev defaults (the publishable key is public by design); override with the same env vars the app uses.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const NUMBER = "09171234567";
// 1×1 PNG: enough for the proof upload and signed-URL round trip.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/** Signs a user up with a password (no magic link, so any port works) and returns their API client plus the session cookies for the browser. */
async function signUp(name: string, stamp: string) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
    },
  });
  const { data, error } = await sb.auth.signUp({ email: `e2e-settle-${stamp}-${name.toLowerCase()}@example.com`, password: "password123", options: { data: { full_name: name } } });
  expect(error).toBeNull();
  await sb.auth.getSession();
  return { sb, userId: data.user!.id, cookies: [...jar].map(([name, value]) => ({ name, value })) };
}

/** Ana owns a group and paid ₱300 split equally with Ben (a joined member) or Carlo (a guest). Returns pages signed in as Ana and, for Ben, Ben. */
async function setup(browser: Browser, page: Page, info: TestInfo, withGuest = false) {
  const stamp = `${Date.now()}-${info.project.name}-${withGuest ? "g" : "m"}`;
  const ana = await signUp("Ana", stamp);
  const { data: group, error } = await ana.sb.from("groups").insert({ name: `Trip ${stamp}` }).select("id").single();
  expect(error).toBeNull();
  const groupId = group!.id as string;
  expect((await ana.sb.from("profiles").update({ gcash_number: NUMBER }).eq("user_id", ana.userId)).error).toBeNull();

  const ben = withGuest ? null : await signUp("Ben", stamp);
  if (ben) {
    const { data: token } = await ana.sb.rpc("create_invite", { p_group: groupId });
    expect((await ben.sb.rpc("accept_invite", { p_token: token! })).error).toBeNull();
  } else {
    expect((await ana.sb.from("group_members").insert({ group_id: groupId, display_name: "Carlo" })).error).toBeNull();
  }
  const { data: members } = await ana.sb.from("group_members").select("id, display_name").eq("group_id", groupId);
  const other = members!.find((m) => m.display_name !== "Ana")!.id;
  const anaId = members!.find((m) => m.display_name === "Ana")!.id;
  const { error: expError } = await ana.sb.rpc("save_expense", {
    p: {
      group_id: groupId,
      title: "Dinner",
      total: 30000,
      split_mode: "equal",
      payers: [{ member_id: anaId, amount: 30000 }],
      shares: [{ member_id: anaId, amount: 15000 }, { member_id: other, amount: 15000 }],
    },
  });
  expect(expError).toBeNull();

  const baseURL = info.project.use.baseURL!;
  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = info.project.use;
  const anaCtx = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  await anaCtx.addCookies(ana.cookies.map((c) => ({ ...c, url: baseURL })));
  const anaPage = await anaCtx.newPage();
  if (ben) await page.context().addCookies(ben.cookies.map((c) => ({ ...c, url: baseURL })));
  return { anaPage, benPage: page, groupId, home: `/app/groups/${groupId}`, settleUrl: `/app/groups/${groupId}/settle`, close: () => anaCtx.close() };
}

const axe = (page: Page) => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("Ben pays Ana with proof, Ana confirms, everyone is settled", async ({ browser, page }, info) => {
  test.setTimeout(90_000);
  const { anaPage, benPage, home, settleUrl, close } = await setup(browser, page, info);

  await benPage.goto(settleUrl);
  await expect(benPage.getByRole("heading", { level: 1, name: copy.title })).toBeVisible();
  await expect(benPage.getByText(copy.position.owe(15000))).toBeVisible();
  await benPage.getByRole("button", { name: `${copy.pay("Ana")} ₱150.00` }).click();
  await expect(benPage.getByText(NUMBER)).toBeVisible();
  await expect(benPage.getByText(copy.instruction)).toBeVisible();
  expect((await axe(benPage)).violations).toEqual([]);
  expect(await noHScroll(benPage)).toBe(true);

  // A file that isn't an image is refused before anything is sent.
  await benPage.getByLabel(copy.proofLabel).setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.errors.proofInvalid)).toBeVisible();
  await expect(benPage.getByLabel(copy.proofLabel)).toBeFocused();

  await benPage.getByLabel(copy.proofLabel).setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: PNG });
  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.waitingFor("Ana"))).toBeVisible();

  // Ana sees it on the group home and on settle, with the proof, and confirms.
  await anaPage.goto(home);
  await expect(anaPage.getByRole("link", { name: copy.waitingOnYou(1) })).toBeVisible();
  await anaPage.getByRole("link", { name: copy.entry }).click();
  await expect(anaPage.getByRole("heading", { name: copy.incomingTitle })).toBeVisible();
  await expect(anaPage.getByText(copy.incomingRow("Ben", "₱150.00"))).toBeVisible();
  await expect(anaPage.getByRole("img", { name: copy.proofAlt("Ben") })).toBeVisible();
  expect((await axe(anaPage)).violations).toEqual([]);
  await anaPage.getByRole("button", { name: copy.confirmLabel("₱150.00", "Ben") }).click();
  await expect(anaPage.getByText(copy.position.even)).toBeVisible();
  await expect(anaPage.getByRole("heading", { name: copy.emptyTitle })).toBeVisible();

  await benPage.goto(settleUrl);
  await expect(benPage.getByText(copy.position.even)).toBeVisible();
  await benPage.goto(home);
  await expect(benPage.getByText(copy.position.even)).toBeVisible();
  await expect(benPage.getByText("₱0.00")).toHaveCount(2);
  await close();
});

test("withdraw a payment, then Ana rejects the next one", async ({ browser, page }, info) => {
  test.setTimeout(90_000);
  const { anaPage, benPage, settleUrl, close } = await setup(browser, page, info);
  const pay = (p: Page) => p.getByRole("button", { name: `${copy.pay("Ana")} ₱150.00` });

  await benPage.goto(settleUrl);
  await pay(benPage).click();
  await benPage.locator("label").filter({ hasText: new RegExp(`^${copy.methods.cash}$`) }).click();
  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.waitingFor("Ana"))).toBeVisible();

  await benPage.getByRole("button", { name: copy.withdraw }).click();
  await expect(benPage.getByText(copy.withdrawPrompt("₱150.00", "Ana"))).toBeVisible();
  await benPage.getByRole("button", { name: copy.withdrawYes }).click();
  await expect(pay(benPage)).toBeVisible();

  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.waitingFor("Ana"))).toBeVisible();

  await anaPage.goto(settleUrl);
  await anaPage.getByRole("button", { name: copy.reject }).click();
  await expect(anaPage.getByText(copy.rejectPrompt("₱150.00", "Ben"))).toBeVisible();
  await anaPage.getByRole("button", { name: copy.rejectYes }).click();
  await expect(anaPage.getByRole("heading", { name: copy.incomingTitle })).toHaveCount(0);
  // Rejected payments don't count: Ana is still owed.
  await expect(anaPage.getByText(copy.position.owed(15000))).toBeVisible();

  await benPage.reload();
  await expect(pay(benPage)).toBeVisible();
  await expect(benPage.getByText(copy.position.owe(15000))).toBeVisible();
  await close();
});

test("owner records a guest's cash payment", async ({ browser, page }, info) => {
  test.setTimeout(90_000);
  const { anaPage, settleUrl, close } = await setup(browser, page, info, true);

  await anaPage.goto(settleUrl);
  await expect(anaPage.getByText(copy.restRow("Carlo", copy.you))).toBeVisible();
  await anaPage.getByRole("button", { name: new RegExp(`^${copy.recordCash}`) }).click();
  await expect(anaPage.getByText(copy.recordCashPrompt("₱150.00", "Carlo", copy.you))).toBeVisible();
  await anaPage.getByRole("button", { name: copy.recordCashYes }).click();
  await expect(anaPage.getByRole("heading", { name: copy.emptyTitle })).toBeVisible();
  await expect(anaPage.getByText(copy.position.even)).toBeVisible();
  await close();
});
