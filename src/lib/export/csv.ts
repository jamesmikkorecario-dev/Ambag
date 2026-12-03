export type Cell = string | number | null;

const BOM = "\uFEFF"; // Excel reads UTF-8 (and so ₱) only with a BOM.

/** Text cells that start like a formula get an apostrophe so spreadsheets show them as text. Plain negative numbers ("-100.00") pass through. */
export function csvCell(cell: Cell): string {
  if (cell === null) return "";
  let s = String(cell);
  if (/^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** RFC 4180: CRLF between rows, quoted when needed. An empty row is a blank line. */
export function toCsv(rows: Cell[][]): string {
  return BOM + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Integer centavos → "1500.00" (plain decimal for spreadsheets). */
export const pesoDecimal = (centavos: number) => (centavos / 100).toFixed(2);

export function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "group"
  );
}
