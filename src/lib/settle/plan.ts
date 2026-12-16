import type { SupabaseClient } from "@supabase/supabase-js";
import { planTransfers } from "@/lib/money";
import type { Database } from "@/lib/supabase/types";

export type PlanMember = { id: string; userId: string | null; name: string; role: Database["public"]["Enums"]["member_role"] };
export type PlanTransfer = { from: PlanMember; to: PlanMember; amount: number };
export type PendingSettlement = {
  id: string;
  from: PlanMember;
  to: PlanMember;
  amount: number;
  method: Database["public"]["Enums"]["settlement_method"];
  proofPath: string | null;
  createdAt: string;
};
export type GroupPlan = {
  groupId: string;
  groupName: string;
  members: PlanMember[];
  /** The caller's member row in this group (null only if RLS let them see a group they're not in, which can't happen). */
  me: PlanMember | null;
  /** member id → confirmed balance in centavos (+ gets back, − owes). */
  balances: Record<string, number>;
  /** Fewest-transfers plan from confirmed balances. Pending settlements are listed separately, not subtracted. */
  transfers: PlanTransfer[];
  pending: PendingSettlement[];
};

export type RejectedSettlement = { id: string; to: PlanMember; amount: number; rejectedAt: string };

export const REJECTED_NOTICE_DAYS = 14;

/** The payer's own payments a receiver rejected recently, while that debt is still open and not yet re-sent. */
export async function loadRejected(supabase: SupabaseClient<Database>, plan: GroupPlan): Promise<RejectedSettlement[]> {
  if (!plan.me) return [];
  const since = new Date(Date.now() - REJECTED_NOTICE_DAYS * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("settlements")
    .select("id, to_member, amount, updated_at")
    .eq("group_id", plan.groupId)
    .eq("from_member", plan.me.id)
    .eq("status", "rejected")
    .gte("updated_at", since)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  const byId = new Map(plan.members.map((m) => [m.id, m]));
  return data
    .filter(
      (s) =>
        byId.has(s.to_member) &&
        plan.transfers.some((t) => t.from.id === plan.me!.id && t.to.id === s.to_member) &&
        !plan.pending.some((p) => p.from.id === plan.me!.id && p.to.id === s.to_member),
    )
    // One notice per receiver: the latest rejection.
    .filter((s, i, all) => all.findIndex((x) => x.to_member === s.to_member) === i)
    .map((s) => ({ id: s.id, to: byId.get(s.to_member)!, amount: s.amount, rejectedAt: s.updated_at }));
}

/**
 * Everything settle-up and utang screens need for the given groups, in 4 queries total (RLS scopes them to the caller).
 * Shared contract for R2: don't recompute balances elsewhere.
 */
export async function loadPlans(supabase: SupabaseClient<Database>, userId: string, groupIds?: string[]): Promise<GroupPlan[]> {
  let groupsQ = supabase.from("groups").select("id, name");
  if (groupIds) groupsQ = groupsQ.in("id", groupIds);
  const { data: groups, error: gErr } = await groupsQ;
  if (gErr) throw gErr;
  const ids = groups.map((g) => g.id);
  if (ids.length === 0) return [];

  const [members, balances, pending] = await Promise.all([
    supabase.from("group_members").select("id, group_id, user_id, display_name, role").in("group_id", ids),
    supabase.from("member_balances").select("group_id, member_id, balance").in("group_id", ids),
    supabase
      .from("settlements")
      .select("id, group_id, from_member, to_member, amount, method, proof_path, created_at")
      .in("group_id", ids)
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
  ]);
  for (const r of [members, balances, pending]) if (r.error) throw r.error;

  return groups.map((g) => {
    const ms: PlanMember[] = members.data!
      .filter((m) => m.group_id === g.id)
      .map((m) => ({ id: m.id, userId: m.user_id, name: m.display_name, role: m.role }));
    const byId = new Map(ms.map((m) => [m.id, m]));
    const bal: Record<string, number> = {};
    for (const b of balances.data!) if (b.group_id === g.id && b.member_id && byId.has(b.member_id)) bal[b.member_id] = b.balance ?? 0;
    return {
      groupId: g.id,
      groupName: g.name,
      members: ms,
      me: ms.find((m) => m.userId === userId) ?? null,
      balances: bal,
      transfers: planTransfers(bal).map((t) => ({ from: byId.get(t.from)!, to: byId.get(t.to)!, amount: t.amount })),
      pending: pending
        .data!.filter((s) => s.group_id === g.id)
        .map((s) => ({
          id: s.id,
          from: byId.get(s.from_member)!,
          to: byId.get(s.to_member)!,
          amount: s.amount,
          method: s.method,
          proofPath: s.proof_path,
          createdAt: s.created_at,
        })),
    };
  });
}
