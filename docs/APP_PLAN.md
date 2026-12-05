# Ambag app — build plan

Status: plan, not started. Written 2026-12-03. Target: all v1 features usable by year end (2026-12-31).

Ambag becomes a real, working web app for me and my friends: a portfolio project, not an app-store launch. Everything the landing page promises works end to end: groups, expenses, settle-up, utang, receipt scan, offline, org tools.

## 1. Decisions

| Decision | Choice | Why |
|---|---|---|
| Platform | Installable PWA (Next.js) | One codebase, shared by link, reuses the landing page's design system. |
| Backend | Supabase: Postgres, Auth, Storage, Realtime, Edge Functions | Row-level security instead of a hand-written API, and the free tier is enough. |
| Repo | This repo, one Next.js app with route groups | `(marketing)` keeps the landing page at `/`, `(app)` serves the app at `/app`. They share `src/components/ui`, tokens and content helpers, with no workspace tooling. Split into a pnpm monorepo only if a second deployable appears. |
| Deploy | Same Vercel project (`ambag-ph.vercel.app/app`) | One domain, one deploy. |
| Auth | Supabase email magic link + Google sign-in | Free. Phone OTP needs a paid SMS provider, so it is skipped. |
| Money | Integer centavos (`bigint`), PHP only | No float rounding. `formatPeso` / `formatPesoCents` already exist. |
| Builders | Me + the AI team | Main agent plans and integrates. Workers build one slice each in isolated branches. |

Hard limits, stated up front and in the UI:
- **No real payments.** GCash and Maya have no public person-to-person API. Settle-up shows the receiver's QR Ph code and number, copies the amount, and tries to open the wallet app. Then the payer marks it paid and the receiver confirms it. Ambag never holds or moves money, and it never claims a payment went through.
- **No real GCash/Maya branding.** The landing page rule applies: no official logos.
- **Mockup data stays fictional.** The landing page's testimonials and stats are not app data.

## 2. Architecture

```
src/app/
  (marketing)/            landing page (current page.tsx + layout with Lenis/SmoothScroll)
  (app)/app/              signed-in app: layout with bottom tabs, no Lenis
    groups/[id]/          group home: balances, expenses, members
    groups/[id]/expense/  add / edit expense (+ scan)
    groups/[id]/settle/   fewest-transfers plan, mark paid / confirm
    utang/                cross-group "owed to you / you owe"
    org/[id]/             budgets, dues, export (org groups only)
  (auth)/                 sign-in, invite accept
src/lib/
  money/                  split + balance + transfer algorithms (pure, unit-tested)
  receipt/                OCR text -> line items parser (pure, unit-tested)
  supabase/               typed clients (server, browser), generated DB types
  offline/                IndexedDB outbox + sync
supabase/
  migrations/             schema, RLS, views, functions (SQL, versioned)
  tests/                  RLS and balance tests (pgTAP)
  functions/              edge functions: reminders, push
```

- **Server-first.** Lists and balances render as Server Components from Supabase. Mutations go through Server Actions (Zod-validated), except the offline path below.
- **Realtime.** Each group subscribes to its own `expenses` and `settlements` changes, so a friend's new expense shows up live.
- **Generated types.** `supabase gen types` into `src/lib/supabase/types.ts`. Never hand-write row types.

## 3. Data model (Postgres)

All tables have `id uuid` (client-generated, so offline inserts are idempotent), `created_at` and `updated_at`.

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `user_id`, `display_name`, `gcash_number?`, `maya_number?`, `qr_path?` | QR Ph image in Storage, readable by co-members only. |
| `groups` | `name`, `kind` (`barkada` / `org`), `created_by` | |
| `group_members` | `group_id`, `user_id?`, `display_name`, `role` (`owner` / `treasurer` / `officer` / `member`) | `user_id` is null for guests (friends without an account). A guest becomes real when someone claims them through an invite. |
| `invites` | `group_id`, `token`, `expires_at`, `member_id?` | A link or QR code. It can target a specific guest member, to claim them. |
| `expenses` | `group_id`, `title`, `total`, `spent_on`, `split_mode` (`equal` / `item` / `share` / `exact`), `receipt_path?`, `category?`, `deleted_at?` | Soft delete, so balances stay auditable. |
| `expense_payers` | `expense_id`, `member_id`, `amount` | Multiple payers. Must sum to `total`. |
| `expense_items` | `expense_id`, `label`, `amount`, `qty` | For split by item, from a scan or typed in. |
| `expense_item_members` | `item_id`, `member_id` | Who shares each item. |
| `expense_shares` | `expense_id`, `member_id`, `amount` | **The single source of truth for who owes what.** Always written, whatever the split mode. Must sum to `total`. |
| `settlements` | `group_id`, `from_member`, `to_member`, `amount`, `method` (`gcash` / `maya` / `cash`), `status` (`pending` / `confirmed` / `rejected`), `proof_path?` | Only `confirmed` settlements count toward balances. |
| `reminders` | `group_id`, `debtor_member`, `creditor_member`, `every_days`, `next_at`, `paused` | |
| `push_subscriptions` | `user_id`, `endpoint`, `keys` | Web Push. |
| `budgets` | `group_id`, `category`, `limit` | Org only. |
| `dues` | `group_id`, `title`, `amount`, `due_on` | Org only. |
| `dues_payments` | `dues_id`, `member_id`, `settlement_id?`, `paid_on` | |
| `approvals` | `expense_id`, `approver_member`, `status` | Org expenses above a group threshold need an officer's approval. |

