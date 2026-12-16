begin;
select plan(43);

-- ana owner, ben member, cy member, dee treasurer of org group O (threshold 1000 centavos)
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cy@t.test'),
  ('00000000-0000-4000-8000-00000000dd04', 'dee@t.test');

create function public.t_as(u text) returns void language sql as $$
  select set_config('request.jwt.claims', case when u = '' then '{}'
    else '{"sub":"00000000-0000-4000-8000-00000000' || u || '","role":"authenticated"}' end, true);
$$;
create function public.t_mid(u text) returns uuid language sql as $$
  select id from public.group_members
  where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id::text like '%' || u;
$$;
-- one-payer, one-owee expense in O; optional single item shared by the owee. Runs as the caller.
create function public.t_save(total bigint, who text, eid uuid, with_item boolean default false) returns uuid
language sql as $$
  select public.save_expense(jsonb_build_object(
    'id', eid, 'group_id', '00000000-0000-4000-8000-0000000000a1', 'title', 'T', 'total', total,
    'split_mode', case when with_item then 'item' else 'equal' end, 'category', 'Food',
    'payers', jsonb_build_array(jsonb_build_object('member_id', public.t_mid(who), 'amount', total)),
    'shares', jsonb_build_array(jsonb_build_object('member_id', public.t_mid(who), 'amount', total)),
    'items', case when with_item then jsonb_build_array(jsonb_build_object(
      'label', 'I', 'amount', total, 'member_ids', jsonb_build_array(public.t_mid(who)))) else '[]'::jsonb end));
$$;
create function public.t_status(eid uuid) returns text language sql as $$
  select approval_status::text from public.expenses where id = eid;
$$;
create function public.t_rows(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute q; get diagnostics n = row_count; return n; end $$;

select public.t_as('');
insert into public.groups (id, name, kind, created_by, approval_threshold) values
  ('00000000-0000-4000-8000-0000000000a1', 'Org', 'org', '00000000-0000-4000-8000-00000000aa01', 1000);
insert into public.group_members (group_id, user_id, display_name, role) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000bb02', 'ben', 'member'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000cc03', 'cy', 'member'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000dd04', 'dee', 'treasurer');

-- ── H1: members and groups cannot be re-parented ──
set local role authenticated;
select public.t_as('aa01');
select throws_ok($$update public.group_members set user_id = '00000000-0000-4000-8000-00000000cc03' where display_name = 'ben'$$,
  '42501', null, 'owner cannot reassign user_id');
select throws_ok($$update public.group_members set group_id = gen_random_uuid() where display_name = 'ben'$$,
  '42501', null, 'owner cannot move a member to another group');
select lives_ok($$update public.group_members set role = 'officer' where display_name = 'ben'$$,
  'owner can change a role');
select is((select role::text from public.group_members where display_name = 'ben'), 'officer', 'role change stuck');
select throws_ok($$update public.groups set kind = 'barkada' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'owner cannot change group kind');
select throws_ok($$update public.groups set approval_threshold = 1 where id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'owner cannot set the threshold through the table');
select lives_ok($$update public.groups set name = 'Org 2' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'owner can rename the group');
select lives_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 1000)$$,
  'threshold RPC still works');
select lives_ok($$update public.group_members set role = 'member' where display_name = 'ben'$$, 'owner demotes ben back');

-- ── M2: approval cannot be bypassed ──
select public.t_as('bb02');
select public.t_save(2000, 'bb02', '00000000-0000-4000-8000-000000000e01');
select is(public.t_status('00000000-0000-4000-8000-000000000e01'), 'pending', 'member expense over threshold is pending');

select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e01', true);
select is(public.t_status('00000000-0000-4000-8000-000000000e01'), 'approved', 'treasurer approves');

-- (a) child-table rewrite by the plain member
select public.t_as('bb02');
select lives_ok($$update public.expense_shares set member_id = public.t_mid('cc03') where expense_id = '00000000-0000-4000-8000-000000000e01'$$,
  'member rewrites shares of own approved expense');
select is(public.t_status('00000000-0000-4000-8000-000000000e01'), 'pending', 'shares rewrite re-routes to pending');

select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e01', true);
select public.t_as('bb02');
delete from public.expense_payers where expense_id = '00000000-0000-4000-8000-000000000e01';
select is(public.t_status('00000000-0000-4000-8000-000000000e01'), 'pending', 'payers delete re-routes to pending');

select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e01', true);
select public.t_as('bb02');
select lives_ok($$insert into public.expense_payers (expense_id, member_id, amount)
  values ('00000000-0000-4000-8000-000000000e01', public.t_mid('bb02'), 2000)$$, 'payers insert runs');
select is(public.t_status('00000000-0000-4000-8000-000000000e01'), 'pending', 'payers insert re-routes to pending');

-- items and item members
select public.t_save(2000, 'bb02', '00000000-0000-4000-8000-000000000e02', true);
select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e02', true);
select public.t_as('bb02');
delete from public.expense_item_members where item_id in
  (select id from public.expense_items where expense_id = '00000000-0000-4000-8000-000000000e02');
