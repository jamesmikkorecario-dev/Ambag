begin;
select plan(21);

-- ana (owner, creditor), ben (debtor), cat (member), eve (outsider), guest debtor
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cat@t.test'),
  ('00000000-0000-4000-8000-00000000ee05', 'eve@t.test');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
insert into public.groups (id, name) values ('00000000-0000-4000-8000-000000000091', 'G');
insert into public.group_members (id, group_id, display_name) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000091', 'Guest1');
select set_config('t.tok', public.create_invite('00000000-0000-4000-8000-000000000091'), true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select public.accept_invite(current_setting('t.tok'));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select public.accept_invite(current_setting('t.tok'));

-- Ana paid 100.00, split Ana/Ben equally: Ben owes Ana 50.00
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select set_config('t.ana', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), true);
select set_config('t.ben', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), true);
select public.save_expense(jsonb_build_object(
  'group_id', '00000000-0000-4000-8000-000000000091', 'title', 'Dinner', 'total', 10000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 10000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 5000),
    jsonb_build_object('member_id', current_setting('t.ben'), 'amount', 5000))));

select lives_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 3)$$,
  'creditor creates a reminder');
select throws_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 5)$$,
  '23505', null, 'one reminder per debtor/creditor pair');
select throws_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.ana')::uuid, current_setting('t.ana')::uuid, 3)$$,
  '23514', null, 'debtor and creditor differ');
select throws_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.ben')::uuid, '00000000-0000-4000-8000-0000000000c1', 31)$$,
  '23514', null, 'every_days is 1-30');

-- debtor: reads and pauses, nothing else
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select is((select count(*) from public.reminders), 1::bigint, 'debtor reads the reminder');
select throws_ok($$update public.reminders set every_days = 1$$, '42501', null, 'debtor cannot change the cadence');
select lives_ok($$update public.reminders set paused = true$$, 'debtor pauses');
select is((select paused from public.reminders), true, 'pause stuck');
select is((select count(*) from public.reminders where paused), 1::bigint, 'still visible');
select lives_ok($$delete from public.reminders$$, 'delete is silently filtered for the debtor');
select is((select count(*) from public.reminders), 1::bigint, 'debtor delete removed nothing');

-- bystanders see nothing
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select is((select count(*) from public.reminders), 0::bigint, 'other member sees nothing');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000ee05","role":"authenticated"}', true);
select is((select count(*) from public.reminders), 0::bigint, 'outsider sees nothing');

-- due_reminders: closed to authenticated
select throws_ok($$select * from public.due_reminders()$$, '42501', null, 'authenticated cannot call due_reminders');

-- push subscriptions: own rows only
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select lives_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://fcm.googleapis.com/fcm/send/ben', 'k', 'a')$$,
  'user stores own subscription');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select is((select count(*) from public.push_subscriptions), 0::bigint, 'others cannot read it');
select throws_ok($$insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values ('00000000-0000-4000-8000-00000000bb02', 'https://fcm.googleapis.com/fcm/send/x', 'k', 'a')$$,
  '42501', null, 'cannot store a subscription for someone else');

-- due_reminders as service_role
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select is((select count(*) from public.due_reminders() where group_id = '00000000-0000-4000-8000-000000000091'), 0::bigint, 'paused reminder is skipped');
-- users cannot set the schedule (SEC-04), so the sender side puts it in the past
update public.reminders set paused = false, next_at = now();
select results_eq($$select amount, debtor_name, creditor_name, group_name from public.due_reminders() where group_id = '00000000-0000-4000-8000-000000000091'$$,
  $$values (5000::bigint, 'ben', 'ana', 'G')$$, 'due amount is what the debtor owes the creditor');
update public.reminders set next_at = now() + interval '1 day';
select is((select count(*) from public.due_reminders() where group_id = '00000000-0000-4000-8000-000000000091'), 0::bigint, 'not yet due is skipped');
update public.reminders set next_at = now();
insert into public.settlements (group_id, from_member, to_member, amount, method, status, created_by)
values ('00000000-0000-4000-8000-000000000091', current_setting('t.ben')::uuid, current_setting('t.ana')::uuid,
        5000, 'cash', 'confirmed', '00000000-0000-4000-8000-00000000bb02');
select is((select count(*) from public.due_reminders() where group_id = '00000000-0000-4000-8000-000000000091'), 0::bigint, 'settled debt is skipped');
select * from finish();
rollback;
