import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

// shortcut: budgets, dues, approval columns and their RPCs are newer than the generated types, so they are queried untyped (rows typed below). Drop this after `npm run db:types`.
export const orgDb = (supabase: SupabaseClient<Database>) => supabase as unknown as SupabaseClient;

export type ApprovalStatus = "not_needed" | "pending" | "approved" | "rejected";
/** `budget` is null for a category with spending but no budget; `category` is null for Uncategorized. */
export type BudgetUsageRow = { category: string | null; budget: number | null; spent: number };
export type DuesRow = { id: string; title: string; amount: number; due_on: string | null };
export type DuesPaymentRow = { dues_id: string; member_id: string; paid_on: string };
export type PendingExpenseRow = { id: string; title: string; total: number; spent_on: string; created_by: string; category: string | null };
