import type { Database } from "@/lib/supabase/types";

type Tables = Database["public"]["Tables"];

export type ApprovalStatus = Database["public"]["Enums"]["approval_status"];
/** `budget` is null for a category with spending but no budget; `category` is null for Uncategorized. */
export type BudgetUsageRow = { category: string | null; budget: number | null; spent: number };
export type DuesRow = Pick<Tables["dues"]["Row"], "id" | "title" | "amount" | "due_on">;
export type DuesPaymentRow = Pick<Tables["dues_payments"]["Row"], "dues_id" | "member_id" | "paid_on">;
export type PendingExpenseRow = Pick<Tables["expenses"]["Row"], "id" | "title" | "total" | "spent_on" | "created_by" | "category">;
