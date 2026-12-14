import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { chapters, hero, nav, storyHeading } from "../src/lib/content";

const rail = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Story progress" });

// The sticky phone and its rail exist only on lg+; below that every chapter carries its own phone.
const lgOnly = ({ viewport }: { viewport: { width: number } | null }) => (viewport?.width ?? 0) < 1024;

test.describe("story rail (lg+)", () => {
test.skip(lgOnly, "rail is lg+ only");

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

test("See how it works lands on step 1 with the heading visible", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: hero.secondary.label }).click();
  await expect(rail(page).getByRole("link", { name: chapters[0].label })).toHaveAttribute("aria-current", "step");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.waitForTimeout(1200); // let the smooth scroll settle, then the step must still be 1
  await expect(rail(page).locator("a[aria-current=step]")).toHaveText(new RegExp(chapters[0].label));
  await expect(page.locator(`#${storyHeading.id}-heading`)).toBeInViewport();
});
});

test.describe("story on phones", () => {
  test.use({ viewport: { width: 440, height: 956 } });

  // Regression: a sticky phone + step numbers covered the steps and looked like a broken page.
  test("nothing is sticky; each step shows its heading, then its own phone, in order", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-story-canvas]")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Story progress" })).toHaveCount(0);
    const sticky = await page.evaluate(() =>
      [...document.querySelectorAll("[data-story], [data-story] *")].filter((el) => getComputedStyle(el).position === "sticky").length,
    );
    expect(sticky).toBe(0);
    let prevBottom = 0;
    for (const c of chapters) {
      const article = page.locator(`#chapter-${c.id}`);
      const h = await article.getByRole("heading", { level: 3, name: c.title }).evaluate((el) => el.getBoundingClientRect().top + scrollY);
      const phone = await article.locator("[data-step-phone]").evaluate((el) => el.getBoundingClientRect().top + scrollY);
      expect(h).toBeGreaterThan(prevBottom);
      expect(phone).toBeGreaterThan(h);
      prevBottom = phone;
    }
  });

  test("See how it works lands on the heading, not past it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: hero.secondary.label }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.waitForTimeout(1200);
    await expect(page.locator(`#${storyHeading.id}-heading`)).toBeInViewport();
  });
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
