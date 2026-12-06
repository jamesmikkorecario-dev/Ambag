-- The Groups page "Get set up" checklist: when the user hides it. Profiles already allow self-update (profiles_update), no column grants apply.
alter table public.profiles add column setup_dismissed_at timestamptz;
