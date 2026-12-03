-- R4: org tools (budgets, dues, expense approvals). Only `kind = 'org'` groups.
-- Money is integer centavos.

create type public.approval_status as enum ('not_needed', 'pending', 'approved', 'rejected');

alter table public.groups
  add column approval_threshold bigint check (approval_threshold > 0); -- null = approvals off

alter table public.expenses
  add column approval_status public.approval_status not null default 'not_needed',
  add column approved_by uuid references auth.users (id),
  add column approved_at timestamptz;
create index on public.expenses (group_id) where approval_status = 'pending';

-- ───────────────────────── tables ─────────────────────────
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  category text not null check (length(trim(category)) > 0),
  amount bigint not null check (amount > 0), -- the limit
  unique (group_id, category)
);

create table public.dues (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  amount bigint not null check (amount > 0),
  due_on date,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  unique (group_id, id) -- target for the composite FK below
);
create index on public.dues (group_id);

-- group_id is filled from the dues row by trigger; the composite FKs keep dues and member in one group.
create table public.dues_payments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  dues_id uuid not null,
  member_id uuid not null,
  paid_on date not null default current_date,
  recorded_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  unique (dues_id, member_id),
  foreign key (group_id, dues_id) references public.dues (group_id, id) on delete cascade,
  foreign key (group_id, member_id) references public.group_members (group_id, id)
);
create index on public.dues_payments (member_id);

-- ───────────────────────── triggers ─────────────────────────
-- budgets and dues exist only in org groups
create function public.require_org_group() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.groups where id = new.group_id and kind = 'org') then
    raise exception 'org_only' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger org_only before insert or update of group_id on public.budgets
  for each row execute function public.require_org_group();
create trigger org_only before insert or update of group_id on public.dues
  for each row execute function public.require_org_group();

create function public.set_dues_payment_group() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.group_id := (select d.group_id from public.dues d where d.id = new.dues_id);
  return new;
end $$;
create trigger set_group before insert on public.dues_payments
  for each row execute function public.set_dues_payment_group();

-- Approval routing is decided here, never by the client (also covers direct table writes).
-- Org group + threshold set + total >= threshold + writer not owner/treasurer/officer => pending.
-- Any other edit resets to not_needed/pending (an approved expense edited by a plain member
-- goes back to pending). A soft delete/restore keeps the status. review_expense bypasses via a
-- transaction-local flag; auth.uid() is null for postgres/service_role, which write as-is (seed).
create function public.route_expense_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare need boolean;
begin
  if (select auth.uid()) is null or current_setting('ambag.review', true) = 'on' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.deleted_at is distinct from old.deleted_at then
    new.approval_status := old.approval_status;
    new.approved_by := old.approved_by;
    new.approved_at := old.approved_at;
    return new;
  end if;
  select g.kind = 'org' and g.approval_threshold is not null and new.total >= g.approval_threshold
         and not public.has_role(g.id, array['owner', 'treasurer', 'officer'])
    into need from public.groups g where g.id = new.group_id;
  new.approval_status := case when coalesce(need, false)
    then 'pending'::public.approval_status else 'not_needed'::public.approval_status end;
  new.approved_by := null;
  new.approved_at := null;
  return new;
end $$;
create trigger route_approval before insert or update on public.expenses
  for each row execute function public.route_expense_approval();

-- ───────────────────────── balances & usage ─────────────────────────
-- Same as init, but only approved / not-needed expenses count.
create or replace view public.member_balances with (security_invoker = true) as
select
  m.group_id,
  m.id as member_id,
  (
    coalesce((select sum(p.amount) from public.expense_payers p
              join public.expenses e on e.id = p.expense_id
              where p.member_id = m.id and e.deleted_at is null
                and e.approval_status in ('not_needed', 'approved')), 0)
    - coalesce((select sum(s.amount) from public.expense_shares s
                join public.expenses e on e.id = s.expense_id
                where s.member_id = m.id and e.deleted_at is null
                  and e.approval_status in ('not_needed', 'approved')), 0)
    + coalesce((select sum(t.amount) from public.settlements t
                where t.from_member = m.id and t.status = 'confirmed'), 0)
    - coalesce((select sum(t.amount) from public.settlements t
                where t.to_member = m.id and t.status = 'confirmed'), 0)
  )::bigint as balance
