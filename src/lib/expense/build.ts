import { z } from "zod";
import { expenseErrors as msg } from "@/lib/app-content-expense";
import { splitByItems, splitByShares, splitEqual, validateExact, type Split } from "@/lib/money";
import { parsePeso } from "@/lib/money/format";
import { overMax } from "@/lib/input-filter";
import { ORG_CATEGORIES } from "@/lib/org/categories";

export const MODES = ["equal", "share", "item", "exact"] as const;
export type Mode = (typeof MODES)[number];

const MAX = 1_000_000_000; // centavos, the database cap (input_limits migration)
const id = z.guid();
const text = z.string().max(200);

const RECEIPT_EXT = ["jpg", "png", "webp"];
/** Where a receipt photo lives in the `receipts` bucket: the first folder is the group, which is what the Storage policy checks. */
export const receiptPath = (groupId: string, expenseId: string, ext = "jpg") => `${groupId}/receipts/${expenseId}.${ext}`;

/** Raw form state, exactly what the user typed. The server recomputes every share from this; it never trusts client shares. */
export const expenseInputSchema = z.object({
  id: id.optional(),
  groupId: id,
  title: text,
  amount: text,
  spentOn: z.string().max(10),
  mode: z.enum(MODES),
  /** One entry without `amount` = that member paid the whole total. Otherwise every entry carries what it paid. */
  payers: z.array(z.object({ memberId: id, amount: text.optional() })).min(1).max(100),
  equal: z.array(id).max(100),
  shares: z.record(id, z.number().int().min(0).max(1000)),
  exact: z.record(id, text),
  items: z
    .array(z.object({ label: text, amount: text, qty: z.number().int().min(1).max(999), members: z.array(id).max(100) }))
    .max(100),
  service: text,
  tax: text,
  /** Storage path of an already-uploaded receipt photo (see `receiptPath`). Absent = leave the stored receipt as it is. */
  receiptPath: z.string().max(200).optional(),
  /** Org groups only; absent = Uncategorized. */
  category: z.enum(ORG_CATEGORIES).optional(),
  /** Edits: the `updated_at` the form was opened with; the database rejects the save if the row has moved on. */
  expectedUpdatedAt: z.string().max(40).optional(),
}).refine((v) => v.receiptPath === undefined || (v.id !== undefined && RECEIPT_EXT.some((e) => v.receiptPath === receiptPath(v.groupId, v.id!, e))), {
  path: ["receiptPath"],
  message: "Receipt path must be <groupId>/receipts/<expenseId>.(jpg|png|webp)",
});
export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type Errors = Record<string, string>;

type PayloadItem = { label: string; amount: number; qty: number; member_ids: string[] };
export type SavePayload = {
  id?: string;
  group_id: string;
  title: string;
  total: number;
  spent_on: string;
  split_mode: Mode;
  payers: { member_id: string; amount: number }[];
  shares: { member_id: string; amount: number }[];
  items?: PayloadItem[];
  receipt_path?: string;
  category?: string;
  expected_updated_at?: string;
};

/** Blank or zero → 0, a valid amount → centavos, anything else → null. */
export function parseOptional(s: string): number | null {
  const t = s.replace(/[₱,\s]/g, "");
  if (t === "" || Number(t) === 0) return 0;
  return parsePeso(s);
}

/** Sum of the valid amounts in `inputs` (invalid ones count as 0): drives the "left to assign" hints. */
export const sumOptional = (inputs: string[]) => inputs.reduce((a, s) => a + (parseOptional(s) ?? 0), 0);

/** What to tell the user about an amount that did not parse: over the cap, or the usual "enter an amount like…". */
const bad = (s: string, otherwise: string) => (overMax(s) ? msg.amountMax : otherwise);

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/**
 * Raw input → validated payload. `members` is the group's member ids in a fixed order (leftover centavos
 * go by that order, so client preview and server agree). `total` and `shares` are filled as far as the input
 * allows, even with errors, so the form can preview while typing. `payload` exists only when `errors` is empty.
 */
