# Ambag: landing page mockup

Ambag is a fictional group expense splitter for Filipino barkadas and org events. It handles GCash and Maya settle-ups, receipt scanning, and an "utang tracker" with gentle reminders. This repository is a design mockup of its single landing page (`/`), with a pinned 3D phone that walks through the product as you scroll.

Disclaimer: Ambag is fictional. All names, amounts, receipts, and quotes are mock data. GCash and Maya appear as plain text only. There are no real logos, no backend, no accounts, and nothing is stored in the browser (no `localStorage`, no cookies, no network calls from the forms).

## Stack

- Next.js 16.4 (App Router), React 19.3, TypeScript
- Tailwind CSS 4.3 with `@tailwindcss/turbopack`
- `motion` 14 (import from `motion/react`) for animation
- next-themes for light and dark mode
- lucide-react for icons
- Lenis 1.3.30 for smooth wheel scrolling and in-page anchors (`src/components/smooth-scroll.tsx`)
- Playwright and @axe-core/playwright for end-to-end and accessibility tests
- Fonts: Schibsted Grotesk, loaded through `next/font`

## Getting started

Requirements: Node.js 20.9 or later, npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server with hot reload. |
| `npm run build` | Production build. |
| `npm run start` | Serves the last production build. |
| `npm run lint` | ESLint (`eslint-config-next`). |
| `npm run typecheck` | `next typegen && tsc --noEmit`. |
| `npm run test:e2e` | Builds, serves production on port 3400 (override with `PORT`), and runs Playwright. |

`test:e2e` runs two projects: `desktop` (Desktop Chrome at 1440×900) and `mobile` (Pixel 7). Set `PLAYWRIGHT_BASE_URL` to test a deployed site; the local server is then not started. Responsive screenshots are written to `test-results/screens/`. Playwright traces go to `test-results/e2e/`.

## Project structure

```
src/
  app/
    layout.tsx              Root layout: fonts, metadata, ThemeProvider
    page.tsx                Page composition (the only route)
    globals.css             Design tokens, neumorphic utilities, base styles
    icon.svg                Favicon
    apple-icon.tsx          Apple touch icon
    opengraph-image.tsx     Social share image (1200×630)
    brand/                  Temporary brand approval sheet
  components/
    theme-provider.tsx      next-themes wrapper
    smooth-scroll.tsx       Lenis smooth scroll, anchors, useScrollLock
    brand/
      logo.tsx              LogoMark and Logo lockup
      mascot.tsx            Baryada mascot, five poses
    ui/                     Primitives: button.tsx, field.tsx, segmented.tsx, select.tsx, phone-field.tsx, sliding-indicator.tsx
    sections/               One file per page section
      site-header.tsx       Sticky header, nav, menu, theme toggle, CTA
      story.tsx             Hero + four scroll chapters + progress rail
      story-*.tsx           Story helpers (added as needed)
      org-features.tsx      Feature cards with detail dialogs
      utang-tracker.tsx     Owed/owing tabs, reminders, forgive flow
      early-access.tsx      Two-step waitlist form
      site-footer.tsx       Footer links and note
      reveal.ts             reveal(i): shared fade-up entrance
    phone/                  CSS 3D phone with HTML screens, driven by scroll progress
      StoryPhone            Client-side device, poses and screens
  lib/
    content.ts              All copy, demo data, STOPS, formatPeso
    motion.ts               Motion tokens (duration, easeOut, springs, exit)
    story.tsx               StoryProvider and useStory (scroll progress)
docs/
  DESIGN.md                 Design system (tokens, components, motion, layout, 3D, brand)
  README.md                 This file
  AI_GUIDE.md               Working with AI models and agents
  CLAUDE.md                 Project rules for Claude Code (imported by root CLAUDE.md)
e2e/                        Playwright specs
playwright.config.ts
```

## Architecture

### Page composition

`src/app/page.tsx` renders, in order:

