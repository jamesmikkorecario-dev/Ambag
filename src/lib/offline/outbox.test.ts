import { describe, expect, it, vi } from "vitest";
import { blankInput } from "@/lib/expense/form";
import { listQueued, queueExpense, remove, syncOutbox, type OutboxStore, type QueuedExpense, type SendResult } from "./outbox";

const GROUP = "11111111-1111-4111-8111-111111111111";
const ME = "22222222-2222-4222-8222-222222222222";
const idOf = (n: number) => `33333333-3333-4333-8333-${String(n).padStart(12, "0")}`;

function memoryStore(): OutboxStore & { rows: Map<string, QueuedExpense> } {
  const rows = new Map<string, QueuedExpense>();
  return {
    rows,
    all: async () => [...rows.values()].map((r) => structuredClone(r)),
    get: async (id) => rows.get(id),
    put: async (item) => void rows.set(item.id, structuredClone(item)),
    delete: async (id) => void rows.delete(id),
  };
}

const expense = (n: number, title = `Expense ${n}`) => ({ ...blankInput(GROUP, [ME], ME, "2026-12-03"), id: idOf(n), title, amount: "100" });
const ok: SendResult = { ok: true };

describe("outbox", () => {
  it("lists oldest first and replaces the queued copy when the same expense is queued again", async () => {
    const store = memoryStore();
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    await queueExpense(expense(1), store);
    vi.setSystemTime(2000);
    await queueExpense(expense(2), store);
    vi.setSystemTime(3000);
    await queueExpense(expense(1, "Edited"), store);
    vi.useRealTimers();
    const queued = await listQueued(store);
    expect(queued.map((q) => q.input.title)).toEqual(["Expense 2", "Edited"]);
    expect(queued[1]).toMatchObject({ id: idOf(1), groupId: GROUP, attempts: 0 });
    await remove(idOf(2), store);
    expect((await listQueued(store)).length).toBe(1);
  });

  it("sends in order and removes what the server accepted", async () => {
    const store = memoryStore();
    for (const n of [1, 2, 3]) await queueExpense(expense(n), store);
    const sent: string[] = [];
    const result = await syncOutbox(async (i) => (sent.push(i.title), ok), { store });
    expect(sent).toEqual(["Expense 1", "Expense 2", "Expense 3"]);
    expect(result).toEqual({ sent: 3, rejected: 0, offline: false });
    expect(store.rows.size).toBe(0);
  });

  it("stops at the first network error and keeps everything after it", async () => {
    const store = memoryStore();
    for (const n of [1, 2, 3]) await queueExpense(expense(n), store);
    const send = vi.fn<(i: { title: string }) => Promise<SendResult>>().mockResolvedValueOnce(ok).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const result = await syncOutbox(send, { store });
    expect(send).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ sent: 1, rejected: 0, offline: true });
    expect([...store.rows.values()].map((r) => [r.input.title, r.attempts])).toEqual([["Expense 2", 1], ["Expense 3", 0]]);
  });

  it("keeps a rejected expense with its error, skips it next time, and retries it on demand", async () => {
    const store = memoryStore();
    for (const n of [1, 2]) await queueExpense(expense(n), store);
    const reject: SendResult = { ok: false, error: "Fix the highlighted fields and save again." };
    const first = await syncOutbox(async (i) => (i.title === "Expense 1" ? reject : ok), { store });
    expect(first).toEqual({ sent: 1, rejected: 1, offline: false });
    expect(store.rows.get(idOf(1))).toMatchObject({ lastError: reject.error, attempts: 1 });

    const send = vi.fn(async () => ok);
    expect(await syncOutbox(send, { store })).toEqual({ sent: 0, rejected: 0, offline: false });
    expect(send).not.toHaveBeenCalled();

    expect(await syncOutbox(send, { store, retryRejected: true })).toEqual({ sent: 1, rejected: 0, offline: false });
    expect(store.rows.size).toBe(0);
  });

  it("does not delete an expense that was edited again while it was being sent", async () => {
    const store = memoryStore();
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    await queueExpense(expense(1), store);
    vi.setSystemTime(2000);
    await syncOutbox(async () => {
      await queueExpense(expense(1, "Edited meanwhile"), store);
      return ok;
    }, { store });
    vi.useRealTimers();
    expect([...store.rows.values()].map((r) => r.input.title)).toEqual(["Edited meanwhile"]);
  });

  it("shares one run between overlapping calls", async () => {
    const store = memoryStore();
    await queueExpense(expense(1), store);
    const send = vi.fn(async () => ok);
    const [a, b] = await Promise.all([syncOutbox(send, { store }), syncOutbox(send, { store })]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
  });
});
