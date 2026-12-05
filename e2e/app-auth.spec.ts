import { analyzeAxe } from "./axe";
import { expect, test } from "./fixtures";
import { appNav, groups, profile, signIn } from "../src/lib/app-content";
import { legal, signUpHref } from "../src/lib/content";

// Needs local Supabase (`npx supabase start`) with Mailpit on :54324, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const MAILPIT = "http://127.0.0.1:54324/api/v1";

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

test("landing's sign-up link opens sign-up mode, and the page links back to the landing page", async ({ page }) => {
  await page.goto(signUpHref);
  await expect(page.getByRole("heading", { level: 1, name: signIn.signupTitle })).toBeVisible();
  await page.getByRole("link", { name: legal.back }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("magic link sign-in, app shell, sign out", async ({ page }, info) => {
  const email = `e2e-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;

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
