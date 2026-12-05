import { describe, expect, it } from "vitest";
import { parsePeso } from "@/lib/money/format";
import { sanitizeDigits, sanitizeMoney, sanitizePhone } from "./input-filter";

describe("sanitizeMoney", () => {
  it.each([
    ["", ""],
    ["abc", ""],
    ["12abc3", "123"],
    ["1,240.50", "1,240.50"],
    ["₱1,240.50", "1,240.50"],
    ["1.2.3", "1.23"],
    ["1.234", "1.23"],
    ["12.", "12."],
    [".5", ".5"],
    ["007", "7"],
    ["0", "0"],
    ["0.5", "0.5"],
    ["00.5", "0.5"],
    ["-5", "5"],
    ["1e3", "13"],
    ["10000000", "10000000"],
    ["10000001", "10000000"],
    ["99999999.99", "10000000"],
    ["10,000,000.00", "10,000,000.00"],
  ])("%j → %j", (input, out) => expect(sanitizeMoney(input)).toBe(out));

  it("only ever returns text parsePeso accepts (or a partial one)", () => {
    for (const s of ["₱1,240.50", "300", "1.5", "10000000"]) expect(parsePeso(sanitizeMoney(s))).not.toBeNull();
  });
});

describe("sanitizeDigits", () => {
  it("drops non-digits and caps length", () => {
    expect(sanitizeDigits("1a2-3", 3)).toBe("123");
    expect(sanitizeDigits("12345", 3)).toBe("123");
  });
});

describe("sanitizePhone", () => {
  it.each([
    ["", ""],
    ["917 123 4567", "917 123 4567"],
    ["917abc123", "917123"],
    ["917  123", "917 123"],
    ["09171234567", "917 123 4567"],
    ["+63 917 123 4567", "917 123 4567"],
    ["9171234567999", "917 123 4567"],
    ["0917 123", "0917 123"],
  ])("%j → %j", (input, out) => expect(sanitizePhone(input)).toBe(out));
});
