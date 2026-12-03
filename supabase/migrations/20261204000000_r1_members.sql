-- A group always keeps at least one owner. Cascades from deleting the group are allowed.
create function public.guard_last_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.groups where id = old.group_id)
     and not exists (select 1 from public.group_members
                     where group_id = old.group_id and role = 'owner' and id <> old.id) then
    raise exception 'last_owner' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger group_members_last_owner before update of role or delete on public.group_members
  for each row execute function public.guard_last_owner();

create function public.member_has_history(p_member uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.expense_payers where member_id = p_member)
      or exists (select 1 from public.expense_shares where member_id = p_member)
      or exists (select 1 from public.expense_item_members where member_id = p_member)
      or exists (select 1 from public.settlements where from_member = p_member or to_member = p_member);
$$;

create function public.leave_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.group_members;
begin
  select * into m from public.group_members where group_id = p_group and user_id = (select auth.uid());
  if not found then raise exception 'not_a_member' using errcode = '42501'; end if;
  if (select balance from public.member_balances where member_id = m.id) <> 0 then
    raise exception 'balance_not_settled' using errcode = 'P0001';
  end if;
  if m.role = 'owner' and not exists (select 1 from public.group_members
      where group_id = p_group and role = 'owner' and id <> m.id) then
    raise exception 'last_owner' using errcode = 'P0001';
  end if;
  if public.member_has_history(m.id) then
    -- keep past expenses intact: the seat stays as a guest
    update public.group_members set user_id = null, role = 'member' where id = m.id;
  else
    delete from public.group_members where id = m.id;
  end if;
end $$;

create function public.remove_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.group_members;
begin
  select * into m from public.group_members where id = p_member;
  if not found or not public.has_role(m.group_id, case when m.role = 'owner' then array['owner'] else array['owner', 'treasurer'] end) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if (select balance from public.member_balances where member_id = m.id) <> 0 then
    raise exception 'balance_not_settled' using errcode = 'P0001';
  end if;
  if public.member_has_history(m.id) then
    raise exception 'member_has_history' using errcode = 'P0001';
  end if;
  delete from public.group_members where id = m.id;
end $$;

revoke execute on function public.guard_last_owner(), public.member_has_history(uuid) from public, anon, authenticated;
revoke execute on function public.leave_group(uuid), public.remove_member(uuid) from public, anon;
grant execute on function public.leave_group(uuid), public.remove_member(uuid) to authenticated;
