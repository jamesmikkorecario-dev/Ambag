import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { InviteJoinForm } from "@/components/app/invite-join-form";
import { Mascot } from "@/components/brand/mascot";
import { join as copy } from "@/lib/app-content";
import { joinPreview } from "@/lib/app-content-invite";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag`, robots: { index: false } };

export default async function JoinPage({ params }: PageProps<"/app/join/[token]">) {
  const { token } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("invite_preview", { p_token: token });
  const invite = data?.[0];
  // Already in (also after Back from a successful join): straight to the group.
  if (invite?.already_member) redirect(`/app/groups/${invite.group_id}`);
  return (
    <div className="xl:max-w-2xl">
      <Mascot pose="wave" size={96} />
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{invite ? joinPreview.title(invite.group_name) : copy.title}</h1>
      <p className="mt-1 mb-6 max-w-[46ch] text-sm text-muted-foreground">
        {!invite ? joinPreview.expired : invite.removed ? joinPreview.removed : joinPreview.body(invite.inviter_name)}
      </p>
      <InviteJoinForm token={token} canJoin={!!invite && !invite.removed} />
    </div>
  );
}
