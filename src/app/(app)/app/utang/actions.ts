"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/app/group-rpc";
import { reminder } from "@/lib/app-content";
import { REMINDER_EVERY_DAYS } from "@/lib/reminder";
import { requireUser } from "@/lib/supabase/server";
import { remindersTable } from "./db";

const failed = { ok: false, error: reminder.error } as const;
const id = z.uuid();
const days = z.number().refine((n): n is (typeof REMINDER_EVERY_DAYS)[number] => (REMINDER_EVERY_DAYS as readonly number[]).includes(n));
const nextAt = (everyDays: number) => new Date(Date.now() + everyDays * 864e5).toISOString();
const done = (): ActionResult => {
  revalidatePath("/app/utang");
  return { ok: true };
};

/** Creates or re-times the reminder from `creditor` (me) to `debtor`; the first one goes out after `everyDays`. */
export async function saveReminder(groupId: string, debtor: string, creditor: string, everyDays: number): Promise<ActionResult> {
  const parsed = z.object({ groupId: id, debtor: id, creditor: id, everyDays: days }).safeParse({ groupId, debtor, creditor, everyDays });
  if (!parsed.success) return failed;
  const { supabase, user } = await requireUser();
  const { error } = await remindersTable(supabase).upsert(
    {
      group_id: parsed.data.groupId,
      debtor_member: parsed.data.debtor,
      creditor_member: parsed.data.creditor,
      every_days: parsed.data.everyDays,
      next_at: nextAt(parsed.data.everyDays),
      paused: false,
      created_by: user.id,
    },
    { onConflict: "group_id,debtor_member,creditor_member" },
  );
  return error ? failed : done();
}

export async function setReminderPaused(reminderId: string, paused: boolean): Promise<ActionResult> {
  if (!id.safeParse(reminderId).success) return failed;
  const { supabase } = await requireUser();
  const table = remindersTable(supabase);
  // Resuming restarts the clock so a long pause doesn't fire the moment it ends.
  const { data } = paused ? { data: null } : await table.select("every_days").eq("id", reminderId).maybeSingle();
  const { error } = await table.update(paused ? { paused } : { paused, next_at: nextAt(data?.every_days ?? 3) }).eq("id", reminderId);
  return error ? failed : done();
}

export async function deleteReminder(reminderId: string): Promise<ActionResult> {
  if (!id.safeParse(reminderId).success) return failed;
  const { supabase } = await requireUser();
  const { error } = await remindersTable(supabase).delete().eq("id", reminderId);
  return error ? failed : done();
}
