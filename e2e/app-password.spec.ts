import { expect, test } from "@playwright/test";
import { appNav, groups, profile, signIn } from "../src/lib/app-content";
import { analyzeAxe } from "./axe";

// Needs local Supabase (`npx supabase start`). Password sign-in works without any email service.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

test("create an account with a password, sign out, wrong then right password", async ({ page }, info) => {
  const email = `e2e-pw-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  const password = "kape-at-pandesal-42";

  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fapp$/);
  expect((await analyzeAxe(page)).violations).toEqual([]);

  await page.getByRole("button", { name: signIn.toSignUp }).click();
  await expect(page.getByRole("heading", { level: 1, name: signIn.signupTitle })).toBeVisible();
  await page.getByRole("button", { name: signIn.signUpSubmit }).click();
  await expect(page.getByLabel(signIn.nameLabel)).toBeFocused();
  await expect(page.getByText(signIn.passwordInvalid)).toBeVisible();

  await page.getByLabel(signIn.nameLabel).fill("Pia");
  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByLabel(signIn.passwordLabel).fill(password);
  await page.getByRole("button", { name: signIn.signUpSubmit }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(page.getByRole("heading", { level: 1, name: groups.title })).toBeVisible();

  await page.getByRole("link", { name: appNav.profile }).click();
  await expect(page.getByLabel(profile.nameLabel)).toHaveValue("Pia");
  await page.getByRole("button", { name: profile.signOut }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByLabel(signIn.passwordLabel).fill("wrong-password-1");
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page.getByText(signIn.wrongPassword)).toBeVisible();

  await page.getByLabel(signIn.passwordLabel).fill(password);
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
});

test("signing up with an email that already has an account says so", async ({ page }, info) => {
  const email = `e2e-dup-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  const signUp = async () => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: signIn.toSignUp }).click();
    await page.getByLabel(signIn.nameLabel).fill("Dup");
    await page.getByLabel(signIn.emailLabel).fill(email);
    await page.getByLabel(signIn.passwordLabel).fill("kape-at-pandesal-42");
    await page.getByRole("button", { name: signIn.signUpSubmit }).click();
  };
  await signUp();
  await expect(page).toHaveURL(/\/app\/groups$/);
  await page.context().clearCookies();
  await signUp();
  await expect(page.getByText(signIn.emailTaken)).toBeVisible();
});
