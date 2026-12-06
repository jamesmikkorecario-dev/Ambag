import type { Page } from "@playwright/test";
import { expect, prepare, test } from "./fixtures";
import { groups, install, profile, signIn } from "../src/lib/app-content";

test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

// Chromium fires this on its own once installability checks pass; here it is simulated after hydration.
const fire = (page: Page) =>
  page.evaluate(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };
    e.prompt = async () => void ((window as unknown as { __prompted: boolean }).__prompted = true);
    e.userChoice = Promise.resolve({ outcome: "dismissed" });
    window.dispatchEvent(e);
  });

async function signInAna(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel(signIn.emailLabel).fill("ana@example.test");
  await page.getByLabel(signIn.passwordLabel).fill("password123");
  await page.getByRole("button", { name: signIn.signInSubmit }).click();
  await expect(page).toHaveURL(/\/app\/groups$/);
}

test("iPhone Safari sees the Home Screen steps on Profile", async ({ browser }) => {
  const context = await browser.newContext({ userAgent: IPHONE_UA, hasTouch: true });
  await prepare(context);
  const page = await context.newPage();
  await signInAna(page);
  await page.goto("/app/profile");
  await expect(page.getByRole("heading", { name: install.iosTitle })).toBeVisible();
  for (const step of install.iosSteps) await expect(page.getByText(step)).toBeVisible();
  await context.close();
});

test("install prompt button calls prompt(), and the Groups banner stays dismissed", async ({ browser }) => {
  const context = await browser.newContext();
  await prepare(context);
  const page = await context.newPage();
  await signInAna(page);

  await page.goto("/app/profile");
  await fire(page);
  await page.getByRole("button", { name: install.action }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __prompted?: boolean }).__prompted)).toBe(true);

  const showBanner = () => expect(async () => {
    await fire(page); // the app's listener may attach a moment after hydration, so retry
    await expect(page.getByRole("region", { name: install.title })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.goto("/app/groups");
  const banner = page.getByRole("region", { name: install.title });
  await showBanner();
  await banner.getByRole("button", { name: install.dismiss }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: groups.title })).toBeVisible();
  await fire(page);
  await expect(banner).toBeHidden();
  await page.goto("/app/profile");
  await fire(page);
  await expect(page.getByRole("heading", { name: profile.title })).toBeVisible();
  await expect(page.getByRole("button", { name: install.action })).toBeVisible();
  await context.close();
});
