-- QA fixes, part 1: data integrity of expenses and settlements.
-- Deferred constraint triggers (check_expense) fire per statement here: a backfill would otherwise leave pending
-- trigger events, and ALTER TABLE refuses to run on a table that has them.
set constraints all immediate;
--   SEC-01 members of an expense must belong to its group (composite FKs, unbypassable by RLS)
--   SEC-02 self-confirmed settlements are labelled     SEC-03 one pending settlement per pair
--   SEC-11 server-owned audit fields, items vs shares, receipt path   SEC-12 payment bounded by what is owed
--   UX-03  save_expense rejects a stale edit

-- ───────────────────────── SEC-01: composite FKs ─────────────────────────
-- check_expense ran as the caller, so its cross-group test only saw rows the caller could read.
-- group_id is copied from the expense by trigger; the FK is checked with the table owner's rights.
alter table public.expense_payers add column group_id uuid;
alter table public.expense_shares add column group_id uuid;
alter table public.expense_item_members add column group_id uuid;

-- Repair: an expense that references seats of another group cannot be balanced once those rows go,
-- so the whole forged expense is deleted (its payers/shares/items cascade).
do $$
declare bad uuid[]; n int;
begin
  select array_agg(e.id) into bad from public.expenses e where
    exists (select 1 from public.expense_payers x join public.group_members m on m.id = x.member_id
            where x.expense_id = e.id and m.group_id <> e.group_id)
    or exists (select 1 from public.expense_shares x join public.group_members m on m.id = x.member_id
               where x.expense_id = e.id and m.group_id <> e.group_id)
    or exists (select 1 from public.expense_items i
               join public.expense_item_members x on x.item_id = i.id
               join public.group_members m on m.id = x.member_id
               where i.expense_id = e.id and m.group_id <> e.group_id);
  n := coalesce(cardinality(bad), 0);
  delete from public.expenses where id = any (bad);
  raise notice 'SEC-01 repair: deleted % expense(s) that referenced members of another group', n;
end $$;

update public.expense_payers p set group_id = e.group_id from public.expenses e where e.id = p.expense_id;
update public.expense_shares s set group_id = e.group_id from public.expenses e where e.id = s.expense_id;
update public.expense_item_members x set group_id = e.group_id
  from public.expense_items i join public.expenses e on e.id = i.expense_id where i.id = x.item_id;

create function public.set_expense_child_group() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'expense_item_members' then
    new.group_id := (select e.group_id from public.expense_items i join public.expenses e on e.id = i.expense_id
                     where i.id = new.item_id);
  else
    new.group_id := (select e.group_id from public.expenses e where e.id = new.expense_id);
  end if;
  return new;
end $$;
revoke execute on function public.set_expense_child_group() from public, anon, authenticated;

create trigger set_group before insert or update on public.expense_payers
  for each row execute function public.set_expense_child_group();
create trigger set_group before insert or update on public.expense_shares
  for each row execute function public.set_expense_child_group();
create trigger set_group before insert or update on public.expense_item_members
  for each row execute function public.set_expense_child_group();

alter table public.expense_payers alter column group_id set not null;
alter table public.expense_shares alter column group_id set not null;
alter table public.expense_item_members alter column group_id set not null;

alter table public.expense_payers drop constraint expense_payers_member_id_fkey;
alter table public.expense_shares drop constraint expense_shares_member_id_fkey;
alter table public.expense_item_members drop constraint expense_item_members_member_id_fkey;
alter table public.expense_payers
  add foreign key (group_id, member_id) references public.group_members (group_id, id);
alter table public.expense_shares
  add foreign key (group_id, member_id) references public.group_members (group_id, id);
alter table public.expense_item_members
  add foreign key (group_id, member_id) references public.group_members (group_id, id);

-- ───────────────────────── SEC-11: check_expense, items vs shares ─────────────────────────
-- The cross-group test moved to the FKs. New: in item mode the items must explain the shares
-- (only people on an item owe anything, every item has someone, items never exceed the total).
-- shortcut: no exact re-allocation (rounding, service, tax live in the app), upgrade if clients other than the app write items.
create or replace function public.check_expense() returns trigger
language plpgsql set search_path = '' as $$
declare
  j jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  eid uuid;
  e record;
