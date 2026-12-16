import { analyzeAxe } from "./axe";
import type { Page } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { adminSignUp } from "./admin";
import { createClient } from "@supabase/supabase-js";
import { deleteGroup, group, groupSearch, groups, invite, join, members, profile, setup, signIn } from "../src/lib/app-content";
import { joinPreview } from "../src/lib/app-content-invite";

// Needs local Supabase (`npx supabase start`) with Mailpit on :54324, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");
// Two users, two magic-link sign-ins and several server round trips: ~22 s alone, more under a full parallel run.
test.setTimeout(90_000);

const MAILPIT = "http://127.0.0.1:54324/api/v1";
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

/** Magic links only sign in existing users (new accounts are Google-only), so create the account first. */
const createUser = (email: string) => adminSignUp(createClient(SUPABASE_URL, SUPABASE_KEY), { email, password: "password123" });

/** Requests a magic link on the sign-in page the browser is on, then opens it. */
async function signInHere(page: Page, email: string) {
  await page.getByRole("button", { name: signIn.useLink }).click();
  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByRole("button", { name: signIn.submit }).click();
  await expect(page.getByRole("heading", { name: signIn.sentTitle })).toBeVisible({ timeout: 30_000 });
  await page.goto(await latestLink(email));
}

async function expectNoAxeViolations(page: Page) {
  expect((await analyzeAxe(page)).violations).toEqual([]);
}

