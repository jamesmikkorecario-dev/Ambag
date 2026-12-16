const MAX_PESO = 10_000_000;

/**
 * Keystroke/paste filter for peso inputs. Keeps what `parsePeso` accepts: digits, thousands commas, one decimal point,
 * at most 2 decimals, no cap (see `overMax`: an amount over the limit is reported, never silently changed). A pasted "₱" is dropped (the field is already in pesos).
 * Valid text comes back unchanged, so the caret stays where the user put it.
 */
export function sanitizeMoney(input: string): string {
  const s = input.replace(/[^\d.,]/g, "");
  const dot = s.indexOf(".");
  const head = dot < 0 ? s : s.slice(0, dot);
  const frac = dot < 0 ? null : s.slice(dot + 1).replace(/\D/g, "").slice(0, 2);
  // Leading zeros go ("007" → "7"); commas only live in the whole-peso part.
  const whole = head.replace(/^[0,]+(?=\d)/, "").replace(/^,+/, "");
  const out = frac === null ? whole : `${whole}.${frac}`;
  return out;
}

/** True when a typed peso amount is above ₱10,000,000.00 (what the database accepts). */
export function overMax(input: string): boolean {
  const s = input.replace(/[₱,\s]/g, "");
  if (!/^\d*(\.\d*)?$/.test(s) || s === "" || s === ".") return false;
  return Number(s) > MAX_PESO;
}

/** Digits only, at most `digits` long. Used for counts typed into steppers. */
export const sanitizeDigits = (input: string, digits: number) => input.replace(/\D/g, "").slice(0, digits);

/**
 * PH mobile national number: digits and single spaces, at most 10 digits. A pasted full number ("0917…", "+63 917…") is
 * reduced to its 10 national digits and spaced like "917 123 4567".
 */
export function sanitizePhone(input: string): string {
  const spaced = input.replace(/[^\d ]/g, "").replace(/ {2,}/g, " ");
  const digits = spaced.replace(/ /g, "");
  if (digits.length <= 10 && !/^ /.test(spaced)) return spaced;
  const d = (digits.length > 10 ? digits.replace(/^(63|0)/, "") : digits).slice(0, 10);
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`.trim();
}
