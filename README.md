# Ambag

Ambag is a live group expense splitter for Filipino barkadas and PUP student orgs. Split a bill, scan the receipt on your phone, and settle up through GCash or Maya by scanning the receiver's QR Ph code. Ambag never moves money.

Live: https://ambag-ph.vercel.app (landing page at `/`, the app at `/app`). Free while in beta.

![Desktop landing page](test-results/screens/1440x900.png)

The screenshot is written by `npm run test:e2e`. Run the suite once before expecting the file to exist.

## What it does

- **Groups** for a barkada or an org, with invite links, a QR code, and guest members who have no account.
- **Roles:** owner, treasurer, officer, member.
- **Expenses** split four ways: equal, shares, items, or exact amounts. More than one person can pay.
- **Receipt scan** on the phone (Tesseract.js). Ambag warns you when the photo does not look like a receipt.
- **Settle up** with the fewest transfers. The payer sees the receiver's QR Ph code and number, the receiver confirms the payment, and a proof photo is optional.
- **Forgive** an utang when you decide not to collect it.
- **Utang tracker** with one-tap reminders and scheduled push reminders.
- **Org tools:** budgets, dues, and expense approvals.
- **Export:** CSV, and a printable report.
- **Offline:** add and edit expenses without a connection. Installable as a PWA (on iPhone, Add to Home Screen).
- **Group search**, delete a settled group, light and dark mode.

## Quick start

Requires Node.js 20.9 or later, and Docker for the local database.

```bash
npm install
npx supabase start    # local Postgres, Auth and Storage (needs Docker)
npm run dev           # http://localhost:3000
```

Create `.env.local` with the local Supabase URL and keys. The developer guide lists the variable names.

Checks:

```bash
npm run check         # lint, typecheck and unit tests
npm run test:e2e      # Playwright (desktop and mobile)
```

## Tech

Next.js 16 (App Router), React 19, Tailwind CSS 4, Supabase (Postgres with row-level security, Auth, Storage, Edge Functions, pg_cron), deployed on Vercel.

## More

See [docs/README.md](docs/README.md) for the project structure, local setup, scripts, testing, the security model, and known limitations. Other docs: [docs/HOSTED.md](docs/HOSTED.md) (the hosted backend), [docs/APP_PLAN.md](docs/APP_PLAN.md), [docs/DESIGN.md](docs/DESIGN.md), [docs/AI_GUIDE.md](docs/AI_GUIDE.md), [docs/CLAUDE.md](docs/CLAUDE.md).
