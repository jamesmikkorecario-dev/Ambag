import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseEnv } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";

export async function createClient() {
  const env = supabaseEnv();
  if (!env) throw new Error("Supabase env is not set");
  const store = await cookies();
  return createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // Server Components can't set cookies; the proxy already refreshed the session, so ignoring is safe there.
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {}
      },
    },
  });
}

/**
 * Verified user or a redirect to sign-in. `getClaims` checks the JWT signature locally against the project's
 * published keys (no round trip to the auth server per request); RLS re-checks the same JWT in Postgres.
 * `cache` makes the page and its `generateMetadata` share one check per request.
 */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/sign-in");
  return { supabase, user: { id: claims.sub, email: claims.email ?? null } };
});
