# Ambag developer guide

Ambag is a live group expense splitter for Filipino barkadas and PUP student orgs. This repository holds the landing page (`/`) and the app (`/app`), on one Next.js app with Supabase as the backend. The live site is https://ambag-ph.vercel.app. The hosted backend is described in [HOSTED.md](HOSTED.md).

Ambag shows the receiver's QR Ph code and number for settle-up. It never moves money, and GCash and Maya appear as plain text only.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 (`@tailwindcss/turbopack`)
- Supabase: Postgres with row-level security, Auth, Storage, one Edge Function (`send-reminders`), and pg_cron
- `@supabase/ssr` and `@supabase/supabase-js`
- `motion` (import from `motion/react`) for animation, Lenis for smooth scroll on the landing page
- tesseract.js for receipt OCR in the browser, jsqr for QR decoding, qrcode for drawing QR codes
- zod for validation, next-themes for light and dark mode, lucide-react for icons
- Vitest for unit tests, pgTAP for database tests, Playwright and @axe-core/playwright for end-to-end and accessibility tests
- Deployed on Vercel (region `sin1`, see `vercel.json`)

## Project structure

```
src/
  app/
    (marketing)/            Landing page (/), /privacy, /terms
    (auth)/sign-in/         Sign-in and sign-up
    (app)/app/              The signed-in app
      groups/               Group list, new group, group home
        [id]/               Expenses, members, org tools, report, settle, export.csv
      join/[token]/         Invite links
      utang/                Owed to you and you owe, across groups
      offline/              Offline status
      profile/              Name, payment details, push reminders
    auth/confirm/route.ts   Auth callback
    manifest.ts, sitemap.ts, robots.ts, not-found.tsx, opengraph-image.tsx, apple-icon.tsx
    layout.tsx, globals.css
  components/
    app/                    App UI: expense form and split, scan, settle, utang, org tools, install card
    sections/, phone/       Landing page sections and the CSS 3D phone
    brand/                  Logo, Baryada mascot
    ui/                     Shared primitives
  lib/
    money/                  Split, balance and transfer algorithms, formatting (integer centavos)
    receipt/, receipt-ocr/  Receipt text parsing and the Tesseract wrapper
    qrph.ts, qr-decode.ts, qr-image.ts   QR Ph payload checks, decoding, drawing
    image-clean.ts, image-verify.ts      Image cleaning and type checks before upload
    offline/                IndexedDB outbox and sync
    reminder.ts, phone.ts, input-filter.ts
    supabase/               Browser and server clients, generated types.ts
    app-content*.ts         App copy; content.ts is landing copy
supabase/
  config.jsonc              Local stack config (project_id, ports)
  migrations/               Schema, RLS, RPCs, storage, cron (applied in date order)
  seed.sql                  Local demo users (not applied to production)
  tests/                    pgTAP tests (*.test.sql)
  functions/send-reminders/ Edge Function that sends web push reminders
e2e/                        Playwright specs
docs/                       Project docs
```

## Local setup

1. Install Docker Desktop (or another Docker engine) and start it.
2. Install dependencies, then start the local Supabase stack. The first run pulls the images and takes a while:

   ```bash
   npm install
   npx supabase start
   ```

3. Copy the API URL and keys that `npx supabase status` prints into `.env.local`. Use these variable names (values come from your local stack, never commit them):

   | Variable | Purpose |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Local API URL, usually `http://127.0.0.1:54321` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (anon) key from `supabase status` |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public half of a VAPID key pair, for push reminders |
   | `NEXT_PUBLIC_EMAIL_LINK_SIGN_IN` | Optional, set to `1` to show email-link sign-in |
   | `NEXT_PUBLIC_GOOGLE_SIGN_IN` | Optional, set to `1` to show the Google button (needs a Google provider configured locally) |

   Without `NEXT_PUBLIC_SUPABASE_URL` and the publishable key, the app shows "App not configured" and the landing page still works.

4. Reset the database so migrations and the seed run:

   ```bash
   npx supabase db reset
   ```

5. Start the dev server:

   ```bash
   npm run dev          # http://localhost:3000, app at /app
   ```

Local seed users (local only; `supabase/seed.sql` does not run in production):

- `ana@example.test`, password `password123`
- `ben@example.test`, password `password123`

