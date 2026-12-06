begin;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000c1', 'sd1@t.test'),
  ('00000000-0000-4000-8000-0000000000c2', 'sd2@t.test');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000c1', true);

select lives_ok($$update public.profiles set setup_dismissed_at = now() where user_id = '00000000-0000-4000-8000-0000000000c1'$$,
  'a user can hide their own checklist');
update public.profiles set setup_dismissed_at = now() where user_id = '00000000-0000-4000-8000-0000000000c2';
reset role;
select is((select setup_dismissed_at from public.profiles where user_id = '00000000-0000-4000-8000-0000000000c2'), null,
  'another user''s row is untouched');
select isnt((select setup_dismissed_at from public.profiles where user_id = '00000000-0000-4000-8000-0000000000c1'), null,
  'own row is set');

select * from finish();
rollback;
