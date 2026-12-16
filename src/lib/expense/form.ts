import { buildExpense, type ExpenseInput, type Mode } from "./build";

/** Centavos → the text a user would type ("1240.50"). */
export const centavosToInput = (c: number) => (c / 100).toFixed(2);

export const blankItem = (members: readonly string[]) => ({ label: "", amount: "", qty: 1, members: [...members] });

/** New-expense state: you paid, everyone shares equally. */
export function blankInput(groupId: string, members: readonly string[], meId: string, today: string, id?: string): ExpenseInput {
  return {
    id,
    groupId,
    title: "",
    amount: "",
    spentOn: today,
    mode: "equal",
    payers: [{ memberId: meId }],
    equal: [...members],
    shares: Object.fromEntries(members.map((m) => [m, 1])),
    exact: {},
    items: [blankItem(members)],
    service: "",
    tax: "",
  };
}

export type SavedExpense = {
  id: string;
  groupId: string;
  title: string;
  total: number;
  spentOn: string;
  mode: Mode;
  payers: { memberId: string; amount: number }[];
  shares: { memberId: string; amount: number }[];
  /** `amount` is the line total (unit price × qty). */
  items: { label: string; amount: number; qty: number; memberIds: string[] }[];
};

/**
 * Stored expense → editable state. Equal and item splits come back as typed; the stored rows are the proof:
 * if recomputing them does not reproduce the saved shares exactly (always so for shares weights, which are not
 * stored), the split opens as Exact amounts and `approximated` is true.
 */
export function inputFromSaved(saved: SavedExpense, members: readonly string[]) {
  const base = blankInput(saved.groupId, members, saved.payers[0].memberId, saved.spentOn, saved.id);
  const common: ExpenseInput = {
    ...base,
    title: saved.title,
    amount: centavosToInput(saved.total),
    payers:
      saved.payers.length === 1
        ? [{ memberId: saved.payers[0].memberId }]
        : saved.payers.map((p) => ({ memberId: p.memberId, amount: centavosToInput(p.amount) })),
  };
  const exact: ExpenseInput = {
    ...common,
    mode: "exact",
    exact: Object.fromEntries(saved.shares.filter((s) => s.amount > 0).map((s) => [s.memberId, centavosToInput(s.amount)])),
  };
  const extra = saved.total - saved.items.reduce((a, i) => a + i.amount, 0);
  const candidate: ExpenseInput | null =
    saved.mode === "equal"
      ? { ...common, mode: "equal", equal: saved.shares.map((s) => s.memberId) }
      : saved.mode === "item" && saved.items.length
        ? {
            ...common,
            mode: "item",
            items: saved.items.map((i) => ({ label: i.label, amount: centavosToInput(Math.round(i.amount / i.qty)), qty: i.qty, members: i.memberIds })),
            // Service charge and tax are not stored apart: what the items don't cover comes back as one extra.
            service: extra > 0 ? centavosToInput(extra) : "",
          }
        : null;
  if (candidate) {
    const { shares } = buildExpense(candidate, members);
    const stored = Object.fromEntries(saved.shares.map((s) => [s.memberId, s.amount]));
    if (Object.keys({ ...stored, ...shares }).every((m) => (stored[m] ?? 0) === (shares[m] ?? 0))) {
      return { input: candidate, approximated: false };
    }
  }
  return { input: exact, approximated: saved.mode === "share" };
}
