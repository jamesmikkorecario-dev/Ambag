import { members } from "@/lib/app-content";
import type { Database } from "@/lib/supabase/types";

export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type MemberRole = Database["public"]["Enums"]["member_role"];

/** DB exception text (last_owner, balance_not_settled, …) to a sentence that names the fix. */
export function friendlyError(message: string | undefined): string {
  const known = (Object.keys(members.errors) as (keyof typeof members.errors)[]).find((k) => message?.includes(k));
  return members.errors[known ?? "generic"];
}
