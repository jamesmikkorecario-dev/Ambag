# Ambag

Ambag is a group expense splitter for Filipino barkadas and student orgs: split bills four ways, scan receipts, settle up by GCash or Maya (QR and number, Ambag never moves money), and track utang with reminders. The landing page (`/`) walks through the app with a CSS 3D phone that follows scroll; the app lives at `/app` on Supabase. Free while in beta.

The brand is the Ambag logo and Baryada, the clay alkansya mascot. Live site: https://ambag-ph.vercel.app

![Desktop landing page](test-results/screens/1440x900.png)

The screenshot is written by `npm run test:e2e`. Run the suite once before expecting the file to exist.

## Quick start

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Scripts

- `npm run dev`: development server
- `npm run build`: production build
- `npm run lint`: ESLint
- `npm run typecheck`: Next typegen and `tsc --noEmit`
- `npm run test:e2e`: build, serve on port 3400, run Playwright (desktop and mobile)

## Documentation

- [docs/README.md](docs/README.md): full project guide, architecture, testing, and how to change copy or add sections
- [docs/DESIGN.md](docs/DESIGN.md): design system
- [docs/AI_GUIDE.md](docs/AI_GUIDE.md): working with AI models and agents
- [docs/CLAUDE.md](docs/CLAUDE.md): project rules for Claude Code
