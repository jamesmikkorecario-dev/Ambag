import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { OrgApprovals } from "@/components/app/org-approvals";
import { OrgBudgets } from "@/components/app/org-budgets";
import { OrgDues } from "@/components/app/org-dues";
import { OrgTabs } from "@/components/app/org-tabs";
import { RealtimeRefresh } from "@/components/app/realtime-refresh";
import { org as copy } from "@/lib/app-content-org";
import { type BudgetUsageRow, type DuesPaymentRow, type DuesRow, type PendingExpenseRow } from "@/lib/org/db";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function OrgPage({ params }: PageProps<"/app/groups/[id]/org">) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const { supabase, user } = await requireUser();
  const db = supabase;
  const [group, members, usage, dues, payments, pending] = await Promise.all([
    db.from("groups").select("name, kind, approval_threshold").eq("id", id).maybeSingle<{ name: string; kind: string; approval_threshold: number | null }>(),
    supabase.from("group_members").select("id, user_id, display_name, role").eq("group_id", id).order("created_at").order("id"),
    db.from("budget_usage").select("category, budget, spent").eq("group_id", id).returns<BudgetUsageRow[]>(),
    db.from("dues").select("id, title, amount, due_on").eq("group_id", id).order("created_at", { ascending: false }).returns<DuesRow[]>(),
    db.from("dues_payments").select("dues_id, member_id, paid_on").eq("group_id", id).returns<DuesPaymentRow[]>(),
    db
      .from("expenses")
      .select("id, title, total, spent_on, created_by, category")
      .eq("group_id", id)
      .eq("approval_status", "pending")
      .is("deleted_at", null)
      .order("created_at")
      .returns<PendingExpenseRow[]>(),
  ]);
  // A malformed id errors, RLS hides groups you're not in, and only org groups have these tools.
  const me = members.data?.find((m) => m.user_id === user.id);
  if (!group.data || group.data.kind !== "org" || !me) notFound();
  if (members.error || usage.error || dues.error || payments.error || pending.error) {
    return (
      <p role="alert" className="text-danger">
        {copy.loadError}
      </p>
    );
  }

  const treasury = me.role === "owner" || me.role === "treasurer";
  const canReview = treasury || me.role === "officer";
  const nameOf = new Map(members.data!.flatMap((m) => (m.user_id ? [[m.user_id, m.display_name] as const] : [])));
  const waiting = pending.data!
    .filter((e) => canReview || e.created_by === user.id)
    .map((e) => ({ id: e.id, title: e.title, total: e.total, spentOn: e.spent_on, by: nameOf.get(e.created_by) ?? "?", own: e.created_by === user.id }));

  return (
    <>
      <RealtimeRefresh groupId={id} />
      <Link href={`/app/groups/${id}`} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft aria-hidden className="size-4 translate-y-px" />
        {copy.back}
      </Link>
      <h1 className="mt-1 mb-1 text-2xl font-extrabold tracking-tight">{copy.title}</h1>
      <p className="mb-4 text-sm text-muted-foreground">{group.data.name}</p>
      <OrgTabs
        panels={[
          <OrgBudgets key="budgets" groupId={id} rows={usage.data!} canEdit={treasury} />,
          <OrgDues
            key="dues"
            groupId={id}
            dues={dues.data!}
            payments={payments.data!}
            members={members.data!.map((m) => ({ id: m.id, name: m.display_name }))}
            meId={me.id}
            canEdit={treasury}
          />,
          <OrgApprovals key="approvals" groupId={id} pending={waiting} canReview={canReview} threshold={group.data.approval_threshold} canSetThreshold={treasury} />,
        ]}
      />
    </>
  );
}
