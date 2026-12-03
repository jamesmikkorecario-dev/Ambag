import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/types";

/** Public env, or null when Supabase isn't configured (the landing page must still build and deploy without it). */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function createClient() {
  const env = supabaseEnv();
  if (!env) throw new Error("Supabase env is not set");
  return createBrowserClient<Database>(env.url, env.key);
}
