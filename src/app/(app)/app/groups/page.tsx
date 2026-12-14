import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BalanceTiles, SettledPanel } from "@/components/app/balance-tiles";
import { GroupSearch } from "@/components/app/group-search";
import { InstallCard } from "@/components/app/install-card";
import { PageHeader } from "@/components/app/page-header";
import { SetupChecklist } from "@/components/app/setup-checklist";
import { Mascot } from "@/components/brand/mascot";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { groups as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function GroupsPage() {
  const { supabase, user } = await requireUser();
  // My membership rows (RLS shows co-members too, so filter to mine) with their groups; balances come from the view.
  const [{ data: mine, error }, { data: profile }] = await Promise.all([
    supabase.from("group_members").select("id, display_name, groups(id, name, kind, created_at)").eq("user_id", user.id),
    supabase.from("profiles").select("gcash_number, maya_number, qr_payload, setup_dismissed_at").eq("user_id", user.id).maybeSingle(),
  ]);
  const myGroupIds = (mine ?? []).flatMap((m) => (m.groups ? [m.groups.id] : []));
  // Checklist facts: someone besides me in a group (guest or another account), and any live expense. Skipped without groups.
  const [{ data: balances }, { data: others }, { data: spent }] = await Promise.all([
    supabase.from("member_balances").select("member_id, balance").in("member_id", (mine ?? []).map((m) => m.id)),
    myGroupIds.length ? supabase.from("group_members").select("id").in("group_id", myGroupIds).or(`user_id.is.null,user_id.neq.${user.id}`).limit(1) : { data: [] },
    myGroupIds.length ? supabase.from("expenses").select("id").in("group_id", myGroupIds).is("deleted_at", null).limit(1) : { data: [] },
  ]);
  const balanceOf = new Map(balances?.map((b) => [b.member_id, b.balance]));
  const rows = (mine ?? [])
    .flatMap((m) => (m.groups ? [{ ...m.groups, balance: balanceOf.get(m.id) ?? 0 }] : []))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const owed = rows.reduce((sum, g) => sum + Math.max(g.balance, 0), 0);
  const owe = rows.reduce((sum, g) => sum + Math.max(-g.balance, 0), 0);
  const firstGroup = rows[0] ? `/app/groups/${rows[0].id}` : null;
  const checklist = profile && !profile.setup_dismissed_at && (
    <SetupChecklist
      pay={!!(profile.gcash_number || profile.maya_number || profile.qr_payload)}
      invite={!!others?.length}
      expense={!!spent?.length}
      payHref="/app/profile"
      inviteHref={firstGroup ? `${firstGroup}/members` : "/app/groups/new"}
      expenseHref={firstGroup ? `${firstGroup}/expenses/new` : "/app/groups/new"}
    />
  );
  const firstName = mine?.[0]?.display_name.trim().split(/\s+/)[0];

  return (
    // xl: the checklist moves beside the groups; once hidden, the groups use the full width (two columns of cards).
    <div data-wide className={`space-y-6 ${checklist ? "xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-x-8 xl:gap-y-6 xl:space-y-0" : ""}`}>
      <div className="xl:col-span-2">
        <PageHeader
          title={copy.title}
          subtitle={firstName ? copy.greeting(firstName) : undefined}
          action={
            <Link href="/app/groups/new" className={buttonClass("primary", "sm")}>
              <Plus aria-hidden className="size-4" />
              {copy.newGroup}
            </Link>
          }
        />
      </div>
      <div className="@container space-y-6">
        {/* The checklist carries its own install step; the banner only stands in once it is hidden. */}
        {!checklist && <InstallCard variant="banner" />}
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
          <GroupSearch rows={rows} tiles={owed || owe ? <BalanceTiles owed={owed} owe={owe} owedLabel={copy.balance.owedTotal} oweLabel={copy.balance.oweTotal} /> : <SettledPanel />} />
        )}
      </div>
      {/* After the groups in the DOM: setup is a nudge, not the first thing read. */}
      {checklist}
    </div>
  );
}
