# Ambag — DESIGN.md

Design system for the Ambag landing page mockup, written in the [getdesign.md](https://getdesign.md/) DESIGN.md format so humans and AI agents build from the same reference. Tokens live in `src/app/globals.css` (CSS) and `src/lib/motion.ts` (motion). Copy lives in `src/lib/content.ts`.

## 1. Visual theme

Warm neumorphism with a clean fintech look. Surfaces are made of the page itself: they rise out of it (raised) or sink into it (inset), lit from the top-left. One terracotta accent carries brand and primary actions. Calm, friendly, money-safe: no neon, no glassmorphism, no gradients on text.

Mood words: warm sand, terracotta, soft clay, barkada-friendly, trustworthy.

## 2. Colour palette and roles

Every token is semantic and has a separate dark value (dark mode is its own palette, not an inversion). Text pairs are measured against `--background`, which is also every neumorphic surface.

| Token | Light | Dark | Role | Contrast |
|---|---|---|---|---|
| `--background` | `#f1e8de` | `#2a221c` | Page and every neumorphic surface | — |
| `--foreground` | `#2a1f17` | `#f3e9df` | Body and heading text | 13.3 / 13.0 |
| `--muted-foreground` | `#6b5646` | `#c2ae9c` | Secondary text, hints | 5.7 / 7.3 |
| `--accent` | `#a8461a` | `#f08a4b` | Accent text and icons | 4.9 / 6.3 |
| `--accent-solid(-from/-to)` | `#c0521f → #a33d12` | `#f0925a → #e07a3c` | Primary button fill | — |
| `--accent-solid-foreground` | `#ffffff` | `#1f1610` | Text on primary button | ≥ 4.7 / 6.6 |
| `--success` | `#276b43` | `#7fcf9b` | Money owed to you, settled | ≥ 4.5 / 8.4 |
| `--danger` | `#9c3a12` | `#ff9b78` | Errors, destructive actions | 5.7 / 7.6 |
| `--border` | `#dccbb9` | `#3d3129` | Hairline dividers only | decorative |
| `--screen` / `--device` | `#f7f1ea` / `#2a1f17` | `#1f1914` / `#120e0b` | Phone screen and body in 3D | — |
| `--shade` / `--highlight` | `rgb(128 88 54 / .2)` / `rgb(255 255 255 / .8)` | `rgb(0 0 0 / .4)` / `rgb(255 232 210 / .05)` | Neumorphic light sources, translucent so overlaps blend | — |

Rules:
- Never use colour alone for status: pair it with a sign (`+₱`/`−₱`), an icon, or a label.
- `accent` is the brand; body text is never accent.
- Amounts owed to you use `success` with a `+`; amounts you owe use `accent` with a `−`.

## 3. Typography

- Sans: Schibsted Grotesk (`--font-sans`), weights 400–800. Mono: IBM Plex Mono (`--font-mono`) for small data labels only.
- Display (h1): `clamp(2.75rem, 7vw + 0.5rem, 5rem)`, weight 800, line-height 0.98, tracking −0.045em.
- Section title (h2): `clamp(2rem, 4vw + 0.5rem, 3.25rem)`, weight 800, line-height 1.02, tracking −0.035em.
- Card title (h3): 1.25rem, weight 700, tracking −0.02em.
- Body: 1rem–1.1875rem, line-height 1.55, `text-muted-foreground` for secondary copy.
- Line length: body copy max `65ch` (lede `46ch`).
- `text-wrap: balance` on headings, `pretty` on paragraphs (set globally).
- `tabular-nums` on values that change in place (counters, timers, step numbers). Not on static amounts: Schibsted Grotesk's tabular comma is extra wide (`₱1 , 240`).
- Sentence case everywhere. Smart punctuation (’ “ ” — – …). Peso amounts via `formatPeso` (`₱1,240`).

## 4. Depth and elevation

| Level | Utility | Shadow | Use |
|---|---|---|---|
| Raised | `neu-raised` | 6px, 16px blur | Cards, panels, phone plate, header pill |
| Raised small | `neu-raised-sm` | 3px, 8px blur | Chips, callouts, standalone small buttons |
| Inset | `neu-inset` | inset 2px, 5px blur | Inputs, tracks, empty states, icon tiles inside panels |
| Pressable | `neu-pressable` | raised-sm → inset | Standalone soft buttons and toggles: raised at rest, inset when `:active`, `aria-pressed`, `aria-selected`, `aria-current` or containing `:checked` |
| Ghost | `neu-ghost` | none → inset | Items packed together inside a raised container (nav links, tabs, rail steps, segmented options): flat at rest, inset when active, current or selected |
| Accent | `btn-accent` | 4px, 12px tinted | The one primary action per view |

Soft-neumorphism rules:
- Shadows stay short and translucent so neighbouring shadows blend instead of stacking hard edges. Don't raise offsets or use opaque shade colours.
- Siblings that each carry a raised shadow need a gap of at least 2× the offset (raised-sm 0.5rem, raised 1rem). Tightly packed items use `neu-ghost`.
- No raised-inside-raised for passive content: inside a raised panel, rows, avatars and icon tiles are flat or inset. Real buttons may stay pressable, with breathing room.
- One elevation per region. Selected states always add a non-shadow cue (check icon, accent colour or weight), because a ghost inset alone is subtle.

Pressable and ghost crossfade pre-rendered shadows on pseudo-elements by opacity, so no `box-shadow` is ever animated. Forced-colors mode replaces shadows with 1px `CanvasText` borders.

Radii are concentric: outer radius = inner radius + padding. Defaults: chip 12px, button 16px, input 16px, card 28px, panel 32px, phone plate 40px.

## 5. Components

Primitives in `src/components/ui/`:
- `Button` / `ButtonLink` (`variant: "primary" | "soft"`, `size: "md" | "sm"`). Labels start with a verb. 48px tall (44px min touch). The icon side gets less padding.
- `Field`: label above input, hint below, error replaces nothing and explains the fix, wired with `aria-invalid` + `aria-describedby`.
- `Segmented`: native radios; selected option is raised and shows a check icon.

Patterns:
- **Main button same spot.** "Get early access" sits top-right in the sticky header on every screen; in forms the primary action is bottom-right on every step, "Back" bottom-left.
- **Errors explain the fix.** Validate on submit, keep the submit button enabled, focus the first invalid field.
- **Selected states** are inset + check icon/`aria-current`/`aria-selected`.
- **Separate destructive actions** below a dashed divider, `danger` text, with a confirm step naming the amount.
- **Empty states teach**: title + what will appear here + how.
- **Disabled buttons explain why** via adjacent text linked with `aria-describedby`.
- **Show progress**: story progress rail, form "Step 1 of 2" with a bar.
- **Preserve scroll position**: closing a detail view returns focus and scroll to its card; anchors clear the sticky header via `scroll-padding-top`.

## 6. Motion

Tokens: `fast` 100 ms (toggles), `base` 200 ms (default), `slow` 400 ms (max for UI), `easeOut` `cubic-bezier(0.23, 1, 0.32, 1)`, `spring` (UI), `softSpring` (layout morphs, phone settle).

Rules (each is enforced in review):
1. Answer fast: feedback starts within 100 ms; nothing in the UI takes longer than 400 ms.
2. Keep it short: toggles ~100 ms, most transitions 200 ms.
3. Frequency decides: hover, nav and the theme toggle are instant. No opening animation on things used often.
4. Ease out: start fast, settle slowly.
5. Springs for anything dragged or morphing; springs keep release velocity.
6. Show where things came from: feature cards grow into their detail view (`layoutId`) and shrink back to their spot.
7. Animate only `transform` and `opacity` (plus `filter: blur` on short exits).
8. Let people interrupt: CSS transitions or springs, never keyframes, for anything a user can reverse.
9. Motion must mean something: every animation explains a change of state or place.
10. Exits are subtler than entrances: shorter travel, fade + 4px blur.
11. No animation on page load except the hero's one-time entrance.
12. Reduced motion: movement becomes a fade; the 3D phone holds a still pose per stop and crossfades screens; `--press-scale` becomes 1.
13. Loops are rare. The mascot's ambient loops (bob, blink, wave, coin drop, z's) are the only looping animations. Everything else plays once or follows state.

