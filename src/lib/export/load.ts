import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/types";

export type ExportExpense = {
  id: string;
  title: string;
  total: number;
  spent_on: string;
  split_mode: string;
  category: string | null;
  receipt_path: string | null;
  created_by: string;
  approval_status: string;
  expense_payers: { member_id: string; amount: number }[];
  expense_shares: { member_id: string; amount: number }[];
};
export type ExportMember = { id: string; user_id: string | null; display_name: string; role: string };
export type ExportSettlement = { from_member: string; to_member: string; amount: number; method: string; self_confirmed: boolean };
export type ExportData = {
  group: { name: string; kind: string };
  members: ExportMember[];
  expenses: ExportExpense[];
  settlements: ExportSettlement[];
  budgets: Map<string, number>;
  dues: { id: string; title: string; amount: number; due_on: string | null; paid: number }[];
  /** Expenses waiting for approval: not counted above, so the report and CSV say how many are left out. */
  pending: number;
};

/** Counted = what member_balances counts: not deleted, and approved or never needing approval. */
export async function loadExport(db: SupabaseClient<Database>, groupId: string): Promise<ExportData | null> {
  if (!z.guid().safeParse(groupId).success) return null;
  const group = await db.from("groups").select("name, kind").eq("id", groupId).maybeSingle();
  if (!group.data) return null;
  const org = group.data.kind === "org";
  const [members, expenses, settlements, budgets, dues, payments, pending] = await Promise.all([
    db.from("group_members").select("id, user_id, display_name, role").eq("group_id", groupId).order("created_at"),
    db
      .from("expenses")
      .select("id, title, total, spent_on, split_mode, category, receipt_path, created_by, approval_status, expense_payers(member_id, amount), expense_shares(member_id, amount)")
      .eq("group_id", groupId)
      .is("deleted_at", null)
      .in("approval_status", ["not_needed", "approved"])
      .order("spent_on")
      .order("created_at"),
    db.from("settlements").select("from_member, to_member, amount, method, self_confirmed").eq("group_id", groupId).eq("status", "confirmed"),
    org ? db.from("budget_usage").select("category, budget").eq("group_id", groupId) : null,
    org ? db.from("dues").select("id, title, amount, due_on").eq("group_id", groupId).order("created_at") : null,
    org ? db.from("dues_payments").select("dues_id, dues!inner(group_id)").eq("dues.group_id", groupId) : null,
    org ? db.from("expenses").select("id", { count: "exact", head: true }).eq("group_id", groupId).is("deleted_at", null).eq("approval_status", "pending") : null,
  ]);
  for (const r of [members, expenses, settlements, budgets, dues, payments, pending]) if (r?.error) throw new Error(r.error.message);
  const paidCount = new Map<string, number>();
  for (const p of payments?.data ?? []) paidCount.set(p.dues_id, (paidCount.get(p.dues_id) ?? 0) + 1);
  return {
    group: group.data as ExportData["group"],
    members: members.data as ExportMember[],
    expenses: expenses.data as ExportExpense[],
    settlements: settlements.data as ExportSettlement[],
    budgets: new Map((budgets?.data ?? []).filter((b) => b.budget != null).map((b) => [b.category as string, Number(b.budget)])),
    dues: (dues?.data ?? []).map((d) => ({ ...d, paid: paidCount.get(d.id) ?? 0 })),
    pending: pending?.count ?? 0,
  };
}

/** Per member: paid and share over counted expenses; balance also nets confirmed settlements (same sign as member_balances: + is owed to them). */
export function memberSummary({ members, expenses, settlements }: Pick<ExportData, "members" | "expenses" | "settlements">) {
  const row = new Map(members.map((m) => [m.id, { name: m.display_name, paid: 0, share: 0, balance: 0 }]));
  for (const e of expenses) {
    for (const p of e.expense_payers) row.get(p.member_id)!.paid += p.amount;
    for (const s of e.expense_shares) row.get(s.member_id)!.share += s.amount;
  }
  for (const r of row.values()) r.balance = r.paid - r.share;
  for (const s of settlements) {
    row.get(s.from_member)!.balance += s.amount;
    row.get(s.to_member)!.balance -= s.amount;
  }
  return [...row.values()];
}

export const paidByNames = (e: ExportExpense, members: ExportMember[]) =>
  e.expense_payers.map((p) => members.find((m) => m.id === p.member_id)?.display_name ?? "?").join(", ");
