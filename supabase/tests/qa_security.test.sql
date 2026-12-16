begin;
select plan(82);

-- QA findings: every attack below succeeded before the qa_* migrations and must now fail closed.
-- ana owns V ("Tropa"); ben, cy, dee, zed join by link. zed later attacks from his own group Z.
-- ids: users ...aa01 ana, ...bb02 ben, ...cc03 cy, ...dd04 dee, ...ee05 zed | V ...0a1, Z ...0b1
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000aa01', 'ana@t.test'),
  ('00000000-0000-4000-8000-00000000bb02', 'ben@t.test'),
  ('00000000-0000-4000-8000-00000000cc03', 'cy@t.test'),
  ('00000000-0000-4000-8000-00000000dd04', 'dee@t.test'),
  ('00000000-0000-4000-8000-00000000ee05', 'zed@t.test'),
  ('00000000-0000-4000-8000-00000000ff06', 'ben@other.test');

create function public.t_as(u text) returns void language sql as $$
  select set_config('request.jwt.claims', case when u = '' then '{}'
    else '{"sub":"00000000-0000-4000-8000-00000000' || u || '","role":"authenticated"}' end, true);
$$;
-- member id of user suffix u in group g
create function public.t_mid(g uuid, u text) returns uuid language sql as $$
  select id from public.group_members where group_id = g and user_id::text like '%' || u;
$$;
-- one payer, one sharer expense (extra keys are merged over the payload)
create function public.t_save(eid uuid, g uuid, payer uuid, sharer uuid, total bigint, extra jsonb default '{}') returns uuid
language sql as $$
  select public.save_expense(jsonb_build_object(
    'id', eid, 'group_id', g, 'title', 'T', 'total', total, 'split_mode', 'equal',
    'payers', jsonb_build_array(jsonb_build_object('member_id', payer, 'amount', total)),
    'shares', jsonb_build_array(jsonb_build_object('member_id', sharer, 'amount', total))) || extra);
