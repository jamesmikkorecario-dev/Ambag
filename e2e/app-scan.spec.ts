import { createServerClient } from "@supabase/ssr";
import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { expense as copy } from "../src/lib/app-content-expense";
import { scan } from "../src/lib/app-content-scan";

// Needs local Supabase (`npx supabase start`), the app built with its env vars, and a connection:
// tesseract.js downloads its worker and English language data from a CDN on the first scan.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

// Local-dev defaults (the publishable key is public by design); override with the same env vars the app uses.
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
  const { error } = await adminSignUp(sb, { email: `e2e-scan-${stamp}-${name.toLowerCase()}@example.com`, password: "password123", options: { data: { full_name: name } } });
  expect(error).toBeNull();
  await sb.auth.getSession();
  return { sb, cookies: [...jar].map(([name, value]) => ({ name, value })) };
}

/** Draws a large, clear monospace receipt on a canvas in the page and returns it as PNG bytes. */
async function receiptPng(page: Page) {
  const dataUrl = await page.evaluate(() => {
    const lines: [string, string][] = [
      ["GOOD TASTE CAFE", ""],
      ["Sinigang", "450.00"],
      ["Kare-kare", "380.00"],
      ["Halo-halo", "120.00"],
      ["Subtotal", "950.00"],
      ["Service Charge", "95.00"],
      ["TOTAL", "1,045.00"],
    ];
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 120 + lines.length * 80;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000";
    ctx.font = "bold 44px 'Courier New', monospace";
    lines.forEach(([left, right], i) => {
      ctx.textAlign = "left";
      ctx.fillText(left, 40, 100 + i * 80);
      ctx.textAlign = "right";
      ctx.fillText(right, 960, 100 + i * 80);
    });
    return canvas.toDataURL("image/png");
  });
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

async function setup(page: Page, info: TestInfo) {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const ana = await signUp("Ana", stamp);
  const { data: group, error } = await ana.sb.from("groups").insert({ name: `Trip ${stamp}` }).select("id").single();
  expect(error).toBeNull();
  expect((await ana.sb.from("group_members").insert({ group_id: group!.id, display_name: "Ben" })).error).toBeNull();
  const baseURL = info.project.use.baseURL!;
  await page.context().addCookies(ana.cookies.map((c) => ({ ...c, url: baseURL })));
  return { groupId: group!.id as string, title: `Lunch ${stamp}` };
}

// Real OCR: tesseract.js fetches its worker, core and English data from the jsDelivr CDN, so this needs internet.
test("scan a receipt, use the items, save, and see the receipt on the expense", async ({ page }, info) => {
  test.setTimeout(240_000);
  const { groupId, title } = await setup(page, info);

  await page.goto(`/app/groups/${groupId}/expenses/new`);
  const png = await receiptPng(page);

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: scan.button }).click();
  await (await chooser).setFiles({ name: "receipt.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("status")).toContainText(/Reading receipt/);
  await expect(page.getByRole("heading", { name: scan.reviewTitle })).toBeVisible({ timeout: 180_000 });
  await expect(page.getByRole("list", { name: scan.itemsLegend }).getByText(/Sinigang/i)).toBeVisible();

  await page.getByRole("button", { name: scan.use }).click();
  await expect(page.getByRole("heading", { name: scan.reviewTitle })).toBeHidden();

  // The form is now in items mode with the scanned lines, service charge and the derived total.
  await expect(page.getByLabel(`${copy.itemLabel(1)}: ${copy.itemName.toLowerCase()}`)).toHaveValue(/sinigang/i);
  await expect(page.getByLabel(copy.itemPrice).first()).toHaveValue("450.00");
  await expect(page.getByLabel(copy.serviceLabel)).toHaveValue("95.00");
  await expect(page.getByLabel(copy.amountLabel)).toHaveValue("₱1,045.00");

  await page.getByLabel(copy.titleLabel).fill(title);
  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));

  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { level: 1, name: copy.editTitle })).toBeVisible();
  const thumb = page.getByRole("img", { name: scan.receiptAlt });
  await expect(thumb).toBeVisible();
  // The image loads after the element is visible; poll so a slow signed-URL fetch isn't a false failure.
  await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("link", { name: scan.receiptOpen })).toHaveAttribute("target", "_blank");

  // Saving again without a new scan keeps the receipt.
  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("img", { name: scan.receiptAlt })).toBeVisible();
});

test("a file that isn't a picture is refused before reading", async ({ page }, info) => {
  const { groupId } = await setup(page, info);
  await page.goto(`/app/groups/${groupId}/expenses/new`);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: scan.button }).click();
  await (await chooser).setFiles({ name: "receipt.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a picture") });
  await expect(page.getByText(scan.notImage)).toBeVisible();
});

test("a photo with no prices warns softly and can still be kept with the expense", async ({ page }, info) => {
  test.setTimeout(240_000);
  const { groupId, title } = await setup(page, info);
  await page.goto(`/app/groups/${groupId}/expenses/new`);
  const blank = Buffer.from((await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 400;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 400, 400);
    return c.toDataURL("image/png");
  })).split(",")[1], "base64");

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: scan.button }).click();
  await (await chooser).setFiles({ name: "photo.png", mimeType: "image/png", buffer: blank });
  await expect(page.getByRole("heading", { name: scan.notReceiptTitle })).toBeVisible({ timeout: 180_000 });
  await expect(page.getByText(scan.notReceiptBody)).toBeVisible();
  await expect(page.getByRole("button", { name: scan.another })).toBeVisible();

  // Not a block: the photo is kept and the form stays as it was, ready for hand-entered items.
  await page.getByRole("button", { name: scan.keepPhoto }).click();
  await expect(page.getByRole("heading", { name: scan.notReceiptTitle })).toBeHidden();
  await page.getByLabel(copy.titleLabel).fill(title);
  await page.getByLabel(copy.amountLabel).fill("200");
  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("img", { name: scan.receiptAlt })).toBeVisible();
});
