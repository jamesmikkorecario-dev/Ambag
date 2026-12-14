import { analyzeAxe } from "./axe";
import { createClient } from "@supabase/supabase-js";
import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { signIn } from "../src/lib/app-content";
import { expense as copy } from "../src/lib/app-content-expense";

// Needs local Supabase (`npx supabase start`) with Mailpit on :54324, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const MAILPIT = "http://127.0.0.1:54324/api/v1";
// Local-dev defaults (the publishable key is public by design); override with the same env vars the app uses.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

async function latestLink(email: string) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${MAILPIT}/message/${list.messages[0].ID}`)).json();
      const link = /https?:\/\/[^\s"<>]+/.exec(msg.Text)?.[0];
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("no magic link in Mailpit");
}

/** A fresh user who owns a group with two guests, signed in through the real magic-link flow. Isolated per test and project. */
async function setup(page: Page, info: TestInfo) {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const email = `e2e-exp-${stamp}@example.com`;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  const { error: upError } = await adminSignUp(sb, { email, password: "password123" });
  expect(upError).toBeNull();
  const { data: group, error } = await sb.from("groups").insert({ name: `Trip ${stamp}` }).select("id").single();
  expect(error).toBeNull();
  const { error: guestError } = await sb
    .from("group_members")
    .insert([{ group_id: group!.id, display_name: "Ben" }, { group_id: group!.id, display_name: "Carlo" }]);
  expect(guestError).toBeNull();

  await page.goto("/app");
  await page.getByRole("button", { name: signIn.useLink }).click();
  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByRole("button", { name: signIn.submit }).click();
  await expect(page.getByRole("heading", { name: signIn.sentTitle })).toBeVisible({ timeout: 30_000 });
  await page.goto(await latestLink(email));
  await expect(page).toHaveURL(/\/app\/groups$/);
  return { groupId: group!.id as string, title: `Lunch ${stamp}`, home: `/app/groups/${group!.id}` };
}

const axe = (page: Page) => analyzeAxe(page);

test("add an equal expense, edit it to exact amounts, delete it", async ({ page }, info) => {
  const { groupId, title, home } = await setup(page, info);

  await page.goto(`${home}/expenses/new`);
  await expect(page.getByRole("heading", { level: 1, name: copy.newTitle })).toBeVisible();

  // Nothing typed: errors name the fix and focus lands on the first invalid field.
  await page.getByRole("button", { name: copy.save }).click();
  await expect(page.getByLabel(copy.titleLabel)).toBeFocused();

  await page.getByLabel(copy.titleLabel).fill(title);
  await page.getByLabel(copy.amountLabel).fill("300");
  await expect(page.getByText("₱100.00")).toHaveCount(3);

  expect((await axe(page)).violations).toEqual([]);

  // No horizontal scroll at 320px.
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { level: 1, name: copy.editTitle })).toBeVisible();
  await expect(page.getByLabel(copy.titleLabel)).toHaveValue(title);

  await page.locator("label", { hasText: copy.modes.exact }).click();
  const owes = page.getByLabel(/ owes$/);
  await expect(owes.nth(0)).toHaveValue("100.00");
  await owes.nth(0).fill("150");
  await page.getByRole("button", { name: copy.save }).click();
  // 350 of 300 assigned: stays on the form and says how far off it is.
  await expect(page.getByText(/₱50\.00 over/).first()).toBeVisible();
  await expect(page).toHaveURL(/expenses\//);
  await owes.nth(2).fill("50");
  await expect(page.getByText(copy.remaining(0))).toBeVisible();
  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));

  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByLabel(/ owes$/).nth(0)).toHaveValue("150.00");
  await page.getByRole("button", { name: copy.deleteZone }).click();
  await expect(page.getByRole("heading", { name: copy.deleteConfirm("₱300.00") })).toBeFocused();
  await page.getByRole("button", { name: copy.deleteYes }).click();
  await expect(page).toHaveURL(new RegExp(`/app/groups/${groupId}$`));
  await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
});

test("split by item with two payers", async ({ page }, info) => {
  const { title, home } = await setup(page, info);
  await page.goto(`${home}/expenses/new`);
  await page.getByLabel(copy.titleLabel).fill(title);
  await page.locator("label", { hasText: copy.modes.item }).click();
  await page.getByLabel(`${copy.itemLabel(1)}: ${copy.itemName.toLowerCase()}`).fill("Sinigang");
  await page.getByLabel(copy.itemPrice).fill("600");
  await page.getByLabel(copy.serviceLabel).fill("60");
  await expect(page.getByLabel(copy.amountLabel)).toHaveValue("₱660.00");
  await expect(page.getByText("₱220.00")).toHaveCount(3);

  await page.getByLabel(copy.splitPayment).check();
  const paid = page.getByLabel(/ paid$/);
  await paid.nth(0).fill("400");
  await paid.nth(1).fill("260");
  await expect(page.getByText(copy.remaining(0))).toBeVisible();
  expect((await axe(page)).violations).toEqual([]);

  await page.getByRole("button", { name: copy.save }).click();
  await expect(page).toHaveURL(new RegExp(`${home}$`));
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByLabel(copy.serviceLabel)).toHaveValue("60.00");
  await expect(page.getByLabel(/ paid$/).nth(1)).toHaveValue("260.00");
});
