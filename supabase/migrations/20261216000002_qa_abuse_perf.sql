-- QA fixes, part 3: abuse limits and performance.
set constraints all immediate; -- see part 1: no pending trigger events before ALTER TABLE
--   SEC-04 reminder schedule is server-owned   SEC-06 push endpoints on known push services only
--   SEC-07 receipt uploads keep to the app's path shape
--   BE-1   member_balances as grouped aggregates   BE-2 RLS membership test evaluated once per query

-- ───────────────────────── SEC-04: reminder schedule ─────────────────────────
-- Clients write only the columns they own; next_at/last_sent_at belong to the trigger and the sender (service role).
revoke insert, update on public.reminders from authenticated;
grant insert (group_id, debtor_member, creditor_member, every_days, paused, created_by) on public.reminders to authenticated;
grant update (group_id, debtor_member, creditor_member, every_days, paused, created_by) on public.reminders to authenticated;

-- The first reminder goes out every_days after creation; changing the cadence or resuming restarts the clock.
-- auth.uid() is null for service_role (send-reminders), which writes next_at/last_sent_at itself.
create function public.schedule_reminder() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if tg_op = 'INSERT' then
    new.next_at := now() + new.every_days * interval '1 day';
    new.last_sent_at := null;
  else
    new.last_sent_at := old.last_sent_at;
    new.next_at := case when new.every_days <> old.every_days or (old.paused and not new.paused)
      then now() + new.every_days * interval '1 day' else old.next_at end;
  end if;
  return new;
end $$;
revoke execute on function public.schedule_reminder() from public, anon, authenticated;
create trigger schedule before insert or update on public.reminders
  for each row execute function public.schedule_reminder();

-- ───────────────────────── SEC-06: push endpoints ─────────────────────────
-- FCM, Mozilla autopush, Apple (*.push.apple.com) and Windows (*.notify.windows.com). The send-reminders
-- function applies the same list before it fetches. Rows that can't be a real browser endpoint are dropped.
delete from public.push_subscriptions
  where endpoint !~* '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/';
alter table public.push_subscriptions drop constraint push_subscriptions_shape;
alter table public.push_subscriptions add constraint push_subscriptions_shape check (
  endpoint ~* '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'
  and length(endpoint) < 1024 and length(p256dh) < 200 and length(auth) < 100);

-- ───────────────────────── SEC-07: receipt paths ─────────────────────────
-- <group>/receipts/<uuid>.<ext> (expense photos) or <group>/settlements/<uuid>.<ext> (payment proofs).
-- Mime types and size are limited on the bucket itself (hardening migration).
create function public.is_receipt_path(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(receipts|settlements)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$';
$$;
revoke execute on function public.is_receipt_path(text) from public, anon;
grant execute on function public.is_receipt_path(text) to authenticated;

drop policy receipts_insert on storage.objects;
create policy receipts_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and public.is_receipt_path(name)
    and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())));
-- overwrite (upsert) and move keep to the same shape
drop policy receipts_update on storage.objects;
create policy receipts_update on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())
            and (owner_id = (select auth.uid())::text or m.role in ('owner', 'treasurer'))))
  with check (bucket_id = 'receipts' and public.is_receipt_path(name) and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())
            and (owner_id = (select auth.uid())::text or m.role in ('owner', 'treasurer'))));

-- ───────────────────────── BE-1: member_balances ─────────────────────────
-- Same numbers as before, but each of the four sums is aggregated once per (group, member), so a filter on
-- group_id/member_id pushes into the aggregates instead of one correlated scan of `expenses` per member.
create or replace view public.member_balances with (security_invoker = true) as
select
  m.group_id,
  m.id as member_id,
  (coalesce(paid.s, 0) - coalesce(owed.s, 0) + coalesce(sent.s, 0) - coalesce(got.s, 0))::bigint as balance
from public.group_members m
left join (
  select e.group_id, x.member_id, sum(x.amount) as s
  from public.expense_payers x join public.expenses e on e.id = x.expense_id
  where e.deleted_at is null and e.approval_status in ('not_needed', 'approved')
  group by e.group_id, x.member_id
) paid on paid.group_id = m.group_id and paid.member_id = m.id
left join (
  select e.group_id, x.member_id, sum(x.amount) as s
  from public.expense_shares x join public.expenses e on e.id = x.expense_id
  where e.deleted_at is null and e.approval_status in ('not_needed', 'approved')
  group by e.group_id, x.member_id
) owed on owed.group_id = m.group_id and owed.member_id = m.id
left join (
  select t.group_id, t.from_member as member_id, sum(t.amount) as s
  from public.settlements t where t.status = 'confirmed' group by t.group_id, t.from_member
) sent on sent.group_id = m.group_id and sent.member_id = m.id
left join (
  select t.group_id, t.to_member as member_id, sum(t.amount) as s
  from public.settlements t where t.status = 'confirmed' group by t.group_id, t.to_member
) got on got.group_id = m.group_id and got.member_id = m.id;

-- ───────────────────────── BE-2: RLS membership ─────────────────────────
-- is_member(group_id) ran once per row. The caller's group ids are computed once per statement (initplan)
-- and each row is a plain array lookup. SECURITY DEFINER so reading group_members does not recurse into its own policy.
create function public.my_group_ids() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(group_id), '{}') from public.group_members where user_id = (select auth.uid());
$$;
revoke execute on function public.my_group_ids() from public, anon;
grant execute on function public.my_group_ids() to authenticated;

drop policy groups_select on public.groups;
create policy groups_select on public.groups for select to authenticated
  using (id = any ((select public.my_group_ids())::uuid[]) or created_by = (select auth.uid()));
drop policy members_select on public.group_members;
create policy members_select on public.group_members for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
drop policy expenses_select on public.expenses;
create policy expenses_select on public.expenses for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
drop policy settlements_select on public.settlements;
create policy settlements_select on public.settlements for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
drop policy budgets_select on public.budgets;
create policy budgets_select on public.budgets for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
drop policy dues_select on public.dues;
create policy dues_select on public.dues for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
drop policy dues_payments_select on public.dues_payments;
create policy dues_payments_select on public.dues_payments for select to authenticated
  using (group_id = any ((select public.my_group_ids())::uuid[]));
