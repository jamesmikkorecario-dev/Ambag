# Hosted backend (Supabase)

The live app at https://ambag-ph.vercel.app/app uses the hosted Supabase project below. Local development still uses `npx supabase start`.

| What | Value |
|---|---|
| Project | `ambag`, ref `pjwfoirqgabisexlgfey`, region `ap-southeast-1` (Singapore), free plan |
| API URL | `https://pjwfoirqgabisexlgfey.supabase.co` |
| Created | 2026-12-04 |
| Registry role | `disposable-test` in `~/.omp/agent/workflow/supabase-projects.json` (migrations allowed after approval) |

Secrets live only in the git-ignored `supabase/hosted/` folder: `db.env` (database password), `functions.env` (VAPID pair, subject, `APP_URL`), `public.env` (the three public values copied to Vercel). Never commit them.

## Configured

- **Database:** all migrations in `supabase/migrations/` applied with `supabase db push`. No seed: the local demo users must not exist in production. RLS is on for all 15 public tables, the `receipts` and `qr` buckets are private, and the `send-reminders` cron job exists.
- **Auth:** email + password sign-in and sign-up, with email confirmation off (`mailer_autoconfirm`) and a minimum password length of 8. Email-link sign-in is hidden in the app unless `NEXT_PUBLIC_EMAIL_LINK_SIGN_IN=1` (set locally, not on Vercel). Site URL `https://ambag-ph.vercel.app`. Redirects allowed: `https://ambag-ph.vercel.app/**`, `https://ambag-omega.vercel.app/**` (both aliases of this Vercel project; localhost removed 2026-12-05 — use local Supabase for development).
- **Edge function:** `send-reminders` deployed with `verify_jwt` off (it checks the service role key itself). Secrets: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `APP_URL`. This is a separate VAPID pair from local development.
- **Google sign-in:** Google Cloud project `ambag-516716`, OAuth client "Ambag web" (published, basic scopes only: no verification needed). Redirect URI `https://pjwfoirqgabisexlgfey.supabase.co/auth/v1/callback`. The client secret lives only in Supabase; to rotate it, add a secret in Google Cloud and PATCH `external_google_secret`. The button shows when `NEXT_PUBLIC_GOOGLE_SIGN_IN=1`.
- **Scheduled reminders:** Vault secrets `project_url` and `service_role_key` are set (the latter is the project’s `sb_secret_` key: hosted edge functions receive that key as `SUPABASE_SERVICE_ROLE_KEY`, so the legacy JWT is rejected with 401). The cron job runs every 15 minutes; a manual run returned `200 {"sent":0}` on 2026-12-05.
- **Vercel (Production):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_GOOGLE_SIGN_IN=1`.

## Not done yet

1. **Email (SMTP).** The built-in Supabase mailer only delivers to members of the Supabase organisation, about 2 emails an hour. Password sign-in works without it. Once SMTP works, set `NEXT_PUBLIC_EMAIL_LINK_SIGN_IN=1` in Vercel to bring back email links, and add a forgot-password flow. To set it up: put `SMTP_USER` and `SMTP_PASS` (a Gmail app password from a dedicated account) in `supabase/hosted/smtp.env`, then configure the auth SMTP settings through the Management API.

## Common commands

```sh
# New migration to production (dry run first):
npx supabase db push --db-url "postgresql://postgres.pjwfoirqgabisexlgfey:<DB_PASSWORD>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres" --dry-run
# Redeploy the reminder function:
npx supabase functions deploy send-reminders --remote=pjwfoirqgabisexlgfey --no-verify-jwt
```

Changing a `NEXT_PUBLIC_*` value in Vercel needs a redeploy without the build cache (`vercel deploy --prod --force -b VERCEL_FORCE_NO_BUILD_CACHE=1`). The values are inlined at build time, and a cached build kept the old ones once.
