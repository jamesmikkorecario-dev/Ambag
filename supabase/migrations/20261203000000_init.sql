-- Ambag schema v1: tables, RLS, helpers, balances view, invites, storage.
-- Money is integer centavos (bigint), PHP only.

-- ───────────────────────── enums ─────────────────────────
create type public.group_kind as enum ('barkada', 'org');
create type public.member_role as enum ('owner', 'treasurer', 'officer', 'member');
create type public.split_mode as enum ('equal', 'item', 'share', 'exact');
create type public.settlement_method as enum ('gcash', 'maya', 'cash');
create type public.settlement_status as enum ('pending', 'confirmed', 'rejected');

-- ───────────────────────── tables ─────────────────────────
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0),
  gcash_number text,
  maya_number text,
  qr_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  kind public.group_kind not null default 'barkada',
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null, -- null = guest
  display_name text not null check (length(trim(display_name)) > 0),
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  unique (group_id, user_id),
  unique (group_id, id) -- target for composite FKs that keep rows inside one group
);
create index on public.group_members (user_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  member_id uuid, -- guest to claim, null = join as a new member
  expires_at timestamptz not null default now() + interval '7 days',
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  foreign key (group_id, member_id) references public.group_members (group_id, id) on delete cascade
);
create index on public.invites (group_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  total bigint not null check (total > 0),
  spent_on date not null default current_date,
  split_mode public.split_mode not null default 'equal',
  category text,
  receipt_path text,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.expenses (group_id, spent_on desc);

create table public.expense_payers (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  member_id uuid not null references public.group_members (id),
  amount bigint not null check (amount > 0),
  primary key (expense_id, member_id)
);
create index on public.expense_payers (member_id);

create table public.expense_items (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses (id) on delete cascade,
  label text not null,
  amount bigint not null,
  qty int not null default 1 check (qty > 0)
);
create index on public.expense_items (expense_id);

create table public.expense_item_members (
  item_id uuid not null references public.expense_items (id) on delete cascade,
  member_id uuid not null references public.group_members (id),
  primary key (item_id, member_id)
);

create table public.expense_shares (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  member_id uuid not null references public.group_members (id),
  amount bigint not null check (amount >= 0),
  primary key (expense_id, member_id)
);
create index on public.expense_shares (member_id);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  from_member uuid not null,
  to_member uuid not null,
  amount bigint not null check (amount > 0),
  method public.settlement_method not null,
  status public.settlement_status not null default 'pending',
  proof_path text,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_member <> to_member),
  foreign key (group_id, from_member) references public.group_members (group_id, id),
  foreign key (group_id, to_member) references public.group_members (group_id, id)
);
create index on public.settlements (group_id);

-- ───────────────────────── triggers ─────────────────────────
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.groups
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.settlements
  for each row execute function public.set_updated_at();

-- profile per auth user
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Friend'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- creator becomes owner
create function public.handle_new_group() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.group_members (group_id, user_id, display_name, role)
  select new.id, new.created_by, p.display_name, 'owner'
  from public.profiles p where p.user_id = new.created_by;
  return new;
end $$;
create trigger on_group_created after insert on public.groups
  for each row execute function public.handle_new_group();

-- expense ownership/group are fixed after insert
create function public.guard_expense_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.group_id <> old.group_id or new.created_by <> old.created_by then
    raise exception 'expense group and creator are immutable' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_update before update on public.expenses
  for each row execute function public.guard_expense_update();

-- a settlement only moves pending -> confirmed/rejected; money fields never change
create function public.guard_settlement_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'pending' then
    raise exception 'settlement is already %', old.status using errcode = '42501';
  end if;
  if (new.group_id, new.from_member, new.to_member, new.amount, new.method)
     is distinct from (old.group_id, old.from_member, old.to_member, old.amount, old.method) then
    raise exception 'settlement amount and parties are immutable' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_update before update on public.settlements
  for each row execute function public.guard_settlement_update();

-- payers and shares each sum to total, and everyone belongs to the expense's group.
-- Deferred: children may be written in any order inside one transaction.
create function public.check_expense() returns trigger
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
  select id, total, group_id into e from public.expenses where id = eid;
  if not found then return null; end if; -- expense was deleted

  if (select coalesce(sum(amount), 0) from public.expense_payers where expense_id = e.id) <> e.total then
    raise exception 'payers must sum to the expense total' using errcode = '23514';
  end if;
  if (select coalesce(sum(amount), 0) from public.expense_shares where expense_id = e.id) <> e.total then
    raise exception 'shares must sum to the expense total' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.expense_payers x join public.group_members m on m.id = x.member_id
      where x.expense_id = e.id and m.group_id <> e.group_id
    union all
    select 1 from public.expense_shares x join public.group_members m on m.id = x.member_id
      where x.expense_id = e.id and m.group_id <> e.group_id
    union all
    select 1 from public.expense_items i
      join public.expense_item_members x on x.item_id = i.id
      join public.group_members m on m.id = x.member_id
      where i.expense_id = e.id and m.group_id <> e.group_id
  ) then
    raise exception 'expense members must belong to the expense group' using errcode = '23514';
  end if;
  return null;
