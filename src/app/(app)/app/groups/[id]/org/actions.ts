"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/app/group-rpc";
import { org as copy } from "@/lib/app-content-org";
import { parseOptionalPeso } from "@/lib/org/amounts";
import { ORG_CATEGORIES } from "@/lib/org/categories";
import { parsePeso } from "@/lib/money/format";
import { requireUser } from "@/lib/supabase/server";

const msg = copy.errors;
const id = z.guid();
const fail = (error: string, fieldErrors?: Record<string, string>): ActionResult => ({ ok: false, error, fieldErrors });
/** Postgres code → a message that names who can do it. */
const friendly = (code: string | undefined) => (code === "42501" ? msg.forbidden : msg.generic);
// The group home shows balances and badges, so refresh the whole group, not just this page.
const refresh = (groupId: string) => revalidatePath(`/app/groups/${groupId}`, "layout");

const amountError = (): ActionResult => fail(msg.amount, { amount: msg.amount });

export async function saveBudget(raw: unknown): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, category: z.enum(ORG_CATEGORIES), amount: z.string().max(20) }).safeParse(raw);
  if (!parsed.success) return fail(msg.generic);
  const { groupId, category, amount } = parsed.data;
  const centavos = parsePeso(amount);
  if (centavos === null) return amountError();
  const { supabase } = await requireUser();
  const { error } = await supabase.from("budgets").upsert({ group_id: groupId, category, amount: centavos }, { onConflict: "group_id,category" });
  if (error) return fail(friendly(error.code));
  refresh(groupId);
  return { ok: true };
}

export async function deleteBudget(raw: unknown): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, category: z.string().max(60) }).safeParse(raw);
  if (!parsed.success) return fail(msg.generic);
  const { groupId, category } = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("budgets").delete().eq("group_id", groupId).eq("category", category);
  if (error) return fail(friendly(error.code));
  refresh(groupId);
  return { ok: true };
}

export async function createDues(raw: unknown): Promise<ActionResult> {
  const parsed = z
    .object({ groupId: id, title: z.string().trim().min(1).max(80), amount: z.string().max(20), dueOn: z.string().max(10) })
    .safeParse(raw);
  if (!parsed.success) return fail(msg.title, { title: msg.title });
  const { groupId, title, amount, dueOn } = parsed.data;
  const centavos = parsePeso(amount);
  if (centavos === null) return amountError();
  if (dueOn && Number.isNaN(Date.parse(dueOn))) return fail(msg.date, { dueOn: msg.date });
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("dues")
    .insert({ group_id: groupId, title, amount: centavos, due_on: dueOn || null, created_by: user.id });
  if (error) return fail(friendly(error.code));
  refresh(groupId);
  return { ok: true };
}

/** Owner/treasurer ticks a member off (insert) or takes it back (delete). Ticking twice is fine. */
export async function setDuesPaid(raw: unknown): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, duesId: id, memberId: id, paid: z.boolean() }).safeParse(raw);
  if (!parsed.success) return fail(msg.generic);
  const { groupId, duesId, memberId, paid } = parsed.data;
  const { supabase, user } = await requireUser();
  const table = supabase.from("dues_payments");
  const { error } = paid
    ? // group_id is filled from the dues row by a trigger; the generated insert type still requires it.
      await table.insert({ dues_id: duesId, group_id: groupId, member_id: memberId, recorded_by: user.id })
    : await table.delete().eq("dues_id", duesId).eq("member_id", memberId);
  if (error && error.code !== "23505") return fail(friendly(error.code));
  refresh(groupId);
  return { ok: true };
}

export async function reviewExpense(raw: unknown): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, expenseId: id, approve: z.boolean() }).safeParse(raw);
  if (!parsed.success) return fail(msg.generic);
  const { groupId, expenseId, approve } = parsed.data;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("review_expense", { p_expense: expenseId, p_approve: approve });
  // forbidden, own expense and no longer pending all mean "you can’t review this one".
  if (error) return fail(msg.review);
  refresh(groupId);
  return { ok: true };
}

/** Blank amount turns approvals off. */
export async function setThreshold(raw: unknown): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, amount: z.string().max(20) }).safeParse(raw);
  if (!parsed.success) return fail(msg.generic);
  const { groupId, amount } = parsed.data;
  const centavos = parseOptionalPeso(amount);
  if (centavos === undefined) return amountError();
  const { supabase } = await requireUser();
  // Generated Args can't express a nullable bigint; the function takes null to turn approvals off.
  const { error } = await supabase.rpc("set_approval_threshold", { p_group: groupId, p_amount: centavos as number });
  if (error) return fail(friendly(error.code));
  refresh(groupId);
  return { ok: true };
}
