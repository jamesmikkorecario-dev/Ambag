-- Deleting a group: owners only, and only once nothing is owed and no payment is waiting.
-- Everything else cascades from groups.
-- p_check_only runs the checks without deleting: the app removes the group's receipt and proof files
-- (Storage RLS needs the group to still exist) after the checks pass and before the delete.
create function public.delete_group(p_group uuid, p_check_only boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(p_group, array['owner']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_group::text, 0));
  if exists (select 1 from public.member_balances where group_id = p_group and balance <> 0) then
    raise exception 'balance_not_settled' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.settlements where group_id = p_group and status = 'pending') then
    raise exception 'payment_pending' using errcode = 'P0001';
  end if;
  if not p_check_only then
    -- member FKs without cascade (payers, shares, settlements, dues payments) are checked per cascade step, so those rows go first
    delete from public.expenses where group_id = p_group;
    delete from public.settlements where group_id = p_group;
    delete from public.dues_payments where group_id = p_group;
    delete from public.groups where id = p_group;
  end if;
end $$;

revoke execute on function public.delete_group(uuid, boolean) from public, anon;
grant execute on function public.delete_group(uuid, boolean) to authenticated;

-- The RPC is the only way to delete a group.
drop policy groups_delete on public.groups;
