-- Security hardening: column-level grants, approval re-routing, storage limits, push checks,
-- pg_net out of public, split `for all` policies, FK indexes.

-- ───────────────────────── H1: no re-parenting of members / groups ─────────────────────────
-- Owners may change a member's role and name, never user_id/group_id. accept_invite/leave_group are SECURITY DEFINER.
revoke update on public.group_members from authenticated;
grant update (role, display_name) on public.group_members to authenticated;
-- groups: rename only; the approval threshold goes through set_approval_threshold()
revoke update on public.groups from authenticated;
grant update (name) on public.groups to authenticated;

-- ───────────────────────── M2: approvals cannot be bypassed ─────────────────────────
-- (b) A soft delete/restore keeps the status only when deleted_at is the ONLY thing that changed.
create or replace function public.route_expense_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare need boolean;
begin
  if (select auth.uid()) is null or current_setting('ambag.review', true) = 'on' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.deleted_at is distinct from old.deleted_at
     and to_jsonb(new) - array['deleted_at', 'updated_at', 'approval_status', 'approved_by', 'approved_at']
         = to_jsonb(old) - array['deleted_at', 'updated_at', 'approval_status', 'approved_by', 'approved_at'] then
    new.approval_status := old.approval_status;
    new.approved_by := old.approved_by;
    new.approved_at := old.approved_at;
    return new;
  end if;
  select g.kind = 'org' and g.approval_threshold is not null and new.total >= g.approval_threshold
         and not public.has_role(g.id, array['owner', 'treasurer', 'officer'])
    into need from public.groups g where g.id = new.group_id;
  new.approval_status := case when coalesce(need, false)
    then 'pending'::public.approval_status else 'not_needed'::public.approval_status end;
  new.approved_by := null;
  new.approved_at := null;
  return new;
end $$;

-- (a) Rewriting payers/shares/items of an approved expense re-runs routing by touching the parent
-- (invoker rights, so the caller's own expenses_update RLS applies; it matches can_edit_expense).
-- Only approved rows need it: the other statuses already ignore child edits. The touch updates
-- expenses only, so it cannot loop back into these triggers.
create function public.touch_expense() returns trigger
language plpgsql set search_path = '' as $$
declare
  j jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  eid uuid;
begin
  if tg_table_name = 'expense_item_members' then
    select i.expense_id into eid from public.expense_items i where i.id = (j ->> 'item_id')::uuid;
  else
    eid := (j ->> 'expense_id')::uuid;
  end if;
  update public.expenses set updated_at = now() where id = eid and approval_status = 'approved';
  return null;
end $$;
revoke execute on function public.touch_expense() from public, anon, authenticated;

create trigger touch_expense after insert or update or delete on public.expense_payers
  for each row execute function public.touch_expense();
create trigger touch_expense after insert or update or delete on public.expense_shares
  for each row execute function public.touch_expense();
create trigger touch_expense after insert or update or delete on public.expense_items
  for each row execute function public.touch_expense();
create trigger touch_expense after insert or update or delete on public.expense_item_members
  for each row execute function public.touch_expense();

-- ───────────────────────── L1: storage limits + owner-only object changes ─────────────────────────
update storage.buckets
  set file_size_limit = 5242880, allowed_mime_types = '{image/jpeg,image/png,image/webp}'
  where id in ('receipts', 'qr');

drop policy receipts_members on storage.objects;
-- receipts/<group_id>/...: members read and add; only the uploader or an owner/treasurer changes or removes
create policy receipts_select on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())));
create policy receipts_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())));
create policy receipts_update on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())
            and (owner_id = (select auth.uid())::text or m.role in ('owner', 'treasurer'))))
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())
            and (owner_id = (select auth.uid())::text or m.role in ('owner', 'treasurer'))));
create policy receipts_delete on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())
            and (owner_id = (select auth.uid())::text or m.role in ('owner', 'treasurer'))));

-- ───────────────────────── L2: push subscription sanity ─────────────────────────
alter table public.push_subscriptions add constraint push_subscriptions_shape check (
  endpoint like 'https://%' and length(endpoint) < 1024 and length(p256dh) < 200 and length(auth) < 100);

-- ───────────────────────── advisors ─────────────────────────
-- pg_net out of public. invoke_send_reminders() calls net.http_post, schema-qualified, so it still resolves;
-- the cron job is untouched.
drop extension pg_net;
create extension pg_net with schema extensions;

-- `for all` write policies split per command (select policies already exist, so `for all` evaluated twice).
drop policy budgets_write on public.budgets;
create policy budgets_insert on public.budgets for insert to authenticated
  with check (public.has_role(group_id, array['owner', 'treasurer']));
create policy budgets_update on public.budgets for update to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']))
  with check (public.has_role(group_id, array['owner', 'treasurer']));
create policy budgets_delete on public.budgets for delete to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']));

drop policy payers_write on public.expense_payers;
create policy payers_insert on public.expense_payers for insert to authenticated
  with check (public.can_edit_expense(expense_id));
create policy payers_update on public.expense_payers for update to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));
create policy payers_delete on public.expense_payers for delete to authenticated
  using (public.can_edit_expense(expense_id));

drop policy shares_write on public.expense_shares;
create policy shares_insert on public.expense_shares for insert to authenticated
  with check (public.can_edit_expense(expense_id));
create policy shares_update on public.expense_shares for update to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));
create policy shares_delete on public.expense_shares for delete to authenticated
  using (public.can_edit_expense(expense_id));

drop policy items_write on public.expense_items;
create policy items_insert on public.expense_items for insert to authenticated
  with check (public.can_edit_expense(expense_id));
create policy items_update on public.expense_items for update to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));
create policy items_delete on public.expense_items for delete to authenticated
  using (public.can_edit_expense(expense_id));

drop policy item_members_write on public.expense_item_members;
create policy item_members_insert on public.expense_item_members for insert to authenticated
  with check (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)));
create policy item_members_update on public.expense_item_members for update to authenticated
  using (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)))
  with check (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)));
create policy item_members_delete on public.expense_item_members for delete to authenticated
  using (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)));

-- unindexed foreign keys
create index on public.expense_item_members (member_id);
create index on public.settlements (from_member);
create index on public.settlements (to_member);
create index on public.reminders (debtor_member);
create index on public.reminders (creditor_member);
