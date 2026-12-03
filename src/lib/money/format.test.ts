import { describe, expect, it } from "vitest";
import { formatCentavos, parsePeso } from "./format";

describe("parsePeso", () => {
  it.each([
    ["1240", 124000],
    ["1,240", 124000],
    ["₱1,240.50", 124050],
    ["0.05", 5],
    [" 12.3 ", 1230],
  ])("%s → %i", (s, c) => expect(parsePeso(s)).toBe(c));

  it.each(["", "0", "abc", "1.234", "-5", "1e3", "100000001"])("rejects %s", (s) => expect(parsePeso(s)).toBeNull());
});

it("formatCentavos", () => {
  expect(formatCentavos(124050)).toBe("₱1,240.50");
});
