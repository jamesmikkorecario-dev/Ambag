import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BalanceAmount } from "@/components/app/group-balance";
import { Mascot } from "@/components/brand/mascot";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { groups as copy } from "@/lib/app-content";
import { formatCentavos } from "@/lib/money/format";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

// Flat tints (never a neu shadow on them); a group keeps its tint because it is derived from its name.
const tints = ["bg-accent-soft text-accent", "bg-success-soft text-success", "bg-panel text-foreground"];
const tintOf = (name: string) => tints[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % tints.length];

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
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{copy.title}</h1>
          <p className="mt-1 text-muted-foreground">{firstName ? copy.greeting(firstName) : copy.listLede}</p>
        </div>
        <Link href="/app/groups/new" className={buttonClass("primary", "sm")}>
          <Plus aria-hidden className="size-4" />
          {copy.newGroup}
        </Link>
      </div>
      {error ? (
        <p role="alert" className="text-danger">
          {copy.loadError}
        </p>
      ) : rows.length === 0 ? (
        <section className="space-y-4">
          <EmptyState title={copy.emptyTitle} body={copy.emptyBody} art={<Mascot pose="idle" size={96} />} />
          <Link href="/app/groups/new" className={buttonClass("primary", "md", "w-full sm:w-auto")}>
            {copy.emptyAction}
          </Link>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-success-soft p-4 sm:p-5">
              <p className="text-xl font-extrabold tracking-tight text-success sm:text-2xl">{owed ? `+${formatCentavos(owed)}` : formatCentavos(0)}</p>
              <p className="text-sm text-foreground">{copy.balance.owed}</p>
            </div>
            <div className="rounded-[20px] bg-accent-soft p-4 sm:p-5">
              <p className="text-xl font-extrabold tracking-tight text-accent sm:text-2xl">{owe ? `−${formatCentavos(owe)}` : formatCentavos(0)}</p>
              <p className="text-sm text-foreground">{copy.balance.owe}</p>
            </div>
          </div>
          <ul aria-label={copy.title} className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-panel">
            {rows.map((g) => (
              <li key={g.id}>
                <Link href={`/app/groups/${g.id}`} className="group flex min-h-[72px] items-center gap-3 px-4 py-3 hover:bg-foreground/5">
                  <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-xl text-lg font-extrabold ${tintOf(g.name)}`}>
                    {[...g.name.trim()][0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{g.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{copy.kind[g.kind]}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <BalanceAmount cents={g.balance} label={copy.balance[g.balance > 0 ? "owed" : g.balance < 0 ? "owe" : "even"]} />
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
