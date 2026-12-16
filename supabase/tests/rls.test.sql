begin;
select plan(58);

-- Fixed ids. A = owner, B = joins by invite, C = outsider.
-- users: ...a1 ana, ...b2 ben, ...c3 cy | group ...91 | expenses ...e1/e2/e3
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cy@t.test');

select is((select display_name from public.profiles where user_id = '00000000-0000-4000-8000-00000000aa01'),
  'ana', 'profile is created from the email local part');

-- ── A creates a group ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;

select lives_ok($$insert into public.groups (id, name, kind) values ('00000000-0000-4000-8000-000000000091', 'Baguio', 'barkada')$$,
  'authenticated user creates a group');
select is((select role::text from public.group_members where group_id = '00000000-0000-4000-8000-000000000091'),
  'owner', 'creator is added as owner');
select throws_ok($$insert into public.groups (name, created_by) values ('x', '00000000-0000-4000-8000-00000000bb02')$$,
  '42501', null, 'cannot create a group as someone else');

-- invite + accept
select set_config('t.tok', public.create_invite('00000000-0000-4000-8000-000000000091'), true);
select ok(length(current_setting('t.tok')) >= 32, 'create_invite returns a long token');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$select public.create_invite('00000000-0000-4000-8000-000000000091')$$,
  '42501', null, 'plain member cannot create an invite');
select is(public.accept_invite(current_setting('t.tok')), '00000000-0000-4000-8000-000000000091'::uuid,
  'accept_invite returns the group id');
select lives_ok($$select public.accept_invite(current_setting('t.tok'))$$, 'accept_invite is idempotent');
select is((select count(*) from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'),
  1::bigint, 'joining twice creates one membership');
select is((select role::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'),
  'member', 'joiner is a plain member');

-- expired + unknown tokens
reset role;
insert into public.invites (group_id, token, expires_at, created_by)
values ('00000000-0000-4000-8000-000000000091', 'expired-token', now() - interval '1 minute',
        '00000000-0000-4000-8000-00000000aa01');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.accept_invite('expired-token')$$, 'P0001', 'invalid or expired invite', 'expired token is rejected');
select throws_ok($$select public.accept_invite('nope')$$, 'P0001', 'invalid or expired invite', 'unknown token is rejected');
select is((select count(*) from public.group_members where user_id = '00000000-0000-4000-8000-00000000cc03'),
  0::bigint, 'rejected token adds no membership');

-- guest claim
reset role;
insert into public.group_members (id, group_id, display_name)
values ('00000000-0000-4000-8000-0000000000d9', '00000000-0000-4000-8000-000000000091', 'Guest Dan');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
select set_config('t.claim', public.create_invite('00000000-0000-4000-8000-000000000091', '00000000-0000-4000-8000-0000000000d9'), true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select lives_ok($$select public.accept_invite(current_setting('t.claim'))$$, 'claim invite is accepted');
select is((select user_id from public.group_members where id = '00000000-0000-4000-8000-0000000000d9'),
  '00000000-0000-4000-8000-00000000cc03'::uuid, 'claim links the guest member to the user');
-- C is now a member; remove again so C stays the outsider for the rest of the file
reset role;
update public.group_members set user_id = null where id = '00000000-0000-4000-8000-0000000000d9';

-- ── outsider C cannot see or write ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*) from public.groups), 0::bigint, 'non-member cannot read the group');
select is((select count(*) from public.group_members), 0::bigint, 'non-member cannot read members');
select throws_ok($$insert into public.expenses (group_id, title, total) values ('00000000-0000-4000-8000-000000000091', 'x', 100)$$,
  '42501', null, 'non-member cannot add an expense');

