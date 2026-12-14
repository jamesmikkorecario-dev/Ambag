import { analyzeAxe } from "./axe";
import { createServerClient } from "@supabase/ssr";
import type { BrowserContext, Page, TestInfo } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { profile, push, reminder, utang } from "../src/lib/app-content";
import { exportCopy } from "../src/lib/app-content-export";
import QRCode from "qrcode";
import { crc16 } from "../src/lib/qrph";
import { settle } from "../src/lib/app-content-settle";
import { formatCentavos } from "../src/lib/money/format";
import { reminderText } from "../src/lib/reminder";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");
// Two users, an invite and several server round trips.
test.setTimeout(90_000);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

const axe = async (page: Page) => {
  // Tabs crossfade their panel; axe mid-fade reads muted text at partial opacity as low contrast.
  if (await page.getByRole("tabpanel").count()) await expect(page.getByRole("tabpanel")).toHaveCSS("opacity", "1");
  expect((await analyzeAxe(page)).violations).toEqual([]);
};

/** Signs a fresh user up with a password. `sb` is that user's API client; `cookies` is the same session for the browser (no magic-link port limits). */
async function newUser(info: TestInfo, tag: string, name: string) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { data, error } = await adminSignUp(sb, {
    email: `e2e-utang-${tag}-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`,
    password: "password123",
    options: { data: { full_name: name } },
  });
  expect(error).toBeNull();
  expect(data.session).not.toBeNull();
  return { sb, id: data.user!.id, cookies: [...jar].map(([name, value]) => ({ name, value, url: info.project.use.baseURL! })) };
}
type User = Awaited<ReturnType<typeof newUser>>;

/** Ana paid ₱1,860 for Ana, Migs (has Ambag) and Carlo (guest): each owes her ₱620. */
async function seed(info: TestInfo) {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const ana = await newUser(info, "a", "Ana");
  const migs = await newUser(info, "b", "Migs");
  const groupName = `Baguio ${stamp}`;
  const { data: group, error } = await ana.sb.from("groups").insert({ name: groupName }).select("id").single();
  expect(error).toBeNull();
  const groupId = group!.id;
  await ana.sb.from("group_members").insert({ group_id: groupId, display_name: "Carlo" });
  const { data: token } = await ana.sb.rpc("create_invite", { p_group: groupId });
  expect((await migs.sb.rpc("accept_invite", { p_token: token! })).error).toBeNull();
  const { data: members } = await ana.sb.from("group_members").select("id, user_id, display_name").eq("group_id", groupId);
  const id = (pred: (m: NonNullable<typeof members>[number]) => boolean) => members!.find(pred)!.id;
  const [a, m, c] = [id((x) => x.user_id === ana.id), id((x) => x.user_id === migs.id), id((x) => x.display_name === "Carlo")];
  const { error: expenseError } = await ana.sb.rpc("save_expense", {
    p: {
      group_id: groupId,
      title: "Cabin",
      total: 186000,
      split_mode: "equal",
      payers: [{ member_id: a, amount: 186000 }],
      shares: [a, m, c].map((member_id) => ({ member_id, amount: 62000 })),
    },
  });
  expect(expenseError).toBeNull();
  return { ana, migs, groupId, groupName, members: { a, m, c } };
}

const row = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });
const amount = formatCentavos(62000);

async function open(context: BrowserContext, user: User) {
  await context.addCookies(user.cookies);
  return context.newPage();
}

