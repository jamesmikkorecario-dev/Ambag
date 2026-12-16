"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { friendlyError, type ActionResult, type MemberRole } from "@/components/app/group-rpc";
import { deleteGroup as deleteCopy, groups, invite, members } from "@/lib/app-content";
import { inviteLinks } from "@/lib/app-content-invite";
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
  if (error) {
    // 23505: another active member already has this name (case and outer spaces ignored).
    if (error.code === "23505") return { ok: false, error: inviteLinks.duplicateName, fieldErrors: { name: inviteLinks.duplicateName } };
    return { ok: false, error: friendlyError(error.message) };
  }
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

/** Owner/treasurer: every existing invite link of the group stops working. */
export async function resetInviteLink(groupId: string): Promise<ActionResult> {
  if (!id.safeParse(groupId).success) return generic;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reset_invite_link", { p_group: groupId });
  if (error) return { ok: false, error: error.code === "42501" ? inviteLinks.resetForbidden : inviteLinks.resetError };
  refresh(groupId);
  return { ok: true };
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

type Storage = SupabaseClient["storage"];

/** Every object path under `prefix` in the receipts bucket (receipts/ and settlements/ folders), paged. */
async function listReceipts(storage: Storage, prefix: string): Promise<string[]> {
  const bucket = storage.from("receipts");
  const paths: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const o of data) {
      if (o.id) paths.push(`${prefix}/${o.name}`);
      else paths.push(...(await listReceipts(storage, `${prefix}/${o.name}`)));
    }
    if (data.length < 1000) return paths;
  }
}

/**
 * Owner-only; refused until every balance is ₱0.00 and no payment is pending. Storage RLS needs the group to
 * still exist, so the checks run first (dry run), then the files go, then the group row (which cascades the rest).
 */
export async function deleteGroup(groupId: string): Promise<ActionResult> {
  if (!id.safeParse(groupId).success) return { ok: false, error: deleteCopy.errors.generic };
  const { supabase } = await requireUser();
  const fail = (message?: string) => {
    const known = (Object.keys(deleteCopy.errors) as (keyof typeof deleteCopy.errors)[]).find((k) => message?.includes(k));
    return { ok: false, error: deleteCopy.errors[known ?? "generic"] } as const;
  };
  const check = await supabase.rpc("delete_group", { p_group: groupId, p_check_only: true });
  if (check.error) return fail(check.error.message);
  try {
    const paths = await listReceipts(supabase.storage, groupId);
    if (paths.length) {
      const { error } = await supabase.storage.from("receipts").remove(paths);
      if (error) throw error;
    }
  } catch {
    return fail();
  }
  const { error } = await supabase.rpc("delete_group", { p_group: groupId });
  if (error) return fail(error.message);
  revalidatePath("/app/groups");
  redirect("/app/groups");
}
