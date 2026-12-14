import { Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BalanceAmount } from "@/components/app/group-balance";
import { PageHeader } from "@/components/app/page-header";
import { RealtimeRefresh } from "@/components/app/realtime-refresh";
import { ExportLinks } from "@/components/app/export-links";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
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

  const payerOf = (payers: { member_id: string; amount: number }[]) => {
    const [first, ...rest] = [...payers].sort((a, b) => b.amount - a.amount);
    const name = nameOf.get(first?.member_id ?? "") ?? "?";
    return { name, line: rest.length ? copy.paidByAndOthers(name, rest.length) : copy.paidBy(name) };
  };
  const tint = mine > 0 ? "bg-success-soft" : mine < 0 ? "bg-accent-soft" : "neu-raised";

  return (
    // xl: summary, actions and expenses on the left; balances and exports in a side column. DOM order is the phone order.
    <div data-wide className="space-y-6 xl:grid xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start xl:gap-x-8 xl:space-y-0 xl:gap-y-6">
      <RealtimeRefresh groupId={id} />
      <div className="xl:col-span-2">
        <PageHeader
          back={{ href: "/app/groups", label: copy.back }}
          title={group.data.name}
          subtitle={groups.kind[group.data.kind]}
          action={
            <Link href={`/app/groups/${id}/members`} className={buttonClass("soft", "sm")}>
              <Users aria-hidden />
              {copy.manageMembers}
            </Link>
          }
        />
      </div>

      <div className="space-y-6">
        <section className="space-y-4">
          <div className={`rounded-[28px] p-5 sm:p-6 ${tint}`}>
            <p className={`text-3xl font-extrabold tracking-tight ${mine > 0 ? "text-success" : mine < 0 ? "text-accent" : ""}`}>{headline}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {copy.totalSpent(formatCentavos(total))} · {copy.memberCount(members.data.length)}
            </p>
            {waiting ? (
              <p className="mt-3 text-sm font-semibold">
                <Link href={`/app/groups/${id}/settle`} className="underline underline-offset-2 hover:text-accent">
                  {settle.waitingOnYou(waiting)}
                </Link>
              </p>
            ) : null}
          </div>
          {members.data.length === 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">{copy.inviteTitle}</p>
                <p className="text-sm text-muted-foreground">{copy.inviteBody}</p>
              </div>
              <Link href={`/app/groups/${id}/members`} className={buttonClass("primary", "sm")}>
                {copy.inviteAction}
              </Link>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Link href={`/app/groups/${id}/expenses/new`} className={buttonClass("primary", "md", "flex-1 sm:flex-none")}>
              <Plus aria-hidden />
              {copy.addExpense}
            </Link>
            <Link href={`/app/groups/${id}/settle`} className={buttonClass("soft", "md", "flex-1 sm:flex-none")}>
              {settle.entry}
            </Link>
            {isOrg ? (
              <Link href={`/app/groups/${id}/org`} className={buttonClass("soft", "md", "flex-1 sm:flex-none")}>
                {org.entry}
              </Link>
            ) : null}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">{copy.expensesTitle}</h2>
          {expenses.data.length === 0 ? (
            <EmptyState title={copy.expensesEmptyTitle} art={<Mascot pose="sleepy" size={72} />} className="py-6!" />
          ) : (
            <List label={copy.expensesTitle}>
              {expenses.data.map((e) => {
                const payer = payerOf(e.expense_payers);
                return (
                  <ListRow
                    key={e.id}
                    href={`/app/groups/${id}/expenses/${e.id}`}
                    leading={<Avatar name={payer.name} size="sm" />}
                    title={e.title}
                    subtitle={`${shortDate(e.spent_on)} · ${payer.line}`}
                    trailing={
                      <>
                        <span className="block font-semibold">{formatCentavos(e.total)}</span>
                        {held.has(e.id) ? <span className="block text-xs font-semibold text-muted-foreground">{org.badges[held.get(e.id)!]}</span> : null}
                      </>
                    }
                  />
                );
              })}
            </List>
          )}
        </section>
      </div>

      {/* Side column has no card of its own, so a full-height rule separates it from the expenses. */}
      <div className="space-y-6 xl:self-stretch xl:border-l xl:border-muted-foreground/30 xl:pl-8">
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{copy.peopleTitle}</h2>
          <List label={copy.peopleTitle}>
            {members.data.map((m) => (
              <ListRow
                key={m.id}
                leading={<Avatar name={m.display_name} size="sm" />}
                title={m.id === me?.id ? `${m.display_name} (${copy.you})` : m.display_name}
                trailing={<BalanceAmount cents={balanceOf.get(m.id) ?? 0} />}
              />
            ))}
          </List>
        </section>

        {/* Records for treasurers and anyone who wants a copy: secondary, so below the day-to-day content. */}
        <div className="flex flex-wrap gap-3 border-t border-dashed border-border pt-5">
          <ExportLinks groupId={id} />
        </div>
      </div>
    </div>
  );
}
