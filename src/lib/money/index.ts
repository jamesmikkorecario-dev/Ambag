export type Split = Record<string, number>;
export type Transfer = { from: string; to: string; amount: number };

const nat = (n: number, what: string) => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${what} must be a non-negative integer`);
};

/** Largest-remainder allocation of `total` by integer weights; ties go to earlier index. */
function allocate(total: number, weights: number[]): number[] {
  nat(total, "total");
  weights.forEach((w) => nat(w, "weight"));
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n);
  if (sum === 0n) throw new RangeError("total weight must be positive");
  const T = BigInt(total);
  const parts = weights.map((w) => (T * BigInt(w)) / sum);
  const rems = weights.map((w, i) => ({ i, r: (T * BigInt(w)) % sum }));
  const left = Number(T - parts.reduce((a, b) => a + b, 0n));
  rems.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  const out = parts.map(Number);
  for (let k = 0; k < left; k++) out[rems[k].i]++;
  return out;
}

function unique(ids: string[]) {
  if (ids.length === 0) throw new RangeError("member list must not be empty");
  if (new Set(ids).size !== ids.length) throw new RangeError("duplicate member id");
}

export function splitEqual(total: number, memberIds: string[]): Split {
  unique(memberIds);
  const parts = allocate(total, memberIds.map(() => 1));
  return Object.fromEntries(memberIds.map((id, i) => [id, parts[i]]));
}

export function splitByShares(total: number, weights: Record<string, number>): Split {
  const ids = Object.keys(weights);
  unique(ids);
  const parts = allocate(total, ids.map((id) => weights[id]));
  return Object.fromEntries(ids.map((id, i) => [id, parts[i]]));
}

export function splitByItems(
  items: { amount: number; memberIds: string[] }[],
  extras: { amount: number }[] = [],
): Split {
  const sub: Split = {};
  for (const it of items) {
    for (const [id, v] of Object.entries(splitEqual(it.amount, it.memberIds))) sub[id] = (sub[id] ?? 0) + v;
  }
  const extra = extras.reduce((a, e) => (nat(e.amount, "extra"), a + e.amount), 0);
  const ids = Object.keys(sub);
  unique(ids);
  const shares = extra === 0 ? ids.map(() => 0) : allocate(extra, ids.map((id) => sub[id]));
  return Object.fromEntries(ids.map((id, i) => [id, sub[id] + shares[i]]));
}

export function validateExact(total: number, amounts: Split): Split {
  nat(total, "total");
  let sum = 0;
  for (const v of Object.values(amounts)) {
    nat(v, "amount");
    sum += v;
  }
  if (sum !== total) throw new RangeError("exact amounts must sum to total");
  return { ...amounts };
}

export function netBalances(
  expenses: { payers: Split; shares: Split }[],
  settlements: Transfer[],
): Split {
  const b: Split = {};
  const add = (id: string, v: number) => {
    b[id] = (b[id] ?? 0) + v;
  };
  for (const e of expenses) {
    for (const [id, v] of Object.entries(e.payers)) {
      nat(v, "paid");
      add(id, v);
    }
    for (const [id, v] of Object.entries(e.shares)) {
      nat(v, "share");
      add(id, -v);
    }
  }
  for (const s of settlements) {
    nat(s.amount, "settlement");
    add(s.from, s.amount);
    add(s.to, -s.amount);
  }
  return b;
}

export function planTransfers(balances: Split): Transfer[] {
  const ents = Object.entries(balances);
  let sum = 0;
  for (const [, v] of ents) {
    if (!Number.isSafeInteger(v)) throw new RangeError("balance must be an integer");
    sum += v;
  }
  if (sum !== 0) throw new RangeError("balances must sum to zero");
  const byAmt = (a: [string, number], b: [string, number]) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
  const cred = ents.filter(([, v]) => v > 0).sort(byAmt);
  const debt = ents.filter(([, v]) => v < 0).map(([id, v]): [string, number] => [id, -v]).sort(byAmt);
  const out: Transfer[] = [];
  while (cred.length && debt.length) {
    const amount = Math.min(cred[0][1], debt[0][1]);
    out.push({ from: debt[0][0], to: cred[0][0], amount });
    cred[0][1] -= amount;
    debt[0][1] -= amount;
    if (cred[0][1] === 0) cred.shift();
    if (debt[0][1] === 0) debt.shift();
    cred.sort(byAmt);
    debt.sort(byAmt);
  }
  return out;
}
