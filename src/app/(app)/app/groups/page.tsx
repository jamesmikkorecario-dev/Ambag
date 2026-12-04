import type { Metadata } from "next";
import Link from "next/link";
import { BalanceAmount } from "@/components/app/group-balance";
import { Mascot } from "@/components/brand/mascot";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { List, ListRow } from "@/components/ui/list";
import { groups as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function GroupsPage() {
  const { supabase, user } = await requireUser();
  // My membership rows (RLS shows co-members too, so filter to mine) with their groups; balances come from the view.
  const { data: mine, error } = await supabase
    .from("group_members")
    .select("id, groups(id, name, kind, created_at)")
    .eq("user_id", user.id);
  const { data: balances } = await supabase.from("member_balances").select("member_id, balance").in("member_id", (mine ?? []).map((m) => m.id));
  const balanceOf = new Map(balances?.map((b) => [b.member_id, b.balance]));
  const rows = (mine ?? [])
    .flatMap((m) => (m.groups ? [{ ...m.groups, balance: balanceOf.get(m.id) ?? 0 }] : []))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
        <Link href="/app/groups/new" className={buttonClass("primary", "sm")}>
          {copy.newGroup}
        </Link>
      </div>
      {error ? (
        <p role="alert" className="text-danger">
          {copy.loadError}
        </p>
      ) : rows.length === 0 ? (
        <>
          <EmptyState title={copy.emptyTitle} body={copy.emptyBody} art={<Mascot pose="idle" size={96} />} />
          <Link href="/app/groups/new" className={buttonClass("primary", "md", "mt-4 w-full sm:w-auto")}>
            {copy.emptyAction}
          </Link>
        </>
      ) : (
        <List label={copy.title}>
          {rows.map((g) => (
            <ListRow
              key={g.id}
              href={`/app/groups/${g.id}`}
              title={g.name}
              subtitle={copy.kind[g.kind]}
              trailing={<BalanceAmount cents={g.balance} label={copy.balance[g.balance > 0 ? "owed" : g.balance < 0 ? "owe" : "even"]} />}
            />
          ))}
        </List>
      )}
    </>
  );
}
