import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { netBalances, planTransfers, splitByItems, splitByShares, splitEqual, validateExact } from "./index";

const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
const ids = fc.uniqueArray(fc.stringMatching(/^[a-f]{1,3}$/), { minLength: 1, maxLength: 8 });
const amt = fc.integer({ min: 0, max: 10_000_000 });

describe("examples", () => {
  it("₱100 ÷ 3", () => expect(splitEqual(10000, ["a", "b", "c"])).toEqual({ a: 3334, b: 3333, c: 3333 }));
  it("shares", () => expect(splitByShares(1000, { a: 1, b: 2 })).toEqual({ a: 333, b: 667 }));
  it("items + service charge", () => {
    const r = splitByItems(
      [{ amount: 30000, memberIds: ["a"] }, { amount: 10000, memberIds: ["a", "b"] }],
      [{ amount: 4000 }],
    );
    expect(r).toEqual({ a: 38500, b: 5500 });
  });
  it("multiple payers", () => {
    const b = netBalances([{ payers: { a: 6000, b: 4000 }, shares: splitEqual(10000, ["a", "b", "c"]) }], []);
    expect(b).toEqual({ a: 2666, b: 667, c: -3333 });
    expect(planTransfers(b)).toEqual([{ from: "c", to: "a", amount: 2666 }, { from: "c", to: "b", amount: 667 }]);
  });
  it("throws", () => {
    expect(() => splitEqual(100, [])).toThrow(RangeError);
    expect(() => splitEqual(-1, ["a"])).toThrow(RangeError);
    expect(() => splitEqual(1.5, ["a"])).toThrow(RangeError);
    expect(() => splitByShares(100, { a: 0 })).toThrow(RangeError);
    expect(() => validateExact(100, { a: 50, b: 49 })).toThrow(RangeError);
  });
});

describe("properties", () => {
  const ok = (r: Record<string, number>, t: number) => {
    expect(sum(r)).toBe(t);
    Object.values(r).forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  };
  it("equal", () => fc.assert(fc.property(amt, ids, (t, m) => ok(splitEqual(t, m), t))));
  it("shares", () =>
    fc.assert(
      fc.property(amt, ids, fc.integer({ min: 1, max: 20 }), (t, m, w) =>
        ok(splitByShares(t, Object.fromEntries(m.map((id, i) => [id, w + i]))), t),
      ),
    ));
  it("items", () =>
    fc.assert(
      fc.property(fc.array(fc.record({ amount: amt, memberIds: ids }), { minLength: 1, maxLength: 5 }), amt, (items, x) => {
        const total = items.reduce((a, i) => a + i.amount, 0);
        if (total === 0 && x > 0) return;
        ok(splitByItems(items, [{ amount: x }]), total + x);
      }),
    ));
  const bal = fc.uniqueArray(fc.stringMatching(/^[a-f]{1,3}$/), { minLength: 2, maxLength: 8 }).chain((m) =>
    fc.array(fc.integer({ min: -100000, max: 100000 }), { minLength: m.length, maxLength: m.length }).map((v) => {
      v[0] -= v.reduce((a, b) => a + b, 0);
      return Object.fromEntries(m.map((id, i) => [id, v[i]]));
    }),
  );
  it("netBalances sums to 0", () =>
    fc.assert(
      fc.property(ids, amt, amt, (m, t, s) => {
        const b = netBalances([{ payers: { [m[0]]: t }, shares: splitEqual(t, m) }], [{ from: m[0], to: m[m.length - 1], amount: s }]);
        expect(sum(b)).toBe(0);
      }),
    ));
  it("planTransfers zeroes balances, ≤ n−1, deterministic", () =>
    fc.assert(
      fc.property(bal, (b) => {
        const t = planTransfers(b);
        expect(planTransfers(b)).toEqual(t);
        expect(t.length).toBeLessThanOrEqual(Math.max(Object.keys(b).length - 1, 0));
        const after = { ...b };
        for (const x of t) {
          expect(x.amount).toBeGreaterThan(0);
          after[x.from] += x.amount;
          after[x.to] -= x.amount;
        }
        Object.values(after).forEach((v) => expect(v).toBe(0));
      }),
    ));
});