select is(public.t_status('00000000-0000-4000-8000-000000000e02'), 'pending', 'item member delete re-routes to pending');
select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e02', true);
select public.t_as('bb02');
update public.expense_items set label = 'changed' where expense_id = '00000000-0000-4000-8000-000000000e02';
select is(public.t_status('00000000-0000-4000-8000-000000000e02'), 'pending', 'item update re-routes to pending');

-- save_expense still works for plain member and for the treasurer (with items, approved expense)
select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e02', true);
select public.t_as('bb02');
select lives_ok($$select public.t_save(2500, 'bb02', '00000000-0000-4000-8000-000000000e02', true)$$,
  'member re-saves an approved expense with items');
select is(public.t_status('00000000-0000-4000-8000-000000000e02'), 'pending', 'member re-save is pending');
select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e02', true);
select lives_ok($$select public.t_save(2500, 'bb02', '00000000-0000-4000-8000-000000000e02', true)$$,
  'treasurer re-saves an approved expense');
select is(public.t_status('00000000-0000-4000-8000-000000000e02'), 'not_needed', 'treasurer edit needs no approval');
select is((select count(*) from public.expense_payers where expense_id = '00000000-0000-4000-8000-000000000e02'), 1::bigint,
  're-save leaves one payer row');

-- (b) soft delete alone keeps approval; delete combined with another edit re-routes
select public.t_as('bb02');
select public.t_save(3000, 'bb02', '00000000-0000-4000-8000-000000000e03');
select public.t_as('dd04');
select public.review_expense('00000000-0000-4000-8000-000000000e03', true);
select public.t_as('bb02');
update public.expenses set deleted_at = now() where id = '00000000-0000-4000-8000-000000000e03';
select is(public.t_status('00000000-0000-4000-8000-000000000e03'), 'approved', 'soft delete alone keeps approved');
update public.expenses set deleted_at = null where id = '00000000-0000-4000-8000-000000000e03';
select is(public.t_status('00000000-0000-4000-8000-000000000e03'), 'approved', 'restore alone keeps approved');
update public.expenses set deleted_at = now(), title = 'sneaky' where id = '00000000-0000-4000-8000-000000000e03';
select is(public.t_status('00000000-0000-4000-8000-000000000e03'), 'pending', 'delete plus edit re-routes to pending');

-- ── L1: storage ──
-- storage blocks raw deletes unless this flag is set; RLS still applies
select set_config('storage.allow_delete_query', 'true', true);

select public.t_as('bb02');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('receipts', '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg', '00000000-0000-4000-8000-00000000bb02')$$,
  'member uploads a receipt');
select public.t_as('cc03');
select is((select count(*) from storage.objects where name = '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg'), 1::bigint,
  'other member reads it');
select is(public.t_rows($$update storage.objects set metadata = '{}' where name = '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg'$$),
  0::bigint, 'other member cannot overwrite it');
select is(public.t_rows($$delete from storage.objects where name = '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg'$$),
  0::bigint, 'other member cannot delete it');
select public.t_as('bb02');
select is(public.t_rows($$update storage.objects set metadata = '{}' where name = '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg'$$),
  1::bigint, 'uploader can overwrite it');
select public.t_as('dd04');
select is(public.t_rows($$delete from storage.objects where name = '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.jpg'$$),
  1::bigint, 'treasurer can delete it');

-- ── L2: push subscriptions ──
select public.t_as('bb02');
select lives_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('https://fcm.googleapis.com/fcm/send/abc', repeat('p', 87), repeat('a', 22))$$, 'normal subscription is stored');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('http://push.example.test/abc', 'p', 'a')$$, '23514', null, 'non-https endpoint is rejected');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('https://fcm.googleapis.com/fcm/send/' || repeat('x', 1100), 'p', 'a')$$, '23514', null, 'oversized endpoint is rejected');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('https://fcm.googleapis.com/fcm/send/def', repeat('p', 200), 'a')$$, '23514', null, 'oversized p256dh is rejected');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('https://fcm.googleapis.com/fcm/send/ghi', 'p', repeat('a', 100))$$, '23514', null, 'oversized auth is rejected');

-- ── advisors ──
reset role;
select is((select count(*) from storage.buckets where id in ('receipts', 'qr')
           and file_size_limit = 5242880 and allowed_mime_types = '{image/jpeg,image/png,image/webp}'), 2::bigint,
  'receipts and qr buckets are limited to 5 MB images');
select is((select extnamespace::regnamespace::text from pg_extension where extname = 'pg_net'), 'extensions', 'pg_net lives in extensions');
select has_function('net', 'http_post', 'net.http_post resolves for invoke_send_reminders');
select is((select count(*) from cron.job where jobname = 'send-reminders'), 1::bigint, 'reminder cron job survives');
select is((select count(*) from pg_policies where schemaname = 'public' and cmd = 'ALL'
           and tablename in ('budgets', 'expense_item_members', 'expense_items', 'expense_payers', 'expense_shares')), 0::bigint,
  'no for-all policies left on the split tables');
select is((select count(*) from pg_indexes where schemaname = 'public'
           and (tablename, substring(indexdef from '\((\w+)\)$')) in (values
             ('expense_item_members', 'member_id'), ('settlements', 'from_member'), ('settlements', 'to_member'),
             ('reminders', 'debtor_member'), ('reminders', 'creditor_member'))), 5::bigint, 'foreign key indexes exist');

select * from finish();
rollback;
