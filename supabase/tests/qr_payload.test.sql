begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a9', 'qr@t.test');

select lives_ok($$update public.profiles set qr_payload = '0002010102116304ABCD' where user_id = '00000000-0000-4000-8000-0000000000a9'$$,
  'an EMVCo-shaped payload is stored');
select throws_ok($$update public.profiles set qr_payload = 'https://example.com' where user_id = '00000000-0000-4000-8000-0000000000a9'$$,
  '23514', null, 'a URL is rejected');
select throws_ok($$update public.profiles set qr_payload = '000201' || repeat('x', 500) || '6304ABCD' where user_id = '00000000-0000-4000-8000-0000000000a9'$$,
  '23514', null, 'a payload over 512 characters is rejected');
select lives_ok($$update public.profiles set qr_payload = null where user_id = '00000000-0000-4000-8000-0000000000a9'$$,
  'the payload can be cleared');
select hasnt_column('public', 'profiles', 'qr_path', 'the old image path column is gone');

select * from finish();
rollback;
