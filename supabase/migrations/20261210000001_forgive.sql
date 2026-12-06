-- Forgive an utang: the creditor writes off what a debtor owes them. A forgiven settlement is a normal
-- confirmed settlement (method 'forgiven', from = debtor, to = creditor), so every balance calculation
-- (member_balances, reminders, exports) already counts it like a payment. It is created only by forgive_debt().

-- No one can claim a forgiveness through the pending-payment path.
drop policy settlements_insert on public.settlements;
create policy settlements_insert on public.settlements for insert to authenticated
  with check (status = 'pending' and method <> 'forgiven' and created_by = (select auth.uid())
              and public.can_act_for(from_member));

-- Forgives what p_debtor owes p_creditor in the group: exactly the amount the settle plan shows for that pair
-- (planTransfers in src/lib/money: the greedy fewest-transfers walk over member_balances, largest first, ties by id),
-- or p_amount when that is given and not larger. The creditor, or an owner/treasurer for a guest creditor, calls it.
create function public.forgive_debt(p_group uuid, p_debtor uuid, p_creditor uuid, p_amount bigint default null)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  ids uuid[];
  bal bigint[];
  ci int;
  di int;
  x bigint;
  owed bigint := 0;
begin
  if not public.can_act_for(p_creditor) or p_debtor = p_creditor
     or (select count(*) from public.group_members where group_id = p_group and id in (p_debtor, p_creditor)) <> 2
     or exists (select 1 from public.group_members where id = p_debtor and user_id = (select auth.uid())) then
    raise exception 'you can only forgive what someone owes you' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_group::text, 0));
  if exists (select 1 from public.settlements where group_id = p_group and status = 'pending'
             and from_member = p_debtor and to_member = p_creditor) then
    raise exception 'a payment between them is waiting to be confirmed' using errcode = '55000';
  end if;

  select array_agg(member_id), array_agg(balance) into ids, bal
  from public.member_balances where group_id = p_group and balance <> 0;
  loop
    ci := null;
    di := null;
    for i in 1..coalesce(cardinality(ids), 0) loop
      if bal[i] > 0 and (ci is null or bal[i] > bal[ci] or (bal[i] = bal[ci] and ids[i] < ids[ci])) then ci := i; end if;
      if bal[i] < 0 and (di is null or bal[i] < bal[di] or (bal[i] = bal[di] and ids[i] < ids[di])) then di := i; end if;
    end loop;
    exit when ci is null or di is null;
    x := least(bal[ci], -bal[di]);
    if ids[ci] = p_creditor and ids[di] = p_debtor then
      owed := x;
      exit;
    end if;
    bal[ci] := bal[ci] - x;
    bal[di] := bal[di] + x;
  end loop;

  if owed <= 0 then
    raise exception 'nothing owed' using errcode = '22023';
  end if;
  if p_amount is not null and (p_amount <= 0 or p_amount > owed) then
    raise exception 'amount must be between 1 and what is owed' using errcode = '22023';
  end if;
  x := coalesce(p_amount, owed);
  insert into public.settlements (group_id, from_member, to_member, amount, method, status, created_by)
  values (p_group, p_debtor, p_creditor, x, 'forgiven', 'confirmed', (select auth.uid()));
  return x;
end $$;
revoke execute on function public.forgive_debt(uuid, uuid, uuid, bigint) from public, anon;
grant execute on function public.forgive_debt(uuid, uuid, uuid, bigint) to authenticated;