-- ── expenses ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
-- member ids: A and B resolved by user
select set_config('t.ma', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000aa01'), true);
select set_config('t.mb', (select id::text from public.group_members where user_id = '00000000-0000-4000-8000-00000000bb02'), true);

select lives_ok($$
  insert into public.expenses (id, group_id, title, total) values ('00000000-0000-4000-8000-00000000ee01', '00000000-0000-4000-8000-000000000091', 'Dinner', 10000);
  insert into public.expense_payers values ('00000000-0000-4000-8000-00000000ee01', current_setting('t.ma')::uuid, 10000);
  insert into public.expense_shares values ('00000000-0000-4000-8000-00000000ee01', current_setting('t.ma')::uuid, 5000),
                                           ('00000000-0000-4000-8000-00000000ee01', current_setting('t.mb')::uuid, 5000);
  set constraints all immediate;
  set constraints all deferred;
$$, 'member adds a balanced expense');

-- shares off by 1000 -> fails when constraints run
select lives_ok($$
  insert into public.expenses (id, group_id, title, total) values ('00000000-0000-4000-8000-00000000ee02', '00000000-0000-4000-8000-000000000091', 'Bad shares', 10000);
  insert into public.expense_payers values ('00000000-0000-4000-8000-00000000ee02', current_setting('t.ma')::uuid, 10000);
  insert into public.expense_shares values ('00000000-0000-4000-8000-00000000ee02', current_setting('t.ma')::uuid, 5000),
                                           ('00000000-0000-4000-8000-00000000ee02', current_setting('t.mb')::uuid, 4000);
$$, 'unbalanced rows are accepted until the transaction ends');
select throws_ok('set constraints all immediate', '23514', 'shares must sum to the expense total', 'shares that miss the total fail at commit');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-00000000ee02';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$
  insert into public.expenses (id, group_id, title, total) values ('00000000-0000-4000-8000-00000000ee02', '00000000-0000-4000-8000-000000000091', 'Bad payers', 10000);
  insert into public.expense_payers values ('00000000-0000-4000-8000-00000000ee02', current_setting('t.ma')::uuid, 9000);
  insert into public.expense_shares values ('00000000-0000-4000-8000-00000000ee02', current_setting('t.ma')::uuid, 10000);
$$, 'second unbalanced expense is accepted until the transaction ends');
select throws_ok('set constraints all immediate', '23514', 'payers must sum to the expense total', 'payers that miss the total fail at commit');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-00000000ee02';

-- expense with no payers at all
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$insert into public.expenses (id, group_id, title, total) values ('00000000-0000-4000-8000-00000000ee02', '00000000-0000-4000-8000-000000000091', 'Empty', 500)$$, 'bare expense insert runs');
select throws_ok('set constraints all immediate', '23514', null, 'expense without payers and shares fails at commit');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-00000000ee02';

-- save_expense is atomic and replaces children
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
set local role authenticated;
select is(public.save_expense(jsonb_build_object(
  'id', '00000000-0000-4000-8000-00000000ee03', 'group_id', '00000000-0000-4000-8000-000000000091',
  'title', 'Gas', 'total', 6000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.mb'), 'amount', 6000)),
  'shares', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ma'), 'amount', 3000),
                              jsonb_build_object('member_id', current_setting('t.mb'), 'amount', 3000)))),
  '00000000-0000-4000-8000-00000000ee03'::uuid, 'save_expense creates an expense in one call');
select lives_ok($$select public.save_expense(jsonb_build_object(
  'id', '00000000-0000-4000-8000-00000000ee03', 'group_id', '00000000-0000-4000-8000-000000000091',
  'title', 'Gas run', 'total', 6000, 'split_mode', 'equal',
  'payers', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.mb'), 'amount', 6000)),
  'shares', jsonb_build_array(jsonb_build_object('member_id', current_setting('t.ma'), 'amount', 3000),
                              jsonb_build_object('member_id', current_setting('t.mb'), 'amount', 3000))))$$,
  'save_expense re-saves an existing expense');
select is((select count(*) from public.expense_shares where expense_id = '00000000-0000-4000-8000-00000000ee03'),
  2::bigint, 'save_expense replaces children instead of duplicating');

-- B cannot edit A's expense; B cannot forge created_by
update public.expenses set title = 'hacked' where id = '00000000-0000-4000-8000-00000000ee01';
select throws_ok($$insert into public.expenses (group_id, title, total, created_by) values ('00000000-0000-4000-8000-000000000091', 'x', 100, '00000000-0000-4000-8000-00000000aa01')$$,
  '42501', null, 'member cannot add an expense as someone else');
delete from public.expense_payers where expense_id = '00000000-0000-4000-8000-00000000ee01';
select is((select count(*) from public.expense_payers where expense_id = '00000000-0000-4000-8000-00000000ee01'),
  1::bigint, 'member cannot delete payers of someone else''s expense');
reset role;
select is((select title from public.expenses where id = '00000000-0000-4000-8000-00000000ee01'), 'Dinner',
  'member cannot edit someone else''s expense');

-- owner can edit B's expense
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
update public.expenses set title = 'Gas (fixed)' where id = '00000000-0000-4000-8000-00000000ee03';
reset role;
select is((select title from public.expenses where id = '00000000-0000-4000-8000-00000000ee03'), 'Gas (fixed)',
  'owner can edit a member''s expense');

-- ── balances: A paid 10000 owes 5000 (+5000), then owes 3000 (-3000) => A +2000, B -2000 ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
set local role authenticated;
select is((select balance from public.member_balances where member_id = current_setting('t.ma')::uuid), 2000::bigint, 'A is owed 2000');
select is((select balance from public.member_balances where member_id = current_setting('t.mb')::uuid), -2000::bigint, 'B owes 2000');
select is((select sum(balance) from public.member_balances where group_id = '00000000-0000-4000-8000-000000000091'), 0::numeric, 'balances sum to zero');

