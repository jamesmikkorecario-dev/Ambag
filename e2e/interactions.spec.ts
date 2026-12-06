import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { faq, orgs, pricing, utang } from "../src/lib/content";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("orgs dialog", () => {
  for (const f of orgs.features) {
    test(`${f.title}: opens, Escape closes, focus and scroll restored`, async ({ page }) => {
      const section = page.locator("#for-orgs");
      const card = section.getByRole("button", { name: new RegExp(`^${f.title}`) });
      await card.scrollIntoViewIfNeeded();
      await card.click();
      const dialog = page.getByRole("dialog", { name: f.title });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      // Measure while open: Playwright's click may scroll the (still revealing) card into view first.
      const before = await page.evaluate(() => scrollY);
      await dialog.getByText(f.detail).click();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(card).toBeFocused();
      expect(await page.evaluate(() => scrollY)).toBe(before);
    });
  }

  test("Close button closes it", async ({ page }) => {
    const f = orgs.features[0];
    const card = page.locator("#for-orgs").getByRole("button", { name: new RegExp(`^${f.title}`) });
    await card.scrollIntoViewIfNeeded();
    await card.click();
    const dialog = page.getByRole("dialog", { name: f.title });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();
  });
});

test.describe("utang tracker", () => {
  const section = (page: import("@playwright/test").Page) => page.locator("#utang-tracker");
  const tabs = (page: import("@playwright/test").Page) => section(page).getByRole("tablist", { name: "Utang filter" });

  test("tabs switch by click and ArrowRight; You owe shows empty state", async ({ page }) => {
    const first = tabs(page).getByRole("tab", { name: utang.tabs[0] });
    await first.scrollIntoViewIfNeeded();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await first.focus();
    await page.keyboard.press("ArrowRight");
    const second = tabs(page).getByRole("tab", { name: utang.tabs[1] });
    await expect(second).toHaveAttribute("aria-selected", "true");
    await expect(section(page).getByRole("tabpanel")).toContainText(utang.empty.youOwe.title);
    await expect(section(page).getByRole("tabpanel")).toContainText(utang.empty.youOwe.body);
    await first.click();
    await expect(section(page).getByRole("tabpanel")).toContainText("Migs");
  });

  test("tabs stay on one line at 320px", async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, baseURL });
    const p = await ctx.newPage();
    await p.goto("/");
    const list = tabs(p);
    await list.scrollIntoViewIfNeeded();
    for (const name of utang.tabs) {
      const tab = list.getByRole("tab", { name });
      await tab.click();
      await expect.poll(async () => (await tab.boundingBox())?.height ?? 999).toBeLessThan(56);
    }
    await ctx.close();
  });

  test("reminder flow for Migs; Paolo starts reminded", async ({ page }) => {
    const s = section(page);
    const paolo = s.getByRole("button", { name: utang.sentLabel("Paolo") });
    await paolo.scrollIntoViewIfNeeded();
    await expect(paolo).toHaveAttribute("aria-disabled", "true");
    const paoloNote = await paolo.getAttribute("aria-describedby");
    await expect(s.locator(`#${paoloNote}`)).toHaveText(utang.remindedNote("Paolo"));
    await expect(s.getByText(utang.remindedNote("Paolo"))).toBeAttached();

    const migs = s.getByRole("button", { name: utang.remindLabel("Migs") });
    await expect(migs).not.toHaveAttribute("aria-disabled", "true");
    await migs.click();
    const sent = s.getByRole("button", { name: utang.sentLabel("Migs") });
    await expect(sent).toHaveAttribute("aria-disabled", "true");
    await expect(s.getByRole("status").filter({ hasText: utang.sentStatus("Migs") })).toBeAttached();
    await expect(s.getByText(utang.remindedNote("Migs"))).toBeAttached();
    const migsNote = await sent.getAttribute("aria-describedby");
    await expect(s.locator(`#${migsNote}`)).toHaveText(utang.remindedNote("Migs"));
  });

  test("forgive flow: cancel keeps the row, confirm removes it", async ({ page }) => {
    const s = section(page);
    await expect(s.getByRole("heading", { name: utang.forgiveHeading })).toBeAttached();
    await s.getByRole("combobox", { name: utang.forgiveSelectLabel }).click();
    await page.getByRole("option", { name: /Kat/ }).click();
    const forgive = s.getByRole("button", { name: utang.forgive.label("Kat") });
    await forgive.scrollIntoViewIfNeeded();
    await forgive.click();
    const amount = "₱450";
    await expect(s.getByText(utang.forgive.warning("Kat", amount))).toBeVisible();
    await s.getByRole("button", { name: utang.forgive.cancel }).click();
    await expect(s.getByText(utang.forgive.warning("Kat", amount))).toBeHidden();
    await expect(forgive).toBeFocused();

    await forgive.click();
    await s.getByRole("button", { name: utang.forgive.confirm(amount) }).click();
    await expect(s.getByRole("status").filter({ hasText: utang.forgive.done("Kat") })).toBeAttached();
    await expect(s.getByRole("button", { name: utang.remindLabel("Kat") })).toHaveCount(0);
  });
});

test.describe("faq", () => {
  const [first, second] = faq.items;
  const header = (page: Page, q: string) => page.locator("#faq").getByRole("button", { name: q });

  test("first item open by default; clicking another swaps", async ({ page }) => {
    const h1 = header(page, first.q);
    const h2 = header(page, second.q);
    await h1.scrollIntoViewIfNeeded();
    await expect(h1).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#faq").getByText(first.a)).toBeVisible();
    await h2.click();
    await expect(h2).toHaveAttribute("aria-expanded", "true");
    await expect(h1).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#faq").getByText(second.a)).toBeVisible();
    await expect(page.locator("#faq").getByText(first.a)).toBeHidden();
  });

  test("ArrowDown moves focus to the next question", async ({ page }) => {
    const h1 = header(page, first.q);
    await h1.scrollIntoViewIfNeeded();
    await h1.focus();
    await page.keyboard.press("ArrowDown");
    await expect(header(page, second.q)).toBeFocused();
  });
});

test.describe("pricing", () => {
  test("free barkada plan and an org plan free in beta; both open the app", async ({ page }) => {
    const cards = page.locator("#pricing article");
    await expect(cards).toHaveCount(pricing.plans.length);
    for (const [i, plan] of pricing.plans.entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole("heading", { level: 3, name: plan.name })).toBeAttached();
      await expect(card.getByText(plan.price, { exact: true })).toBeVisible();
      await expect(card.getByRole("listitem")).toHaveCount(plan.features.length);
      await expect(card.getByRole("link", { name: plan.cta.label })).toHaveAttribute("href", plan.cta.href);
    }
    await expect(cards.nth(1).getByText(pricing.plans[1].laterLabel)).toBeAttached();
  });
});