begin
  if tg_table_name = 'expense_item_members' then
    select i.expense_id into eid from public.expense_items i where i.id = (j ->> 'item_id')::uuid;
  else
    eid := coalesce(j ->> 'expense_id', j ->> 'id')::uuid;
  end if;
  select id, total, split_mode into e from public.expenses where id = eid;
  if not found then return null; end if; -- expense was deleted

  if (select coalesce(sum(amount), 0) from public.expense_payers where expense_id = e.id) <> e.total then
    raise exception 'payers must sum to the expense total' using errcode = '23514';
  end if;
  if (select coalesce(sum(amount), 0) from public.expense_shares where expense_id = e.id) <> e.total then
    raise exception 'shares must sum to the expense total' using errcode = '23514';
  end if;
  if e.split_mode = 'item' and exists (select 1 from public.expense_items where expense_id = e.id) and (
    (select coalesce(sum(amount), 0) from public.expense_items where expense_id = e.id) > e.total
    or exists (select 1 from public.expense_items i where i.expense_id = e.id
               and not exists (select 1 from public.expense_item_members x where x.item_id = i.id))
    or exists (select 1 from public.expense_shares s where s.expense_id = e.id and s.amount > 0
               and not exists (select 1 from public.expense_items i
                               join public.expense_item_members x on x.item_id = i.id
                               where i.expense_id = e.id and x.member_id = s.member_id))
  ) then
    raise exception 'items must match the shares' using errcode = '23514';
  end if;
  return null;
end $$;

create constraint trigger check_expense after insert or update or delete on public.expense_items
  deferrable initially deferred for each row execute function public.check_expense();

-- Audit fields are server-owned: created_at is stamped on insert (users only; seeds and admins keep theirs)
-- and never changes; a receipt lives under the expense's own group folder.
create or replace function public.guard_expense_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.group_id <> old.group_id or new.created_by <> old.created_by or new.created_at <> old.created_at then
    raise exception 'expense group, creator and creation time are immutable' using errcode = '42501';
  end if;
  return new;
end $$;

create function public.stamp_created_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null then new.created_at := now(); end if;
  return new;
end $$;
revoke execute on function public.stamp_created_at() from public, anon, authenticated;
create trigger stamp_created before insert on public.expenses
  for each row execute function public.stamp_created_at();

-- NOT VALID: the app has only ever written <group>/receipts/..., but a bad old row must not block this migration.
alter table public.expenses add constraint expenses_receipt_path_group
  check (receipt_path is null or receipt_path like group_id::text || '/%') not valid;

-- ───────────────────────── SEC-03: one pending payment per pair ─────────────────────────
-- Repair: keep the oldest pending row of a pair, reject the rest.
update public.settlements s set status = 'rejected'
where s.status = 'pending' and exists (
  select 1 from public.settlements o
  where o.status = 'pending' and o.from_member = s.from_member and o.to_member = s.to_member
    and (o.created_at, o.id) < (s.created_at, s.id));
create unique index settlements_one_pending on public.settlements (from_member, to_member) where status = 'pending';
create index settlements_pending_group on public.settlements (group_id) where status = 'pending';

-- ───────────────────────── SEC-02 / SEC-11 / SEC-12: settlement audit ─────────────────────────
alter table public.settlements add column self_confirmed boolean not null default false;

-- A payment is "self-confirmed" when the person who confirms it is the payer, or recorded it and confirms
-- it as manager for a guest receiver. Forgiveness is not a payment. The flag is never client-written.
create function public.settlement_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then return new; end if; -- service role / seeds
  if tg_op = 'INSERT' then new.created_at := now(); end if;
  if new.status = 'confirmed' and new.method <> 'forgiven' and (tg_op = 'INSERT' or old.status <> 'confirmed') then
    new.self_confirmed :=
      exists (select 1 from public.group_members where id = new.from_member and user_id = uid)
      or (new.created_by = uid and exists (select 1 from public.group_members where id = new.to_member and user_id is null));
  elsif tg_op = 'UPDATE' then
    new.self_confirmed := old.self_confirmed;
  else
    new.self_confirmed := false;
  end if;
  return new;
end $$;
revoke execute on function public.settlement_audit() from public, anon, authenticated;
create trigger settlement_audit before insert or update on public.settlements
  for each row execute function public.settlement_audit();