$$;
create function public.t_rows(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute q; get diagnostics n = row_count; return n; end $$;

-- ───────── setup ─────────
select public.t_as('aa01');
set local role authenticated;
insert into public.groups (id, name) values ('00000000-0000-4000-8000-0000000000a1', 'Tropa');
select set_config('t.tok', public.create_invite('00000000-0000-4000-8000-0000000000a1'), true);
select public.t_as('bb02'); select public.accept_invite(current_setting('t.tok'));
select public.t_as('cc03'); select public.accept_invite(current_setting('t.tok'));
select public.t_as('dd04'); select public.accept_invite(current_setting('t.tok'));
select public.t_as('aa01');
update public.group_members set role = 'treasurer' where user_id = '00000000-0000-4000-8000-00000000dd04';
select set_config('t.a', public.t_mid('00000000-0000-4000-8000-0000000000a1', 'aa01')::text, true);
select set_config('t.b', public.t_mid('00000000-0000-4000-8000-0000000000a1', 'bb02')::text, true);
select set_config('t.c', public.t_mid('00000000-0000-4000-8000-0000000000a1', 'cc03')::text, true);

-- ───────── UX-11: join page preview ─────────
select is((select group_name || '/' || inviter_name from public.invite_preview(current_setting('t.tok'))), 'Tropa/ana',
  'preview names the group and the inviter');
select is((select already_member from public.invite_preview(current_setting('t.tok'))), true, 'a member is told they are already in');
select public.t_as('ee05');
select is((select already_member or removed from public.invite_preview(current_setting('t.tok'))), false, 'a stranger is neither');
select is((select count(*) from public.invite_preview('nope')), 0::bigint, 'an unknown token previews nothing');

-- ───────── SEC-05 / UX-12: leaving vs removal ─────────
-- zed joins, leaves (no history: seat deleted) and comes back: allowed, he left on his own
select public.accept_invite(current_setting('t.tok'));
select lives_ok($$select public.leave_group('00000000-0000-4000-8000-0000000000a1')$$, 'zed leaves on his own');
select lives_ok($$select public.accept_invite(current_setting('t.tok'))$$, 'a voluntary leaver can rejoin');
select public.t_as('aa01');
select lives_ok($$select public.remove_member(public.t_mid('00000000-0000-4000-8000-0000000000a1', 'ee05'))$$, 'owner removes zed');
select public.t_as('ee05');
select throws_ok($$select public.accept_invite(current_setting('t.tok'))$$, '42501', 'removed_from_group',
  'a removed user cannot rejoin with the old link');
select is((select removed from public.invite_preview(current_setting('t.tok'))), true, 'the preview says so');
select throws_ok($$select count(*) from public.group_removed_users$$, '42501', null, 'the blocklist is not readable by users');

-- ───────── SEC-01: no seats of other groups ─────────
insert into public.groups (id, name) values ('00000000-0000-4000-8000-0000000000b1', 'Z');
select throws_ok($$select public.t_save('00000000-0000-4000-8000-000000000e01', '00000000-0000-4000-8000-0000000000b1',
  current_setting('t.a')::uuid, current_setting('t.b')::uuid, 500000)$$, '23503', null,
  'save_expense cannot use seats of another group');
select lives_ok($$insert into public.expenses (id, group_id, title, total)
  values ('00000000-0000-4000-8000-000000000e02', '00000000-0000-4000-8000-0000000000b1', 'mine', 100)$$, 'zed adds an expense to his own group');
select throws_ok($$insert into public.expense_payers (expense_id, member_id, amount)
  values ('00000000-0000-4000-8000-000000000e02', current_setting('t.a')::uuid, 100)$$, '23503', null, 'payer from another group is refused');
select throws_ok($$insert into public.expense_shares (expense_id, member_id, amount)
  values ('00000000-0000-4000-8000-000000000e02', current_setting('t.b')::uuid, 100)$$, '23503', null, 'share on another group''s seat is refused');
select lives_ok($$insert into public.expense_payers (expense_id, member_id, amount)
  values ('00000000-0000-4000-8000-000000000e02', public.t_mid('00000000-0000-4000-8000-0000000000b1', 'ee05'), 100)$$, 'a seat of his own group is fine');
select throws_ok($$update public.expense_payers set member_id = current_setting('t.a')::uuid
  where expense_id = '00000000-0000-4000-8000-000000000e02'$$, '23503', null, 'payer cannot be re-pointed at another group');
select is((select group_id from public.expense_payers where expense_id = '00000000-0000-4000-8000-000000000e02'),
  '00000000-0000-4000-8000-0000000000b1'::uuid, 'child rows take the expense''s group');

-- ───────── balances: ana paid 10000 for ana+ben; ana paid 3000 for ana+cy ─────────
select public.t_as('aa01');
select public.t_save('00000000-0000-4000-8000-000000000e10', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.a')::uuid, current_setting('t.b')::uuid, 10000);
select public.t_save('00000000-0000-4000-8000-000000000e11', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.a')::uuid, current_setting('t.c')::uuid, 3000);
select is((select balance from public.member_balances where member_id = current_setting('t.b')::uuid), -10000::bigint, 'ben owes 10000');

-- ───────── SEC-12 / SEC-03 / SEC-02: payments ─────────
select public.t_as('bb02');
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.b')::uuid, current_setting('t.a')::uuid, 10001, 'gcash')$$,
  '23514', null, 'a payment above what is owed is refused');
select public.t_as('cc03');
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.c')::uuid, current_setting('t.b')::uuid, 100, 'cash')$$,
  '23514', null, 'nothing owed, nothing to pay');
select public.t_as('ee05');
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.b')::uuid, current_setting('t.a')::uuid, 1, 'cash')$$,
  '42501', null, 'an outsider hits the policy first and learns nothing about balances');
select public.t_as('bb02');
select lives_ok($$insert into public.settlements (id, group_id, from_member, to_member, amount, method, self_confirmed)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000a1', current_setting('t.b')::uuid,
          current_setting('t.a')::uuid, 10000, 'gcash', true)$$, 'exactly what is owed is fine');
select is((select self_confirmed from public.settlements where id = '00000000-0000-4000-8000-0000000000f1'), false,
  'the client cannot set self_confirmed');
