# Ambag: rules for Claude Code

Ambag is a group expense splitter. This repo holds the landing page mockup at `/` (Next.js 16 App Router, React 19, TypeScript, Tailwind 4, `motion`, CSS 3D phone with HTML screens; all data mock) and the real app at `/app` (Supabase backend). The app plan is `docs/APP_PLAN.md`.

Read `docs/DESIGN.md` before any visual or motion change. It is the source of truth (§12 covers the app).

## Commands

- `npm run dev`: dev server on port 3000
- `npm run lint`: ESLint
- `npm run typecheck`: typegen and `tsc --noEmit`
- `npm run build`: production build (must pass with no Supabase env: `/app` then shows "App not configured")
- `npm test`: Vitest unit tests (`src/**/*.test.ts`)
- `npm run check`: lint + typecheck + unit tests
- `npm run test:e2e`: builds, serves on port 3400, runs Playwright (desktop and mobile). App specs run only with `SUPABASE_E2E=1` and local Supabase up.
- `npx supabase start` / `stop`: local Supabase in Docker (API :54321, DB :54322, Studio :54323, Mailpit :54324). Put its URL and publishable key in `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- `npx supabase db reset`: re-apply migrations + `supabase/seed.sql` (users ana@example.test and ben@example.test, password `password123`)
- `npm run test:db`: pgTAP tests in `supabase/tests`
- `npm run db:types`: regenerate `src/lib/supabase/types.ts` after a migration
- Scheduled reminders (local): `npx supabase functions serve send-reminders --env-file supabase/functions/.env` (gitignored; holds the VAPID pair, `VAPID_SUBJECT`, `APP_URL`; the public key also goes in `.env.local` as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`). After each `db reset`, add Vault secrets `project_url` (`http://kong:8000`) and `service_role_key` (from `npx supabase status -o env`); without them the 15-minute cron job does nothing. See the header of `supabase/migrations/*_r2_reminders.sql`.

## Where things live

