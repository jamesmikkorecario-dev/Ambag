"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/components/app/group-rpc";
import { join } from "@/lib/app-content";
import { joinPreview } from "@/lib/app-content-invite";
import { requireUser } from "@/lib/supabase/server";

export async function acceptInvite(token: string): Promise<ActionResult> {
  const parsed = z.string().regex(/^[\w-]{1,200}$/).safeParse(token);
  if (!parsed.success) return { ok: false, error: join.expired };
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: parsed.data });
  // accept_invite raises "invalid or expired invite" for bad, used, reset or expired tokens, "removed_from_group" for a removed user.
  if (error) {
    if (error.message.includes("removed_from_group")) return { ok: false, error: joinPreview.removed };
    return { ok: false, error: error.message.includes("invalid or expired") ? join.expired : join.error };
  }
  revalidatePath("/app/groups");
  redirect(`/app/groups/${data}`);
}
