-- Input limits enforced by the database, matching the app's own validation. The app checks these too,
-- but anyone signed in can call the API directly, so the table is the real boundary.
-- Money is centavos: 1_000_000_000 = ₱10,000,000, the parser's maximum (src/lib/money/format.ts).

-- Long sign-up names (Google full name, email local part) are cut to fit instead of failing sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Friend'), 60));
  return new;
end $$;

alter table public.profiles
  add constraint profiles_display_name_len check (char_length(display_name) <= 60),
  add constraint profiles_gcash_shape check (gcash_number ~ '^09[0-9]{9}$'),
  add constraint profiles_maya_shape check (maya_number ~ '^09[0-9]{9}$'),
  add constraint profiles_qr_path_len check (char_length(qr_path) <= 300);

alter table public.groups add constraint groups_name_len check (char_length(name) <= 60);
alter table public.group_members add constraint group_members_display_name_len check (char_length(display_name) <= 60);

alter table public.expenses
  add constraint expenses_title_len check (char_length(title) <= 200),
  add constraint expenses_total_max check (total <= 1000000000),
  add constraint expenses_category_len check (char_length(category) <= 60),
  add constraint expenses_receipt_path_len check (char_length(receipt_path) <= 300);
alter table public.expense_payers add constraint expense_payers_amount_max check (amount <= 1000000000);
alter table public.expense_shares add constraint expense_shares_amount_max check (amount <= 1000000000);
alter table public.expense_items
  add constraint expense_items_label_len check (char_length(label) <= 200),
  add constraint expense_items_amount_max check (abs(amount) <= 1000000000),
  add constraint expense_items_qty_max check (qty <= 999);

alter table public.settlements
  add constraint settlements_amount_max check (amount <= 1000000000),
  add constraint settlements_proof_path_len check (char_length(proof_path) <= 300);

alter table public.groups add constraint groups_approval_threshold_max check (approval_threshold <= 1000000000);
alter table public.budgets
  add constraint budgets_category_len check (char_length(category) <= 60),
  add constraint budgets_amount_max check (amount <= 1000000000);
alter table public.dues
  add constraint dues_title_len check (char_length(title) <= 80),
  add constraint dues_amount_max check (amount <= 1000000000);