from public.group_members m;

-- One row per budgeted category plus every spent category without a budget (budget null);
-- category null = uncategorized spending.
create view public.budget_usage with (security_invoker = true) as
select
  coalesce(b.group_id, s.group_id) as group_id,
  coalesce(b.category, s.category) as category,
  b.amount as budget,
  coalesce(s.spent, 0)::bigint as spent
from public.budgets b
full join (
  select e.group_id, e.category, sum(e.total) as spent
  from public.expenses e
  join public.groups g on g.id = e.group_id and g.kind = 'org'
  where e.deleted_at is null and e.approval_status in ('not_needed', 'approved')
  group by e.group_id, e.category
) s on s.group_id = b.group_id and s.category is not distinct from b.category;

-- a dues payment is history: the member seat must survive leaving the group
create or replace function public.member_has_history(p_member uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.expense_payers where member_id = p_member)
      or exists (select 1 from public.expense_shares where member_id = p_member)
      or exists (select 1 from public.expense_item_members where member_id = p_member)
      or exists (select 1 from public.settlements where from_member = p_member or to_member = p_member)
      or exists (select 1 from public.dues_payments where member_id = p_member);
$$;

-- ───────────────────────── RPCs ─────────────────────────
-- Errors: forbidden 42501; not_found, own_expense, not_pending, not_org, invalid_amount P0001.
create function public.review_expense(p_expense uuid, p_approve boolean) returns public.approval_status
language plpgsql security definer set search_path = '' as $$
declare
  e public.expenses;
  uid uuid := auth.uid();
  res public.approval_status := case when p_approve then 'approved' else 'rejected' end;
begin
  select * into e from public.expenses where id = p_expense and deleted_at is null;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  if uid is null or not public.has_role(e.group_id, array['owner', 'treasurer', 'officer']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if e.created_by = uid then raise exception 'own_expense' using errcode = 'P0001'; end if;
  if e.approval_status <> 'pending' then raise exception 'not_pending' using errcode = 'P0001'; end if;

  perform set_config('ambag.review', 'on', true);
  update public.expenses
    set approval_status = res, approved_by = uid, approved_at = now()
    where id = p_expense;
  perform set_config('ambag.review', 'off', true);
  return res;
end $$;

-- groups_update stays owner-only; this is the column-safe door for owner + treasurer.
create function public.set_approval_threshold(p_group uuid, p_amount bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(p_group, array['owner', 'treasurer']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.groups where id = p_group and kind = 'org') then
    raise exception 'not_org' using errcode = 'P0001';
  end if;
  if p_amount is not null and p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  update public.groups set approval_threshold = p_amount where id = p_group;
end $$;

revoke execute on function
  public.require_org_group(), public.set_dues_payment_group(), public.route_expense_approval()
  from public, anon, authenticated;
revoke execute on function
  public.review_expense(uuid, boolean), public.set_approval_threshold(uuid, bigint)
  from public, anon;
grant execute on function
  public.review_expense(uuid, boolean), public.set_approval_threshold(uuid, bigint)
  to authenticated;

-- ───────────────────────── RLS ─────────────────────────
alter table public.budgets enable row level security;
alter table public.dues enable row level security;
alter table public.dues_payments enable row level security;

create policy budgets_select on public.budgets for select to authenticated
  using (public.is_member(group_id));
create policy budgets_write on public.budgets for all to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']))
  with check (public.has_role(group_id, array['owner', 'treasurer']));

create policy dues_select on public.dues for select to authenticated
  using (public.is_member(group_id));
create policy dues_insert on public.dues for insert to authenticated
  with check (created_by = (select auth.uid()) and public.has_role(group_id, array['owner', 'treasurer']));
create policy dues_update on public.dues for update to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']))
  with check (public.has_role(group_id, array['owner', 'treasurer']));
create policy dues_delete on public.dues for delete to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']));

-- no update: a payment is recorded or removed
create policy dues_payments_select on public.dues_payments for select to authenticated
  using (public.is_member(group_id));
create policy dues_payments_insert on public.dues_payments for insert to authenticated
  with check (recorded_by = (select auth.uid()) and public.has_role(group_id, array['owner', 'treasurer']));
create policy dues_payments_delete on public.dues_payments for delete to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer']));