test("create group, add guest, invite; a second user joins", async ({ page, browser, baseURL }, info) => {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const nameA = `e2e-groups-a-${stamp}`;
  const nameB = `e2e-groups-b-${stamp}`;
  const groupName = `Baguio ${stamp}`;

  // A signs in and lands on the groups list; being signed in, /sign-in sends them back.
  await page.goto("/sign-in");
  await createUser(`${nameA}@example.com`);
  await signInHere(page, `${nameA}@example.com`);
  await expect(page).toHaveURL(/\/app\/groups$/);
  await page.goto("/sign-in?next=%2Fapp%2Fprofile");
  await expect(page).toHaveURL(/\/app\/profile$/);
  await page.goto("/app/groups");
  await expect(page.getByRole("heading", { name: groups.emptyTitle })).toBeVisible();

  // Create a group.
  await page.getByRole("link", { name: groups.newGroup }).click();
  await page.getByRole("button", { name: groups.form.submit }).click();
  await expect(page.getByText(groups.form.nameInvalid)).toBeVisible();
  await expect(page.getByLabel(groups.form.nameLabel)).toBeFocused();
  await page.getByLabel(groups.form.nameLabel).fill(groupName);
  await page.getByRole("button", { name: groups.form.submit }).click();
  await expect(page).toHaveURL(/\/app\/groups\/[0-9a-f-]{36}$/);
  const groupUrl = page.url();
  await expect(page.getByRole("heading", { level: 1, name: groupName })).toBeVisible();
  await expect(page.getByText(group.even)).toBeVisible();
  await expect(page.getByRole("heading", { name: group.expensesEmptyTitle })).toBeVisible();
  await expect(page.getByRole("link", { name: group.addExpense })).toHaveAttribute("href", /\/expenses\/new$/);
  await expectNoAxeViolations(page);

  // It shows in the list with a settled balance.
  await page.goto("/app/groups");
  await expect(page.getByRole("link", { name: new RegExp(`${groupName}.*${groups.balance.even}`) })).toBeVisible();

  // Members: add a guest, create an invite.
  await page.goto(groupUrl);
  await page.getByRole("link", { name: group.manageMembers }).click();
  await expect(page.getByRole("heading", { level: 1, name: members.title })).toBeVisible();
  await page.getByRole("button", { name: members.addGuest }).click();
  await expect(page.getByText(members.guestNameInvalid)).toBeVisible();
  await page.getByLabel(members.guestNameLabel).fill("Carlo");
  await page.getByRole("button", { name: members.addGuest }).click();
  const list = page.getByRole("list", { name: members.listLabel });
  await expect(list.getByText("Carlo", { exact: true })).toBeVisible();
  await expect(list.getByText(members.guest, { exact: true })).toBeVisible();
  await expect(page.getByLabel(members.guestNameLabel)).toHaveValue("");

  await page.getByRole("button", { name: invite.create }).click();
  await expect(page.getByAltText(invite.qrAlt)).toBeVisible();
  const link = await page.getByLabel(invite.linkLabel).inputValue();
  expect(link).toMatch(/\/app\/join\/\w{32,}$/);
  await page.getByRole("button", { name: invite.copy }).click();
  await expect(page.getByText(invite.copied)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await expectNoAxeViolations(page);

  // B opens the link signed out, signs in, and is brought back to the join screen.
  const second = await browser.newContext({ baseURL });
  await prepare(second);
  try {
    const b = await second.newPage();
    await b.goto(link);
    await expect(b).toHaveURL(/\/sign-in\?next=%2Fapp%2Fjoin%2F/);
    await createUser(`${nameB}@example.com`);
    await signInHere(b, `${nameB}@example.com`);
    await expect(b.getByRole("heading", { name: joinPreview.title(groupName) })).toBeVisible();
    await b.getByRole("button", { name: join.submit }).click();
    await expect(b).toHaveURL(groupUrl);
    await expect(b.getByRole("heading", { level: 1, name: groupName })).toBeVisible();
  } finally {
    await second.close();
  }

  // A sees B in the members list.
  await page.reload();
  await expect(list.getByText(nameB, { exact: true })).toBeVisible();

  // The owner promotes B; the change survives a reload.
  const rowB = list.getByRole("listitem").filter({ hasText: nameB });
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await rowB.getByRole("combobox", { name: members.roleLabel(nameB) }).click();
  await page.getByRole("option", { name: members.roles.treasurer }).click();
  await saved;
  await expect(rowB.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(rowB.getByRole("combobox")).toHaveText(members.roles.treasurer);
});

async function signInAna(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel(signIn.emailLabel).fill("ana@example.test");
  await page.getByLabel(signIn.passwordLabel).fill("password123");
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
}

async function openDelete(page: Page, groupName: string) {
  await page.getByRole("link", { name: new RegExp(groupName) }).click();
  await page.getByRole("link", { name: group.manageMembers }).click();
  await expect(page.getByText(deleteGroup.body)).toBeVisible();
  await page.getByRole("button", { name: deleteGroup.title }).click();
  await expect(page.getByText(deleteGroup.confirm(groupName))).toBeVisible();
}

test("the owner deletes a settled group from Members", async ({ page }, info) => {
  const groupName = `Delete me ${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  await signInAna(page);
  await page.getByRole("link", { name: groups.newGroup }).click();
  await page.getByLabel(groups.form.nameLabel).fill(groupName);
  await page.getByRole("button", { name: groups.form.submit }).click();
  await expect(page).toHaveURL(/\/app\/groups\/[0-9a-f-]{36}$/);
  await page.goto("/app/groups");
  await openDelete(page, groupName);
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: deleteGroup.confirmAction }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(page.getByRole("link", { name: new RegExp(groupName) })).toHaveCount(0);
});

test("deleting a group that is not settled up shows why", async ({ page }) => {
  await signInAna(page);
  await openDelete(page, "Baguio trip");
  await page.getByRole("button", { name: deleteGroup.confirmAction }).click();
  await expect(page.getByRole("alert").filter({ hasText: deleteGroup.errors.balance_not_settled })).toBeVisible();
  await page.goto("/app/groups");
  await expect(page.getByRole("link", { name: /Baguio trip/ })).toBeVisible();
});

test("search appears from six groups, filters ignoring case and accents, Escape clears", async ({ page }, info) => {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const email = `e2e-search-${stamp}@example.com`;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  expect((await adminSignUp(sb, { email, password: "password123" })).error).toBeNull();
  const add = async (names: string[]) => {
    const { error } = await sb.from("groups").insert(names.map((name) => ({ name })));
    expect(error).toBeNull();
  };
  const field = page.getByRole("searchbox", { name: groupSearch.label });
  const items = page.getByRole("list", { name: groups.title }).getByRole("listitem");

  await add(["Café Club", "Baguio", "Tagaytay", "Boracay", "Siargao"]);
  await page.goto("/sign-in");
  await signInHere(page, email);
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(items).toHaveCount(5);
  await expect(field).toHaveCount(0);

  await add(["Zambales Org"]);
  await page.goto("/app/groups");
  await expect(items).toHaveCount(6);
  await expect(field).toBeVisible();

  await field.fill("CAFE");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("Café Club");
  await expect(page.getByRole("status").filter({ hasText: groupSearch.count(1) })).toHaveCount(1);

  await field.fill("xyz");
  await expect(page.getByText(groupSearch.none("xyz"))).toBeVisible();
  await expect(items).toHaveCount(0);

  await field.press("Escape");
  await expect(field).toHaveValue("");
  await expect(items).toHaveCount(6);

  await field.fill("baguio");
  await page.getByRole("button", { name: groupSearch.clear }).click();
  await expect(field).toHaveValue("");
  await expect(items).toHaveCount(6);
});

test("a new user sees the setup checklist, ticks payment details, hides it for good, and sees All settled", async ({ page }, info) => {
  const stamp = `${Date.now()}-${info.project.name}-${info.parallelIndex}`;
  const email = `e2e-setup-${stamp}@example.com`;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  expect((await adminSignUp(sb, { email, password: "password123" })).error).toBeNull();
  expect((await sb.from("groups").insert({ name: `Setup ${stamp}` })).error).toBeNull();
  const panel = page.getByRole("region", { name: setup.title });
  // Chromium cannot install, so the Home Screen item is hidden there: 3 items, or 4 where the browser can install.
  const progress = (n: number) => new RegExp(`${n} of [34] done`);

  await page.goto("/sign-in");
  await signInHere(page, email);
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(panel).toBeVisible();
  await expect(panel.getByText(progress(0))).toBeVisible();
  await expect(panel.getByRole("link", { name: setup.items.pay })).toHaveAttribute("href", "/app/profile");
  await expect(panel.getByRole("link", { name: setup.items.invite })).toHaveAttribute("href", /\/app\/groups\/[^/]+\/members$/);
  await expect(panel.getByRole("link", { name: setup.items.expense })).toHaveAttribute("href", /\/app\/groups\/[^/]+\/expenses\/new$/);
  // One group and nobody owes anything.
  await expect(page.getByText(setup.settled.title)).toBeVisible();

  await panel.getByRole("link", { name: setup.items.pay }).click();
  await page.getByLabel(profile.payment.gcashLabel).fill("917 123 4567");
  await page.getByRole("button", { name: profile.payment.save }).click();
  await expect(page.getByText(profile.payment.saved)).toBeVisible();
  await page.goto("/app/groups");
  await expect(panel.getByText(progress(1))).toBeVisible();
  await expect(panel.getByRole("link", { name: setup.items.pay })).toHaveCount(0);

  const hide = panel.getByRole("button", { name: setup.hide });
  if (!(await hide.isVisible())) await panel.getByRole("button", { name: setup.title }).click(); // mobile collapses once an item is done
  await hide.click();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await expect(panel).toHaveCount(0);
});

test("a user with balances sees the normal totals, not All settled", async ({ page }) => {
  await signInAna(page);
  await expect(page.getByText(groups.balance.owedTotal, { exact: true })).toBeVisible();
  await expect(page.getByText(setup.settled.title)).toHaveCount(0);
});
