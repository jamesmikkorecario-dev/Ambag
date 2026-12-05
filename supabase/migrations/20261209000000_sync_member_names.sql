-- A member's name in each group is a copy of their profile name (taken on create/join). Keep the copies in step
-- when the profile name changes, so friends see the new name everywhere. Guests (user_id null) keep their own name.
create function public.sync_member_names() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.group_members set display_name = new.display_name
  where user_id = new.user_id and display_name is distinct from new.display_name;
  return new;
end $$;
revoke execute on function public.sync_member_names() from public, anon, authenticated;

create trigger on_profile_name_change after update of display_name on public.profiles
  for each row when (old.display_name is distinct from new.display_name)
  execute function public.sync_member_names();

-- Names that already drifted before this trigger existed.
update public.group_members m set display_name = p.display_name
from public.profiles p
where m.user_id = p.user_id and m.display_name is distinct from p.display_name;
