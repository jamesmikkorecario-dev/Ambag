-- New accounts are created with Google only. Email confirmation is off (no SMTP), so a password sign-up with
-- another person's address would otherwise be linked to their Google identity later. Enabled as Auth's Before User Created hook
-- (config.jsonc locally; the hosted project needs the same hook, see docs/HOSTED.md). The hook does not run for the
-- admin API (service role), which tests and support use to create users, and it does not run for existing accounts
-- signing in. Allow-list on purpose: any provider added later must be allowed here first.
create function public.hook_before_user_created(event jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case
    when event #>> '{user,app_metadata,provider}' = 'google' and not coalesce((event #>> '{user,is_anonymous}')::boolean, false) then '{}'::jsonb
    else '{"error":{"http_code":400,"message":"New accounts use Continue with Google."}}'::jsonb
  end
$$;

revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