end $$;

create constraint trigger check_expense after insert or update on public.expenses
  deferrable initially deferred for each row execute function public.check_expense();
create constraint trigger check_expense after insert or update or delete on public.expense_payers
  deferrable initially deferred for each row execute function public.check_expense();
create constraint trigger check_expense after insert or update or delete on public.expense_shares
  deferrable initially deferred for each row execute function public.check_expense();
create constraint trigger check_expense after insert or update or delete on public.expense_item_members
  deferrable initially deferred for each row execute function public.check_expense();

-- ───────────────────────── helpers (used by RLS) ─────────────────────────
create function public.is_member(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group and user_id = (select auth.uid()));
$$;

create function public.has_role(p_group uuid, p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group and user_id = (select auth.uid()) and role::text = any (p_roles));
$$;

-- caller is this member, or owner/treasurer acting for a guest
create function public.can_act_for(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members m
    where m.id = p_member
      and (m.user_id = (select auth.uid())
           or (m.user_id is null and public.has_role(m.group_id, array['owner', 'treasurer']))));
$$;

create function public.shares_group_with(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members a
    join public.group_members b on b.group_id = a.group_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user);
$$;

create function public.can_edit_expense(p_expense uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.expenses e
    where e.id = p_expense
      and (e.created_by = (select auth.uid()) or public.has_role(e.group_id, array['owner', 'treasurer']))
      and public.is_member(e.group_id));
$$;

-- ───────────────────────── balances ─────────────────────────
-- balance > 0: the group owes this member; < 0: this member owes the group.
create view public.member_balances with (security_invoker = true) as
select
  m.group_id,
  m.id as member_id,
  (
    coalesce((select sum(p.amount) from public.expense_payers p
              join public.expenses e on e.id = p.expense_id
              where p.member_id = m.id and e.deleted_at is null), 0)
    - coalesce((select sum(s.amount) from public.expense_shares s
                join public.expenses e on e.id = s.expense_id
                where s.member_id = m.id and e.deleted_at is null), 0)
    + coalesce((select sum(t.amount) from public.settlements t
                where t.from_member = m.id and t.status = 'confirmed'), 0)
    - coalesce((select sum(t.amount) from public.settlements t
                where t.to_member = m.id and t.status = 'confirmed'), 0)
  )::bigint as balance
from public.group_members m;

-- ───────────────────────── RPCs ─────────────────────────
-- Invoker: the invites RLS policy (owner/treasurer/officer) is the authorization.
create function public.create_invite(p_group uuid, p_member uuid default null) returns text
language sql set search_path = '' as $$
  insert into public.invites (group_id, member_id) values (p_group, p_member) returning token;
$$;

create function public.accept_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  inv public.invites;
  guest public.group_members;
begin
  if uid is null then
    raise exception 'sign in to accept an invite' using errcode = '42501';
  end if;
  select * into inv from public.invites where token = p_token and expires_at > now();
  if not found then
    raise exception 'invalid or expired invite';
  end if;

  if exists (select 1 from public.group_members where group_id = inv.group_id and user_id = uid) then
    return inv.group_id; -- already in: idempotent
  end if;

  if inv.member_id is not null then
    update public.group_members set user_id = uid
      where id = inv.member_id and user_id is null returning * into guest;
    if not found then
      raise exception 'invalid or expired invite';
    end if;
    delete from public.invites where member_id = inv.member_id;
  else
    insert into public.group_members (group_id, user_id, display_name)
    select inv.group_id, uid, p.display_name from public.profiles p where p.user_id = uid;
  end if;
  return inv.group_id;
end $$;

-- Create/replace an expense with its payers, shares and items atomically
-- (supabase-js cannot span a transaction, and the sum checks are deferred to commit).
-- Invoker: all writes go through RLS. Payload:
-- {id?, group_id, title, total, spent_on?, split_mode, category?, receipt_path?,
--  payers:[{member_id, amount}], shares:[{member_id, amount}],
--  items?:[{id?, label, amount, qty?, member_ids:[uuid]}]}
create function public.save_expense(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  eid uuid := coalesce((p ->> 'id')::uuid, gen_random_uuid());
  it jsonb;
  iid uuid;
begin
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

-- Only RPCs and RLS helpers are callable; trigger functions are not.
revoke execute on function
  public.handle_new_user(), public.handle_new_group(), public.set_updated_at(),
  public.guard_expense_update(), public.guard_settlement_update(), public.check_expense()
  from public, anon, authenticated;
revoke execute on function
  public.is_member(uuid), public.has_role(uuid, text[]), public.can_act_for(uuid),
  public.shares_group_with(uuid), public.can_edit_expense(uuid),
  public.create_invite(uuid, uuid), public.accept_invite(text), public.save_expense(jsonb)
  from public, anon;
grant execute on function
  public.is_member(uuid), public.has_role(uuid, text[]), public.can_act_for(uuid),
  public.shares_group_with(uuid), public.can_edit_expense(uuid),
  public.create_invite(uuid, uuid), public.accept_invite(text), public.save_expense(jsonb)
  to authenticated;

-- ───────────────────────── RLS ─────────────────────────
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.invites enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_payers enable row level security;
alter table public.expense_items enable row level security;
alter table public.expense_item_members enable row level security;
alter table public.expense_shares enable row level security;
alter table public.settlements enable row level security;

-- profiles: self + co-members read, self update (rows come from the auth trigger)
create policy profiles_select on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_group_with(user_id));
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- groups. created_by is allowed to read so insert ... returning works before the owner trigger row is visible.
create policy groups_select on public.groups for select to authenticated
  using (public.is_member(id) or created_by = (select auth.uid()));