export function buildExpense(input: ExpenseInput, members: readonly string[]) {
  const errors: Errors = {};
  const err = (k: string, m: string) => void (errors[k] ??= m);
  const hasErr = (prefix: string) => Object.keys(errors).some((k) => k.startsWith(prefix));
  const refs: string[] = input.payers.map((p) => p.memberId);
  const among = (ids: readonly string[]) => members.filter((m) => ids.includes(m));

  const title = input.title.trim();
  if (!title) err("title", msg.titleRequired);
  else if (title.length > 80) err("title", msg.titleLong);
  if (!isDate(input.spentOn)) err("spentOn", msg.dateInvalid);

  let total: number | null = null;
  let shares: Split = {};
  let items: PayloadItem[] | undefined;

  if (input.mode === "item") {
    // Price is per unit; shares, service charge and tax all work on the line total (price × qty).
    const rows: { memberIds: string[]; amount: number; item: PayloadItem }[] = [];
    input.items.forEach((it, i) => {
      const label = it.label.trim();
      const unit = parsePeso(it.amount);
      const amount = unit === null ? null : unit * it.qty;
      const memberIds = among(it.members);
      refs.push(...it.members);
      if (!label) err(`item.${i}.label`, msg.itemLabel);
      if (unit === null) err(`item.${i}.amount`, bad(it.amount, msg.itemAmount));
      else if (amount! > MAX) err(`item.${i}.amount`, msg.amountMax);
      if (!memberIds.length) err(`item.${i}.members`, msg.itemMembers);
      if (label && amount !== null && amount <= MAX && memberIds.length) {
        rows.push({ memberIds, amount, item: { label, amount, qty: it.qty, member_ids: memberIds } });
      }
    });
    if (!input.items.length) err("item", msg.itemsNone);
    const extras = [input.service, input.tax].map((s, k) => {
      const v = parseOptional(s);
      if (v === null) err(k === 0 ? "service" : "tax", bad(k === 0 ? input.service : input.tax, msg.extraInvalid));
      return { amount: v ?? 0 };
    });
    if (rows.length) {
      shares = splitByItems(rows, extras);
      total = rows.reduce((a, r) => a + r.amount, 0) + extras[0].amount + extras[1].amount;
      items = rows.map((r) => r.item);
      if (total > MAX) err("amount", msg.amountMax);
    }
  } else {
    total = parsePeso(input.amount);
    if (total === null) err("amount", bad(input.amount, msg.amountInvalid));
    if (input.mode === "equal") {
      refs.push(...input.equal);
      const ids = among(input.equal);
      if (!ids.length) err("split", msg.splitNoMembers);
      else if (total !== null) shares = splitEqual(total, ids);
    } else if (input.mode === "share") {
      refs.push(...Object.keys(input.shares));
      const weights = Object.fromEntries(members.filter((m) => (input.shares[m] ?? 0) > 0).map((m) => [m, input.shares[m]]));
      if (!Object.keys(weights).length) err("split", msg.splitNoShares);
      else if (total !== null) shares = splitByShares(total, weights);
    } else {
      refs.push(...Object.keys(input.exact));
      const amounts: Split = {};
      for (const m of members) {
        const v = parseOptional(input.exact[m] ?? "");
        if (v === null) err(`exact.${m}`, bad(input.exact[m] ?? "", msg.exactAmount));
        else if (v > 0) amounts[m] = v;
      }
      shares = amounts;
      if (total !== null && !hasErr("exact.")) {
        try {
          shares = validateExact(total, amounts);
        } catch {
          err("split", msg.exactSum(total - Object.values(amounts).reduce((a, b) => a + b, 0)));
        }
      }
    }
  }

  if (refs.some((r) => !members.includes(r))) err("members", msg.unknownMember);

  const payers: { member_id: string; amount: number }[] = [];
  const [only] = input.payers;
  if (input.payers.length === 1 && only.amount === undefined) {
    if (total !== null) payers.push({ member_id: only.memberId, amount: total });
  } else {
    for (const p of input.payers) {
      const v = parseOptional(p.amount ?? "");
      if (v === null) err(`payer.${p.memberId}`, bad(p.amount ?? "", msg.payerAmount));
      else if (v > 0) payers.push({ member_id: p.memberId, amount: v });
    }
    const paid = payers.reduce((a, p) => a + p.amount, 0);
    if (!hasErr("payer.")) {
      if (!payers.length) err("payers", msg.payersNone);
      else if (total !== null && paid !== total) err("payers", msg.payersSum(total - paid));
    }
  }

  const payload: SavePayload | undefined =
    Object.keys(errors).length === 0 && total !== null
      ? {
          ...(input.id ? { id: input.id } : {}),
          group_id: input.groupId,
          title,
          total,
          spent_on: input.spentOn,
          split_mode: input.mode,
          payers,
          shares: Object.entries(shares).map(([member_id, amount]) => ({ member_id, amount })),
          ...(items ? { items } : {}),
          ...(input.receiptPath ? { receipt_path: input.receiptPath } : {}),
          ...(input.category ? { category: input.category } : {}),
          ...(input.id && input.expectedUpdatedAt ? { expected_updated_at: input.expectedUpdatedAt } : {}),
        }
      : undefined;
  return { errors, total, shares, payload };
}