select throws_ok($$insert into public.settlements (group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.b')::uuid, current_setting('t.a')::uuid, 1, 'gcash')$$,
  '23505', null, 'a second pending payment for the same pair is refused');
select public.t_as('aa01');
update public.settlements set status = 'confirmed' where id = '00000000-0000-4000-8000-0000000000f1';
select is((select self_confirmed from public.settlements where id = '00000000-0000-4000-8000-0000000000f1'), false,
  'the receiver confirming a real payer''s payment is not self-confirmed');

-- cy pays his 3000 so he can leave later
select public.t_as('cc03');
insert into public.settlements (id, group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000f3', '00000000-0000-4000-8000-0000000000a1', current_setting('t.c')::uuid, current_setting('t.a')::uuid, 3000, 'cash');
select public.t_as('aa01');
update public.settlements set status = 'confirmed' where id = '00000000-0000-4000-8000-0000000000f3';

-- ana owes guest Gus 4000 and pays him: she confirms it herself as owner
insert into public.group_members (id, group_id, display_name) values ('00000000-0000-4000-8000-0000000000c9', '00000000-0000-4000-8000-0000000000a1', 'Gus');
select public.t_save('00000000-0000-4000-8000-000000000e12', '00000000-0000-4000-8000-0000000000a1',
  '00000000-0000-4000-8000-0000000000c9', current_setting('t.a')::uuid, 4000);
insert into public.settlements (id, group_id, from_member, to_member, amount, method)
  values ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000a1', current_setting('t.a')::uuid,
          '00000000-0000-4000-8000-0000000000c9', 4000, 'cash');
update public.settlements set status = 'confirmed' where id = '00000000-0000-4000-8000-0000000000f2';
select is((select status::text || self_confirmed::text from public.settlements where id = '00000000-0000-4000-8000-0000000000f2'),
  'confirmedtrue', 'an owner confirming their own payment to a guest is labelled self-confirmed');
select is(public.t_rows($$update public.settlements set self_confirmed = false, created_at = '2000-01-01' where id = '00000000-0000-4000-8000-0000000000f2'$$),
  0::bigint, 'a confirmed settlement is final, flag and audit time included');

-- ───────── UX-12: leaving with history keeps the seat ─────────
select public.t_as('cc03');
select lives_ok($$select public.leave_group('00000000-0000-4000-8000-0000000000a1')$$, 'cy leaves');
select public.t_as('aa01');
select is((select left_at is not null and user_id is null from public.group_members where id = current_setting('t.c')::uuid), true,
  'the seat stays, marked as left');
reset role;
select is((select count(*) from public.group_removed_users where user_id = '00000000-0000-4000-8000-00000000cc03'), 0::bigint, 'leaving does not blocklist');
set local role authenticated;
select public.t_as('cc03');
select is((select public.accept_invite(current_setting('t.tok'))), '00000000-0000-4000-8000-0000000000a1'::uuid, 'cy rejoins');
select is((select id from public.group_members where user_id = '00000000-0000-4000-8000-00000000cc03'), current_setting('t.c')::uuid,
  'on the same seat');
select public.t_as('cc03');
select is((select count(*) from public.group_members where lower(display_name) = 'cy'), 1::bigint, 'no twin');
select is((select left_at is null and left_user_id is null from public.group_members where id = current_setting('t.c')::uuid), true, 'left_at is cleared');

-- ───────── SEC-09 / SEC-10: names ─────────
select public.t_as('aa01');
select lives_ok($$update public.group_members set display_name = 'Gus G' where id = '00000000-0000-4000-8000-0000000000c9'$$, 'owner renames a guest');
select throws_ok($$update public.group_members set display_name = 'Migs (scammer)' where id = current_setting('t.b')::uuid$$,
  '42501', null, 'owner cannot rename a real member');
select throws_ok($$update public.group_members set display_name = ' BEN ' where id = '00000000-0000-4000-8000-0000000000c9'$$,
  '23505', null, 'a name equal to another member''s (case, outer spaces) is refused');
select throws_ok($$insert into public.group_members (group_id, display_name) values ('00000000-0000-4000-8000-0000000000a1', 'Ana')$$,
  '23505', null, 'a new guest cannot copy the owner''s name');
select throws_ok($$insert into public.group_members (group_id, display_name)
  values ('00000000-0000-4000-8000-0000000000a1', 'Migs' || chr(8238) || 'tnemyap')$$, '23514', null, 'a bidi override in a guest name is refused');
select throws_ok($$update public.profiles set display_name = 'Ana' || chr(8294) where user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  '23514', null, 'a bidi isolate in a profile name is refused');
select lives_ok($$update public.profiles set display_name = 'ben' where user_id = '00000000-0000-4000-8000-00000000aa01'$$,
  'renaming a profile onto another member''s name succeeds; the group seat is suffixed');
-- a second Ben joins (aa01's seat is already "ben (2)"): the newcomer is "ben (3)"
select public.t_as('ff06');
select public.accept_invite(current_setting('t.tok'));
select is((select display_name from public.group_members where user_id = '00000000-0000-4000-8000-00000000ff06'), 'ben (3)',
  'a joiner with a taken name gets a suffix');

-- ───────── SEC-11: server-owned fields, items, receipt path ─────────
select public.t_as('bb02');
select lives_ok($$insert into public.expenses (id, group_id, title, total, created_at)
  values ('00000000-0000-4000-8000-000000000e20', '00000000-0000-4000-8000-0000000000a1', 'back-dated', 100, '2000-01-01')$$, 'insert with a forged created_at runs');
select is((select created_at = now() from public.expenses where id = '00000000-0000-4000-8000-000000000e20'), true, 'created_at is stamped by the server');
select throws_ok($$update public.expenses set created_at = '2000-01-01' where id = '00000000-0000-4000-8000-000000000e20'$$,
  '42501', null, 'created_at never changes');
select throws_ok($$update public.expenses set receipt_path = '00000000-0000-4000-8000-0000000000b1/receipts/x.jpg'
  where id = '00000000-0000-4000-8000-000000000e20'$$, '23514', null, 'a receipt must live under the expense''s own group');
select lives_ok($$update public.expenses set receipt_path = '00000000-0000-4000-8000-0000000000a1/receipts/x.jpg'
  where id = '00000000-0000-4000-8000-000000000e20'$$, 'a receipt in its own group is fine');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-000000000e20';
set local role authenticated;
-- items say ben ate it, shares bill ana
select public.t_save('00000000-0000-4000-8000-000000000e21', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.a')::uuid, 10000,
  jsonb_build_object('split_mode', 'item', 'items', jsonb_build_array(jsonb_build_object(
    'label', 'steak', 'amount', 10000, 'member_ids', jsonb_build_array(current_setting('t.b'))))));
select throws_ok('set constraints all immediate', '23514', 'items must match the shares', 'items that contradict the shares are refused');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-000000000e21';
set local role authenticated;
select public.t_as('bb02');
select lives_ok($$select public.t_save('00000000-0000-4000-8000-000000000e22', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 10000,
  jsonb_build_object('split_mode', 'item', 'items', jsonb_build_array(jsonb_build_object(
    'label', 'steak', 'amount', 9000, 'member_ids', jsonb_build_array(current_setting('t.b'))))))$$, 'honest items are accepted');
select lives_ok('set constraints all immediate', 'and pass the check');
select lives_ok('set constraints all deferred', 'back to deferred');
select throws_ok($$update public.profiles set qr_payload = '000201' || 'x' where user_id = '00000000-0000-4000-8000-00000000bb02'$$,
  '23514', null, 'a payload without the EMVCo CRC field is refused');

-- ───────── UX-03: stale edits ─────────
select throws_ok($$select public.t_save('00000000-0000-4000-8000-000000000e22', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 10000,
  jsonb_build_object('expected_updated_at', '2000-01-01T00:00:00Z'))$$, '40001', 'stale', 'an edit based on an old version is refused');
select lives_ok($$select public.t_save('00000000-0000-4000-8000-000000000e22', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 10000,
  jsonb_build_object('expected_updated_at', (select updated_at from public.expenses where id = '00000000-0000-4000-8000-000000000e22')))$$,
  'an edit based on the current version goes through');
select lives_ok($$select public.t_save('00000000-0000-4000-8000-000000000e22', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 10000)$$, 'without the key it is last write wins (offline outbox)');
select lives_ok($$select public.t_save('00000000-0000-4000-8000-000000000e23', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 100,
  jsonb_build_object('expected_updated_at', '2000-01-01T00:00:00Z'))$$, 'a new expense has nothing to be stale against');
reset role;
delete from public.expenses where id = '00000000-0000-4000-8000-000000000e02';
set constraints all immediate;
alter table public.expenses disable trigger set_updated_at;
update public.expenses set updated_at = '2020-01-01' where id = '00000000-0000-4000-8000-000000000e22';
alter table public.expenses enable trigger set_updated_at;
set constraints all deferred;
select public.t_as('bb02');
set local role authenticated;
select public.t_save('00000000-0000-4000-8000-000000000e22', '00000000-0000-4000-8000-0000000000a1',
  current_setting('t.b')::uuid, current_setting('t.b')::uuid, 10000);
select is((select updated_at > '2020-01-02' from public.expenses where id = '00000000-0000-4000-8000-000000000e22'), true, 'every save bumps updated_at');

-- ───────── SEC-04: reminders ─────────
select public.t_as('aa01');
select lives_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.b')::uuid, current_setting('t.a')::uuid, 3)$$, 'creditor creates a reminder');
select is((select next_at > now() + interval '2 days 23 hours' from public.reminders), true, 'the server schedules it every_days out');
select throws_ok($$update public.reminders set next_at = now() - interval '1 minute'$$, '42501', null, 'creditor cannot pull next_at forward');
select throws_ok($$update public.reminders set last_sent_at = now()$$, '42501', null, 'creditor cannot write last_sent_at');
select throws_ok($$insert into public.reminders (group_id, debtor_member, creditor_member, every_days, next_at)
  values ('00000000-0000-4000-8000-0000000000a1', current_setting('t.c')::uuid, current_setting('t.a')::uuid, 3, '2000-01-01')$$,
  '42501', null, 'nor insert with a past next_at');
select lives_ok($$update public.reminders set every_days = 7$$, 'creditor changes the cadence');
select is((select next_at > now() + interval '6 days 23 hours' from public.reminders), true, 'which restarts the clock');
select public.t_as('bb02');
select lives_ok($$update public.reminders set paused = true$$, 'debtor pauses');
select lives_ok($$update public.reminders set paused = false$$, 'and resumes');
select is((select next_at > now() + interval '6 days 23 hours' from public.reminders), true, 'resuming restarts the clock too');

-- ───────── SEC-06: push endpoints ─────────
select lives_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://updates.push.services.mozilla.com/wpush/v2/abc', 'k', 'a')$$, 'Mozilla push is allowed');
select lives_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://web.push.apple.com/abc', 'k', 'a')$$, 'Apple push is allowed');
select lives_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://wns2-by3p.notify.windows.com/?token=abc', 'k', 'a')$$, 'WNS is allowed');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://attacker.example/push', 'k', 'a')$$, '23514', null, 'an arbitrary host is refused');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://fcm.googleapis.com@attacker.example/x', 'k', 'a')$$, '23514', null, 'a userinfo trick is refused');
select throws_ok($$insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://fcm.googleapis.com.attacker.example/x', 'k', 'a')$$, '23514', null, 'a look-alike suffix is refused');

-- ───────── SEC-07: receipt uploads ─────────
select set_config('storage.allow_delete_query', 'true', true);
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('receipts', '00000000-0000-4000-8000-0000000000a1/settlements/00000000-0000-4000-8000-0000000000e9.webp', '00000000-0000-4000-8000-00000000bb02')$$,
  'a payment proof in the app''s path shape is accepted');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('receipts', '00000000-0000-4000-8000-0000000000a1/anything/at/all.png', '00000000-0000-4000-8000-00000000bb02')$$, '42501', null, 'any other path is refused');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('receipts', '00000000-0000-4000-8000-0000000000a1/receipts/00000000-0000-4000-8000-0000000000e9.html', '00000000-0000-4000-8000-00000000bb02')$$, '42501', null, 'a non-image extension is refused');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id)
  values ('receipts', '00000000-0000-4000-8000-0000000000b1/receipts/00000000-0000-4000-8000-0000000000e8.png', '00000000-0000-4000-8000-00000000bb02')$$, '42501', null, 'another group''s folder is still refused');
reset role;
select is((select count(*) from storage.buckets where id = 'receipts' and file_size_limit = 5242880
           and allowed_mime_types = '{image/jpeg,image/png,image/webp}'), 1::bigint, 'the bucket limits size and mime types');
set local role authenticated;

-- ───────── SEC-05: reset invite link ─────────
select public.t_as('bb02');
select throws_ok($$select public.reset_invite_link('00000000-0000-4000-8000-0000000000a1')$$, '42501', 'forbidden', 'a plain member cannot reset links');
select public.t_as('dd04');
select lives_ok($$select public.reset_invite_link('00000000-0000-4000-8000-0000000000a1')$$, 'a treasurer resets the links');
select public.t_as('aa01');
select is((select count(*) from public.invites where group_id = '00000000-0000-4000-8000-0000000000a1'), 0::bigint, 'no invite is left');
reset role;
select public.t_as('');
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000ab07', 'late@t.test');
select public.t_as('ab07');
set local role authenticated;
select throws_ok($$select public.accept_invite(current_setting('t.tok'))$$, 'P0001', 'invalid or expired invite', 'the old link is dead');

select * from finish();
rollback;