Constraints are enforced in SQL, not only in the UI: payer and share sums equal `total` (deferred constraint trigger), amounts are positive, and a settlement can't go from a member to themselves.

**Balances** come from the view `member_balances`: paid − owed + confirmed settlements sent − confirmed settlements received, per member, per group. One query serves the group home and the utang screen.

## 4. Security (RLS)

- **Every table has RLS on**, with no exceptions and no service-role key in the browser.
- **Membership:** `is_member(group_id)` and `has_role(group_id, roles[])` are `security definer` SQL functions. Policies:
  - members can read their group's rows;
  - members can insert expenses;
  - only the creator or a treasurer/owner can edit or delete an expense;
  - only the receiver can confirm a settlement;
  - only an owner can change roles.
- **Invites:** accepted through an RPC that validates the token and expiry. Tokens are random, single group, and expiring.
- **Storage:** receipts and QR codes live in private buckets. Read access goes through RLS on the storage path (`group_id/...`). Signed URLs are short-lived.
- **Input validation:** Zod at every Server Action, and SQL constraints as the last line.
- **Tests:** pgTAP tests that a non-member can't read, a member can't confirm someone else's settlement, and a member can't edit another member's expense.

## 5. Core algorithms (`src/lib/money`, pure TypeScript + Vitest)

- **Splits:**
  - `equal`: share = total ÷ n. Leftover centavos go to members by the largest remainder, then member order, so results are deterministic and sum exactly.
  - `share`: weights, using the same remainder rule.
  - `item`: each item split among its members, then tax and service charge pro rata.
  - `exact`: entered amounts, validated to sum to the total.
- **Fewest transfers:** greedy matching of the largest creditor with the largest debtor, which gives at most n − 1 transfers. Finding the true minimum is NP-hard. Greedy is the standard approach, and the copy says "fewer transfers", which the landing page already uses.
- **Property tests (`fast-check`):** shares always sum to the total; balances always sum to 0; applying the transfer plan zeroes every balance.

## 6. Feature notes

- **Settle-up:**
  - The plan comes from `member_balances` plus the transfer algorithm.
  - Each transfer shows the receiver's QR Ph code and number, a "copy amount" button, and an "Open GCash/Maya" link. The link is a best-effort app URL that falls back to the instruction "open your wallet and scan".
  - "I paid" creates a `pending` settlement, with an optional proof screenshot. The receiver taps Confirm.
