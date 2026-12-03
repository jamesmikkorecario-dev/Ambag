begin;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
insert into public.groups (id, name, kind) values ('00000000-0000-4000-8000-000000000091', 'G', 'barkada');
insert into public.group_members (id, group_id, display_name) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-000000000091', 'Guest1'),
  ('00000000-0000-4000-8000-0000000000c2', '00000000-0000-4000-8000-000000000091', 'Guest2');
select set_config('t.tok', public.create_invite('00000000-0000-4000-8000-000000000091'), true);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select public.accept_invite(current_setting('t.tok'));
select throws_ok($$select public.remove_member('00000000-0000-4000-8000-0000000000c1')$$,
  '42501', null, 'plain member cannot remove others');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select throws_ok($$update public.group_members set role = 'member' where user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  'P0001', 'last_owner', 'last owner cannot be demoted');
select throws_ok($$delete from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  'P0001', 'last_owner', 'last owner cannot be deleted');
select throws_ok($$select public.leave_group('00000000-0000-4000-8000-000000000091')$$,
  'P0001', 'last_owner', 'last owner cannot leave');

-- expense: Ana paid 100, split between Ana and Ben
select public.save_expense(jsonb_build_object(
  'group_id', '00000000-0000-4000-8000-000000000091', 'title', 'Dinner', 'total', 10000,
  'split_mode', 'equal', 'spent_on', '2026-12-01',
  'payers', jsonb_build_array(jsonb_build_object('member_id', (select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), 'amount', 10000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', (select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), 'amount', 5000),
    jsonb_build_object('member_id', (select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), 'amount', 5000))));

select lives_ok($$select public.remove_member('00000000-0000-4000-8000-0000000000c1')$$, 'owner removes an unused guest');
select is((select count(*) from public.group_members where id = '00000000-0000-4000-8000-0000000000c1'), 0::bigint, 'guest is gone');
select throws_ok($$select public.remove_member((select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'))$$,
  'P0001', 'balance_not_settled', 'cannot remove a member with a balance');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$select public.leave_group('00000000-0000-4000-8000-000000000091')$$,
  'P0001', 'balance_not_settled', 'cannot leave with an unsettled balance');

-- Ben settles up (confirmed by Ana), balance 0 but history exists
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
reset role;
insert into public.settlements (group_id, from_member, to_member, amount, method, status, created_by)
  select '00000000-0000-4000-8000-000000000091', b.id, a.id, 5000, 'cash', 'confirmed', '00000000-0000-4000-8000-00000000aa01'
  from public.group_members a, public.group_members b
  where a.user_id = '00000000-0000-4000-8000-00000000aa01' and b.user_id = '00000000-0000-4000-8000-00000000bb02';
set local role authenticated;
select throws_ok($$select public.remove_member((select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'))$$,
  'P0001', 'member_has_history', 'cannot remove a member with history');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select lives_ok($$select public.leave_group('00000000-0000-4000-8000-000000000091')$$, 'settled member leaves');
reset role;
select is((select count(*) from public.expense_shares where member_id in
  (select id from public.group_members where group_id = '00000000-0000-4000-8000-000000000091' and user_id is null)), 1::bigint,
  'history is kept on a guest seat');
select is((select count(*) from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), 0::bigint,
  'leaver no longer has a membership');
select * from finish();
rollback;
