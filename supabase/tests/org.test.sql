begin;
select plan(49);

-- users: ana owner, ben member, cy officer, dee treasurer, eve outsider
-- O = org group, B = barkada group, P = org group for budget usage
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cy@t.test'),
  ('00000000-0000-4000-8000-00000000dd04', 'dee@t.test'),
  ('00000000-0000-4000-8000-00000000ee05', 'eve@t.test');

-- One-payer expense: `payer` pays, `owee` owes it all (same user = self-shared). Runs as the caller.
create function public.t_save(g uuid, total bigint, payer uuid, owee uuid, cat text, eid uuid default null)
returns uuid language sql as $$
  select public.save_expense(jsonb_build_object(
    'id', eid, 'group_id', g, 'title', 'T', 'total', total, 'split_mode', 'equal', 'category', cat,
    'payers', jsonb_build_array(jsonb_build_object('member_id',
      (select id from public.group_members where group_id = g and user_id = payer), 'amount', total)),
    'shares', jsonb_build_array(jsonb_build_object('member_id',
      (select id from public.group_members where group_id = g and user_id = owee), 'amount', total))));
$$;
create function public.t_as(u text) returns void language sql as $$
  select set_config('request.jwt.claims', case when u = '' then '{}'
    else '{"sub":"00000000-0000-4000-8000-00000000' || u || '","role":"authenticated"}' end, true);
$$;

-- ── setup as postgres (no jwt: writes are trusted) ──
select public.t_as('');
insert into public.groups (id, name, kind, created_by) values
  ('00000000-0000-4000-8000-0000000000a1', 'Org', 'org', '00000000-0000-4000-8000-00000000aa01'),
  ('00000000-0000-4000-8000-0000000000a2', 'Barkada', 'barkada', '00000000-0000-4000-8000-00000000aa01'),
  ('00000000-0000-4000-8000-0000000000a3', 'Org2', 'org', '00000000-0000-4000-8000-00000000aa01');
insert into public.group_members (group_id, user_id, display_name, role)
select g.id, u.id, u.name, u.role::public.member_role
from (values ('00000000-0000-4000-8000-0000000000a1'::uuid), ('00000000-0000-4000-8000-0000000000a3'),
             ('00000000-0000-4000-8000-0000000000a2')) g (id)
cross join (values
  ('00000000-0000-4000-8000-00000000bb02'::uuid, 'ben', 'member'),
  ('00000000-0000-4000-8000-00000000cc03', 'cy', 'officer'),
  ('00000000-0000-4000-8000-00000000dd04', 'dee', 'treasurer')) u (id, name, role)
where g.id <> '00000000-0000-4000-8000-0000000000a2' or u.name = 'ben';
update public.groups set approval_threshold = 100 where id = '00000000-0000-4000-8000-0000000000a2';

-- ── set_approval_threshold ──
set local role authenticated;
select public.t_as('bb02');
select throws_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 200000)$$,
  '42501', 'forbidden', 'member cannot set the threshold');
select public.t_as('cc03');
select throws_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 200000)$$,
  '42501', 'forbidden', 'officer cannot set the threshold');
select public.t_as('ee05');
select throws_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 200000)$$,
  '42501', 'forbidden', 'outsider cannot set the threshold');
select public.t_as('dd04');
select lives_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 200000)$$,
  'treasurer sets the threshold');
select is((select approval_threshold from public.groups where id = '00000000-0000-4000-8000-0000000000a1'),
  200000::bigint, 'threshold is stored');
select throws_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a1', 0)$$,
  'P0001', 'invalid_amount', 'zero threshold is rejected');
select public.t_as('aa01');
select throws_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a2', 5000)$$,
  'P0001', 'not_org', 'barkada group has no threshold');
select lives_ok($$select public.set_approval_threshold('00000000-0000-4000-8000-0000000000a3', 200000)$$,
  'owner sets the threshold');

-- ── routing ──
select public.t_as('bb02');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 250000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000aa01', 'Prizes', '00000000-0000-4000-8000-000000000e01');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 199999, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food', '00000000-0000-4000-8000-000000000e02');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 200000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food', '00000000-0000-4000-8000-000000000e03');
select public.t_save('00000000-0000-4000-8000-0000000000a2', 500000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', null, '00000000-0000-4000-8000-000000000e04');
select public.t_as('cc03');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 300000, '00000000-0000-4000-8000-00000000cc03', '00000000-0000-4000-8000-00000000cc03', 'Venue', '00000000-0000-4000-8000-000000000e05');
select public.t_as('aa01');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 300000, '00000000-0000-4000-8000-00000000aa01', '00000000-0000-4000-8000-00000000aa01', 'Venue', '00000000-0000-4000-8000-000000000e06');

