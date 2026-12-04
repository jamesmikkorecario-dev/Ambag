import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BalanceAmount } from "@/components/app/group-balance";
import { RealtimeRefresh } from "@/components/app/realtime-refresh";
import { ExportLinks } from "@/components/app/export-links";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { List, ListRow } from "@/components/ui/list";
import { group as copy, groups } from "@/lib/app-content";
import { org } from "@/lib/app-content-org";
import { settle } from "@/lib/app-content-settle";
import { formatCentavos } from "@/lib/money/format";
import { requireUser } from "@/lib/supabase/server";

const shortDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: PageProps<"/app/groups/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("groups").select("name").eq("id", id).maybeSingle();
  return { title: `${data?.name ?? copy.back} · Ambag` };
}

export default async function GroupPage({ params }: PageProps<"/app/groups/[id]">) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  const [group, members, balances, expenses, pending] = await Promise.all([
    supabase.from("groups").select("name, kind").eq("id", id).maybeSingle(),
    supabase.from("group_members").select("id, user_id, display_name, role").eq("group_id", id).order("created_at"),
    supabase.from("member_balances").select("member_id, balance").eq("group_id", id),
    supabase
      .from("expenses")
      .select("id, title, total, spent_on, approval_status, expense_payers(member_id, amount)")
      .eq("group_id", id)
      .is("deleted_at", null)
      .order("spent_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("settlements").select("to_member").eq("group_id", id).eq("status", "pending"),
  ]);
  // A malformed id errors, and RLS hides groups you're not in: both are "not found".
  if (!group.data) notFound();
  if (members.error || balances.error || expenses.error || pending.error) {
    return (
      <p role="alert" className="text-danger">
        {copy.loadError}
      </p>
    );
  }

  const isOrg = group.data.kind === "org";
  // Org expenses not counted yet (waiting for approval, or rejected); barkada expenses are always 'not_needed'.
  const held = new Map<string, "pending" | "rejected">();
  for (const e of expenses.data) if (e.approval_status === "pending" || e.approval_status === "rejected") held.set(e.id, e.approval_status);

  const balanceOf = new Map(balances.data.map((b) => [b.member_id, b.balance]));
  const nameOf = new Map(members.data.map((m) => [m.id, m.display_name]));
  const me = members.data.find((m) => m.user_id === user.id);
  const mine = me ? (balanceOf.get(me.id) ?? 0) : 0;
  const total = expenses.data.reduce((sum, e) => (held.has(e.id) ? sum : sum + e.total), 0);
  // Pending payments you can confirm: addressed to you, or to a guest you're owner/treasurer for.
  const privileged = me?.role === "owner" || me?.role === "treasurer";
  const waiting = pending.data.filter((s) => {
    const to = members.data.find((m) => m.id === s.to_member);
    return to && (to.user_id === user.id || (to.user_id === null && privileged));
  }).length;
  const headline = mine > 0 ? copy.owed(formatCentavos(mine)) : mine < 0 ? copy.owe(formatCentavos(-mine)) : copy.even;

  const paidBy = (payers: { member_id: string; amount: number }[]) => {
    const [first, ...rest] = [...payers].sort((a, b) => b.amount - a.amount);
    const name = nameOf.get(first?.member_id ?? "") ?? "?";
    return rest.length ? copy.paidByAndOthers(name, rest.length) : copy.paidBy(name);
  };

  return (
    <>
      <RealtimeRefresh groupId={id} />
      <Link href="/app/groups" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft aria-hidden className="size-4" />
        {copy.back}
      </Link>
      <h1 className="mt-1 mb-1 text-2xl font-bold tracking-[-0.02em]">{group.data.name}</h1>
      <p className="mb-4 text-sm text-muted-foreground">{groups.kind[group.data.kind]}</p>

      <Card className="mb-8 flex flex-col gap-4 sm:p-6">
        <div>
          <p className={`text-2xl font-bold tracking-[-0.02em] ${mine > 0 ? "text-success" : mine < 0 ? "text-accent" : ""}`}>{headline}</p>
          <p className="mt-1 text-sm text-muted-foreground">{copy.totalSpent(formatCentavos(total))}</p>
          {waiting ? (
            <p className="mt-1 text-sm font-semibold">
              <Link href={`/app/groups/${id}/settle`} className="underline underline-offset-2 hover:text-accent">
                {settle.waitingOnYou(waiting)}
              </Link>
            </p>
          ) : null}
        </div>
        {members.data.length === 1 ? (
          <div className="neu-inset rounded-2xl p-4">
            <p className="font-semibold">{copy.inviteTitle}</p>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">{copy.inviteBody}</p>
            <Link href={`/app/groups/${id}/members`} className={buttonClass("primary", "sm")}>
              {copy.inviteAction}
            </Link>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {isOrg ? (
            <Link href={`/app/groups/${id}/org`} className={buttonClass("soft", "md")}>
              {org.entry}
            </Link>
          ) : null}
          <Link href={`/app/groups/${id}/settle`} className={buttonClass("soft", "md")}>
            {settle.entry}
          </Link>
          <Link href={`/app/groups/${id}/expenses/new`} className={buttonClass("primary", "md")}>
            {copy.addExpense}
          </Link>
        </div>
      </Card>

      <h2 className="mb-1 text-xl font-bold tracking-[-0.02em]">{copy.expensesTitle}</h2>
      {expenses.data.length === 0 ? (
        <EmptyState title={copy.expensesEmptyTitle} body={copy.expensesEmptyBody} art={<Mascot pose="sleepy" size={96} />} className="mt-3" />
      ) : (
        <List label={copy.expensesTitle}>
          {expenses.data.map((e) => (
            <ListRow
              key={e.id}
              href={`/app/groups/${id}/expenses/${e.id}`}
              title={e.title}
              subtitle={`${shortDate(e.spent_on)} · ${paidBy(e.expense_payers)}`}
              trailing={
                <>
                  <span className="block font-semibold">{formatCentavos(e.total)}</span>
                  {held.has(e.id) ? <span className="block text-xs font-semibold text-muted-foreground">{org.badges[held.get(e.id)!]}</span> : null}
                </>
              }
            />
          ))}
        </List>
      )}

      <div className="mt-8 mb-1 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.peopleTitle}</h2>
        <Link href={`/app/groups/${id}/members`} className={buttonClass("soft", "sm")}>
          {copy.manageMembers}
        </Link>
      </div>
      <List label={copy.peopleTitle}>
        {members.data.map((m) => (
          <ListRow
            key={m.id}
            leading={<Avatar name={m.display_name} />}
            title={m.id === me?.id ? `${m.display_name} (${copy.you})` : m.display_name}
            trailing={<BalanceAmount cents={balanceOf.get(m.id) ?? 0} />}
          />
        ))}
      </List>

      {/* Records for treasurers and anyone who wants a copy: secondary, so below the day-to-day content. */}
      <div className="mt-8 flex flex-wrap gap-3">
        <ExportLinks groupId={id} />
      </div>
    </>
  );
}