create policy groups_insert on public.groups for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy groups_update on public.groups for update to authenticated
  using (public.has_role(id, array['owner'])) with check (public.has_role(id, array['owner']));
create policy groups_delete on public.groups for delete to authenticated
  using (public.has_role(id, array['owner']));

-- group_members: guests are added directly; real users join through accept_invite
create policy members_select on public.group_members for select to authenticated
  using (public.is_member(group_id));
create policy members_insert on public.group_members for insert to authenticated
  with check (user_id is null and role = 'member'
              and public.has_role(group_id, array['owner', 'treasurer']));
create policy members_update on public.group_members for update to authenticated
  using (public.has_role(group_id, array['owner'])) with check (public.has_role(group_id, array['owner']));
create policy members_delete on public.group_members for delete to authenticated
  using (public.has_role(group_id, array['owner']));

-- invites
create policy invites_select on public.invites for select to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer', 'officer']));
create policy invites_insert on public.invites for insert to authenticated
  with check (created_by = (select auth.uid())
              and public.has_role(group_id, array['owner', 'treasurer', 'officer']));
create policy invites_delete on public.invites for delete to authenticated
  using (public.has_role(group_id, array['owner', 'treasurer', 'officer']));

-- expenses: no delete policy, deletion is soft (deleted_at)
create policy expenses_select on public.expenses for select to authenticated
  using (public.is_member(group_id));
create policy expenses_insert on public.expenses for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_member(group_id));
create policy expenses_update on public.expenses for update to authenticated
  using (created_by = (select auth.uid()) or public.has_role(group_id, array['owner', 'treasurer']))
  with check (public.is_member(group_id));

-- expense children: visible when the parent expense is (its RLS), writable by whoever can edit it
create policy payers_select on public.expense_payers for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id));
create policy payers_write on public.expense_payers for all to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));

create policy shares_select on public.expense_shares for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id));
create policy shares_write on public.expense_shares for all to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));

create policy items_select on public.expense_items for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id));
create policy items_write on public.expense_items for all to authenticated
  using (public.can_edit_expense(expense_id)) with check (public.can_edit_expense(expense_id));

create policy item_members_select on public.expense_item_members for select to authenticated
  using (exists (select 1 from public.expense_items i where i.id = item_id));
create policy item_members_write on public.expense_item_members for all to authenticated
  using (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)))
  with check (public.can_edit_expense((select i.expense_id from public.expense_items i where i.id = item_id)));

-- settlements: payer (or treasurer/owner for a guest) creates and may cancel while pending;
-- receiver (or treasurer/owner for a guest) confirms or rejects.
create policy settlements_select on public.settlements for select to authenticated
  using (public.is_member(group_id));
create policy settlements_insert on public.settlements for insert to authenticated
  with check (status = 'pending' and created_by = (select auth.uid())
              and public.can_act_for(from_member));
create policy settlements_update on public.settlements for update to authenticated
  using (status = 'pending' and public.can_act_for(to_member))
  with check (status in ('confirmed', 'rejected') and public.can_act_for(to_member));
create policy settlements_delete on public.settlements for delete to authenticated
  using (status = 'pending' and public.can_act_for(from_member));

-- ───────────────────────── storage ─────────────────────────
insert into storage.buckets (id, name, public) values
  ('receipts', 'receipts', false),
  ('qr', 'qr', false)
on conflict (id) do nothing;

-- receipts/<group_id>/...: group members read and write
create policy receipts_members on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())))
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] in
         (select m.group_id::text from public.group_members m where m.user_id = (select auth.uid())));

-- qr/<user_id>/...: owner writes; co-members read (group_members RLS limits the subquery to them)
create policy qr_owner_write on storage.objects for all to authenticated
  using (bucket_id = 'qr' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'qr' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy qr_comember_read on storage.objects for select to authenticated
  using (bucket_id = 'qr' and (storage.foldername(name))[1] in
         (select m.user_id::text from public.group_members m));

-- ───────────────────────── realtime ─────────────────────────
alter publication supabase_realtime add table public.expenses, public.settlements;
