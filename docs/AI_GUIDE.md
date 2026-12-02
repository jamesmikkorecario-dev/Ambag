# AI guide

How to work on the Ambag mockup with Claude models and agents. Read [DESIGN.md](DESIGN.md), [README.md](README.md), and [CLAUDE.md](CLAUDE.md) first. They are the sources of truth; this guide only points to them.

## Model tiers

| Tier | Use for |
|---|---|
| Opus | Architecture, design-system changes (`globals.css`, `motion.ts`, `DESIGN.md`), reviews of risky diffs (motion, scroll, a11y, forms, money display) |
| Sonnet | Feature slices, components, tests, bug fixes, 3D phone work |
| Haiku | Copy edits in `content.ts`, docs, quick searches, mechanical renames |

Effort: use high effort for Opus architecture and reviews, medium for Sonnet slices, and low for Haiku copy and search tasks. Raise the effort when a bug has no obvious cause.

## Splitting work into parallel slices

Split by file ownership so two agents never edit the same file. The ownership map:

| Owner | Files |
|---|---|
| Orchestrator (one agent or a human) | `src/lib/**`, `src/components/ui/**`, `src/app/**`, `docs/DESIGN.md`, `package.json`, lockfile, configs |
| Phone | `src/components/phone/**` |
| Story and header | `src/components/sections/site-header.tsx`, `story.tsx`, `story-*.tsx`, `src/components/theme-provider.tsx` |
| Lower sections | `src/components/sections/org-features.tsx`, `utang-tracker.tsx`, `early-access.tsx`, `site-footer.tsx`, and new `org-*`, `utang-*`, `early-*` helpers |
| E2E | `e2e/**`, `playwright.config.ts` |
| Docs | `docs/README.md`, `docs/AI_GUIDE.md`, `docs/CLAUDE.md`, `CLAUDE.md`, `README.md` |

Rules for slices:

- A slice that needs a change in a file it does not own stops and reports the exact change. The orchestrator makes it.
- Contract changes (DOM ids, `aria` names, `content.ts` keys, exported component names) go through the orchestrator first, because e2e depends on them.
- Each slice runs no gates on its own when the orchestrator has said so. The orchestrator runs lint, typecheck, and e2e once at the join.

## Prompt templates

Every prompt should name the three sources of truth. Copy one of these and fill in the blanks.

Feature slice:

```
Task: <what to build>. Owned files: <list>. Do not edit other files.
Follow docs/DESIGN.md. Use tokens from src/app/globals.css and motion tokens from src/lib/motion.ts.
Copy comes from src/lib/content.ts (add keys there only through the orchestrator). Use the primitives in src/components/ui.
No new dependencies. Must pass axe in light and dark and have no horizontal scroll at 320px.
Acceptance: <DOM/test contract items>. Report files changed and anything you could not do.
```

Bug fix:

```
Bug: <observed behaviour>. Expected: <behaviour>. Repro: <steps or spec>.
Find the root cause before editing. Follow docs/DESIGN.md and src/lib/content.ts for copy.
Change only the owned files. Add or update the e2e assertion that catches it.
```

Design tweak:

```
Change: <visual or motion change>. Follow docs/DESIGN.md (sections 2, 4, 6, 7 as relevant).
Change tokens only in src/app/globals.css and src/lib/motion.ts, keeping CSS and TS mirrors in sync.
Do not animate box-shadow, width, height, or top. Check light, dark, reduced motion, and 320px.
```

Review:

```
Review the diff on <branch or commit>. Check against docs/DESIGN.md, the motion rules (section 6),
and the accessibility rules in docs/README.md. Report findings by file and line, most severe first.
Do not edit files.
```

## Verification checklist

Run these from the repository root before you call work done:

1. `npm run lint`
2. `npm run typecheck`
3. `npm run test:e2e`
4. Visual check, light and dark, at 320, 768, and 1440 px wide, plus 844×390 landscape. Confirm no horizontal scroll and that the story rail, sticky phone, and forms look right.
5. Reduced motion: enable the setting in the browser and confirm movement is replaced by fades.

For work that touches only docs, run no gates.

## Guardrails

- No new dependencies without the user's approval. "No new dependencies" is the default.
- No real logos or brand assets for GCash, Maya, or anyone else. Use text.
- No secrets, tokens, real `.env` contents, or real personal data in code, fixtures, or screenshots.
- Commits use the repository's configured git identity. No `Co-Authored-By`, `Signed-off-by`, or "Generated with" trailers naming an AI tool.
- Never push, open a PR, deploy, or change production configuration without explicit approval.
- Do not weaken tests or change behaviour just to make a check pass.

## Common pitfalls

- Animating `box-shadow`. Use `neu-pressable`, which crossfades two pre-rendered shadows by opacity.
- Using `vh`. Use `svh` or `dvh`; mobile browsers resize the viewport on scroll.
- Hydration mismatch with themes. `next-themes` sets the class before hydration, so `<html>` needs `suppressHydrationWarning` (already set in `layout.tsx`). Do not read the theme during render in a way that differs between server and client.
- 3D transforms on screen content. Screens are 2D HTML inside the CSS 3D phone; keep them flat (no `translateZ` or `preserve-3d` inside a screen).
- Removing `aria-hidden` from the phone. `data-story-phone` duplicates the chapter text for assistive tech, so it stays hidden.
- Animating layout or shadow properties on the phone. Animate only `transform` and `opacity`.
- Hardcoded copy. Move every string to `src/lib/content.ts`; e2e assertions read the same strings.
- Unformatted amounts. Use `formatPeso`, not manual `₱` strings, and use `tabular-nums` only on values that change in place.
- Hover styles on touch screens. Use Tailwind `hover:`, which is limited to `@media (hover: hover)`.
- `transition: all`. Name the properties.
- Missing status text. A colour change alone is not status; add a sign, icon, or label.
- Stale README content. The WebGL scene in `src/components/scene/` has been replaced by the CSS phone in `src/components/phone/`.
