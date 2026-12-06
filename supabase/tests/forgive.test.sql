begin;
select plan(22);

-- ana (owner), ben, cat, dan (members), Guest1 (no account). Equal dinners so the plan has several rows.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cat@t.test'),
  ('00000000-0000-4000-8000-00000000dd04', 'dan@t.test');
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
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000dd04","role":"authenticated"}', true);
select public.accept_invite(current_setting('t.tok'));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select set_config('t.g', '00000000-0000-4000-8000-000000000091', true);
select set_config('t.guest', '00000000-0000-4000-8000-0000000000c1', true);
select set_config('t.ana', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), true);
select set_config('t.ben', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), true);
select set_config('t.cat', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000cc03'), true);

-- Ana paid 100.00 for Ana + Ben: Ben owes Ana 50.00. Cat paid 30.00 for Cat + Guest1: Guest1 owes Cat 15.00.
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Dinner', 'total', 10000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 10000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 5000),
    jsonb_build_object('member_id', current_setting('t.ben'), 'amount', 5000))));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Snacks', 'total', 3000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.cat'), 'amount', 3000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', current_setting('t.cat'), 'amount', 1500),
    jsonb_build_object('member_id', current_setting('t.guest'), 'amount', 1500))));

-- who may not forgive
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid)$$,
  '42501', null, 'debtor cannot forgive their own debt');
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ben')::uuid)$$,
  '42501', null, 'cannot forgive yourself');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000dd04","role":"authenticated"}', true);
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid)$$,
  '42501', null, 'third member cannot forgive for someone else');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.guest')::uuid, current_setting('t.cat')::uuid, 0)$$,
  '22023', null, 'amount 0 rejected');
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.guest')::uuid, current_setting('t.cat')::uuid, 1501)$$,
  '22023', null, 'amount over what is owed rejected');
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.cat')::uuid)$$,
  '22023', null, 'nothing owed between them');
-- direct inserts cannot fake a forgiveness
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method, status)
  values (current_setting('t.g')::uuid, current_setting('t.guest')::uuid, current_setting('t.cat')::uuid, 100, 'forgiven', 'confirmed')$$,
  '42501', null, 'no direct confirmed insert');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method, status)
  values (current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 100, 'forgiven', 'pending')$$,
  '42501', null, 'debtor cannot file a pending forgiven row');

-- creditor forgives: Ben's debt to Ana goes to zero, Ana's balance with it
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select is(public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid), 5000::bigint, 'creditor forgives the whole amount');
select is((select balance from public.member_balances where member_id = current_setting('t.ben')::uuid), 0::bigint, 'debtor balance is zero');
select is((select balance from public.member_balances where member_id = current_setting('t.ana')::uuid), 0::bigint, 'creditor balance is zero');
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid)$$,
  '22023', null, 'forgiving twice finds nothing owed');

-- forgiven rows are immutable and cannot be withdrawn
select is((select count(*) from public.settlements where method = 'forgiven' and status = 'confirmed'), 1::bigint, 'one confirmed forgiven row');
select lives_ok($$update public.settlements set amount = 1 where method = 'forgiven'$$, 'update is filtered, not applied');
select is((select amount from public.settlements where method = 'forgiven'), 5000::bigint, 'forgiven row did not change');
select lives_ok($$delete from public.settlements where method = 'forgiven'$$, 'delete is filtered, not applied');
select is((select count(*) from public.settlements where method = 'forgiven'), 1::bigint, 'forgiven row survived the delete');

-- guest creditor: owner forgives on their behalf; a plain member cannot
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
insert into public.group_members (id, group_id, display_name) values
  ('00000000-0000-4000-8000-0000000000c2', current_setting('t.g')::uuid, 'Guest2');
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Guest paid', 'total', 2000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', '00000000-0000-4000-8000-0000000000c2', 'amount', 2000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', current_setting('t.ben'), 'amount', 2000))));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, '00000000-0000-4000-8000-0000000000c2')$$,
  '42501', null, 'member cannot forgive for a guest creditor');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select is(public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.ben')::uuid, '00000000-0000-4000-8000-0000000000c2'), 2000::bigint,
  'owner forgives for a guest creditor');


-- the amount is what the plan shows, not a direct pairwise debt: dan owes cat, cat owes ana, so the plan row is dan -> ana
select set_config('t.dan', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000dd04'), true);
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Cat treats Dan', 'total', 4000, 'split_mode', 'exact',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.cat'), 'amount', 4000)),
  'shares', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.dan'), 'amount', 4000))));
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Ana treats Cat', 'total', 4000, 'split_mode', 'exact',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 4000)),
  'shares', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.cat'), 'amount', 4000))));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select throws_ok($$select public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.dan')::uuid, current_setting('t.cat')::uuid)$$,
  '22023', null, 'no plan row dan -> cat, nothing to forgive');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select is(public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.dan')::uuid, current_setting('t.ana')::uuid), 4000::bigint, 'forgives the plan amount dan -> ana');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select is(public.forgive_debt(current_setting('t.g')::uuid, current_setting('t.guest')::uuid, current_setting('t.cat')::uuid), 1500::bigint, 'a guest debtor can be forgiven');

select * from finish();
rollback;
