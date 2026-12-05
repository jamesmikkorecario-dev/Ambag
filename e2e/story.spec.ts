import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { chapters, hero, nav, storyHeading } from "../src/lib/content";

const rail = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Story progress" });

test("no rail link is current at the top", async ({ page }) => {
  await page.goto("/");
  await expect(rail(page).getByRole("link")).toHaveCount(chapters.length);
  await expect(rail(page).locator("a[aria-current]")).toHaveCount(0);
  await page.waitForTimeout(300);
  const fill = page.locator('nav[aria-label="Story progress"] [aria-hidden] > div').first();
  const width = await fill.evaluate((el) => el.getBoundingClientRect().width);
  expect(width).toBeLessThanOrEqual(1);
});

for (const c of chapters) {
  test(`scrolling to ${c.id} activates its rail link`, async ({ page }) => {
    await page.goto("/");
    await page.locator(`#chapter-${c.id}`).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect.poll(() => rail(page).getByRole("link", { name: c.label }).getAttribute("aria-current")).toBe("step");
    await expect(rail(page).locator("a[aria-current=step]")).toHaveCount(1);
  });

  test(`rail link for ${c.id} scrolls to the chapter`, async ({ page }) => {
    await page.goto("/");
    const link = rail(page).getByRole("link", { name: c.label });
    await expect(link).toHaveAttribute("href", `#chapter-${c.id}`);
    await link.click();
    await expect(page.locator(`#chapter-${c.id}`)).toBeInViewport();
    await expect(link).toHaveAttribute("aria-current", "step");
  });
}

// Regression: below lg the sticky phone covered the heading, so the jump overshot to step 2.
test("See how it works lands on step 1 with the heading visible", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: hero.secondary.label }).click();
  await expect(rail(page).getByRole("link", { name: chapters[0].label })).toHaveAttribute("aria-current", "step");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.waitForTimeout(1200); // let the smooth scroll settle, then the step must still be 1
  await expect(rail(page).locator("a[aria-current=step]")).toHaveText(new RegExp(chapters[0].label));
  const canvasBottom = await page.locator("[data-story-canvas]").evaluate((el) => el.getBoundingClientRect().bottom);
  const headingTop = await page.locator(`#${storyHeading.id}-heading`).evaluate((el) => el.getBoundingClientRect().top);
  // Below lg the canvas sits on top of the text column; on lg it is beside it.
  if ((page.viewportSize()?.width ?? 0) < 1024) expect(headingTop).toBeGreaterThanOrEqual(canvasBottom);
});

test.describe("header nav active state", () => {
  test.skip(({ isMobile }) => isMobile, "desktop project only");
  const link = (page: Page, label: string) =>
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label, exact: true });

  test("clicked item stays current and follows scroll", async ({ page }) => {
    await page.goto("/");
    await link(page, nav[0].label).click();
    await expect(link(page, nav[0].label)).toHaveAttribute("aria-current", "location", { timeout: 1000 });
    // Let the click's smooth (Lenis) scroll start and finish so it doesn't override the programmatic scrolls below (it starts a frame or two late).
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect
      .poll(async () => {
        const a = await page.evaluate(() => scrollY);
        await page.waitForTimeout(150);
        return a === (await page.evaluate(() => scrollY));
      })
      .toBe(true);
    await page.locator("#chapter-scan").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(link(page, nav[0].label)).toHaveAttribute("aria-current", "location");
    await page.locator("#for-orgs").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await expect(link(page, nav[1].label)).toHaveAttribute("aria-current", "location");
    await expect(link(page, nav[0].label)).not.toHaveAttribute("aria-current", "location");
  });
});

test.describe("mobile menu", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile project only");

  test("toggles, closes on Escape and restores focus", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open menu" });
    await open.click();
    const close = page.getByRole("button", { name: "Close menu" });
    await expect(close).toHaveAttribute("aria-expanded", "true");
    const main = page.getByRole("navigation", { name: "Main" });
    for (const n of nav) await expect(main.getByRole("link", { name: n.label })).toBeVisible();
    await page.keyboard.press("Escape");
    const reopened = page.getByRole("button", { name: "Open menu" });
    await expect(reopened).toHaveAttribute("aria-expanded", "false");
    await expect(reopened).toBeFocused();
    for (const n of nav) await expect(main.getByRole("link", { name: n.label })).toBeHidden();
  });

  test("link click closes the menu and navigates", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: nav[1].label }).click();
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/#for-orgs$/);
  });
});