1. `SiteHeader`, sticky, outside `<main>`
2. `<main>` containing `Story`, `OrgFeatures`, `UtangTracker`, `EarlyAccess`
3. `SiteFooter`

Each section lives in its own file and keeps its exported name. The section files are independent, so they can be changed in parallel.

### Scroll story and the phone

`StoryProvider` (`src/lib/story.tsx`) wraps the hero and the four chapters in a `<div data-story>`. It reads the page scroll (`useScroll`) and maps it onto anchors: stop 0 is the top of the story, and stop k is chapter k centred in the reading area (the viewport below the header, minus the sticky phone when it sits on top below `lg`). The result is a `progress` MotionValue from 0 to 1.

- Stops are `STOPS = ["overview", "add", "scan", "settle", "utang"]` (`src/lib/content.ts`). Stop `i` sits at progress `i / 4`; between stops progress interpolates linearly, so uneven block heights never misalign the phone.
- Anchors are measured once and again whenever the story resizes (`ResizeObserver`).
- `progress` is read through MotionValues (`useTransform`, `useSpring`) by the phone, so scrolling never re-renders React per frame.
- `stop` is React state. It updates only when the nearest stop changes. The progress rail and the phone screen use it.
- Below `lg`, `[data-chapter]` gets a `scroll-margin-top` (`--story-canvas-h` + `--story-rail-h` in `globals.css`) so anchors land below the sticky phone. Rail links go further: `StoryRail` centres the chapter on the reading line (`readingLine()` in `src/lib/story.tsx`), the same point that picks the active step, so a click and its highlight always agree. On lg each chapter is `--chapter-h` tall (half the free viewport, max 26rem), with end padding so the phone stays pinned while the last card is centred.
- Header nav: "How it works" is active from `#how-it-works` through the end of the story (all chapters and gaps). Clicking a link activates it at once.

Data flow:

```
native scroll
  -> useScroll (inside StoryProvider) -> chapter anchors -> progress: MotionValue<number>
       -> StoryPhone: useTransform -> useSpring -> phone pose (CSS transform, no React render)
       -> stop (React state)
            -> active screen (push transition), progress rail (aria-current="step")
```

`StoryPhone` (`src/components/phone/`) is plain HTML and CSS: no WebGL, no canvas, no three.js. The device is a fixed 393×852 design canvas (iPhone 15 ratio) scaled to the stage by the `--phone-scale` CSS variable. Screens are HTML built from `screens` in `src/lib/content.ts`, so text stays crisp at any tilt. The phone root has `data-story-phone` and is `aria-hidden`, because the chapter text carries the same content. The sticky stage keeps the `data-story-canvas` attribute, which the scroll math measures. With reduced motion, the phone holds the hero pose and screens crossfade.

### Smooth scroll and scroll lock

`SmoothScroll` (`src/components/smooth-scroll.tsx`) wraps the page and runs Lenis 1.3.30 on the real window, so `useScroll` and story progress keep reading native `scrollY`. Smooth wheel scrolling is on for desktop only. Touch is native, and reduced motion starts no Lenis at all.

- Anchors: one delegated click handler covers every in-page link. Lenis reads `scroll-padding-top` and `[data-chapter]` `scroll-margin-top`, so targets land where native anchors would. Do not add per-link scroll code, except the rail (see above), which uses `scrollToY()`.
- Lock: `useScrollLock(locked)` stops Lenis and sets `overflow: hidden` on `<html>` with a stable scrollbar gutter, then restores the exact scroll position. The org dialog and mobile menu use it.

### Copy and data

Every string on the page and all demo data live in `src/lib/content.ts`. Components import from it and never hardcode copy. The e2e tests assert on these exact strings, so a copy change touches `content.ts` and `e2e/` together.

`formatPeso` and `formatPesoCents` (`en-PH`, PHP) format amounts. Use them for every peso value.

