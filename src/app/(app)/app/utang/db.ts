import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export const REMINDER_COLUMNS = "id, group_id, debtor_member, creditor_member, every_days, next_at, paused";

export type ReminderRow = Pick<
  Database["public"]["Tables"]["reminders"]["Row"],
  "id" | "group_id" | "debtor_member" | "creditor_member" | "every_days" | "next_at" | "paused"
>;

export const remindersTable = (supabase: SupabaseClient<Database>) => supabase.from("reminders");
