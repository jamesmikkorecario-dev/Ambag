"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { settle as copy } from "@/lib/app-content-settle";
import { keepIfImage } from "@/lib/image-verify";
import { loadPlans } from "@/lib/settle/plan";
import { requireUser } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
const msg = copy.errors;

/** Postgres code → a message that names what to do. 23505: one pending payment per pair (a second tab got there first). */
const friendly = (code: string | undefined) => (code === "42501" ? msg.notAllowed : code === "23505" ? msg.duplicate : msg.generic);

function refresh(groupId: string) {
  revalidatePath(`/app/groups/${groupId}`, "layout");
  revalidatePath("/app/utang");
}

const paymentSchema = z.object({
  groupId: z.guid(),
  id: z.guid().optional(),
  fromMember: z.guid(),
  toMember: z.guid(),
  method: z.enum(["gcash", "maya", "cash"]),
  proofPath: z.string().max(200).nullable().optional(),
});

/**
 * Payer says "I paid" for the planned transfer between two members: a pending settlement the receiver confirms.
 * The amount comes from the server's plan, never from the client. An owner/treasurer recording cash for a guest
 * payer is confirmed at once when they can also act for the receiver.
 * shortcut: always the full planned amount, no partial payments; add an amount field when someone asks.
 */
export async function recordPayment(raw: unknown): Promise<Result> {
  const parsed = paymentSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.generic };
  const { groupId, fromMember, toMember, method, proofPath } = parsed.data;
  const id = parsed.data.id ?? crypto.randomUUID();
  const { supabase, user } = await requireUser();

  const [plan] = await loadPlans(supabase, user.id, [groupId]);
  if (!plan?.me) return { ok: false, error: msg.notAllowed };
  const transfer = plan.transfers.find((t) => t.from.id === fromMember && t.to.id === toMember);
  if (!transfer) return { ok: false, error: msg.stale };
  if (plan.pending.some((p) => p.from.id === fromMember && p.to.id === toMember)) return { ok: false, error: msg.duplicate };
  if (transfer.to.userId === null && method !== "cash") return { ok: false, error: msg.cashOnly };
  if (proofPath && !new RegExp(`^${groupId}/settlements/${id}\\.[a-z0-9]{1,5}$`).test(proofPath)) return { ok: false, error: msg.generic };

  if (proofPath && !(await keepIfImage(supabase, proofPath))) return { ok: false, error: msg.proofNotImage };

  const { error } = await supabase
    .from("settlements")
    .insert({ id, group_id: groupId, from_member: fromMember, to_member: toMember, amount: transfer.amount, method, proof_path: proofPath ?? null });
  if (error) return { ok: false, error: friendly(error.code) };

  const privileged = plan.me.role === "owner" || plan.me.role === "treasurer";
  const canConfirm = transfer.to.userId === user.id || (transfer.to.userId === null && privileged);
  if (transfer.from.userId === null && method === "cash" && canConfirm) {
    const { error: confirmError } = await supabase.from("settlements").update({ status: "confirmed" }).eq("id", id);
    if (confirmError) return { ok: false, error: friendly(confirmError.code) };
  }
  refresh(groupId);
  return { ok: true };
}

const resolveSchema = z.object({ groupId: z.guid(), id: z.guid(), decision: z.enum(["confirmed", "rejected"]) });

/** Receiver (or owner/treasurer for a guest) confirms or rejects a pending payment. Only confirmed payments move balances. */
export async function resolvePayment(raw: unknown): Promise<Result> {
  const parsed = resolveSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.generic };
  const { groupId, id, decision } = parsed.data;
  const { supabase } = await requireUser();
  // RLS limits the update to the receiver; zero rows back means not allowed, or no longer pending.
  const { data, error } = await supabase
    .from("settlements")
    .update({ status: decision })
    .eq("id", id)
    .eq("group_id", groupId)
    .eq("status", "pending")
    .select("id");
  if (error) return { ok: false, error: friendly(error.code) };
  if (!data.length) return { ok: false, error: msg.gone };
  refresh(groupId);
  return { ok: true };
}

const withdrawSchema = z.object({ groupId: z.guid(), id: z.guid() });

/** Payer takes back a payment that is still pending, and its proof image. */
export async function withdrawPayment(raw: unknown): Promise<Result> {
  const parsed = withdrawSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.generic };
  const { groupId, id } = parsed.data;
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("settlements").delete().eq("id", id).eq("group_id", groupId).eq("status", "pending").select("proof_path");
  if (error) return { ok: false, error: friendly(error.code) };
  if (!data.length) return { ok: false, error: msg.gone };
  const proof = data[0].proof_path;
  if (proof) await supabase.storage.from("receipts").remove([proof]);
  refresh(groupId);
  return { ok: true };
}

const forgiveSchema = z.object({ groupId: z.guid(), debtorId: z.guid(), creditorId: z.guid(), amount: z.number().int().positive() });

/**
 * Creditor (or owner/treasurer for a guest creditor) forgives what the debtor owes, as shown on the row they tapped.
 * `forgive_debt` recomputes the owed amount and refuses more than that, so a stale row can't forgive extra.
 */
export async function forgiveDebt(raw: unknown): Promise<Result> {
  const parsed = forgiveSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: msg.generic };
  const { groupId, debtorId, creditorId, amount } = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("forgive_debt", { p_group: groupId, p_debtor: debtorId, p_creditor: creditorId, p_amount: amount });
  if (error) return { ok: false, error: error.code === "42501" ? msg.notAllowed : error.code === "22023" ? msg.stale : error.code === "55000" ? msg.forgivePending : msg.generic };
  refresh(groupId);
  return { ok: true };
}
