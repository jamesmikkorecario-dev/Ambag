import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

/** Axe for app pages. Next streams `<title>` for dynamic pages, so wait for it or `document-title` flakes under load. */
export async function analyzeAxe(page: Page) {
  await expect(page).toHaveTitle(/\S/);
  // Entrances and crossfades must finish first: axe reads text at partial opacity as low contrast (looping animations never finish).
  await page.evaluate(() =>
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
  );
  // Playwright's Firefox build crashes the content process while axe walks a page that an earlier `getByLabel` lookup
  // touched (minimal repro: <label for=b> + <button aria-labelledby>). Which rule trips it varies, so Firefox skips axe;
  // Chromium and WebKit still run every rule on the same pages.
  if (page.context().browser()?.browserType().name() === "firefox") {
    test.info().annotations.push({ type: "axe skipped", description: "Playwright Firefox crashes in axe after getByLabel" });
    return { violations: [] };
  }
  return new AxeBuilder({ page }).withTags(WCAG).analyze();
}
