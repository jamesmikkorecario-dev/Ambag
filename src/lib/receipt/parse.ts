/** Heuristic parser for noisy Tesseract text of Philippine receipts. Pure; never throws. Amounts are centavos. */
export type ParsedReceipt = {
  merchant: string | null;
  items: { label: string; amount: number; qty: number }[];
  serviceCharge: number | null;
  /** Only when tax ADDS to the subtotal; VAT-inclusive lines are informational → null. */
  tax: number | null;
  discount: number | null;
  total: number | null;
  warnings: string[];
};

const MAX = 1_000_000_000; // ₱10M, same cap as parsePeso
const D = "[0-9OoIl|S]"; // digits plus common OCR misreads; only trusted inside a numeric token
const INT = `(?:${D}{1,3}(?:,${D}{3})+|${D}+)`;
// shortcut: amounts need 2 decimals ("120.00"); bare integers are too easily qty/ids. Upgrade if a store prints "120".
const AMT_TAIL = new RegExp(
  `(?<![\\w.,])(-|−|\\()?\\s*(?:₱|PHP|P)?\\s*(${INT})[.,](${D}{2})\\)?\\s*(-)?\\s*(?:[VXZvxz])?\\s*$`,
);
const UNIT_PRICE = /(?:^|\s)(\d{1,3})\s*@\s*(?:₱|PHP|P)?\s*$/i;
const QTY_AT_PRICE = /(?:^|\s)(\d{1,3})\s*[@xX×]\s*(?:₱|PHP|P)?\s*[\d,]+[.,]\d{2}\s*$/;

const fmt = (c: number) => `₱${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "₱1,240.50" / "l,24O.5O" / "P120.00" → centavos, or null. Decimals optional (0–2). */
export function parseAmount(token: string): number | null {
  const s = token
    .trim()
    .replace(/^(?:₱|PHP|P)\s*/i, "")
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/S/g, "5");
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?$/.exec(s);
  if (!m || !/\d/.test(token)) return null;
  const c = Number(m[1].replace(/,/g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(c) && c <= MAX ? c : null;
}

const INFO = /\b(vatable|vat[- ]?exempt|zero[- ]?rated|vat\s*(amount|sales|inclusive|reg)|non-?vat|change|cash|card|visa|master\s?card|gcash|maya|tender(ed)?|payment|tin|min|sn|s\/n|ptu|permit|accr|tel|cashier|date|time|table|pax|guests?|or\s*(no|#)|si\s*(no|#)|invoice|terminal|thank|order|server|customer|total\s*(qty|items?|pax|guests?))\b/i;
const SUBTOTAL = /sub\s*-?\s*total/i;
const TOTAL = /\b(grand\s*)?total\b|amount\s*due|balance\s*due|\bdue\b/i;
const SERVICE = /serv(ice)?\.?\s*(charge|chg|chrg|fee)|\bsvc\b/i;
const DISCOUNT = /discount|\bdisc\b|senior|\bpwd\b|promo|\bless\b|coupon|voucher/i;
const TAX = /\b(vat|tax)\b/i;
const HEADER_SKIP = /receipt|invoice|welcome|official|\d{3,}|\b(st|street|ave|avenue|road|rd|blvd|bldg|city|brgy|barangay|floor|mall)\b|www|\.com/i;

const letters = (s: string) => s.match(/[A-Za-z]/g)?.length ?? 0;
const tidy = (s: string) => s.replace(/^[\s|_~*.:\-=#]+|[\s|_~*.:\-=#]+$/g, "").replace(/\s{2,}/g, " ");

function splitQty(raw: string): { label: string; qty: number } {
  let label = raw;
  let qty = 1;
  const take = (re: RegExp) => {
    const m = re.exec(label);
    if (m) {
      qty = Number(m[1]);
      label = label.replace(re, " ");
    }
    return !!m;
  };
  [/^\s*(\d{1,2})\s*[xX×]\s*/, /^\s*[xX×]\s*(\d{1,2})\s+/, /^\s*(\d{1,2})\s+(?=[A-Za-z])/].some(take);
  [/\s[xX×]\s*(\d{1,2})\s*$/, /\s(\d{1,2})\s*[xX×]\s*$/].some(take);
  return { label: tidy(label), qty: qty > 0 ? qty : 1 };
}

function pickMerchant(lines: string[]): string | null {
  for (const l of lines.slice(0, 6)) {
    const t = tidy(l);
    if (letters(t) >= 3 && letters(t) / t.length >= 0.6 && !INFO.test(t) && !HEADER_SKIP.test(t)) return t;
  }
  return null;
}

export function parseReceipt(text: string): ParsedReceipt {
  const out: ParsedReceipt = { merchant: null, items: [], serviceCharge: null, tax: null, discount: null, total: null, warnings: [] };
  try {
    const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let prev: string | null = null; // label-only line waiting for its amount line
    let header: string[] | null = null;
    let taxCand: number | null = null;
    let service = 0, discount = 0, hasService = false, hasDiscount = false;

    for (const line of lines) {
      const m = AMT_TAIL.exec(line);
      if (!m) {
        prev = line;
        continue;
      }
      header ??= lines.slice(0, lines.indexOf(line));
      let amount = parseAmount(`${m[2]}.${m[3]}`);
      if (amount === null) {
        prev = null;
        continue;
      }
      const negative = !!(m[1] || m[4]);
      let rest = line.slice(0, m.index);
      let qty = 1;
      let q: RegExpExecArray | null;
      if ((q = UNIT_PRICE.exec(rest))) {
        qty = Number(q[1]);
        amount *= qty;
        rest = rest.slice(0, q.index);
      } else if ((q = QTY_AT_PRICE.exec(rest))) {
        qty = Number(q[1]);
        rest = rest.slice(0, q.index);
      }
      rest = rest.replace(/\d+(?:\.\d+)?\s*%/g, " ");
      if (letters(rest) < 2 && prev) rest = `${prev} ${rest}`;
      prev = null;
      if (!Number.isSafeInteger(amount) || amount > MAX) continue;

      if (SUBTOTAL.test(rest)) continue;
      if (INFO.test(rest)) continue;
      if (TOTAL.test(rest)) out.total = amount;
      else if (SERVICE.test(rest)) {
        service += amount;
        hasService = true;
      }
      else if (DISCOUNT.test(rest) || negative) {
        discount += amount;
        hasDiscount = true;
      }
      else if (TAX.test(rest)) taxCand = amount;
      else {
        const { label, qty: lq } = splitQty(rest);
        if (letters(label) >= 2) out.items.push({ label, amount, qty: qty > 1 ? qty : lq });
      }
    }

    out.merchant = pickMerchant(header ?? lines);
    if (hasService) out.serviceCharge = service;
    if (hasDiscount) out.discount = discount;
    const sum = out.items.reduce((a, i) => a + i.amount, 0);
    const base = sum + service - discount;
    // Tax only counts when it is not already inside the printed total.
    if (taxCand !== null && out.total !== null && base !== out.total) out.tax = taxCand;
    const expected = base + (out.tax ?? 0);

    if (out.items.length === 0) out.warnings.push("Couldn't find any items on this receipt.");
    if (out.total === null) out.warnings.push("Couldn't find a total on this receipt.");
    else if (out.items.length > 0 && expected !== out.total) {
      const extras = hasService || hasDiscount || out.tax !== null;
      out.warnings.push(`Items${extras ? " plus charges" : ""} add up to ${fmt(expected)} but the total says ${fmt(out.total)}.`);
    }
  } catch {
    out.warnings.push("Couldn't read this receipt.");
  }
  return out;
}