select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e01'),
  'pending', 'member over threshold is pending');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e02'),
  'not_needed', 'member under threshold needs no approval');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e03'),
  'pending', 'total equal to the threshold is pending');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e04'),
  'not_needed', 'barkada group ignores the threshold');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e05'),
  'not_needed', 'officer over threshold needs no approval');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e06'),
  'not_needed', 'owner over threshold needs no approval');

-- a client cannot approve through the table
select public.t_as('bb02');
select lives_ok($$update public.expenses set approval_status = 'approved', approved_by = '00000000-0000-4000-8000-00000000bb02'
  where id = '00000000-0000-4000-8000-000000000e01'$$, 'direct update runs');
select is((select approval_status::text || coalesce(approved_by::text, '') from public.expenses where id = '00000000-0000-4000-8000-000000000e01'),
  'pending', 'direct update cannot approve');

-- ── balances count only approved / not needed ──
-- e01: ben paid 250000, ana owes it. Pending → ana's balance excludes it.
select public.t_as('aa01');
select is((select balance from public.member_balances where group_id = '00000000-0000-4000-8000-0000000000a1'
  and member_id = (select id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000aa01')),
  0::bigint, 'pending expense is not in balances');

-- ── review_expense ──
select public.t_as('bb02');
select throws_ok($$select public.review_expense('00000000-0000-4000-8000-000000000e01', true)$$,
  '42501', 'forbidden', 'plain member cannot review');
select public.t_as('ee05');
select throws_ok($$select public.review_expense('00000000-0000-4000-8000-000000000e01', true)$$,
  '42501', 'forbidden', 'outsider cannot review');
select public.t_as('cc03');
select throws_ok($$select public.review_expense('00000000-0000-4000-8000-000000000e06', true)$$,
  'P0001', 'not_pending', 'only pending expenses are reviewed');
select throws_ok($$select public.review_expense('00000000-0000-4000-8000-000000000f99', true)$$,
  'P0001', 'not_found', 'unknown expense');
select is(public.review_expense('00000000-0000-4000-8000-000000000e01', true), 'approved'::public.approval_status,
  'officer approves');
select is((select approved_by from public.expenses where id = '00000000-0000-4000-8000-000000000e01'),
  '00000000-0000-4000-8000-00000000cc03'::uuid, 'approver is recorded');
select public.t_as('aa01');
select is((select balance from public.member_balances where group_id = '00000000-0000-4000-8000-0000000000a1'
  and member_id = (select id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000aa01')),
  -250000::bigint, 'approved expense counts in balances');

-- own expense cannot be reviewed (force pending on cy's own as postgres)
select public.t_as('');
reset role;
update public.expenses set approval_status = 'pending' where id = '00000000-0000-4000-8000-000000000e05';
set local role authenticated;
select public.t_as('cc03');
select throws_ok($$select public.review_expense('00000000-0000-4000-8000-000000000e05', true)$$,
  'P0001', 'own_expense', 'cannot review your own expense');
select public.t_as('dd04');
select is(public.review_expense('00000000-0000-4000-8000-000000000e05', false), 'rejected'::public.approval_status,
  'treasurer rejects');
select is((select balance from public.member_balances where group_id = '00000000-0000-4000-8000-0000000000a1'
  and member_id = (select id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000cc03')),
  0::bigint, 'rejected expense is not in balances');

-- editing an approved expense as a plain member sends it back to pending; rejected resubmits
select public.t_as('bb02');
select public.t_save('00000000-0000-4000-8000-0000000000a1', 260000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000aa01', 'Prizes', '00000000-0000-4000-8000-000000000e01');
select is((select approval_status::text from public.expenses where id = '00000000-0000-4000-8000-000000000e01'),
  'pending', 'edit by a plain member resets approval');
select is((select approved_by from public.expenses where id = '00000000-0000-4000-8000-000000000e01'), null,
  'approver is cleared on reset');

-- ── budgets, dues, RLS ──
select public.t_as('dd04');
select lives_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a3', 'Food', 500000), ('00000000-0000-4000-8000-0000000000a3', 'Venue', 300000)$$,
  'treasurer creates budgets');
select throws_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a3', 'Food', 1)$$,
  '23505', null, 'one budget per category');
select throws_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a3', 'Other', 0)$$,
  '23514', null, 'budget must be positive');
select lives_ok($$insert into public.dues (id, group_id, title, amount) values ('00000000-0000-4000-8000-000000000d01', '00000000-0000-4000-8000-0000000000a1', 'Dues', 15000)$$,
  'treasurer creates dues');
select lives_ok($$insert into public.dues_payments (dues_id, member_id)
  select '00000000-0000-4000-8000-000000000d01', id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  'treasurer records a payment');
select throws_ok($$insert into public.dues_payments (dues_id, member_id)
  select '00000000-0000-4000-8000-000000000d01', id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  '23505', null, 'one payment per member');
select throws_ok($$insert into public.dues_payments (dues_id, member_id)
  select '00000000-0000-4000-8000-000000000d01', id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a3' limit 1$$,
  '23503', null, 'payer must belong to the dues group');

select public.t_as('bb02');
select is((select count(*) from public.budgets where group_id = '00000000-0000-4000-8000-0000000000a3'), 2::bigint, 'member reads budgets');
select is((select count(*) from public.dues_payments), 1::bigint, 'member reads payments');
select throws_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a3', 'Other', 100)$$,
  '42501', null, 'member cannot add a budget');
select throws_ok($$insert into public.dues (group_id, title, amount) values ('00000000-0000-4000-8000-0000000000a1', 'x', 100)$$,
  '42501', null, 'member cannot add dues');
select throws_ok($$insert into public.dues_payments (dues_id, member_id)
  select '00000000-0000-4000-8000-000000000d01', id from public.group_members where group_id = '00000000-0000-4000-8000-0000000000a1' and user_id = '00000000-0000-4000-8000-00000000bb02'$$,
  '42501', null, 'member cannot record a payment');
delete from public.dues_payments;
select is((select count(*) from public.dues_payments), 1::bigint, 'member cannot delete a payment');
select public.t_as('cc03');
select throws_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a3', 'Other', 100)$$,
  '42501', null, 'officer cannot add a budget');
select public.t_as('ee05');
select is((select count(*) from public.budgets) + (select count(*) from public.dues) + (select count(*) from public.dues_payments),
  0::bigint, 'outsider sees no org rows');
select public.t_as('dd04');
delete from public.dues_payments;
select is((select count(*) from public.dues_payments), 0::bigint, 'treasurer removes a payment');

-- ── org-only ──
select public.t_as('aa01');
select throws_ok($$insert into public.budgets (group_id, category, amount) values ('00000000-0000-4000-8000-0000000000a2', 'Food', 100)$$,
  'P0001', 'org_only', 'no budgets in a barkada group');
select throws_ok($$insert into public.dues (group_id, title, amount) values ('00000000-0000-4000-8000-0000000000a2', 'x', 100)$$,
  'P0001', 'org_only', 'no dues in a barkada group');

-- ── budget_usage (group Org2: Food 5000, Venue 3000) ──
select public.t_as('bb02');
select public.t_save('00000000-0000-4000-8000-0000000000a3', 100000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food');
select public.t_save('00000000-0000-4000-8000-0000000000a3', 50000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food');
select public.t_save('00000000-0000-4000-8000-0000000000a3', 250000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food'); -- pending: excluded
select public.t_save('00000000-0000-4000-8000-0000000000a3', 70000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Other');
select public.t_save('00000000-0000-4000-8000-0000000000a3', 30000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', null);
select public.t_save('00000000-0000-4000-8000-0000000000a3', 5000, '00000000-0000-4000-8000-00000000bb02', '00000000-0000-4000-8000-00000000bb02', 'Food', '00000000-0000-4000-8000-000000000e90');
update public.expenses set deleted_at = now() where id = '00000000-0000-4000-8000-000000000e90';

select results_eq($$select category, budget, spent from public.budget_usage
    where group_id = '00000000-0000-4000-8000-0000000000a3' order by category nulls last$$,
  $$values ('Food'::text, 500000::bigint, 150000::bigint), ('Other', null, 70000), ('Venue', 300000, 0), (null, null, 30000)$$,
  'budget_usage sums counted spending, keeps unbudgeted and uncategorized rows');
select is((select count(*) from public.budget_usage where group_id = '00000000-0000-4000-8000-0000000000a2'), 0::bigint,
  'barkada groups have no usage rows');

select * from finish();
rollback;
