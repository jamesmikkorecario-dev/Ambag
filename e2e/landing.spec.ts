import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { cta, faq, hero, orgs, pricing, signInLink, signUpHref, start, storyHeading, utang } from "../src/lib/content";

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
  await expect(page.locator("[data-story-phone]:visible, [data-step-phone]:visible").first()).toBeVisible();
  for (const title of [storyHeading.title, orgs.title, utang.title, pricing.title, faq.title, start.title]) {
    await expect(page.getByRole("heading", { level: 2, name: title })).toBeAttached();
  }
});

test("header links into the app: Open Ambag and Sign in", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("header");
  await expect(header.getByRole("link", { name: cta.label, exact: true })).toHaveAttribute("href", "/app");
  // Below sm "Sign in" lives in the menu.
  if (!(await header.getByRole("link", { name: signInLink.label, exact: true }).isVisible())) await header.getByRole("button", { name: "Open menu" }).click();
  await expect(header.getByRole("link", { name: signInLink.label, exact: true })).toHaveAttribute("href", "/sign-in");
});

test("hero, pricing and the final section lead into the app", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main").getByRole("link", { name: hero.primary.label, exact: true }).first()).toHaveAttribute("href", "/app");
  for (const plan of pricing.plans) await expect(page.locator("#pricing").getByRole("link", { name: plan.cta.label })).toHaveAttribute("href", "/app");
  const s = page.locator(`#${start.id}`);
  await expect(s.getByRole("link", { name: start.primary.label })).toHaveAttribute("href", signUpHref);
  await expect(s.getByRole("link", { name: start.secondary.label })).toHaveAttribute("href", "/sign-in");
});

test("copy is honest: no mockup, waitlist, invented numbers or removed features", async ({ page }) => {
  await page.goto("/");
  const text = await page.locator("body").innerText();
  // "forgive" is allowed again: Forgive an utang is a real app feature now.
  expect(text).not.toMatch(/mockup|waitlist|early access|prefilled|₱149|most popular|forever/i);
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
  await expect(page.locator("[data-story-phone]:visible, [data-step-phone]:visible").first()).toBeVisible();
  const chapters = page.locator("article[data-chapter]");
  await expect(chapters).toHaveCount(4);
  for (const el of await chapters.all()) {
    await el.scrollIntoViewIfNeeded();
    await expect(el.getByRole("heading", { level: 3 })).toBeVisible();
    await expect(el).toHaveCSS("opacity", "1");
  }
});
