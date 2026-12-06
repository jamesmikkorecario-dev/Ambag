"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";

/** Hides the "Get set up" checklist for this account. */
export async function hideSetup() {
  const { supabase, user } = await requireUser();
  await supabase.from("profiles").update({ setup_dismissed_at: new Date().toISOString() }).eq("user_id", user.id);
  revalidatePath("/app/groups");
}