Push reminders need the local cron setup. The reminder migration (`20261205000000_r2_reminders.sql`) explains it: store `project_url` and `service_role_key` as Vault secrets, and give the Edge Function its `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and `APP_URL` values through `supabase/functions/.env` when serving it locally. The job does nothing until those secrets exist. Without them, everything else still works.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serves the last production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` and `tsc --noEmit` |
| `npm test` | Unit tests with Vitest (`vitest run`) |
| `npm run test:db` | Database tests with pgTAP (`supabase test db`) |
| `npm run test:e2e` | Builds, serves production on port 3400 (override with `PORT`), runs Playwright |
| `npm run check` | Lint, typecheck and unit tests |
| `npm run db:types` | Regenerates `src/lib/supabase/types.ts` from the local database |

## Testing

- **Unit (Vitest):** `npm test`. Specs sit next to the code, for example `src/lib/money`, `src/lib/receipt/parse.test.ts`, `src/lib/qrph.test.ts`, `src/lib/offline/outbox.test.ts`.
- **Database (pgTAP):** `npx supabase start`, then `npm run test:db`. Files in `supabase/tests/` cover RLS, members, forgiveness, delete-group, input limits, org tools, reminders and QR payloads.
- **End-to-end (Playwright):** `npm run test:e2e`. It runs a production build and two projects: `desktop` (Desktop Chrome, 1440×900) and `mobile` (Pixel 7). Set `PLAYWRIGHT_BASE_URL` to test a deployed site; the local server is then not started.
  - Landing specs (`landing`, `story`, `interactions`, `responsive`) need no backend. `responsive` writes screenshots to `test-results/screens/`.
  - App specs (`app-*.spec.ts`) skip unless `SUPABASE_E2E=1` and local Supabase is running. Bash: `SUPABASE_E2E=1 npm run test:e2e`. PowerShell: `$env:SUPABASE_E2E="1"; npm run test:e2e`.
  - Playwright traces go to `test-results/e2e/`.
  - The browser projects are Chromium-based (Desktop Chrome and Pixel 7 emulation). Firefox and WebKit are not in `playwright.config.ts`, so Safari and Firefox are not tested. Some spec helpers mention WebKit and Firefox behavior from real devices; the suite does not run those browsers.
- **Single spec:** `npx playwright test e2e/story.spec.ts`.

## Database and security model

- Every public table has row-level security enabled. Members see their own groups only (`is_member`, `has_role`, `can_act_for` helpers).
- Writes that span several rows go through SECURITY DEFINER RPCs with fixed `search_path`, so the client never writes those tables directly. Examples: `save_expense`, `accept_invite`, `forgive_debt`, `delete_group` (owners only, and only when nothing is owed and no payment is waiting), `create_invite`, `leave_group`, `remove_member`, `review_expense`.
- Column-level grants and guard triggers block changes the app should not allow, such as re-parenting a member or changing a settled settlement. The group always keeps at least one owner.
- Input limits are enforced in the database (`20261208000000_input_limits.sql`), matching the app's validation. Money is `bigint` centavos, PHP only.
- QR Ph payloads are checked in the app against the EMVCo structure and CRC. The database stores only the validated payload text and bounds its length.
- Receipt and proof images are cleaned and type-checked before upload (`image-clean.ts`, `image-verify.ts`). The `receipts` and `qr` storage buckets are private. The app reads files through short-lived signed URLs.
- Sign-in (password, email link, Google) goes through Supabase Auth. The browser uses only the publishable key. The service role key is used only by the Edge Function and the cron job, never in the browser.

## Deployment

Production runs on Vercel (region `sin1`) with the hosted Supabase project in Singapore (`ap-southeast-1`). Setup, the production environment variable names, migrations, the Edge Function and cron job, and common commands are in [HOSTED.md](HOSTED.md). Secrets stay in the git-ignored `supabase/hosted/` folder and in Vercel and Supabase settings, never in the repository.

## Known limitations

- **No email delivery yet.** There is no SMTP setup, so there is no password reset flow and no emails are sent. Password sign-up and sign-in work without email confirmation. Email-link sign-in stays hidden in production until SMTP is configured.
- **Forgive has no undo.** A forgiven utang is recorded as a confirmed settlement and cannot be reverted from the app.
- **Push on iPhone** works only after the app is added to the Home Screen.
- **Receipt scan** downloads its OCR engine and language data on first use, so the first scan needs a connection.
- **Offline** lets you add and edit expenses without a connection; they sync when you are back online.
- **No native app.** Ambag is a PWA in the browser.
- **Browsers:** tests cover Chromium only (see Testing).
- **Payments:** Ambag does not send or receive money. The receiver confirms each payment.
