import { analyzeAxe } from "./axe";
import { createServerClient } from "@supabase/ssr";
import type { Browser, Page, TestInfo } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { settle as copy } from "../src/lib/app-content-settle";
import { crc16 } from "../src/lib/qrph";

// Needs local Supabase (`npx supabase start`) and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

// Local-dev defaults (the publishable key is public by design); override with the same env vars the app uses.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const NUMBER = "09171234567";
/** A QR Ph payload like GCash's "My QR": InstaPay account tag, PH, PHP, a name, and the CRC. */
function qrPhPayload(name: string) {
  const t = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
  const body = t("00", "01") + t("01", "11") + t("27", t("00", "com.p2pqrpay") + t("01", "GXCHPHM2XXX") + t("02", NUMBER)) + t("53", "608") + t("58", "PH") + t("59", name) + t("60", "MANILA") + "6304";
  return body + crc16(body);
}

/** Signs a user up with a password (no magic link, so any port works) and returns their API client plus the session cookies for the browser. */
async function signUp(name: string, stamp: string) {
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
    },
  });
  const { data, error } = await adminSignUp(sb, { email: `e2e-settle-${stamp}-${name.toLowerCase()}@example.com`, password: "password123", options: { data: { full_name: name } } });
  expect(error).toBeNull();
  await sb.auth.getSession();
  return { sb, userId: data.user!.id, cookies: [...jar].map(([name, value]) => ({ name, value })) };
}

/** Ana owns a group and paid ₱300 split equally with Ben (a joined member) or Carlo (a guest). Returns pages signed in as Ana and, for Ben, Ben. */
async function setup(browser: Browser, page: Page, info: TestInfo, withGuest = false) {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}-${withGuest ? "g" : "m"}`;
  const ana = await signUp("Ana", stamp);
  const { data: group, error } = await ana.sb.from("groups").insert({ name: `Trip ${stamp}` }).select("id").single();
  expect(error).toBeNull();
  const groupId = group!.id as string;
  expect((await ana.sb.from("profiles").update({ gcash_number: NUMBER, qr_payload: qrPhPayload("ANA REYES") }).eq("user_id", ana.userId)).error).toBeNull();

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
  await prepare(anaCtx);
  await anaCtx.addCookies(ana.cookies.map((c) => ({ ...c, url: baseURL })));
  const anaPage = await anaCtx.newPage();
  if (ben) await page.context().addCookies(ben.cookies.map((c) => ({ ...c, url: baseURL })));
  return { ana, anaPage, benPage: page, groupId, home: `/app/groups/${groupId}`, settleUrl: `/app/groups/${groupId}/settle`, close: () => anaCtx.close() };
}

const axe = (page: Page) => analyzeAxe(page);
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("Ben pays Ana with proof, Ana confirms, everyone is settled", async ({ browser, page }, info) => {
  test.setTimeout(90_000);
  const { ana, anaPage, benPage, groupId, home, settleUrl, close } = await setup(browser, page, info);

  await benPage.goto(settleUrl);
  await expect(benPage.getByRole("heading", { level: 1, name: copy.title })).toBeVisible();
  await expect(benPage.getByText(copy.position.owe(15000))).toBeVisible();
  await benPage.getByRole("button", { name: `${copy.pay("Ana")} ₱150.00` }).click();
  await expect(benPage.getByText(NUMBER)).toBeVisible();
  // Ana's QR Ph is drawn from her stored payload, with her masked account name under it.
  const qr = benPage.getByRole("img", { name: copy.qrAlt("Ana") });
  await expect(qr).toBeVisible();
  await expect.poll(() => qr.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  await expect(benPage.getByText(copy.qrName("A*A R***S"))).toBeVisible();
  await expect(benPage.getByText(copy.instruction)).toBeVisible();
  expect((await axe(benPage)).violations).toEqual([]);
  expect(await noHScroll(benPage)).toBe(true);

  // A file that isn't an image is refused before anything is sent.
  await benPage.getByLabel(copy.proofLabel).setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("hi") });
  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.errors.proofInvalid)).toBeVisible();
  await expect(benPage.getByLabel(copy.proofLabel)).toBeFocused();

  // A phone photo carries EXIF (GPS); the stored proof is a fresh JPEG without it.
  const photo = await benPage.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 48;
    c.getContext("2d")!.fillRect(8, 8, 32, 24);
    return c.toDataURL("image/jpeg").split(",")[1];
  });
  const jpeg = Buffer.from(photo, "base64");
  const exif = Buffer.concat([Buffer.from("Exif\0\0"), Buffer.from("GPSLatitude=14.5995N GPS-SECRET-MARKER")]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (exif.length + 2) >> 8, (exif.length + 2) & 0xff]), exif]);
  const withExif = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
  expect(withExif.includes("GPS-SECRET-MARKER")).toBe(true);
  await benPage.getByLabel(copy.proofLabel).setInputFiles({ name: "proof.jpg", mimeType: "image/jpeg", buffer: withExif });
  await benPage.getByRole("button", { name: copy.paid("₱150.00") }).click();
  await expect(benPage.getByText(copy.waitingFor("Ana"))).toBeVisible();
  const { data: row } = await ana.sb.from("settlements").select("proof_path").eq("group_id", groupId).single();
  const stored = Buffer.from(await (await ana.sb.storage.from("receipts").download(row!.proof_path!)).data!.arrayBuffer());
  expect([...stored.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  expect(stored.includes("GPS-SECRET-MARKER")).toBe(false);
  expect(stored.includes("Exif")).toBe(false);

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
