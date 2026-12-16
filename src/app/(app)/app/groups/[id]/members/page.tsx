import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteGroup } from "@/app/(app)/app/groups/actions";
import { GroupConfirmAction } from "@/components/app/group-confirm-action";
import { GroupGuestForm } from "@/components/app/group-guest-form";
import { GroupMemberRow } from "@/components/app/group-member-row";
import { InvitePanel } from "@/components/app/invite-panel";
import { PageHeader } from "@/components/app/page-header";
import { List } from "@/components/ui/list";
import { deleteGroup as deleteCopy, group as groupCopy, members as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function MembersPage({ params }: PageProps<"/app/groups/[id]/members">) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  const [group, members, balance] = await Promise.all([
    supabase.from("groups").select("id, name").eq("id", id).maybeSingle(),
    // Seats of people who left keep the history only; they are not members any more.
    supabase.from("group_members").select("id, user_id, display_name, role").eq("group_id", id).is("left_at", null).order("created_at"),
    supabase.from("member_balances").select("member_id, balance").eq("group_id", id),
  ]);
  const me = members.data?.find((m) => m.user_id === user.id);
  if (!group.data || !me) notFound();
  const role = me.role;

  return (
    <div className="space-y-6 xl:max-w-2xl">
      <PageHeader back={{ href: `/app/groups/${id}`, label: copy.back }} title={copy.title} subtitle={groupCopy.memberCount(members.data!.length)} />
      <List label={copy.listLabel}>
        {[me, ...members.data!.filter((m) => m.id !== me.id)].map((m) => (
          <GroupMemberRow key={m.id} groupId={id} member={m} isSelf={m.id === me.id} viewerRole={role} balance={balance.data?.find((b) => b.member_id === me.id)?.balance ?? 0} />
        ))}
      </List>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{copy.inviteTitle}</h2>
        {role === "member" ? <p className="text-muted-foreground">{copy.inviteOnlyStaff}</p> : <InvitePanel groupId={id} canReset={role === "owner" || role === "treasurer"} />}
      </section>

      {role === "owner" || role === "treasurer" ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{copy.addGuestTitle}</h2>
          <GroupGuestForm groupId={id} />
        </section>
      ) : null}

      {role === "owner" ? (
        <section className="space-y-3 border-t border-dashed border-border pt-6">
          <h2 className="text-lg font-bold">{deleteCopy.title}</h2>
          <p className="max-w-[65ch] text-muted-foreground">{deleteCopy.body}</p>
          <GroupConfirmAction
            label={deleteCopy.title}
            prompt={deleteCopy.confirm(group.data.name)}
            confirmLabel={deleteCopy.confirmAction}
            action={deleteGroup.bind(null, id)}
          />
        </section>
      ) : null}
    </div>
  );
}
