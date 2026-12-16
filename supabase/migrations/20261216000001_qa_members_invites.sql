-- QA fixes, part 2: members and invites.
set constraints all immediate; -- see part 1: no pending trigger events before ALTER TABLE
--   SEC-05 removed users cannot rejoin; owners can reset invite links
--   SEC-09 only guest seats are renamable by an owner   SEC-10 safe, unique display names
--   UX-11  join page preview                            UX-12  left members keep their seat and rejoin it

-- ───────────────────────── SEC-10: display names ─────────────────────────
-- Strip bidi override/isolate controls (U+202A-U+202E, U+2066-U+2069) from what exists, then forbid them.
update public.profiles
  set display_name = coalesce(nullif(btrim(regexp_replace(display_name, '[\u202A-\u202E\u2066-\u2069]', '', 'g')), ''), 'Friend')
  where display_name ~ '[\u202A-\u202E\u2066-\u2069]';
update public.group_members
  set display_name = coalesce(nullif(btrim(regexp_replace(display_name, '[\u202A-\u202E\u2066-\u2069]', '', 'g')), ''), 'Member')
  where display_name ~ '[\u202A-\u202E\u2066-\u2069]';
alter table public.profiles add constraint profiles_display_name_bidi check (display_name !~ '[\u202A-\u202E\u2066-\u2069]');
alter table public.group_members add constraint group_members_display_name_bidi check (display_name !~ '[\u202A-\u202E\u2066-\u2069]');

-- Sign-up names come from Google: strip instead of failing the sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, left(coalesce(
    nullif(btrim(regexp_replace(new.raw_user_meta_data ->> 'full_name', '[\u202A-\u202E\u2066-\u2069]', '', 'g')), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Friend'), 60));
  return new;
end $$;

-- ───────────────────────── members: left seats ─────────────────────────
-- A member who leaves with history keeps the seat as a guest-like seat (left_at set, left_user_id remembers who),
-- and accept_invite hands that seat back to the same user instead of creating a twin.
alter table public.group_members
  add column left_at timestamptz,
  add column left_user_id uuid references auth.users (id) on delete set null;

-- Active seat names are unique per group (case and outer spaces ignored); a client may only rename guest seats.
-- Owners write as role `authenticated`; sync_member_names (profile rename) and the RPCs are SECURITY DEFINER,
-- so there current_user is their owner. Hence this trigger is deliberately not SECURITY DEFINER itself.
create function public.guard_member_name() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.user_id is not null and new.display_name is distinct from old.display_name
     and current_user = 'authenticated' then
    raise exception 'only guest seats can be renamed' using errcode = '42501';
  end if;
  if new.left_at is null and exists (
      select 1 from public.group_members m
      where m.group_id = new.group_id and m.id <> new.id and m.left_at is null
        and lower(btrim(m.display_name)) = lower(btrim(new.display_name))) then
    raise exception 'duplicate_name' using errcode = '23505';
  end if;
  return new;
end $$;
revoke execute on function public.guard_member_name() from public, anon, authenticated;
create trigger guard_name before insert or update of display_name on public.group_members
  for each row execute function public.guard_member_name();

-- A profile rename must not fail because some group already has that name: the seat there gets "Name (2)".
create or replace function public.sync_member_names() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record; nm text; n int;
begin
  for r in select id, group_id from public.group_members
           where user_id = new.user_id and display_name is distinct from new.display_name loop
    nm := new.display_name;
    n := 1;
    while exists (select 1 from public.group_members m
                  where m.group_id = r.group_id and m.id <> r.id and m.left_at is null
                    and lower(btrim(m.display_name)) = lower(btrim(nm))) loop
      n := n + 1;
      nm := left(new.display_name, 54) || ' (' || n || ')';
    end loop;
    update public.group_members set display_name = nm where id = r.id and display_name is distinct from nm;
  end loop;
  return new;
end $$;

-- ───────────────────────── SEC-05: removed users ─────────────────────────
-- Only SECURITY DEFINER code reads or writes it: RLS on, no policy, no grants.
create table public.group_removed_users (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  removed_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.group_removed_users enable row level security;
revoke all on table public.group_removed_users from anon, authenticated;

create or replace function public.leave_group(p_group uuid) returns void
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
    -- keep past expenses intact: the seat stays, marked as left, and can be re-claimed by the same user
    update public.group_members set user_id = null, role = 'member', left_at = now(), left_user_id = m.user_id
      where id = m.id;
  else
    delete from public.group_members where id = m.id;
  end if;
end $$;

-- Removal by an owner/treasurer is final: the user goes on the group's blocklist (leaving does not).
create or replace function public.remove_member(p_member uuid) returns void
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
  if m.user_id is not null then
    insert into public.group_removed_users (group_id, user_id) values (m.group_id, m.user_id) on conflict do nothing;
  end if;
end $$;

create or replace function public.accept_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  inv public.invites;
  nm text;
  base text;
  n int := 1;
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
  if exists (select 1 from public.group_removed_users where group_id = inv.group_id and user_id = uid) then
    raise exception 'removed_from_group' using errcode = '42501';
  end if;

  if inv.member_id is not null then
    update public.group_members set user_id = uid, left_at = null, left_user_id = null
      where id = inv.member_id and user_id is null;
    if not found then
      raise exception 'invalid or expired invite';
    end if;
    delete from public.invites where member_id = inv.member_id;
  else
    -- coming back after leaving: take the same seat (and its history) again
    update public.group_members set user_id = uid, left_at = null, left_user_id = null
      where id = (select id from public.group_members
                  where group_id = inv.group_id and left_user_id = uid and user_id is null
                  order by left_at desc limit 1);
    if not found then
      select p.display_name into nm from public.profiles p where p.user_id = uid;
      base := left(nm, 54);
      -- active seat names are unique: two people with the same name become "Ana" and "Ana (2)"
      while exists (select 1 from public.group_members where group_id = inv.group_id and left_at is null
                    and lower(btrim(display_name)) = lower(btrim(nm))) loop
        n := n + 1;
        nm := base || ' (' || n || ')';
      end loop;
      insert into public.group_members (group_id, user_id, display_name) values (inv.group_id, uid, nm);
    end if;
  end if;
  return inv.group_id;
end $$;

-- Revokes every invite link of the group at once.
create function public.reset_invite_link(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(p_group, array['owner', 'treasurer']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.invites where group_id = p_group;
end $$;

-- What the join page shows before anyone commits: group, inviter, and whether the caller is already in
-- or was removed. Needs the (secret) token; an unknown or expired token returns no row.
create function public.invite_preview(p_token text)
returns table (group_id uuid, group_name text, inviter_name text, already_member boolean, removed boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name,
    coalesce(
      (select m.display_name from public.group_members m where m.group_id = i.group_id and m.user_id = i.created_by),
      (select p.display_name from public.profiles p where p.user_id = i.created_by)),
    exists (select 1 from public.group_members m where m.group_id = i.group_id and m.user_id = (select auth.uid())),
    exists (select 1 from public.group_removed_users r where r.group_id = i.group_id and r.user_id = (select auth.uid()))
  from public.invites i join public.groups g on g.id = i.group_id
  where i.token = p_token and i.expires_at > now();
$$;

revoke execute on function public.reset_invite_link(uuid), public.invite_preview(text) from public, anon;
grant execute on function public.reset_invite_link(uuid), public.invite_preview(text) to authenticated;
