import { createClient } from "@supabase/supabase-js";
import { adminSignUp } from "./admin";
import { analyzeAxe } from "./axe";
import { expect, test } from "./fixtures";
import { appNav, groups, profile, signIn } from "../src/lib/app-content";
import { legal } from "../src/lib/content";

// Needs local Supabase (`npx supabase start`) with Mailpit on :54324, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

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

test("old sign-up links open the sign-in page, which links back to the landing page", async ({ page }) => {
  await page.goto("/sign-in?mode=signup");
  await expect(page.getByRole("heading", { level: 1, name: signIn.title })).toBeVisible();
  await page.getByRole("link", { name: legal.back }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("an email link for an address with no account is refused: new accounts use Google", async ({ page }, info) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: signIn.useLink }).click();
  await page.getByLabel(signIn.emailLabel).fill(`e2e-new-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`);
  await page.getByRole("button", { name: signIn.submit }).click();
  await expect(page.getByText("New accounts use Continue with Google.")).toBeVisible();
});

test("magic link sign-in, app shell, sign out", async ({ page }, info) => {
  const email = `e2e-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  await adminSignUp(createClient(SUPABASE_URL, SUPABASE_KEY), { email, password: "password123" });

  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fapp$/);

  await page.getByRole("button", { name: signIn.useLink }).click();
  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByRole("button", { name: signIn.submit }).click();
  // The auth server sends the email (SMTP to Mailpit) before answering; under a full parallel run that can exceed 10 s.
  await expect(page.getByRole("heading", { name: signIn.sentTitle })).toBeVisible({ timeout: 30_000 });

  await page.goto(await latestLink(email));
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(page.getByRole("heading", { level: 1, name: groups.title })).toBeVisible();
  await expect(page.getByRole("link", { name: appNav.groups })).toHaveAttribute("aria-current", "page");

  const results = await analyzeAxe(page);
  expect(results.violations).toEqual([]);

  await page.getByRole("link", { name: appNav.profile }).click();
  for (const l of profile.aboutLinks) await expect(page.getByRole("navigation", { name: profile.aboutLabel }).getByRole("link", { name: l.label })).toHaveAttribute("href", l.href);
  await page.getByRole("button", { name: profile.signOut }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});