-- ── settlements ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.ma')::uuid, current_setting('t.mb')::uuid, 2000, 'cash')$$,
  '42501', null, 'cannot record a payment on behalf of another real member');
select lives_ok($$insert into public.settlements (id, group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-000000000091', current_setting('t.mb')::uuid, current_setting('t.ma')::uuid, 2000, 'gcash')$$,
  'payer creates a pending settlement');
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method, status)
  values ('00000000-0000-4000-8000-000000000091', current_setting('t.mb')::uuid, current_setting('t.ma')::uuid, 1, 'cash', 'confirmed')$$,
  '42501', null, 'cannot create a settlement already confirmed');
update public.settlements set status = 'confirmed' where id = '00000000-0000-4000-8000-0000000000f1';
select is((select status::text from public.settlements where id = '00000000-0000-4000-8000-0000000000f1'), 'pending',
  'payer cannot confirm their own settlement');
select is((select balance from public.member_balances where member_id = current_setting('t.mb')::uuid), -2000::bigint,
  'pending settlement does not move balances');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select throws_ok($$update public.settlements set amount = 1 where id = '00000000-0000-4000-8000-0000000000f1'$$,
  '42501', null, 'receiver cannot change the amount');
update public.settlements set status = 'confirmed' where id = '00000000-0000-4000-8000-0000000000f1';
select is((select status::text from public.settlements where id = '00000000-0000-4000-8000-0000000000f1'), 'confirmed',
  'receiver confirms the settlement');
select is((select balance from public.member_balances where member_id = current_setting('t.mb')::uuid), 0::bigint,
  'confirmed settlement clears the payer''s balance');
select is((select sum(balance) from public.member_balances where group_id = '00000000-0000-4000-8000-000000000091'), 0::numeric,
  'balances still sum to zero after settling');

-- ── roles + guests ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
update public.group_members set role = 'treasurer' where id = current_setting('t.mb')::uuid;
select is((select role::text from public.group_members where id = current_setting('t.mb')::uuid), 'member', 'member cannot promote themselves');
select throws_ok($$insert into public.group_members (group_id, display_name) values ('00000000-0000-4000-8000-000000000091', 'Sneaky')$$,
  '42501', null, 'plain member cannot add guests');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
update public.group_members set role = 'treasurer' where id = current_setting('t.mb')::uuid;
select is((select role::text from public.group_members where id = current_setting('t.mb')::uuid), 'treasurer', 'owner can change roles');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
select lives_ok($$insert into public.group_members (group_id, display_name) values ('00000000-0000-4000-8000-000000000091', 'Guest Eli')$$,
  'treasurer can add a guest');

-- ── profiles ──
select is((select count(*) from public.profiles where user_id = '00000000-0000-4000-8000-00000000aa01'), 1::bigint, 'co-member reads a profile');
update public.profiles set display_name = 'pwned' where user_id = '00000000-0000-4000-8000-00000000aa01';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select is((select count(*) from public.profiles where user_id = '00000000-0000-4000-8000-00000000aa01'), 0::bigint, 'stranger cannot read a profile');
reset role;
select is((select display_name from public.profiles where user_id = '00000000-0000-4000-8000-00000000aa01'), 'ana', 'member cannot edit another profile');

-- ── storage ──
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000bb02","role":"authenticated"}', true);
set local role authenticated;
select lives_ok($$insert into storage.objects (bucket_id, name, owner) values ('receipts', '00000000-0000-4000-8000-000000000091/receipts/00000000-0000-4000-8000-0000000000e9.png', '00000000-0000-4000-8000-00000000bb02')$$,
  'member uploads a receipt');
select lives_ok($$insert into storage.objects (bucket_id, name, owner) values ('qr', '00000000-0000-4000-8000-00000000bb02/qr.png', '00000000-0000-4000-8000-00000000bb02')$$,
  'user uploads their own QR');
select throws_ok($$insert into storage.objects (bucket_id, name, owner) values ('qr', '00000000-0000-4000-8000-00000000aa01/qr.png', '00000000-0000-4000-8000-00000000bb02')$$,
  '42501', null, 'user cannot write into another user''s QR folder');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000aa01","role":"authenticated"}', true);
select is((select count(*) from storage.objects where bucket_id = 'qr'), 1::bigint, 'co-member reads a QR');
select is((select count(*) from storage.objects where bucket_id = 'receipts'), 1::bigint, 'co-member reads a receipt');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000cc03","role":"authenticated"}', true);
select is((select count(*) from storage.objects), 0::bigint, 'outsider reads no files');
select throws_ok($$insert into storage.objects (bucket_id, name, owner) values ('receipts', '00000000-0000-4000-8000-000000000091/receipts/00000000-0000-4000-8000-0000000000ea.png', '00000000-0000-4000-8000-00000000cc03')$$,
  '42501', null, 'outsider cannot upload a receipt');

select * from finish();
rollback;