- `src/app/(marketing)/page.tsx`: landing page section order. `(marketing)/layout.tsx` adds Lenis.
- `src/app/(app)/app/**`: the signed-in app; `src/app/(auth)/**` sign-in; `src/app/auth/confirm` magic-link callback; `src/proxy.ts` session refresh + `/app` guard.
- `src/lib/supabase/`: typed server and browser clients, generated `types.ts`. `src/lib/money/`: splits, balances, fewest transfers (pure, unit-tested). `src/lib/settle/plan.ts`: `loadPlans` (balances + transfer plan + pending settlements; don't recompute balances elsewhere). `src/lib/receipt/` (OCR text parser) and `src/lib/receipt-ocr/` (tesseract.js wrapper). `src/lib/offline/` (IndexedDB outbox + sync). `src/lib/org/`, `src/lib/export/` (CSV). `src/lib/app-content*.ts`: app copy.
- Server Action calls from client components go through `useAction` / `callAction` (`src/components/app/group-use-action.ts`) so offline or dropped connections show a message instead of crashing.
- `public/sw.js`: service worker (offline caching + push). `src/app/manifest.ts`: PWA manifest. Print views hide `[data-app-chrome]`.
- `supabase/migrations/`: schema + RLS (every table has RLS). Write expenses through the `save_expense` RPC (payer and share sums are checked at commit).
- `src/app/globals.css`: tokens (`light-dark()`), neumorphic utilities, motion CSS mirrors.
- `src/lib/content.ts`: all copy, demo data, `STOPS`, `formatPeso`.
- `src/lib/motion.ts`: `duration`, `easeOut`, `spring`, `softSpring`, `exit`.
- `src/lib/story.tsx`: `StoryProvider`, `useStory()` (scroll `progress`, `stop`).
- `src/components/ui/`: `Button`, `ButtonLink`, `IconButton`, `Section`, `SectionHeading`, `Tabs`, `Avatar`, `EmptyState`, `Card`, `Accordion`, `Field` (+ `FieldMessages`), `Segmented`, `Select`, `PhoneField`, `SlidingIndicator`.
- `src/components/sections/`: one file per section, keep export names.
- `src/components/phone/`: CSS 3D phone (`StoryPhone`) with HTML screens. Keep screens 2D inside the 3D phone.
- `src/components/brand/`: `LogoMark`, `Logo`, `Mascot`. The only brand art.
- `src/components/smooth-scroll.tsx`: Lenis, anchor handling, `useScrollLock`.
- `e2e/`: Playwright specs. Assert on `content.ts` strings.

## Conventions

- Colours: semantic tokens only (`bg-background`, `text-foreground`, `text-muted-foreground`, `text-accent`, `text-success`, `text-danger`, `bg-screen`, `bg-device`, `border-border`). No raw hex in components.
- Copy: import from `src/lib/content.ts`. Never hardcode a string a user reads.
- Primitives: reuse what is in `src/components/ui/` (buttons, icon buttons, sections, tabs, avatars, empty states, cards, accordions, fields, selects). Do not hand-roll a new button, section wrapper, tablist, input or select; if a pattern repeats twice, extract it into `ui/`.
- Surfaces: `neu-raised`, `neu-raised-sm`, `neu-inset`, `neu-pressable`, `neu-item`, `neu-indicator`, `btn-accent`.
- Selects: use `Select`, never a native `<select>`.
- Single choice: any group with one selected item (tabs, rail, segmented, nav) uses `SlidingIndicator` so the selection slides.
- Labels in controls never wrap: `whitespace-nowrap`, shrink type or padding responsively.
- Motion: durations and springs from `src/lib/motion.ts`; CSS from `--dur-*` and `--ease-out`. Max 400 ms for UI.
- Animate `transform` and `opacity` only (plus `filter: blur` on short exits). Never `box-shadow`, `width`, `height`, `top`, or `transition: all`.
- Phone: screen content is plain 2D HTML inside the 3D phone. Keep `data-story-phone` `aria-hidden`.
- Reduced motion: movement becomes a fade. Use `useReducedMotion`, `motion-safe:`, or `motion-reduce:`.
- Heights: `svh` or `dvh`, never `vh`.
- Hover: Tailwind `hover:` only (it is gated to `@media (hover: hover)`).
- Touch targets: at least 44px.
- Sentence case for all UI text. Smart punctuation (’ “ ” — – …).
- Amounts: `formatPeso` or `formatPesoCents`. `tabular-nums` only on values that change in place (DESIGN.md §3).
- Status: never colour alone. Pair with a sign (`+` or `−`), an icon, or a label.
- Forms: labels above inputs; validate on submit; errors name the fix; focus the first invalid field; primary action bottom-right, "Back" bottom-left.
- Destructive actions: separate below a dashed divider, `danger` colour, with a confirm step that names the amount.
- Body line length max 65ch (lede 46ch).
- Imports: use the `@/` alias for `src/`.
- Client components need `"use client"` at the top (story, phone, interactive sections).
- Logo: use `LogoMark` or `Logo` from `src/components/brand/logo.tsx`. Never draw an ad-hoc logo or inline the mark.
- Mascot: `Mascot` from `src/components/brand/mascot.tsx`. Always decorative (no `title`), and only in the moments mapped in DESIGN.md §11.
- Scroll lock: only through `useScrollLock(locked)` from `src/components/smooth-scroll.tsx`. Never set `overflow` on `html` or `body` by hand.
- Anchors: in-page anchor scrolling is handled globally by `SmoothScroll`. Do not add per-link scroll code or `scrollIntoView`.

## Definition of done

- The requested behaviour works end to end, in light and dark.
- `npm run lint` and `npm run typecheck` pass.
- `npm run test:e2e` passes, including axe, unless the change is docs-only.
- No horizontal scroll at 320px or 844×390.
- Keyboard works and focus is visible.
- Copy is in `content.ts`, and e2e assertions match it.
- No new dependency, unless the user approved it.
- Changed files are only the ones the task owns.

## Never

- Never push, open a PR, deploy, or change production configuration without explicit approval.
- Never add a dependency for a few lines of code.
- Never use real GCash, Maya, or other brand logos. Text names only.
- Never commit secrets, tokens, `.env` contents, or real personal data.
- Never add `Co-Authored-By`, `Signed-off-by`, or "Generated with" lines naming an AI tool to a commit.
- Never weaken a test or change behaviour just to make a check pass.
- Never edit `docs/DESIGN.md` unless the task is a design-system change the user asked for.
- Never run `git push --force`, `reset --hard`, or `clean -f` without explicit approval.
- Never animate `box-shadow` or use `transition: all`.
- Never put 3D transforms or `transform-style` on screen content.
- Never remove `aria-hidden` from the phone root.
- Never add a stub, placeholder, TODO, or no-op in place of a requested feature.
