"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { friendlyError, type ActionResult, type MemberRole } from "@/components/app/group-rpc";
import { groups, invite, members } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

const id = z.uuid();
const name = z.string().trim().min(1).max(60);
const role = z.enum(["owner", "treasurer", "officer", "member"]);

const generic = { ok: false, error: members.errors.generic } as const;
const refresh = (groupId: string) => revalidatePath(`/app/groups/${groupId}`, "layout");

export async function createGroup(form: FormData): Promise<ActionResult> {
  const parsed = z.object({ name, kind: z.enum(["barkada", "org"]) }).safeParse({ name: form.get("name"), kind: form.get("kind") });
  if (!parsed.success) {
    return { ok: false, error: groups.form.nameInvalid, fieldErrors: { name: groups.form.nameInvalid } };
  }
  const { supabase } = await requireUser();
  // The on_group_created trigger adds the creator as owner.
  const { data, error } = await supabase.from("groups").insert(parsed.data).select("id").single();
  if (error) return { ok: false, error: groups.form.error };
  revalidatePath("/app/groups");
  redirect(`/app/groups/${data.id}`);
}

export async function addGuest(groupId: string, form: FormData): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, name }).safeParse({ groupId, name: form.get("name") });
  if (!parsed.success) {
    return { ok: false, error: members.guestNameInvalid, fieldErrors: { name: members.guestNameInvalid } };
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.from("group_members").insert({ group_id: parsed.data.groupId, display_name: parsed.data.name });
  if (error) return { ok: false, error: friendlyError(error.message) };
  refresh(groupId);
  return { ok: true };
}

export async function createInvite(groupId: string, memberId?: string): Promise<ActionResult<{ token: string; expiresAt: string }>> {
  const parsed = z.object({ groupId: id, memberId: id.optional() }).safeParse({ groupId, memberId });
  if (!parsed.success) return generic;
  const { supabase } = await requireUser();
  const { data: token, error } = await supabase.rpc("create_invite", { p_group: parsed.data.groupId, p_member: parsed.data.memberId });
  if (error || !token) return { ok: false, error: invite.error };
  const { data } = await supabase.from("invites").select("expires_at").eq("token", token).single();
  return { ok: true, token, expiresAt: data?.expires_at ?? new Date(Date.now() + 7 * 864e5).toISOString() };
}

export async function setMemberRole(groupId: string, memberId: string, newRole: MemberRole): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, memberId: id, role }).safeParse({ groupId, memberId, role: newRole });
  if (!parsed.success) return generic;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("group_members")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.memberId)
    .eq("group_id", parsed.data.groupId)
    .select("id");
  if (error) return { ok: false, error: friendlyError(error.message) };
  // RLS hides rows from non-owners, so an update that touches nothing means "not allowed".
  if (!data.length) return { ok: false, error: members.errors.forbidden };
  refresh(groupId);
  return { ok: true };
}

export async function removeMember(groupId: string, memberId: string): Promise<ActionResult> {
  if (!id.safeParse(groupId).success || !id.safeParse(memberId).success) return generic;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("remove_member", { p_member: memberId });
  if (error) return { ok: false, error: friendlyError(error.message) };
  refresh(groupId);
  return { ok: true };
}

export async function leaveGroup(groupId: string): Promise<ActionResult> {
  if (!id.safeParse(groupId).success) return generic;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("leave_group", { p_group: groupId });
  if (error) return { ok: false, error: friendlyError(error.message) };
  revalidatePath("/app/groups");
  redirect("/app/groups");
}
