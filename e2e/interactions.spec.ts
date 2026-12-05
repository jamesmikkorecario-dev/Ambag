import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { earlyAccess, faq, formatPeso, orgs, pricing, utang } from "../src/lib/content";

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
    await tabs(page).getByRole("tab", { name: utang.tabs[2] }).click();
    await expect(section(page).getByRole("tabpanel")).toContainText("Rica");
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

  test("forgive flow", async ({ page }) => {
    const s = section(page);
    await expect(s.getByRole("heading", { name: utang.forgiveHeading })).toBeAttached();
    const select = s.getByRole("combobox", { name: utang.forgiveSelectLabel });
    await select.scrollIntoViewIfNeeded();
    await select.click();
    await page.getByRole("option", { name: /^Kat/ }).click();
    const kat = utang.owedToYou[1];
    const amount = formatPeso(kat.amount);
    const forgive = s.getByRole("button", { name: utang.forgive.label("Kat") });
    await expect(forgive).toBeVisible();
    await forgive.click();
    await expect(s.getByText(utang.forgive.warning("Kat", amount))).toBeVisible();
    await s.getByRole("button", { name: utang.forgive.cancel }).click();
    await expect(s.getByText(utang.forgive.warning("Kat", amount))).toBeHidden();
    await expect(forgive).toBeFocused();

    await forgive.click();
    await s.getByRole("button", { name: utang.forgive.confirm(amount) }).click();
    await expect(s.getByRole("status").filter({ hasText: utang.forgive.done("Kat") })).toBeAttached();
    await expect(select).toBeFocused();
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
  test("two tiers link to early access; featured tier is badged", async ({ page }) => {
    const cards = page.locator("#pricing article");
    await expect(cards).toHaveCount(pricing.tiers.length);
    for (const [i, t] of pricing.tiers.entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole("heading", { level: 3, name: t.name })).toBeAttached();
      await expect(card.getByRole("link", { name: t.cta.label })).toHaveAttribute("href", "#early-access");
    }
    await expect(cards.nth(1).getByText(pricing.tiers[1].badge)).toBeAttached();
  });
});

test.describe("early access form", () => {
  const f = earlyAccess.fields;
  const form = (page: import("@playwright/test").Page) => page.locator("#early-access");

  test("step 1 validation", async ({ page }) => {
    const s = form(page);
    const name = s.getByLabel(f.name.label);
    await name.scrollIntoViewIfNeeded();
    await s.getByRole("button", { name: earlyAccess.continue }).click();
    await expect(s.getByText(f.name.error)).toBeVisible();
    await expect(s.getByText(f.mobile.error)).toBeVisible();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toBeFocused();

    await name.fill("Ana");
    await s.getByRole("textbox", { name: f.mobile.label }).fill("0917 123");
    await s.getByRole("button", { name: earlyAccess.continue }).click();
    await expect(s.getByText(f.mobile.error)).toBeVisible();
    await expect(s.getByText(f.name.error)).toHaveCount(0);
    await expect(s.getByRole("textbox", { name: f.mobile.label })).toBeFocused();
  });

  test("country picker is PH-locked", async ({ page }) => {
    const s = form(page);
    const country = s.getByRole("combobox", { name: f.mobile.countryLabel });
    await country.scrollIntoViewIfNeeded();
    await expect(country).toContainText("+63");
    await country.click();
    await expect(s.getByRole("option", { name: /Singapore/ })).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await expect(country).toHaveAttribute("aria-expanded", "false");
  });

  test("full flow with +63 number, Back keeps values, size validation, success", async ({ page }) => {
    const s = form(page);
    await s.getByLabel(f.name.label).scrollIntoViewIfNeeded();
    await expect(s.getByText("Step 1 of 2")).toBeVisible();
    const bar1 = s.getByRole("progressbar");
    await expect(bar1).toHaveAttribute("aria-valuemin", "0");
    await expect(bar1).toHaveAttribute("aria-valuetext", "Step 1 of 2");
    await s.getByLabel(f.name.label).fill("Ana");
    await expect(s.getByRole("combobox", { name: f.mobile.countryLabel })).toContainText("+63");
    await s.getByRole("textbox", { name: f.mobile.label }).fill("+63 917 123 4567");
    await s.getByRole("button", { name: earlyAccess.continue }).click();

    await expect(s.getByText("Step 2 of 2")).toBeVisible();
    const bar = s.getByRole("progressbar");
    await expect(bar).toHaveAttribute("aria-valuenow", "2");
    await expect(bar).toHaveAttribute("aria-valuemax", "2");

    await s.getByRole("button", { name: earlyAccess.back }).click();
    await expect(s.getByLabel(f.name.label)).toHaveValue("Ana");
    await s.getByRole("button", { name: earlyAccess.continue }).click();

    const size = s.getByLabel(f.groupSize.label);
    await size.fill("1");
    await s.getByRole("button", { name: earlyAccess.submit }).click();
    await expect(s.getByText(f.groupSize.error)).toBeVisible();
    await expect(size).toBeFocused();

    await s.getByRole("radio", { name: f.groupType.options[1] }).check({ force: true });
    await size.fill("12");
    await s.getByRole("radio", { name: f.wallet.options[0] }).check({ force: true });
    await s.getByRole("button", { name: earlyAccess.submit }).click();
    const title = s.getByRole("heading", { name: earlyAccess.success.title });
    await expect(title).toBeVisible();
    await expect(title).toBeFocused();
    await expect(s.getByRole("status")).toContainText(earlyAccess.success.body("Ana"));
    await s.getByRole("button", { name: earlyAccess.success.again }).click();
    await expect(s.getByLabel(f.name.label)).toBeFocused();
    await expect(s.getByLabel(f.name.label)).toHaveValue("");
  });
});
