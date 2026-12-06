-- QR Ph: keep the validated payload text (the app draws the QR itself) instead of an uploaded image.
-- The Server Action checks the full EMVCo structure and CRC; the database only bounds what a direct write can store.
-- No QR images exist in hosted data, so the old path column goes. The empty `qr` bucket stays for now.
alter table public.profiles
  drop column qr_path,
  add column qr_payload text,
  add constraint profiles_qr_payload_shape check (char_length(qr_payload) <= 512 and qr_payload like '000201%');
