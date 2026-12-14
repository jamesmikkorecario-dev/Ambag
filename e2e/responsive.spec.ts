import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { cta, hero, signInLink } from "../src/lib/content";

const sizes = [
  [320, 640], [360, 740], [375, 812], [414, 896], [768, 1024], [1024, 768],
  [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390],
] as const;
const sections = ["how-it-works", "for-orgs", "utang-tracker", "start-splitting"];

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const [w, h] of sizes) {
  const touch = w < 768 || h < 500;
  test(`layout at ${w}x${h}`, async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop");
    // Long full-page screenshots of an animated page on software WebGL: give each viewport room.
    test.setTimeout(90_000);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w === 844, isMobile: w === 844 });
    const page = await ctx.newPage();
    try {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: hero.title })).toBeVisible();
      expect(await overflow(page)).toBeLessThanOrEqual(0);

      const cta_ = page.locator("header").getByRole("link", { name: cta.label, exact: true });
      await expect(cta_).toBeVisible();
      const min = touch ? 44 : 24;
      const targets = [cta_, page.locator("header").getByRole("button", { name: "Toggle dark theme" })];
      const signIn = page.locator("header").getByRole("link", { name: signInLink.label, exact: true });
      if (await signIn.isVisible()) targets.push(signIn);
      const menu = page.locator("header").getByRole("button", { name: /menu/i });
      if (await menu.count()) targets.push(menu);
      for (const t of targets) {
        const box = (await t.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(min - 0.5);
        expect(box.height).toBeGreaterThanOrEqual(min - 0.5);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(w + 1);
      }

      // Sticky canvas on lg+; below lg every chapter carries its own phone instead.
      const phones = page.locator(w >= 1024 ? "[data-story-canvas]" : "[data-step-phone]:visible");
      for (const p of await phones.all()) {
        const cb = (await p.boundingBox())!;
        expect(cb.width).toBeGreaterThan(0);
        expect(cb.height).toBeGreaterThan(0);
        expect(cb.x).toBeGreaterThanOrEqual(-1);
        expect(cb.x + cb.width).toBeLessThanOrEqual(w + 1);
      }

      for (const id of sections) {
        await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView());
        expect(await overflow(page), `overflow at #${id}`).toBeLessThanOrEqual(0);
      }
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      expect(await overflow(page), "overflow at bottom").toBeLessThanOrEqual(0);

      const wide = await page.evaluate(() =>
        [...document.querySelectorAll("main *")]
          .filter((el) => !el.closest("[data-story-canvas], [data-step-phone], [aria-hidden=true]"))
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`),
      );
      expect(wide).toEqual([]);

      const vh = await page.evaluate(() => innerHeight);
      for (let y = 0; y < (await page.evaluate(() => document.documentElement.scrollHeight)); y += vh) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await page.waitForTimeout(100);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(500);
      const path = `test-results/screens/${w}x${h}.png`;
      await page.screenshot({ path, fullPage: true });
      await testInfo.attach(`${w}x${h}`, { path, contentType: "image/png" });
    } finally {
      await ctx.close();
    }
  });
}