Scroll story: native scroll drives `progress` (0..1) from `useStory()`. The scene reads it inside `useFrame` (no React renders). The phone rotates/tilts between stop poses and crossfades screens near each stop. Scroll-scrubbed motion follows the finger, so it has no duration; it is smoothed by a spring with a short settle.

Smooth scroll: `SmoothScroll` (`src/components/smooth-scroll.tsx`) runs Lenis for smooth wheel scrolling on desktop. Touch stays native, and reduced motion turns Lenis off entirely. One delegated handler covers every in-page anchor and honours `scroll-padding-top` and `[data-chapter]` `scroll-margin-top`.

Story snap: for fine pointers only, scrolling eases softly onto a story stop when that stop is within 25% of the viewport. It never drags you back up from lower sections.

Scroll lock: `useScrollLock(locked)` freezes the page while the org dialog or mobile menu is open (Lenis stopped, `overflow` hidden, stable scrollbar gutter) and restores the exact scroll position on close. Never set `overflow` by hand.

Section reveal: sections fade up with `reveal(i)` (`src/components/sections/reveal.ts`): 14px travel, 400 ms, 60 ms stagger, once per element. Org cards lift on hover. The header elevation layer fades in after 8px of scroll (opacity only). The theme toggle icons cross-fade with scale and blur.