- **Utang tracker:** one cross-group list with "Owed to you" and "You owe" tabs (the landing page's Tabs component).
- **Reminders:**
  - a "Send reminder" button builds the friendly message and opens the share sheet (Messenger/Viber/SMS through the Web Share API, falling back to copy);
  - optional scheduled push through `pg_cron`, an edge function and Web Push (VAPID, free).
  - iOS push only works when the PWA is installed (iOS 16.4+), so it's stated in-app.
- **Receipt scan:**
  - Tesseract.js runs in a Web Worker on the phone. It is free with no API key; the first load downloads about 4 MB of language data, which is then cached.
  - `src/lib/receipt` parses lines into items: amount patterns, `×n` quantities, service charge and VAT lines, and a total check.
  - The user reviews and fixes the items before saving (the landing page's "Fix any line in one tap").
  - A cloud vision API is a possible later upgrade, only if accuracy is poor. It needs a billing account, so it needs your approval first.
- **Offline (installable PWA):**
  - Serwist caches the app shell and the last-viewed groups.
  - New or edited expenses go to an IndexedDB outbox with client UUIDs and sync on reconnect. The sync is idempotent upserts with last-write-wins on `updated_at`.
  - Offline actions are limited to adding and editing expenses and viewing cached groups. Settle, invite and confirm need a connection, and the UI says so.
- **Org tools:**
  - **Budgets:** per-category budgets with spent vs limit.
  - **Dues:** create a due and track who has paid; a paid due links to a settlement.
  - **Roles:** owner, treasurer, officer and member, enforced by RLS.
  - **Approvals:** expense approvals above a threshold.
  - **Treasurer export:** CSV generated in the browser, and PDF through a print stylesheet (browser "Save as PDF"), so no PDF library.

## 7. Releases (4 weeks)

Each release is deployed and usable by friends. Each one ends with lint, typecheck, unit tests, RLS tests and e2e.

| Release | Dates | Ships |
|---|---|---|
| R0 Foundation | Dec 3–6 | Route groups, Supabase project + local dev, schema v1 + RLS + pgTAP, auth (magic link + Google), app shell (bottom tabs, theme), CI-style `npm run check`. Spike: confirm Serwist builds under Turbopack, otherwise use a hand-written `public/sw.js`. |
| R1 Groups + expenses | Dec 7–13 | Create/join a group (link + QR), guests, add/edit/delete an expense (all 4 split modes, multiple payers), balances, realtime. |
| R2 Settle + utang | Dec 14–19 | Fewest-transfers plan, QR Ph upload, mark paid / confirm, utang tracker, share-sheet reminders, scheduled push. |
| R3 Scan + offline | Dec 20–25 | Tesseract scan + parser + review screen, PWA install, offline outbox + sync. |
| R4 Orgs + polish | Dec 26–31 | Budgets, dues, roles, approvals, CSV/PDF export, a11y and responsive pass, e2e for every main flow, docs. |

**Risk: four weeks for every feature, over the holidays, is tight.** If a release slips, cut in this order, and note each cut in `docs/APP_PLAN.md`:
1. scheduled push reminders (share-sheet reminders stay);
2. approvals;
3. offline editing of existing expenses (offline add stays);
4. PDF export (CSV stays).

## 8. Quality gates

- **Unit (Vitest):** `src/lib/money`, `src/lib/receipt`, offline sync reducer.
- **Database (pgTAP via `supabase test db`):** RLS, balance view, constraints.
- **E2E (Playwright, existing setup):** sign in (test magic-link via the local Supabase inbucket), create group, add expense, settle, confirm. Axe in light and dark. The landing page specs stay as they are.
- **Bar:** no horizontal scroll at 320px; 44px targets; same as the landing page.
- **Environments:** local Supabase for development and tests, and a separate free hosted project for the deployed app. **Creating the hosted project needs your go-ahead.** It's free tier, but it's a new cloud resource.

## 9. Not in v1

- Real payment processing or bank APIs.
- App-store builds.
- Multi-currency.
- Phone-number sign-in.
- AI receipt parsing.
- Multi-language UI (the copy stays English with Filipino terms, as on the landing page).

## 10. Landing page update (after the app)

The app is feature-complete (R0–R4). The landing page still reads as a waitlist mockup; update it so it points people into the real app. Timing **(decided 2026-12-05):** do this once the app is done (after the friends test and its fixes), not before.

1. **Header and calls to action:** "Get early access" becomes "Open Ambag" (→ `/app`, which shows sign-in when signed out), plus a small "Sign in" link in the header. Done: header shows "Open Ambag" (→ `/app`) and "Sign in" (→ `/sign-in`; in the menu below 640px); hero and pricing say "Start splitting".
2. **Early-access form:** replace the waitlist form (it stores nothing) with a short "Start splitting" section that links to sign-up, Google included. Done: replaced by the "Start splitting" section (`/sign-in?mode=signup`); the form component is gone.
3. **Mockup wording:** remove the "design mockup, not a real product" disclaimer and the "Mockup pricing" note. Pricing **(decided 2026-12-05):** show Ambag as free while in beta; drop the ₱149 org tier for now. Done: footer is the trademark line, metadata fixed, pricing is one free-in-beta plan.
4. **Social proof:** the testimonials and figures ("12 PUP orgs", "₱1.2M split in beta") are invented. **(decided 2026-12-05):** replace with honest copy (e.g. "Built for PUP orgs and barkadas"), no invented numbers or quotes. Done: section removed; "Built for PUP orgs and barkadas" lives in the orgs and final sections.
5. **FAQ:** align answers with what shipped (offline = add/edit expenses only; reminders on iPhone need the Home Screen app; receipt scan needs a connection; no "forgot password" until email sending works). Done, plus the feature and story copy now matches the app (QR and number settle-up, receiver confirms, offline scope, reminders, dues, report); the forgive demo is gone.
6. **Way back:** add a link from the app (Profile or sign-in page) to the landing page. Done: "Back to Ambag" on the sign-in page, and About / Privacy / Terms links on Profile.
