import { describe, expect, it } from "vitest";
import { buildExpense, expenseInputSchema, parseOptional, type ExpenseInput } from "./build";
import { blankInput, inputFromSaved, type SavedExpense } from "./form";

const G = "00000000-0000-4000-8000-0000000000c1";
const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000b2";
const C = "00000000-0000-4000-8000-0000000000d3";
const members = [A, B, C];
const sum = (xs: { amount: number }[]) => xs.reduce((a, x) => a + x.amount, 0);
const input = (patch: Partial<ExpenseInput>): ExpenseInput => ({
  ...blankInput(G, members, A, "2026-12-03"),
  title: "Dinner",
  amount: "1,000",
  ...patch,
});

describe("buildExpense", () => {
  it("equal: splits the total, leftover centavos go by member order, payer defaults to the whole total", () => {
    const { payload, errors } = buildExpense(input({ amount: "100" }), members);
    expect(errors).toEqual({});
    expect(payload?.total).toBe(10000);
    expect(payload?.shares).toEqual([
      { member_id: A, amount: 3334 },
      { member_id: B, amount: 3333 },
      { member_id: C, amount: 3333 },
    ]);
    expect(payload?.payers).toEqual([{ member_id: A, amount: 10000 }]);
    expect(payload).not.toHaveProperty("id");
  });

  it("equal: only the ticked members share, in group order not click order", () => {
    const { payload } = buildExpense(input({ amount: "0.03", equal: [C, A] }), members);
    expect(payload?.shares).toEqual([
      { member_id: A, amount: 2 },
      { member_id: C, amount: 1 },
    ]);
  });

  it("share: weights, zero-weight members drop out", () => {
    const { payload } = buildExpense(input({ mode: "share", shares: { [A]: 2, [B]: 1, [C]: 0 } }), members);
    expect(payload?.shares).toEqual([
      { member_id: A, amount: 66667 },
      { member_id: B, amount: 33333 },
    ]);
  });

  it("item: items split among their members, extras pro rata, total = items + extras", () => {
    const built = buildExpense(
      input({
        mode: "item",
        amount: "",
        service: "100",
        tax: "",
        items: [
          { label: "Sinigang", amount: "600", qty: 1, members: [A, B] },
          { label: "Rice", amount: "100", qty: 3, members: [C] },
        ],
      }),
      members,
    );
    expect(built.errors).toEqual({});
    expect(built.payload?.total).toBe(100000);
    expect(built.payload?.shares).toEqual([
      { member_id: A, amount: 33334 },
      { member_id: B, amount: 33333 },
      { member_id: C, amount: 33333 },
    ]);
    expect(built.payload?.items?.[1]).toEqual({ label: "Rice", amount: 30000, qty: 3, member_ids: [C] });
    expect(sum(built.payload!.shares)).toBe(built.payload!.total);
  });

  it("exact: amounts must add up, blank or zero means nothing owed", () => {
    const ok = buildExpense(input({ mode: "exact", exact: { [A]: "400", [B]: "600", [C]: "0" } }), members);
    expect(ok.payload?.shares).toEqual([
      { member_id: A, amount: 40000 },
      { member_id: B, amount: 60000 },
    ]);
    const short = buildExpense(input({ mode: "exact", exact: { [A]: "400", [B]: "500" } }), members);
    expect(short.payload).toBeUndefined();
    expect(short.errors.split).toMatch(/₱100\.00 short/);
    // preview still works while the sum is off
    expect(short.shares).toEqual({ [A]: 40000, [B]: 50000 });
  });

  it("payers: multiple payers must sum to the total", () => {
    const ok = buildExpense(input({ payers: [{ memberId: A, amount: "700" }, { memberId: B, amount: "300" }, { memberId: C, amount: "" }] }), members);
    expect(ok.payload?.payers).toEqual([
      { member_id: A, amount: 70000 },
      { member_id: B, amount: 30000 },
    ]);
    const over = buildExpense(input({ payers: [{ memberId: A, amount: "700" }, { memberId: B, amount: "400" }] }), members);
    expect(over.errors.payers).toMatch(/₱100\.00 over/);
    const none = buildExpense(input({ payers: [{ memberId: A, amount: "" }] }), members);
    expect(none.errors.payers).toBeDefined();
  });

  it("rejects bad fields with a message per field", () => {
    const { errors, payload } = buildExpense(input({ title: "  ", amount: "abc", spentOn: "2026-02-31", equal: [] }), members);
    expect(payload).toBeUndefined();
    expect(Object.keys(errors).sort()).toEqual(["amount", "spentOn", "split", "title"]);
    expect(buildExpense(input({ title: "x".repeat(81) }), members).errors.title).toBeDefined();
  });

  it("item price is per unit: line total = price × qty, extras and shares use the line total", () => {
    const { payload, shares, total } = buildExpense(
      input({ mode: "item", items: [{ label: "Rice", amount: "33.33", qty: 3, members: [A, B] }], service: "10" }),
      members,
    );
    expect(payload?.items?.[0]).toMatchObject({ amount: 9999, qty: 3 });
    expect(total).toBe(10999);
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(10999);
  });

  it("amounts over ₱10,000,000 are rejected with the max message, never clamped", () => {
    const over = buildExpense(input({ amount: "10000000.01" }), members);
    expect(over.payload).toBeUndefined();
    expect(over.errors.amount).toMatch(/10,000,000/);
    const line = buildExpense(input({ mode: "item", items: [{ label: "X", amount: "5000000", qty: 3, members: [A] }] }), members);
    expect(line.errors["item.0.amount"]).toMatch(/10,000,000/);
    expect(buildExpense(input({ amount: "10000000" }), members).errors.amount).toBeUndefined();
  });

  it("an edit carries expected_updated_at into the payload", () => {
    const r = buildExpense(input({ id: "11111111-1111-4111-8111-111111111111", expectedUpdatedAt: "2026-12-01T00:00:00Z" }), members);
    expect(r.payload?.expected_updated_at).toBe("2026-12-01T00:00:00Z");
  });

  it("item rows are checked one by one", () => {
    const { errors } = buildExpense(
      input({ mode: "item", items: [{ label: "", amount: "x", qty: 1, members: [] }] }),
      members,
    );
    expect(Object.keys(errors).sort()).toEqual(["item.0.amount", "item.0.label", "item.0.members"]);
    expect(buildExpense(input({ mode: "item", items: [] }), members).errors.item).toBeDefined();
  });

  it("rejects member ids outside the group", () => {
    const stranger = "00000000-0000-4000-8000-0000000000ff";
    expect(buildExpense(input({ equal: [A, stranger] }), members).errors.members).toBeDefined();
    expect(buildExpense(input({ payers: [{ memberId: stranger }] }), members).errors.members).toBeDefined();
  });

  it("keeps the id on edit", () => {
    const id = "00000000-0000-4000-8000-0000000000e1";
    expect(buildExpense(input({ id }), members).payload?.id).toBe(id);
  });

  it("passes the receipt path through, and omits it when there is none", () => {
    const id = "00000000-0000-4000-8000-0000000000e1";
    const receiptPath = `${G}/receipts/${id}.jpg`;
    expect(buildExpense(input({ id, receiptPath }), members).payload?.receipt_path).toBe(receiptPath);
    expect(buildExpense(input({ id }), members).payload).not.toHaveProperty("receipt_path");
  });

  it("passes the category through, omits it when absent, and the schema only takes the org list", () => {
    expect(buildExpense(input({ category: "Food" }), members).payload?.category).toBe("Food");
    expect(buildExpense(input({}), members).payload).not.toHaveProperty("category");
    expect(expenseInputSchema.safeParse(input({ category: "Food" })).success).toBe(true);
    expect(expenseInputSchema.safeParse({ ...input({}), category: "Snacks" }).success).toBe(false);
  });

  it("schema: a receipt path must sit in this group's receipts folder under this expense's id", () => {
    const id = "00000000-0000-4000-8000-0000000000e1";
    const other = "00000000-0000-4000-8000-0000000000e2";
    const ok = (patch: Partial<ExpenseInput>) => expenseInputSchema.safeParse(input(patch)).success;
    expect(ok({ id, receiptPath: `${G}/receipts/${id}.webp` })).toBe(true);
    expect(ok({ id, receiptPath: `${G}/receipts/${other}.jpg` })).toBe(false);
    expect(ok({ id, receiptPath: `${other}/receipts/${id}.jpg` })).toBe(false);
    expect(ok({ id, receiptPath: `${G}/receipts/${id}.gif` })).toBe(false);
    expect(ok({ id, receiptPath: `${G}/settlements/${id}.jpg` })).toBe(false);
    expect(ok({ receiptPath: `${G}/receipts/${id}.jpg` })).toBe(false);
  });
});

