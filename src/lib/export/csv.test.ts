import { describe, expect, it } from "vitest";
import { buildExportCsv } from "./build";
import { csvCell, pesoDecimal, slugify, toCsv } from "./csv";
import type { ExportData } from "./load";

describe("csv", () => {
  it("quotes commas, quotes and newlines (RFC 4180)", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("x\ny")).toBe('"x\ny"');
    expect(csvCell("plain")).toBe("plain");
  });
  it("guards formula starters in text but not numbers", () => {
    for (const s of ["=1+1", "+1", "-x", "@SUM(A1)"]) expect(csvCell(s)).toBe(`'${s}`);
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell("-100.00")).toBe("-100.00");
    expect(csvCell("-1+2")).toBe("'-1+2");
    expect(csvCell("=a,b")).toBe(`"'=a,b"`);
  });
  it("uses BOM, CRLF and a blank line for an empty row", () => {
    expect(toCsv([["a"], [], ["b"]])).toBe("\uFEFFa\r\n\r\nb\r\n");
  });
  it("formats centavos as decimals and slugs names", () => {
    expect(pesoDecimal(150000)).toBe("1500.00");
    expect(pesoDecimal(-5)).toBe("-0.05");
    expect(slugify("Café Trip ’26!")).toBe("cafe-trip-26");
    expect(slugify("🎉")).toBe("group");
  });
});

describe("buildExportCsv", () => {
  const data: ExportData = {
    group: { name: "Trip", kind: "barkada" },
    members: [
      { id: "a", user_id: "ua", display_name: "Ana", role: "owner" },
      { id: "b", user_id: null, display_name: "Ben", role: "member" },
    ],
    expenses: [
      {
        id: "e", title: "=Dinner", total: 30000, spent_on: "2026-12-03", split_mode: "equal", category: null, receipt_path: null, created_by: "ua", approval_status: "not_needed",
        expense_payers: [{ member_id: "a", amount: 30000 }],
        expense_shares: [{ member_id: "a", amount: 15000 }, { member_id: "b", amount: 15000 }],
      },
    ],
    settlements: [{ from_member: "b", to_member: "a", amount: 5000, method: "cash", self_confirmed: false }],
    budgets: new Map(),
    dues: [],
    pending: 0,
  };
  it("lists expenses then per-member paid, share and balance net of settlements", () => {
    const lines = buildExportCsv(data).split("\r\n");
    expect(lines[1]).toBe("2026-12-03,'=Dinner,Uncategorized,300.00,Ana,Equal,Not needed,Ana,no");
    expect(lines[2]).toBe("");
    expect(lines.slice(4, 6)).toEqual(["Ana,300.00,150.00,100.00", "Ben,0.00,150.00,-100.00"]);
  });
  it("says how many expenses waiting for approval are left out", () => {
    expect(buildExportCsv({ ...data, pending: 2 }).split("\r\n")[2]).toBe("2 expenses waiting for approval are not included.");
  });
});
