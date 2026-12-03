import type { SupabaseClient } from "@supabase/supabase-js";
import { members } from "@/lib/app-content";
import type { Database } from "@/lib/supabase/types";

export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type MemberRole = Database["public"]["Enums"]["member_role"];

/**
 * leave_group / remove_member come from a sibling migration and are missing from the generated types until
 * `npm run db:types` runs at integration. Cast once here; drop the cast then.
 */
export function groupRpc(supabase: SupabaseClient<Database>) {
  const call = (supabase as unknown as { rpc: (fn: string, args: object) => PromiseLike<{ error: { message: string } | null }> }).rpc.bind(supabase);
  return {
    leave: (groupId: string) => call("leave_group", { p_group: groupId }),
    remove: (memberId: string) => call("remove_member", { p_member: memberId }),
  };
}

/** DB exception text (last_owner, balance_not_settled, …) to a sentence that names the fix. */
export function friendlyError(message: string | undefined): string {
  const known = (Object.keys(members.errors) as (keyof typeof members.errors)[]).find((k) => message?.includes(k));
  return members.errors[known ?? "generic"];
}