-- A pending payment may not exceed what the payer currently owes the receiver (net balances of both).
-- AFTER insert so the row-level policy has already said yes: outsiders learn nothing about balances.
create function public.settlement_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cap bigint;
begin
  if (select auth.uid()) is null or new.status <> 'pending' then return null; end if;
  select least(-f.balance, t.balance) into cap
  from public.member_balances f, public.member_balances t
  where f.member_id = new.from_member and t.member_id = new.to_member;
  if new.amount > coalesce(cap, 0) then
    raise exception 'payment is more than is owed' using errcode = '23514';
  end if;
  return null;
end $$;
revoke execute on function public.settlement_cap() from public, anon, authenticated;
create trigger settlement_cap after insert on public.settlements
  for each row execute function public.settlement_cap();

create or replace function public.guard_settlement_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'pending' then
    raise exception 'settlement is already %', old.status using errcode = '42501';
  end if;
  if (new.group_id, new.from_member, new.to_member, new.amount, new.method, new.proof_path, new.created_by, new.created_at)
     is distinct from
     (old.group_id, old.from_member, old.to_member, old.amount, old.method, old.proof_path, old.created_by, old.created_at) then
    raise exception 'settlement amount and parties are immutable' using errcode = '42501';
  end if;
  return new;
end $$;

-- ───────────────────────── UX-03: save_expense rejects stale edits ─────────────────────────
-- Optional key `expected_updated_at` (the updated_at the editor loaded). Compared to the millisecond, so a
-- JS-rounded timestamp still matches. Absent = last write wins (offline outbox, new expenses).
-- expenses.updated_at bumps on every save through the set_updated_at trigger.
create or replace function public.save_expense(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  eid uuid := coalesce((p ->> 'id')::uuid, gen_random_uuid());
  expected timestamptz := (p ->> 'expected_updated_at')::timestamptz;
  current_at timestamptz;
  it jsonb;
  iid uuid;
begin
  if expected is not null then
    select updated_at into current_at from public.expenses where id = eid for update;
    if found and date_trunc('milliseconds', current_at) <> date_trunc('milliseconds', expected) then
      raise exception 'stale' using errcode = '40001';
    end if;
  end if;

  insert into public.expenses (id, group_id, title, total, spent_on, split_mode, category, receipt_path)
  values (eid, (p ->> 'group_id')::uuid, p ->> 'title', (p ->> 'total')::bigint,
          coalesce((p ->> 'spent_on')::date, current_date),
          (p ->> 'split_mode')::public.split_mode, p ->> 'category', p ->> 'receipt_path')
  on conflict (id) do update set
    title = excluded.title, total = excluded.total, spent_on = excluded.spent_on,
    split_mode = excluded.split_mode, category = excluded.category,
    receipt_path = excluded.receipt_path;

  delete from public.expense_payers where expense_id = eid;
  delete from public.expense_shares where expense_id = eid;
  delete from public.expense_items where expense_id = eid;

  insert into public.expense_payers (expense_id, member_id, amount)
  select eid, (x ->> 'member_id')::uuid, (x ->> 'amount')::bigint
  from jsonb_array_elements(p -> 'payers') x;
  insert into public.expense_shares (expense_id, member_id, amount)
  select eid, (x ->> 'member_id')::uuid, (x ->> 'amount')::bigint
  from jsonb_array_elements(p -> 'shares') x;

  for it in select * from jsonb_array_elements(coalesce(p -> 'items', '[]'::jsonb)) loop
    iid := coalesce((it ->> 'id')::uuid, gen_random_uuid());
    insert into public.expense_items (id, expense_id, label, amount, qty)
    values (iid, eid, it ->> 'label', (it ->> 'amount')::bigint, coalesce((it ->> 'qty')::int, 1));
    insert into public.expense_item_members (item_id, member_id)
    select iid, m::uuid from jsonb_array_elements_text(coalesce(it -> 'member_ids', '[]'::jsonb)) m;
  end loop;
  return eid;
end $$;

-- ───────────────────────── SEC-11: QR Ph payload shape ─────────────────────────
-- EMVCo MPM: starts with the 000201 payload header, printable ASCII, ends with the CRC field (6304 + 4 hex).
-- The Server Action verifies the CRC itself; this keeps direct writes from storing arbitrary text.
alter table public.profiles drop constraint profiles_qr_payload_shape;
-- No control characters (merchant names may hold ñ and other non-ASCII); not valid: old rows were checked by the app.
alter table public.profiles add constraint profiles_qr_payload_shape
  check (char_length(qr_payload) <= 512 and qr_payload ~ '^000201[^[:cntrl:]]+6304[0-9A-Fa-f]{4}$') not valid;