describe("parseOptional", () => {
  it("blank and zero are 0, junk is null", () => {
    expect(parseOptional("")).toBe(0);
    expect(parseOptional("0.00")).toBe(0);
    expect(parseOptional("₱1,250.5")).toBe(125050);
    expect(parseOptional("1.234")).toBeNull();
    expect(parseOptional("-5")).toBeNull();
  });
});

describe("inputFromSaved", () => {
  const base = { id: "00000000-0000-4000-8000-0000000000e1", groupId: G, title: "Dinner", spentOn: "2026-12-03" };
  const roundTrip = (saved: SavedExpense) => {
    const { input: i, approximated } = inputFromSaved(saved, members);
    const built = buildExpense(i, members);
    expect(built.errors).toEqual({});
    expect(built.payload?.total).toBe(saved.total);
    expect(Object.fromEntries(built.payload!.shares.map((s) => [s.member_id, s.amount]))).toEqual(
      Object.fromEntries(saved.shares.filter((s) => s.amount > 0).map((s) => [s.memberId, s.amount])),
    );
    return { input: i, approximated };
  };

  it("equal comes back as equal", () => {
    const r = roundTrip({
      ...base,
      total: 10000,
      mode: "equal",
      payers: [{ memberId: A, amount: 10000 }],
      shares: [{ memberId: A, amount: 3334 }, { memberId: B, amount: 3333 }, { memberId: C, amount: 3333 }],
      items: [],
    });
    expect(r.input.mode).toBe("equal");
    expect(r.input.payers).toEqual([{ memberId: A }]);
    expect(r.approximated).toBe(false);
  });

  it("shares open as exact amounts, flagged", () => {
    const r = roundTrip({
      ...base,
      total: 10000,
      mode: "share",
      payers: [{ memberId: A, amount: 6000 }, { memberId: B, amount: 4000 }],
      shares: [{ memberId: A, amount: 6667 }, { memberId: B, amount: 3333 }],
      items: [],
    });
    expect(r.input.mode).toBe("exact");
    expect(r.approximated).toBe(true);
    expect(r.input.payers).toEqual([{ memberId: A, amount: "60.00" }, { memberId: B, amount: "40.00" }]);
  });

  it("items come back as items, with the leftover as one extra", () => {
    const r = roundTrip({
      ...base,
      total: 11000,
      mode: "item",
      payers: [{ memberId: A, amount: 11000 }],
      shares: [{ memberId: A, amount: 5500 }, { memberId: B, amount: 5500 }],
      items: [{ label: "Pizza", amount: 10000, qty: 1, memberIds: [A, B] }],
    });
    expect(r.input.mode).toBe("item");
    expect(r.input.service).toBe("10.00");
  });

  it("an equal expense whose shares are no longer equal opens as exact", () => {
    const r = roundTrip({
      ...base,
      total: 10000,
      mode: "equal",
      payers: [{ memberId: A, amount: 10000 }],
      shares: [{ memberId: A, amount: 9000 }, { memberId: B, amount: 1000 }],
      items: [],
    });
    expect(r.input.mode).toBe("exact");
  });
});
