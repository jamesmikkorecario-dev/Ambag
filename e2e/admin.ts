import { execSync } from "node:child_process";
import type { SupabaseClient } from "@supabase/supabase-js";
import { expect } from "@playwright/test";

// New accounts are Google-only (a Before User Created hook rejects password sign-ups), but the hook does not run for
// the admin API. Tests create users through it, then sign in with the password like a returning user would.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
// Tests must never create users on a hosted project.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(URL)) throw new Error(`adminSignUp only runs against local Supabase, not ${URL}`);

// The local stack's secret key, read from `supabase status` (never committed); SUPABASE_SECRET_KEY overrides it.
let secret = process.env.SUPABASE_SECRET_KEY;
function secretKey() {
  secret ??= /^SECRET_KEY="?([^"\r\n]+)/m.exec(execSync("npx supabase status -o env", { encoding: "utf8" }))?.[1];
  if (!secret) throw new Error("No local Supabase secret key: is `npx supabase start` running?");
  return secret;
}

/** Same arguments and result as `sb.auth.signUp`: creates a confirmed user, then signs `sb` in as them. */
export async function adminSignUp(
  sb: Pick<SupabaseClient, "auth">,
  { email, password, options }: { email: string; password: string; options?: { data?: Record<string, unknown> } },
) {
  const key = secretKey();
  const res = await fetch(`${URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: options?.data }),
  });
  expect(res.status, await res.clone().text()).toBe(200);
  return sb.auth.signInWithPassword({ email, password });
}
