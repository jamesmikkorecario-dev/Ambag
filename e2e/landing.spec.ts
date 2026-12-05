import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { cta, earlyAccess, faq, hero, orgs, pricing, proof, storyHeading, utang } from "../src/lib/content";

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

async function scrollThrough(page: Page) {
  const h = await page.evaluate(() => innerHeight);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += h) {
    await page.evaluate((top) => scrollTo(0, top), y);
    await page.waitForTimeout(100);
  }
  // Reveal fades must finish before axe measures contrast; ignore the mascots' infinite ambient loops.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity),
  );
}

test("renders hero, phone and every section heading", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: hero.title })).toBeVisible();
  await expect(page.locator("[data-story-canvas] [data-story-phone]")).toBeVisible();
  for (const title of [storyHeading.title, proof.title, orgs.title, utang.title, pricing.title, faq.title, earlyAccess.title]) {
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeAttached();
  }
});

test("header CTA jumps to early access below the sticky header", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("header").getByRole("link", { name: cta.label, exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", cta.href);
  await link.click();
  const heading = page.getByRole("heading", { level: 2, name: earlyAccess.title });
  await expect(heading).toBeInViewport();
  const headerH = await page.locator("header").evaluate((el) => el.getBoundingClientRect().height);
  await expect
    .poll(async () => (await heading.boundingBox())!.y, { message: "heading settles below header" })
    .toBeGreaterThanOrEqual(headerH - 1);
});

for (const theme of ["light", "dark"]) {
  test(`no axe violations in ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    // Last hero entrance group (the "Built in" row) must be fully faded in before axe measures contrast.
    await expect(page.getByText(hero.chipsLabel, { exact: true }).locator("xpath=..")).toHaveCSS("opacity", "1");
    let { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    test.setTimeout(60_000); // full-page scroll-through + two axe runs on a long page
    await scrollThrough(page);
    ({ violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze());
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

test("theme toggle flips html class and aria-pressed", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Toggle dark theme" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("reduced motion keeps the phone and shows all chapter content", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-story-canvas] [data-story-phone]")).toBeVisible();
  const chapters = page.locator("article[data-chapter]");
  await expect(chapters).toHaveCount(4);
  for (const el of await chapters.all()) {
    await el.scrollIntoViewIfNeeded();
    await expect(el.getByRole("heading", { level: 3 })).toBeVisible();
    await expect(el).toHaveCSS("opacity", "1");
  }
});
