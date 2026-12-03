import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

/** Axe for app pages. Next streams `<title>` for dynamic pages, so wait for it or `document-title` flakes under load. */
export async function analyzeAxe(page: Page) {
  await expect(page).toHaveTitle(/\S/);
  return new AxeBuilder({ page }).withTags(WCAG).analyze();
}
