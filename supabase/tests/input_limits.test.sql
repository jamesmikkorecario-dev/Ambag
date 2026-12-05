begin;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'eve@t.test', jsonb_build_object('full_name', repeat('N', 200)));

select is((select char_length(display_name) from public.profiles where user_id = '00000000-0000-4000-8000-0000000000e1'),
  60, 'a sign-up name longer than 60 is cut, not rejected');

select throws_ok($$update public.profiles set display_name = repeat('x', 61) where user_id = '00000000-0000-4000-8000-0000000000e1'$$,
  '23514', null, 'display name over 60 is rejected');
select throws_ok($$update public.profiles set gcash_number = '0917; drop table x' where user_id = '00000000-0000-4000-8000-0000000000e1'$$,
  '23514', null, 'GCash number must be 09 + 9 digits');
select lives_ok($$update public.profiles set gcash_number = '09171234567', maya_number = null where user_id = '00000000-0000-4000-8000-0000000000e1'$$,
  'valid GCash number and blank Maya are accepted');

insert into public.groups (id, name, created_by) values
  ('00000000-0000-4000-8000-0000000000f1', 'G', '00000000-0000-4000-8000-0000000000e1');
select throws_ok($$update public.groups set name = repeat('g', 61) where id = '00000000-0000-4000-8000-0000000000f1'$$,
  '23514', null, 'group name over 60 is rejected');
select throws_ok($$insert into public.expenses (group_id, created_by, title, total) values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e1', 'T', 1000000001)$$,
  '23514', null, 'expense over ₱10,000,000 is rejected');
select throws_ok($$insert into public.expenses (group_id, created_by, title, total) values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e1', repeat('t', 201), 100)$$,
  '23514', null, 'expense title over 200 is rejected');

select * from finish();
rollback;
