import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BalanceTiles } from "@/components/app/balance-tiles";
import { BalanceAmount } from "@/components/app/group-balance";
import { InstallCard } from "@/components/app/install-card";
import { PageHeader } from "@/components/app/page-header";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { groups as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function GroupsPage() {
  const { supabase, user } = await requireUser();
  // My membership rows (RLS shows co-members too, so filter to mine) with their groups; balances come from the view.
  const { data: mine, error } = await supabase
    .from("group_members")
    .select("id, display_name, groups(id, name, kind, created_at)")
    .eq("user_id", user.id);
  const { data: balances } = await supabase.from("member_balances").select("member_id, balance").in("member_id", (mine ?? []).map((m) => m.id));
  const balanceOf = new Map(balances?.map((b) => [b.member_id, b.balance]));
  const rows = (mine ?? [])
    .flatMap((m) => (m.groups ? [{ ...m.groups, balance: balanceOf.get(m.id) ?? 0 }] : []))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const owed = rows.reduce((sum, g) => sum + Math.max(g.balance, 0), 0);
  const owe = rows.reduce((sum, g) => sum + Math.max(-g.balance, 0), 0);
  const firstName = mine?.[0]?.display_name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        subtitle={firstName ? copy.greeting(firstName) : copy.listLede}
        action={
          <Link href="/app/groups/new" className={buttonClass("primary", "sm")}>
            <Plus aria-hidden className="size-4" />
            {copy.newGroup}
          </Link>
        }
      />
      <InstallCard variant="banner" />
      {error ? (
        <p role="alert" className="text-danger">
          {copy.loadError}
        </p>
      ) : rows.length === 0 ? (
        <section className="space-y-4">
          <EmptyState title={copy.emptyTitle} body={copy.emptyBody} art={<Mascot pose="idle" size={72} />} className="py-6!" />
          <Link href="/app/groups/new" className={buttonClass("primary", "md", "w-full sm:w-auto")}>
            {copy.emptyAction}
          </Link>
        </section>
      ) : (
        <>
          <BalanceTiles owed={owed} owe={owe} owedLabel={copy.balance.owedTotal} oweLabel={copy.balance.oweTotal} />
          {/* Each group is its own pressable card: raised at rest, sinks when pressed (DESIGN §4 neu-pressable). */}
          <ul aria-label={copy.title} className="flex flex-col gap-3">
            {rows.map((g) => (
              <li key={g.id}>
                <Link href={`/app/groups/${g.id}`} className="neu-pressable flex min-h-[72px] items-center gap-3 rounded-[20px] px-4 py-3">
                  <Avatar name={g.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{g.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{copy.kind[g.kind]}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <BalanceAmount cents={g.balance} label={copy.balance[g.balance > 0 ? "owed" : g.balance < 0 ? "owe" : "even"]} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
