import { readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseAmount, parseReceipt } from "./parse";

const load = (n: string) => parseReceipt(readFileSync(join(__dirname, "fixtures", `${n}.txt`), "utf8"));
const it_ = (label: string, amount: number, qty = 1) => ({ label, amount, qty });

describe("parseAmount", () => {
  it.each([
    ["120.00", 12000],
    ["1,240.50", 124050],
    ["₱1,240.5", 124050],
    ["PHP 99.99", 9999],
    ["P120.00", 12000],
    ["l,24O.5O", 124050],
    ["3S0.00", 35000],
    ["500", 50000],
  ])("%s → %d", (s, c) => expect(parseAmount(s)).toBe(c));

  it.each(["", "abc", "SO", "12.345", "99999999999999999999"])("rejects %j", (s) => expect(parseAmount(s)).toBeNull());
});

describe("parseReceipt fixtures", () => {
  it("restaurant: multi-line item, OCR zero, VAT-inclusive footer", () => {
    const r = load("restaurant");
    expect(r.merchant).toBe("MANG INASAL - ROBINSONS PLACE");
    expect(r.items).toEqual([it_("Chicken Inasal PM1", 25800, 2), it_("Halo-Halo", 7500), it_("Extra Rice", 6900, 3), it_("Sinigang na Baboy", 24500)]);
    expect([r.serviceCharge, r.tax, r.discount, r.total]).toEqual([null, null, null, 64700]);
    expect(r.warnings).toEqual([]);
  });

  it("fast food: qty lines, tax codes, ₱ prefix, inclusive VAT 12%", () => {
    const r = load("fastfood");
    expect(r.merchant).toBe("JOLLIBEE");
    expect(r.items).toEqual([it_("Chickenjoy Bucket 6pc", 52900), it_("Coke Regular", 11000, 2), it_("Peach Mango Pie", 9000, 2), it_("Yum Burger", 11500)]);
    expect([r.tax, r.total]).toEqual([null, 84400]);
    expect(r.warnings).toEqual([]);
  });

  it("grocery: unit prices, negative promo, VAT-exempt", () => {
    const r = load("grocery");
    expect(r.merchant).toBe("Puregold Price Club");
    expect(r.items).toEqual([it_("Lucky Me Pancit Canton", 17400, 12), it_("Alaska Milk 1L", 19750, 2), it_("Eggs Large 12s", 10800), it_("Bottled Water 500ml", 10800, 6)]);
    expect([r.discount, r.tax, r.total]).toEqual([2000, null, 56750]);
    expect(r.warnings).toEqual([]);
  });

  it("samgyup: service charge, x-qty, l→1", () => {
    const r = load("samgyup");
    expect(r.merchant).toBe("SAMGYUP HOUSE");
    expect(r.items).toEqual([it_("Unli Pork Set", 239400, 6), it_("Cheese Dip", 12000), it_("Soju Original", 53700, 3), it_("Iced Tea Pitcher", 22200)]);
    expect([r.serviceCharge, r.tax, r.total]).toEqual([32730, null, 360030]);
    expect(r.warnings).toEqual([]);
  });

  it("added VAT counts as tax", () => {
    const r = load("addedvat");
    expect(r.merchant).toBe("LA CREPERIE");
    expect(r.items).toEqual([it_("Crepe Nutella", 25000), it_("Crepe Ham & Cheese", 58000, 2), it_("Iced Americano", 15000)]);
    expect([r.serviceCharge, r.tax, r.total]).toEqual([9800, 12936, 120736]);
    expect(r.warnings).toEqual([]);
  });

  it("senior discount in parentheses, P prefix, S→5", () => {
    const r = load("discount");
    expect(r.items).toEqual([it_("Beef Bulgogi", 42000), it_("Kimchi Jjigae", 35000)]);
    expect([r.discount, r.total]).toEqual([9400, 67600]);
    expect(r.warnings).toEqual([]);
  });

  it("warns when items don't add up", () => {
    const r = load("mismatch");
    expect(r.items).toHaveLength(2);
    expect(r.warnings).toEqual(["Items add up to ₱270.00 but the total says ₱400.00."]);
  });

  it("unparseable text → no items and warnings, no throw", () => {
    const r = load("garbage");
    expect(r.items).toEqual([]);
    expect(r.total).toBeNull();
    expect(r.warnings.length).toBeGreaterThan(0);
  });
});

describe("parseReceipt properties", () => {
  it("never throws; amounts are non-negative integers", () => {
    const ok = (n: number | null) => n === null || (Number.isInteger(n) && n >= 0);
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.stringMatching(/^[ \nA-Za-z0-9.,₱@x%()-]{0,200}$/)), (s) => {
        const r = parseReceipt(s);
        expect(r.items.every((i) => ok(i.amount) && Number.isInteger(i.qty) && i.qty > 0)).toBe(true);
        expect([r.serviceCharge, r.tax, r.discount, r.total].every(ok)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});
