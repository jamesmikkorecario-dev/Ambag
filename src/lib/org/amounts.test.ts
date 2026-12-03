import { describe, expect, it } from "vitest";
import { budgetMeter, parseOptionalPeso, pesoInput } from "./amounts";

describe("budgetMeter", () => {
  it("under budget: percentage rounds down, nothing over", () => {
    expect(budgetMeter(320000, 500000)).toEqual({ pct: 64, fill: 64, over: 0 });
    expect(budgetMeter(49999, 50000)).toEqual({ pct: 99, fill: 99, over: 0 });
  });
  it("over budget: bar stops at 100, the overspend is named in centavos", () => {
    expect(budgetMeter(540000, 500000)).toEqual({ pct: 108, fill: 100, over: 40000 });
  });
  it("exactly on budget is 100% and not over", () => {
    expect(budgetMeter(500000, 500000)).toEqual({ pct: 100, fill: 100, over: 0 });
  });
});

describe("parseOptionalPeso", () => {
  it("blank turns the setting off, a valid amount is centavos, junk is undefined", () => {
    expect(parseOptionalPeso("  ")).toBeNull();
    expect(parseOptionalPeso("₱1,000")).toBe(100000);
    expect(parseOptionalPeso("1000.5")).toBe(100050);
    expect(parseOptionalPeso("abc")).toBeUndefined();
    expect(parseOptionalPeso("0")).toBeUndefined();
  });
  it("pesoInput round-trips what the form shows", () => {
    expect(pesoInput(100050)).toBe("1000.50");
    expect(pesoInput(null)).toBe("");
  });
});
