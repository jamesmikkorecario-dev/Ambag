import { formatPesoCents } from "@/lib/content";

/** Centavos → "₱1,240.50". The app stores money as integer centavos; never format floats directly. */
export const formatCentavos = (c: number) => formatPesoCents(c / 100);

/**
 * User-typed peso amount → centavos, or null if not a valid positive amount.
 * Accepts "1240", "1,240", "1240.5", "₱1,240.50"; at most 2 decimals; max ₱10,000,000.
 */
export function parsePeso(input: string): number | null {
  const s = input.replace(/[₱,\s]/g, "");
  const m = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const c = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return c > 0 && c <= 1_000_000_000 ? c : null;
}
