begin;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a7', 'nm@t.test');
insert into public.groups (id, name, created_by) values
  ('00000000-0000-4000-8000-0000000000b7', 'G', '00000000-0000-4000-8000-0000000000a7');
insert into public.group_members (group_id, display_name) values
  ('00000000-0000-4000-8000-0000000000b7', 'Guest Kat');

update public.profiles set display_name = 'New Name' where user_id = '00000000-0000-4000-8000-0000000000a7';

select is((select display_name from public.group_members
  where group_id = '00000000-0000-4000-8000-0000000000b7' and user_id = '00000000-0000-4000-8000-0000000000a7'),
  'New Name', 'a profile rename updates the member name in the group');
select is((select display_name from public.group_members
  where group_id = '00000000-0000-4000-8000-0000000000b7' and user_id is null),
  'Guest Kat', 'guests keep their own name');
select is((select count(*)::int from public.group_members where user_id = '00000000-0000-4000-8000-0000000000a7'),
  1, 'still one membership row');

select * from finish();
rollback;
