import { describe, expect, it } from "vitest";
import { normalizePhPhone } from "./phone";

describe("normalizePhPhone", () => {
  it("keeps a local number and converts +63 to 09", () => {
    expect(normalizePhPhone("09171234567")).toBe("09171234567");
    expect(normalizePhPhone("+639171234567")).toBe("09171234567");
  });
  it("ignores spaces, dashes and brackets", () => {
    expect(normalizePhPhone(" +63 917-123 4567 ")).toBe("09171234567");
    expect(normalizePhPhone("(0917) 123-4567")).toBe("09171234567");
  });
  it("rejects wrong length, landlines, other countries and letters", () => {
    for (const bad of ["", "0917123456", "091712345678", "0281234567", "+14155550123", "639171234567", "0917abc4567", "+6309171234567"]) {
      expect(normalizePhPhone(bad), bad).toBeNull();
    }
  });
});
