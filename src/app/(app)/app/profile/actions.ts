"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";

export type ProfileState = { invalid?: boolean; error?: boolean; saved?: boolean };

const name = z.string().trim().min(1).max(60);

export async function updateDisplayName(_: ProfileState, form: FormData): Promise<ProfileState> {
  const parsed = name.safeParse(form.get("display_name"));
  if (!parsed.success) return { invalid: true };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({ display_name: parsed.data }).eq("user_id", user.id);
  if (error) return { error: true };
  revalidatePath("/app", "layout");
  return { saved: true };
}
