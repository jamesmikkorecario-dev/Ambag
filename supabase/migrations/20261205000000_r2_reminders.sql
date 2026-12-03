-- R2: payment reminders + web push subscriptions + 15-min cron.
--
-- Local cron setup (once per database, after `supabase db reset`). The job no-ops until both
-- Vault secrets exist; the DB runs in Docker, so use a host the container can reach:
--   select vault.create_secret('http://kong:8000', 'project_url');
--   select vault.create_secret('<service_role key from `supabase status`>', 'service_role_key');
-- Hosted: project_url = https://<ref>.supabase.co, service_role_key = the project's service key.
-- Function env (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, APP_URL) is set with
-- `supabase secrets set` (hosted) or supabase/functions/.env (local serve).

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  debtor_member uuid not null,
  creditor_member uuid not null,
  every_days int not null check (every_days between 1 and 30),
  next_at timestamptz not null default now(),
  paused boolean not null default false,
  last_sent_at timestamptz,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (debtor_member <> creditor_member),
  unique (group_id, debtor_member, creditor_member),
  foreign key (group_id, debtor_member) references public.group_members (group_id, id) on delete cascade,
  foreign key (group_id, creditor_member) references public.group_members (group_id, id) on delete cascade
);
create index on public.reminders (next_at) where not paused;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);

create trigger set_updated_at before update on public.reminders
  for each row execute function public.set_updated_at();

-- Debtors may only flip `paused`; the creditor side controls everything else.
-- auth.uid() is null for service_role (the send-reminders function), which is unrestricted.
create function public.guard_reminder_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.can_act_for(old.creditor_member)
     and (new.group_id, new.debtor_member, new.creditor_member, new.every_days, new.next_at,
          new.last_sent_at, new.created_by)
         is distinct from
         (old.group_id, old.debtor_member, old.creditor_member, old.every_days, old.next_at,
          old.last_sent_at, old.created_by) then
    raise exception 'debtors can only pause or resume a reminder' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_update before update on public.reminders
  for each row execute function public.guard_reminder_update();

alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;

create policy reminders_select on public.reminders for select to authenticated
  using (public.can_act_for(creditor_member) or public.can_act_for(debtor_member));
create policy reminders_insert on public.reminders for insert to authenticated
  with check (created_by = (select auth.uid()) and public.can_act_for(creditor_member));
create policy reminders_update on public.reminders for update to authenticated
  using (public.can_act_for(creditor_member) or public.can_act_for(debtor_member))
  with check (public.can_act_for(creditor_member) or public.can_act_for(debtor_member));
create policy reminders_delete on public.reminders for delete to authenticated
  using (public.can_act_for(creditor_member));

create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Due reminders with the amount the debtor currently owes the creditor.
-- Simplification: amount = min(debtor deficit, creditor surplus) from member_balances, i.e. the
-- most the creditor can be owed by this debtor under the group's net balances (the same bound
-- the fewest-transfers plan can never exceed). Skips paused, guest debtors and amount <= 0.
create function public.due_reminders() returns table (
  id uuid, group_id uuid, group_name text, user_id uuid,
  debtor_name text, creditor_name text, amount bigint, every_days int)
language sql stable security definer set search_path = '' as $$
  select r.id, r.group_id, g.name, d.user_id, d.display_name, c.display_name,
         least(-db.balance, cb.balance)::bigint, r.every_days
  from public.reminders r
  join public.groups g on g.id = r.group_id
  join public.group_members d on d.id = r.debtor_member
  join public.group_members c on c.id = r.creditor_member
  join public.member_balances db on db.member_id = d.id
  join public.member_balances cb on cb.member_id = c.id
  where r.next_at <= now() and not r.paused and d.user_id is not null
    and least(-db.balance, cb.balance) > 0;
$$;
revoke execute on function public.due_reminders(), public.guard_reminder_update()
  from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;

-- Cron entry point: no-op unless both Vault secrets exist.
create function public.invoke_send_reminders() returns void
language plpgsql security definer set search_path = '' as $$
declare url text; key text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into key from vault.decrypted_secrets where name = 'service_role_key';
  if url is null or key is null then return; end if;
  perform net.http_post(
    url := url || '/functions/v1/send-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' || key, 'Content-Type', 'application/json'),
    body := '{}'::jsonb);
end $$;
revoke execute on function public.invoke_send_reminders() from public, anon, authenticated;

select cron.schedule('send-reminders', '*/15 * * * *', 'select public.invoke_send_reminders()');