### Styling and motion

- `src/app/globals.css` defines semantic tokens (`--background`, `--foreground`, `--muted-foreground`, `--accent`, `--success`, `--danger`, `--border`, `--screen`, `--device`). They use `light-dark()`, so the device preference applies by default. A `.light` or `.dark` class on `<html>` overrides it. Components use the Tailwind names (`bg-background`, `text-accent`), never raw hex.
- Neumorphic utilities: `neu-raised`, `neu-raised-sm`, `neu-inset`, `neu-pressable`, `neu-ghost`, `neu-item`, `neu-indicator`, and `btn-accent` (the primary fill, neumorphic with a pressed state).
- Selection that moves between items (header nav, story rail, utang tabs, segmented options, select) uses `SlidingIndicator` (`src/components/ui/sliding-indicator.tsx`).
- Motion tokens are mirrored in CSS (`--dur-fast/base/slow`, `--ease-out`, `--press-scale`) and in `src/lib/motion.ts` (`duration`, `easeOut`, `spring`, `softSpring`, `exit`).

The full rules are in `docs/DESIGN.md`.

## Design system

[`docs/DESIGN.md`](DESIGN.md) is the reference: palette and contrast, typography, elevation, components, motion rules, responsive layout, and the 3D phone spec. Read it before changing any visual decision.

## Accessibility and responsive guarantees

Target: WCAG 2.2 AA in light and dark.

- axe runs in the e2e suite on the page in both themes.
- No horizontal scroll from 320px up, and on short landscape phones (844×390). The check is `document.documentElement.scrollWidth <= innerWidth`.
- Touch targets are at least 44px.
- Hover styles apply only inside `@media (hover: hover)`. Tailwind's `hover:` variant already does this.
- Heights use `svh` and `dvh`, not `vh`.
- `prefers-reduced-motion` turns movement into fades, holds the phone at the hero pose, and turns off Lenis smooth scroll.
- Visible focus rings come from a global `:focus-visible` style.
- Status is never shown by colour alone. Amounts pair colour with `+` or `−`, and feedback uses text.
- Forced-colors mode (Windows high contrast) gets real 1px borders in place of shadows.
- Form errors name the field, set `aria-invalid`, link through `aria-describedby`, and move focus to the first invalid field.

## Testing

Specs are in `e2e/` and run against a production build:

- `landing`: page renders, header, CTA, sections present
- `story`: progress rail, `aria-current`, chapter anchors, phone visible (`[data-story-phone]`)
- `interactions`: org detail dialogs, utang tabs and reminders, forgive flow, early-access form
- `responsive`: no horizontal scroll at each width, screenshots to `test-results/screens/`

Run `npm run test:e2e`. To run one spec, pass its path, for example `npx playwright test e2e/story.spec.ts`.

## Changing copy

1. Edit the string in `src/lib/content.ts`. Keep the sentence case and the "you" voice.
2. Search `e2e/` for the old string and update the assertion.
3. Run `npm run test:e2e`.

## Adding a section

1. Create `src/components/sections/<name>.tsx` and export one component.
2. Put its copy in `src/lib/content.ts`.
3. Import and place it in `src/app/page.tsx`.
4. Give it an `id` and an `h2` label, and add it to `nav` in `content.ts` if it needs a header link.
5. Use the primitives in `src/components/ui/` and the tokens in `globals.css`.
6. Add an e2e assertion for the section.

## Known limitations

- Mockup only. No backend, no accounts, no real payments or GCash/Maya integration.
- The early-access form and the utang forgive flow are visual. Nothing is sent or saved.
- Demo data is fixed in `content.ts`.
- The phone needs CSS 3D transforms (`preserve-3d`). Without them it should render flat; the page still works.
- The phone is drawn in code, not from a model, so its look is approximate.
- Tests run in Chromium only (desktop and Pixel 7 emulation). Safari and Firefox are not covered.
