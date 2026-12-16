begin;
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000fc01', 'fu@t.test');
insert into public.groups (id, name, created_by) values
  ('00000000-0000-4000-8000-00000000fc02', 'G', '00000000-0000-4000-8000-00000000fc01');
insert into public.group_members (group_id, display_name) values
  ('00000000-0000-4000-8000-00000000fc02', 'Guest Kat');

-- A profile rename to a name a guest already has in the group still succeeds; that seat gets a suffix.
select lives_ok($$update public.profiles set display_name = 'guest kat' where user_id = '00000000-0000-4000-8000-00000000fc01'$$,
  'a profile rename never fails on a name clash in a group');
select is((select display_name from public.group_members
  where group_id = '00000000-0000-4000-8000-00000000fc02' and user_id = '00000000-0000-4000-8000-00000000fc01'),
  'guest kat (2)', 'the clashing seat is suffixed');

-- QR Ph merchant names may hold non-ASCII letters; control characters stay out.
select lives_ok($$update public.profiles set qr_payload = '00020101021159Niño Store6304ABCD' where user_id = '00000000-0000-4000-8000-00000000fc01'$$,
  'a payload with ñ is stored');
select throws_ok($$update public.profiles set qr_payload = '000201' || chr(10) || 'x6304ABCD' where user_id = '00000000-0000-4000-8000-00000000fc01'$$,
  '23514', null, 'a payload with a control character is rejected');

select * from finish();
rollback;
