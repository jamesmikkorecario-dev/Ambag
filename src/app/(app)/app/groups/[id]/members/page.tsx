import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { leaveGroup } from "@/app/(app)/app/groups/actions";
import { GroupConfirmAction } from "@/components/app/group-confirm-action";
import { GroupGuestForm } from "@/components/app/group-guest-form";
import { GroupMemberRow } from "@/components/app/group-member-row";
import { InvitePanel } from "@/components/app/invite-panel";
import { List } from "@/components/ui/list";
import { members as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function MembersPage({ params }: PageProps<"/app/groups/[id]/members">) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  const [group, members] = await Promise.all([
    supabase.from("groups").select("id").eq("id", id).maybeSingle(),
    supabase.from("group_members").select("id, user_id, display_name, role").eq("group_id", id).order("created_at"),
  ]);
  const me = members.data?.find((m) => m.user_id === user.id);
  if (!group.data || !me) notFound();
  const role = me.role;

  return (
    <div className="space-y-8">
      <div>
        <Link href={`/app/groups/${id}`} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft aria-hidden className="size-4" />
          {copy.back}
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">{copy.title}</h1>
        <List label={copy.listLabel} className="mt-2">
          {members.data!.map((m) => (
            <GroupMemberRow key={m.id} groupId={id} member={m} isSelf={m.id === me.id} viewerRole={role} />
          ))}
        </List>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{copy.inviteTitle}</h2>
        {role === "member" ? <p className="text-muted-foreground">{copy.inviteOnlyStaff}</p> : <InvitePanel groupId={id} />}
      </section>

      {role === "owner" || role === "treasurer" ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{copy.addGuestTitle}</h2>
          <GroupGuestForm groupId={id} />
        </section>
      ) : null}

      <div className="border-t border-dashed border-border pt-5">
        <GroupConfirmAction label={copy.leave} prompt={copy.leaveConfirm} confirmLabel={copy.leaveConfirmAction} action={leaveGroup.bind(null, id)} />
      </div>
    </div>
  );
}
