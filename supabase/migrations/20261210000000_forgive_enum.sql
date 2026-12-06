-- Forgive an utang, part 1: the new enum value. It cannot be used in the transaction that adds it,
-- so everything that uses it lives in the next migration.
alter type public.settlement_method add value 'forgiven';
