"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizePhPhone } from "@/lib/phone";
import { requireUser } from "@/lib/supabase/server";

export type ProfileState = { invalid?: boolean; error?: boolean; saved?: boolean };
export type PaymentState = {
  /** Field names with a bad number, in form order (first one gets focus). */
  invalid?: ("gcash" | "maya")[];
  error?: boolean;
  saved?: boolean;
  /** What the form should show next (typed text on error, normalised numbers on success). */
  values?: { gcash: string; maya: string };
};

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

/** Both numbers are optional: blank clears, anything else must be a PH mobile number (stored as 09XXXXXXXXX). */
export async function updatePaymentDetails(_: PaymentState, form: FormData): Promise<PaymentState> {
  const raw = { gcash: String(form.get("gcash") ?? "").trim(), maya: String(form.get("maya") ?? "").trim() };
  const parsed = { gcash: raw.gcash ? normalizePhPhone(raw.gcash) : "", maya: raw.maya ? normalizePhPhone(raw.maya) : "" };
  const invalid = (["gcash", "maya"] as const).filter((k) => parsed[k] === null);
  if (invalid.length) return { invalid, values: raw };
  const values = { gcash: parsed.gcash!, maya: parsed.maya! };
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({ gcash_number: values.gcash || null, maya_number: values.maya || null })
    .eq("user_id", user.id);
  if (error) return { error: true, values: raw };
  revalidatePath("/app/profile");
  return { saved: true, values };
}
