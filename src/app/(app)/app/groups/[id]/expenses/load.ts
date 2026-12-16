import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

/** `left`: the person left the group; the seat stays for history but isn't offered for new splits. */
export type ExpenseMember = { id: string; name: string; isMe: boolean; left: boolean };

/** Group name, members (group order) and the caller's member row. 404 when the id is bad or the caller isn't in the group (RLS). */
export async function loadGroup(groupId: string) {
  const { supabase, user } = await requireUser();
  const [{ data: group }, { data: rows }] = await Promise.all([
    supabase.from("groups").select("id, name, kind").eq("id", groupId).maybeSingle(),
    supabase.from("group_members").select("id, user_id, display_name, role, left_at").eq("group_id", groupId).order("created_at").order("id"),
  ]);
  const me = rows?.find((r) => r.user_id === user.id);
  if (!group || !rows || !me) notFound();
  const members: ExpenseMember[] = rows.map((r) => ({ id: r.id, name: r.display_name, isMe: r.user_id === user.id, left: r.left_at !== null }));
  return { supabase, user, group, members, me };
}
