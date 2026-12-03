import { parsePeso } from "@/lib/money/format";

/** Budget bar numbers. `fill` is capped at 100 so an overspent bar stays inside its box; `pct` can pass 100. Rounds down, so 99.6% never reads as 100%. */
export function budgetMeter(spent: number, budget: number) {
  const pct = Math.floor((spent / budget) * 100);
  return { pct, fill: Math.min(pct, 100), over: Math.max(spent - budget, 0) };
}

/** Blank → `null` (off), a valid peso amount → centavos, anything else → `undefined`. */
export function parseOptionalPeso(text: string): number | null | undefined {
  return text.trim() === "" ? null : (parsePeso(text) ?? undefined);
}

/** Centavos → the text a user would type ("1000.00"); null → "". */
export const pesoInput = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2));

/** "2026-12-03" → "Dec 3, 2026". */
export const shortDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
