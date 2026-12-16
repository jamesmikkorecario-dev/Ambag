"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { expenseErrors as msg } from "@/lib/app-content-expense";
import { buildExpense, expenseInputSchema } from "@/lib/expense/build";
import { keepIfImage } from "@/lib/image-verify";
import { createClient, requireUser } from "@/lib/supabase/server";

export type ExpenseResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string>; expired?: true };

/** Postgres code → a message that names what to do. */
function friendly(code: string | undefined) {
  if (code === "40001") return msg.stale;
  if (code === "42501") return msg.notAllowed;
  if (code === "23514" || code === "23503") return msg.mismatch;
  return msg.saveFailed;
}

/** Recomputes every share from the raw form input; client-computed shares are never sent or trusted. */
export async function saveExpense(raw: unknown): Promise<ExpenseResult> {
  const parsed = expenseInputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.saveFailed };
  const input = parsed.data;
  // Answer an expired session in place (requireUser would redirect and the form could not keep the draft).
  if (!(await (await createClient()).auth.getClaims()).data?.claims?.sub) return { ok: false, error: msg.sessionExpired, expired: true };
  const { supabase } = await requireUser();

  // Same order as the page, so leftover centavos land on the same members as in the preview.
  const { data: members } = await supabase
    .from("group_members")
    .select("id")
    .eq("group_id", input.groupId)
    .order("created_at")
    .order("id");
  if (!members?.length) return { ok: false, error: msg.notInGroup };

  let keepReceipt: string | null = null;
  if (input.id) {
    const { data: existing } = await supabase.from("expenses").select("group_id, deleted_at, receipt_path").eq("id", input.id).maybeSingle();
    if (existing && (existing.group_id !== input.groupId || existing.deleted_at)) return { ok: false, error: msg.notFound };
    keepReceipt = existing?.receipt_path ?? null;
  }

  const built = buildExpense(input, members.map((m) => m.id));
  if (!built.payload) return { ok: false, error: msg.fixFields, fieldErrors: built.errors };

  if (input.receiptPath && !(await keepIfImage(supabase, input.receiptPath))) return { ok: false, error: msg.receiptInvalid };

  // save_expense overwrites receipt_path, so an edit without a new scan must send the stored one back.
  const payload = input.receiptPath || !keepReceipt ? built.payload : { ...built.payload, receipt_path: keepReceipt };
  const { error } = await supabase.rpc("save_expense", { p: payload });
  if (error) return { ok: false, error: friendly(error.code) };
  revalidatePath(`/app/groups/${input.groupId}`);
  return { ok: true };
}

const deleteSchema = z.object({ groupId: z.guid(), expenseId: z.guid() });

/** Soft delete: balances ignore rows with deleted_at, history stays auditable. */
export async function deleteExpense(raw: unknown): Promise<ExpenseResult> {
  const parsed = deleteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.deleteFailed };
  const { groupId, expenseId } = parsed.data;
  const { supabase } = await requireUser();
  // RLS limits the update to the creator or an owner/treasurer; zero rows back means not allowed (or already gone).
  const { data, error } = await supabase
    .from("expenses")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", expenseId)
    .eq("group_id", groupId)
    .is("deleted_at", null)
    .select("id");
  if (error) return { ok: false, error: msg.deleteFailed };
  if (!data.length) return { ok: false, error: msg.notAllowed };
  revalidatePath(`/app/groups/${groupId}`);
  return { ok: true };
}