test("utang: owed to you, remind, schedule; the debtor sees what they owe", async ({ page, context, browser, baseURL }, info) => {
  const { ana, migs, groupId, groupName, members } = await seed(info);
  await context.addCookies(ana.cookies);
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared });
    navigator.share = async (data) => void shared.push(data?.text ?? "");
  });

  await page.goto("/app/utang");
  await expect(page.getByRole("heading", { level: 1, name: utang.title })).toBeVisible();
  await expect(page.getByText(`+${formatCentavos(124000)}`).first()).toBeVisible();
  await expect(page.getByText(formatCentavos(0), { exact: true })).toBeVisible();
  const migsRow = row(page, "Migs");
  await expect(migsRow).toContainText(groupName);
  await expect(migsRow).toContainText(`+${amount}`);
  await expect(migsRow).toContainText(utang.owesYou);

  // Remind: share sheet first, then copy when sharing isn't available.
  const text = reminderText({ debtor: "Migs", amount: 62000, group: groupName });
  await migsRow.getByRole("button", { name: utang.remindLabel("Migs") }).click();
  await expect(page.getByText(utang.shared)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { shared: string[] }).shared)).toEqual([text]);
  await page.evaluate(() => Object.assign(navigator, { share: undefined }));
  await migsRow.getByRole("button", { name: utang.remindLabel("Migs") }).click();
  await expect(page.getByText(utang.copied)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);

  // Guests can't get push: scheduling is off and says why.
  await expect(row(page, "Carlo").getByRole("button", { name: utang.scheduleLabel("Carlo") })).toBeDisabled();
  await expect(page.getByText(utang.guestNote)).toBeVisible();

  // Schedule every 3 days; it survives a reload.
  await migsRow.getByRole("button", { name: utang.scheduleLabel("Migs") }).click();
  await page.getByRole("combobox", { name: reminder.everyLabel }).click();
  await page.getByRole("option", { name: "Every week" }).click();
  await page.getByRole("combobox", { name: reminder.everyLabel }).click();
  await page.getByRole("option", { name: "Every 3 days" }).click();
  await migsRow.getByRole("button", { name: reminder.start }).click();
  const summary = /Reminding every 3 days · next on [A-Z][a-z]{2} \d{1,2}/;
  await expect(migsRow.getByText(summary)).toBeVisible();
  await page.reload();
  await expect(migsRow.getByText(summary)).toBeVisible();
  const { data: saved } = await ana.sb.from("reminders").select("every_days, paused, debtor_member, creditor_member").eq("group_id", groupId);
  expect(saved).toEqual([{ every_days: 3, paused: false, debtor_member: members.m, creditor_member: members.a }]);

  await migsRow.getByRole("button", { name: utang.scheduleLabel("Migs") }).click();
  await migsRow.getByRole("button", { name: reminder.pause }).click();
  await expect(migsRow.getByText(reminder.paused, { exact: true })).toBeVisible();
  await migsRow.getByRole("button", { name: reminder.stop }).click();
  await migsRow.getByRole("button", { name: reminder.stopConfirm }).click();
  await expect(migsRow.getByText(reminder.paused, { exact: true })).toHaveCount(0);
  expect((await ana.sb.from("reminders").select("id").eq("group_id", groupId)).data).toEqual([]);

  // Migs: Ana is under "You owe" with a Pay link to the settle screen; a pending payment shows a badge on both sides.
  expect((await migs.sb.from("settlements").insert({ group_id: groupId, from_member: members.m, to_member: members.a, amount: 62000, method: "cash", created_by: migs.id })).error).toBeNull();
  const migsContext = await browser.newContext({ baseURL });
  await prepare(migsContext);
  const migsPage = await open(migsContext, migs);
  await migsPage.goto("/app/utang");
  await migsPage.getByRole("tab", { name: utang.tabs[1] }).click();
  const anaRow = row(migsPage, "Ana");
  await expect(anaRow).toContainText(`−${amount}`);
  await expect(anaRow).toContainText(utang.youOwe);
  await expect(anaRow).toContainText(utang.pending);
  await expect(anaRow.getByRole("link", { name: utang.payLabel("Ana", amount) })).toHaveAttribute("href", `/app/groups/${groupId}/settle`);
  await axe(migsPage);
  await migsContext.close();

  await page.reload();
  await expect(row(page, "Migs")).toContainText(utang.pending);
  await expect(row(page, "Carlo")).not.toContainText(utang.pending);
  await expect(row(page, "Migs").getByRole("button", { name: settle.forgiveLabel("Migs") })).toHaveCount(0);
  await axe(page);
  await page.getByRole("tab", { name: utang.tabs[1] }).click();
  await expect(page.getByRole("heading", { name: utang.oweEmptyTitle })).toBeVisible();
  await axe(page);
});
test("utang: forgive from the utang page and the settle page; the debtor no longer owes", async ({ page, context, browser, baseURL }, info) => {
  const { ana, migs, groupId } = await seed(info);
  await context.addCookies(ana.cookies);
  await page.goto("/app/utang");
  const migsRow = row(page, "Migs");
  await expect(page.getByText(`+${formatCentavos(124000)}`).first()).toBeVisible();

  // Cancel keeps the debt; confirming names the amount.
  await migsRow.getByRole("button", { name: settle.forgiveLabel("Migs") }).click();
  await expect(migsRow.getByText(settle.forgivePrompt("Migs", amount))).toBeVisible();
  await axe(page);
  await migsRow.getByRole("button", { name: "Cancel" }).click();
  await expect(migsRow).toContainText(`+${amount}`);
  await migsRow.getByRole("button", { name: settle.forgiveLabel("Migs") }).click();
  await migsRow.getByRole("button", { name: settle.forgiveYes(amount) }).click();
  await expect(migsRow).toHaveCount(0);
  await expect(page.getByText(`+${formatCentavos(124000)}`)).toHaveCount(0);
  await expect(page.getByText(`+${formatCentavos(62000)}`).first()).toBeVisible();

  // The record stays: a confirmed 'forgiven' settlement from debtor to creditor.
  const { data: rows } = await ana.sb.from("settlements").select("method, status, amount").eq("group_id", groupId);
  expect(rows).toEqual([{ method: "forgiven", status: "confirmed", amount: 62000 }]);

  // Migs owes nothing now.
  const migsContext = await browser.newContext({ baseURL });
  await prepare(migsContext);
  const migsPage = await open(migsContext, migs);
  await migsPage.goto("/app/utang");
  await migsPage.getByRole("tab", { name: utang.tabs[1] }).click();
  await expect(migsPage.getByRole("heading", { name: utang.oweEmptyTitle })).toBeVisible();
  await migsContext.close();

  // Settle page: the owner forgives a guest's debt from "Coming to you".
  await page.goto(`/app/groups/${groupId}/settle`);
  const carlo = page.getByRole("listitem").filter({ hasText: "Carlo" });
  await carlo.getByRole("button", { name: settle.forgiveLabel("Carlo") }).click();
  await carlo.getByRole("button", { name: settle.forgiveYes(amount) }).click();
  await expect(page.getByText(settle.position.even)).toBeVisible();
  await expect(carlo).toHaveCount(0);

  // The printable report lists it as forgiven.
  await page.goto(`/app/groups/${groupId}/report`);
  await expect(page.getByText(exportCopy.report.forgaveRow("Ana", "Migs"))).toBeVisible();
  await expect(page.getByText(exportCopy.report.forgaveRow("Ana", "Carlo"))).toBeVisible();
});

