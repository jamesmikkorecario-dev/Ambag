import { createClient } from "@supabase/supabase-js";
import { adminSignUp } from "./admin";
import { expect, test } from "./fixtures";
import { appNav, groups, profile, signIn } from "../src/lib/app-content";
import { analyzeAxe } from "./axe";

// Needs local Supabase (`npx supabase start`). Password sign-in works without any email service.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

test("an existing password account signs in: validation, wrong then right password, sign out", async ({ page }, info) => {
  const email = `e2e-pw-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  const password = "kape-at-pandesal-42";
  await adminSignUp(createClient(SUPABASE_URL, SUPABASE_KEY), { email, password, options: { data: { full_name: "Pia" } } });

  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fapp$/);
  expect((await analyzeAxe(page)).violations).toEqual([]);
  await expect(page.getByRole("button", { name: /create/i })).toHaveCount(0);

  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page.getByLabel(signIn.emailLabel)).toBeFocused();
  await expect(page.getByText(signIn.emailInvalid)).toBeVisible();

  await page.getByLabel(signIn.emailLabel).fill(email);
  await page.getByLabel(signIn.passwordLabel).fill("wrong-password-1");
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page.getByText(signIn.wrongPassword)).toBeVisible();

  await page.getByLabel(signIn.passwordLabel).fill(password);
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
  await expect(page.getByRole("heading", { level: 1, name: groups.title })).toBeVisible();

  await page.getByRole("link", { name: appNav.profile }).click();
  await expect(page.getByLabel(profile.nameLabel)).toHaveValue("Pia");
  await page.getByRole("button", { name: profile.signOut }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("password sign-up is refused by the server, even straight from the API", async ({}, info) => {
  const email = `e2e-nosignup-${Date.now()}-${info.project.name}-${info.parallelIndex}@example.com`;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  const { data, error } = await sb.auth.signUp({ email, password: "kape-at-pandesal-42" });
  expect(error?.message).toBe("New accounts use Continue with Google.");
  expect(data.user).toBeNull();
  expect((await sb.auth.signInWithPassword({ email, password: "kape-at-pandesal-42" })).error?.code).toBe("invalid_credentials");
});
