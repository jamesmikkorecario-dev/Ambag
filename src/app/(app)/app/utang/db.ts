import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type ReminderRow = {
  id: string;
  group_id: string;
  debtor_member: string;
  creditor_member: string;
  every_days: number;
  next_at: string;
  paused: boolean;
};

// shortcut: `reminders` is newer than the generated types; drop the cast after the next `npm run db:types`.
export const remindersTable = (supabase: SupabaseClient<Database>) => (supabase as unknown as SupabaseClient).from("reminders");

export const REMINDER_COLUMNS = "id, group_id, debtor_member, creditor_member, every_days, next_at, paused";