/** A QR Ph payload like GCash's "My QR": InstaPay account tag, PH, PHP, a name, and the CRC. */
function qrPhPayload(name: string) {
  const t = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
  const body = t("00", "01") + t("01", "11") + t("27", t("00", "com.p2pqrpay") + t("01", "GXCHPHM2XXX") + t("02", "09171234567")) + t("53", "608") + t("58", "PH") + t("59", name) + t("60", "MANILA") + "6304";
  return body + crc16(body);
}

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");

test("profile: payment numbers, QR upload, push toggle", async ({ page, context }, info) => {
  const user = await newUser(info, "p", "Pia");
  await context.addCookies(user.cookies);
  await page.goto("/app/profile");
  const gcash = page.getByLabel(profile.payment.gcashLabel);
  const maya = page.getByLabel(profile.payment.mayaLabel);

  // A bad number names the fix, takes focus, and keeps what was typed.
  await gcash.fill("12345");
  await maya.fill("09181234567");
  await page.getByRole("button", { name: profile.payment.save }).click();
  await expect(page.getByText(profile.payment.invalid)).toBeVisible();
  await expect(gcash).toBeFocused();
  await expect(gcash).toHaveValue("12345");
  // The field normalises a typed 11-digit number to its 10 national digits.
  await expect(maya).toHaveValue("918 123 4567");

  await gcash.fill("+63 917 123 4567");
  await page.getByRole("button", { name: profile.payment.save }).click();
  await expect(page.getByText(profile.payment.saved)).toBeVisible();
  await page.reload();
  // The page now streams behind a loading skeleton; setting a file before hydration would skip the onChange handler.
  await page.waitForLoadState("networkidle");
  // Saved numbers come back as the national part PhoneField shows.
  await expect(gcash).toHaveValue("917 123 4567");
  await expect(maya).toHaveValue("918 123 4567");

  // Both are optional: cleared fields save and stay empty.
  await gcash.fill("");
  await maya.fill("");
  await page.getByRole("button", { name: profile.payment.save }).click();
  await expect(page.getByText(profile.payment.saved)).toBeVisible();
  await page.reload();
  await expect(gcash).toHaveValue("");
  await expect(maya).toHaveValue("");

  // QR: junk is refused in plain words; a QR Ph screenshot is read in the browser, only its payload is stored and drawn, then removed.
  const file = page.locator('input[type="file"]');
  await file.setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a picture") });
  await expect(page.getByText(profile.qr.unreadable)).toBeVisible();
  await file.setInputFiles({ name: "blank.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText(profile.qr.notFound)).toBeVisible();
  await file.setInputFiles({ name: "link.png", mimeType: "image/png", buffer: await QRCode.toBuffer("https://ambag-ph.vercel.app/app/join/abc", { width: 400 }) });
  await expect(page.getByText(profile.qr.notQrPh)).toBeVisible();
  const payload = qrPhPayload("JUAN DELA CRUZ");
  await file.setInputFiles({ name: "qr.png", mimeType: "image/png", buffer: await QRCode.toBuffer(payload, { width: 400, margin: 4 }) });
  await expect(page.getByText(profile.qr.accountName("J**N D**A C**Z"))).toBeVisible();
  expect((await user.sb.from("profiles").select("qr_payload").eq("user_id", user.id).single()).data?.qr_payload).toBe(payload);
  const preview = page.getByRole("img", { name: profile.qr.alt });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: profile.qr.replace })).toBeVisible();
  await page.reload();
  await expect(preview).toBeVisible();
  await axe(page);

  // Push: unsupported browsers and servers without a VAPID key get a clear note instead of a dead button.
  await expect(page.getByRole("heading", { name: push.title })).toBeVisible();
  await expect(page.getByRole("button", { name: push.on }).or(page.getByText(push.notConfigured)).or(page.getByText(push.unsupported))).toBeVisible();

  await page.getByRole("button", { name: profile.qr.remove }).click();
  await expect(page.getByText(profile.qr.removed)).toBeVisible();
  await expect(preview).toHaveCount(0);
});
