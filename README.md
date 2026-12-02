# Ambag: landing page mockup

Design mockup of a landing page for Ambag, a fictional group expense splitter for Filipino barkadas and org events (GCash and Maya settle-ups, receipt scanning, an utang tracker). The hero and chapters walk through the app with a CSS 3D phone that follows scroll. All data is mock.

The brand is the Ambag logo and Baryada, the clay alkansya mascot. Live site: https://ambag-omega.vercel.app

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
