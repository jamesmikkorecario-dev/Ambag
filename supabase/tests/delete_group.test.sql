begin;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
insert into public.groups (id, name, kind) values ('00000000-0000-4000-8000-000000000091', 'G', 'org');
select set_config('t.tok', public.create_invite('00000000-0000-4000-8000-000000000091'), true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select public.accept_invite(current_setting('t.tok'));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select set_config('t.g', '00000000-0000-4000-8000-000000000091', true);
select set_config('t.ana', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), true);
select set_config('t.ben', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), true);

-- Ana paid 100.00 for Ana + Ben: Ben owes 50.00
select public.save_expense(jsonb_build_object(
  'group_id', current_setting('t.g'), 'title', 'Dinner', 'total', 10000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 10000)),
  'shares', jsonb_build_array(
    jsonb_build_object('member_id', current_setting('t.ana'), 'amount', 5000),
    jsonb_build_object('member_id', current_setting('t.ben'), 'amount', 5000))));

select throws_ok($$select public.delete_group(current_setting('t.g')::uuid)$$, 'P0001', 'balance_not_settled', 'unsettled group is refused');
select throws_ok($$select public.delete_group(current_setting('t.g')::uuid, true)$$, 'P0001', 'balance_not_settled', 'dry run refuses too');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$select public.delete_group(current_setting('t.g')::uuid)$$, '42501', 'forbidden', 'a non-owner cannot delete');

-- direct DELETE is gone, even for the owner
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
delete from public.groups where id = current_setting('t.g')::uuid;
select is((select count(*) from public.groups where id = current_setting('t.g')::uuid), 1::bigint, 'owner cannot delete the group directly');

-- Ben settles up (confirmed) and has another payment still pending; plus rows in the other child tables
reset role;
-- the pending payment goes in first: while Ben still owes, 100 is within what is owed
insert into public.settlements (group_id, from_member, to_member, amount, method, status, created_by) values
  (current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 100, 'cash', 'pending', '00000000-0000-4000-8000-00000000bb02');
insert into public.settlements (group_id, from_member, to_member, amount, method, status, created_by) values
  (current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 5000, 'cash', 'confirmed', '00000000-0000-4000-8000-00000000aa01');
insert into public.reminders (group_id, debtor_member, creditor_member, every_days, created_by)
  values (current_setting('t.g')::uuid, current_setting('t.ben')::uuid, current_setting('t.ana')::uuid, 3, '00000000-0000-4000-8000-00000000aa01');
insert into public.budgets (group_id, category, amount) values (current_setting('t.g')::uuid, 'Food', 100000);
insert into public.dues (id, group_id, title, amount, created_by)
  values ('00000000-0000-4000-8000-0000000000d1', current_setting('t.g')::uuid, 'Shirt', 25000, '00000000-0000-4000-8000-00000000aa01');
insert into public.dues_payments (group_id, dues_id, member_id, recorded_by)
  values (current_setting('t.g')::uuid, '00000000-0000-4000-8000-0000000000d1', current_setting('t.ben')::uuid, '00000000-0000-4000-8000-00000000aa01');
set local role authenticated;

select throws_ok($$select public.delete_group(current_setting('t.g')::uuid)$$, 'P0001', 'payment_pending', 'a pending payment blocks deletion');

reset role;
update public.settlements set status = 'rejected' where status = 'pending';
set local role authenticated;
select lives_ok($$select public.delete_group(current_setting('t.g')::uuid, true)$$, 'dry run passes once settled');
select is((select count(*) from public.groups where id = current_setting('t.g')::uuid), 1::bigint, 'dry run deletes nothing');
select lives_ok($$select public.delete_group(current_setting('t.g')::uuid)$$, 'owner deletes a settled group');

reset role;
select is(
  (select count(*) from public.groups where id = current_setting('t.g')::uuid)
  + (select count(*) from public.group_members where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.invites where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.expenses where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.expense_payers where member_id = current_setting('t.ana')::uuid)
  + (select count(*) from public.expense_shares where member_id in (current_setting('t.ana')::uuid, current_setting('t.ben')::uuid))
  + (select count(*) from public.settlements where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.reminders where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.budgets where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.dues where group_id = current_setting('t.g')::uuid)
  + (select count(*) from public.dues_payments where group_id = current_setting('t.g')::uuid),
  0::bigint, 'the group and every child row are gone');

-- a brand-new group can be deleted by its owner
set local role authenticated;
insert into public.groups (id, name) values ('00000000-0000-4000-8000-000000000092', 'Empty');
select lives_ok($$select public.delete_group('00000000-0000-4000-8000-000000000092')$$, 'owner deletes an empty group');
select is((select count(*) from public.groups where id = '00000000-0000-4000-8000-000000000092'), 0::bigint, 'empty group is gone');

select * from finish();
rollback;