## 7. Layout and responsive behaviour

Content max width 72rem (`max-w-6xl`), gutters `px-5 sm:px-6 lg:px-8`. Spacing between groups ≥ 2× spacing inside a group.

| Breakpoint | Width | Layout |
|---|---|---|
| base | 320–639 | One column. Story: phone canvas sticky at top (`top: var(--header-h)`, height `var(--story-canvas-h)` = `min(42svh, 24rem)`); chapter text cards scroll below it with a solid surface background so text never sits on the canvas. |
| `sm` | ≥ 640 | Same, wider cards, 2-up grids. |
| `md` | ≥ 768 | Same as `sm`; canvas `min(48svh, 30rem)`. |
| `lg` | ≥ 1024 | Two columns: text column scrolls (left), canvas column sticky (right, `top: var(--header-h)`, `height: calc(100svh - var(--header-h))`). |
| `xl+` | ≥ 1280 | Same as `lg`; max width caps growth up to 1920+. |

Short landscape phones (height < 500px): canvas is not sticky; it sits inline above the chapters at `70svh`.

Hard rules: no horizontal scroll at any width from 320px up (`scrollWidth <= innerWidth`); touch targets ≥ 44px; hover styles only inside `@media (hover: hover)`; `svh`/`dvh` instead of `vh` for heights.

## 8. 3D phone

Built in code (no GLTF): rounded body via `ExtrudeGeometry` of a rounded rectangle with bevel, screen as a plane with a `CanvasTexture` drawn from `screens` in `content.ts`, camera island, side buttons. Lighting: `RoomEnvironment` + one warm key light. Screen ratio matches iPhone 15 (393×852). Pixel ratio capped at `[1, 1.5]` (2 on desktop), no post-processing, rendering pauses off-screen.

## 9. Do and don't

Do: one primary action per view; `formatPeso` amounts; real labels; explain errors; test both themes; test 320px.

Don't: animate `box-shadow`, `width`, `height`, `top`; use `transition: all`; hijack scroll; use colour alone for status; put text directly on the canvas; add dependencies for a few lines; use real GCash or Maya logos.

## 10. Agent prompt guide

When asking an AI agent to build or change UI here, include: "Follow docs/DESIGN.md. Use tokens from globals.css and motion tokens from src/lib/motion.ts. Copy comes from src/lib/content.ts. Use the primitives in src/components/ui. No new dependencies. Must pass axe in light and dark and have no horizontal scroll at 320px."

## 11. Brand

### Logo

`LogoMark` (`src/components/brand/logo.tsx`) is the mark, "coins-a": a single-storey lowercase "a" made of two coins. A ring-coin forms the bowl and a capsule-coin forms the stem. Where they overlap, a bright lens marks the shared "ambag". `Logo` is the lockup: the tile plus the wordmark "Ambag" as real text.

- `variant="tile"`: terracotta gradient `#c0521f` → `#a33d12`, identical in both themes.
- `variant="plain"`: `currentColor`, for use on a surface.
- Below 24px the mark switches to a heavier small-size geometry.

Clear space is 25% of the mark size on every side. Minimum sizes: 16px for the tile, 20px for the plain mark.

Do not:
- recolour the tile
- stretch, skew or rotate the mark
- put the plain mark on terracotta

Use `LogoMark` or `Logo` everywhere. Never draw an ad-hoc logo.

Web identity: favicon `src/app/icon.svg`, Apple touch icon `src/app/apple-icon.tsx`, social image `src/app/opengraph-image.tsx` (1200×630: logo, headline, Baryada).

### Mascot

Baryada (barya + barkada) is a clay alkansya, the piggy bank. It is drawn in `src/components/brand/mascot.tsx`. Its name and label come from `mascot` in `src/lib/content.ts`.

Personality: warm, helpful, and never judgy about debt. Baryada nudges; it never shames.

| Pose | Where it appears |
|---|---|
| `wave` | Hero, beside the eyebrow. Early access copy column (lg and up). |
| `coin` | Utang copy column (lg and up). |
| `sleepy` | Utang empty state for "You owe". |
| `idle` | Utang empty state when nothing is owed to you. Footer (static). |
| `cheer` | Early access success. |

Rules:
- Always decorative on the page: no `title`, hidden from assistive tech (`aria-hidden`).
- Use only in the moments above.
- Ambient loops are transform and opacity only, and run only under `prefers-reduced-motion: no-preference`.
- Pass `animated={false}` for a static mascot.
