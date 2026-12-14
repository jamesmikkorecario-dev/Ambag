# Ambag — DESIGN.md

Design system for Ambag (landing page and app), written in the [getdesign.md](https://getdesign.md/) DESIGN.md format so humans and AI agents build from the same reference. Tokens live in `src/app/globals.css` (CSS) and `src/lib/motion.ts` (motion). Copy lives in `src/lib/content.ts`.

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

- Sans: Schibsted Grotesk (`--font-sans`), weights 400–800. One family only: no monospace labels, eyebrow pills, status dots or floating notification cards (they read as template filler). Headings say plainly what the section or step is.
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
| Raised small | `neu-raised-sm` | 3px, 8px blur | Chips, standalone small buttons |
| Inset | `neu-inset` | inset 2px, 5px blur | Inputs, tracks, empty states, icon tiles inside panels |
| Pressable | `neu-pressable` | raised-sm → inset | Standalone soft buttons and toggles: raised at rest, inset when `:active`, `aria-pressed`, `aria-selected`, `aria-current` or containing `:checked` |
| Ghost | `neu-ghost` | none → inset | Items packed together inside a raised container (nav links, tabs, rail steps, segmented options): flat at rest, inset when active, current or selected |
| Flat item | `neu-item` | None; press scale only | Flat list items such as select options and menu rows |
| Indicator | `neu-indicator` | Inset pill | The surface a `SlidingIndicator` slides behind the selected item |
| Accent | `btn-accent` | Bevelled fill, raised outer shadow that crossfades to a pressed inset on `:active` | The one primary action per view |
| Danger | `btn-danger` | Same construction as `btn-accent` in the danger palette | Destructive confirm buttons only |

Soft-neumorphism rules:
- Shadows stay short and translucent so neighbouring shadows blend instead of stacking hard edges. Don't raise offsets or use opaque shade colours.
- Siblings that each carry a raised shadow need a gap of at least 2× the offset (raised-sm 0.5rem, raised 1rem). Tightly packed items use `neu-ghost`.
- No raised-inside-raised for passive content: inside a raised panel, rows, avatars and icon tiles are flat or inset. Real buttons may stay pressable, with breathing room.
- One elevation per region. Selected states always add a non-shadow cue (check icon, accent colour or weight), because a ghost inset alone is subtle.

Pressable and ghost crossfade pre-rendered shadows on pseudo-elements by opacity, so no `box-shadow` is ever animated. Forced-colors mode replaces shadows with 1px `CanvasText` borders.

Radii are concentric: outer radius = inner radius + padding. Defaults: chip 12px, button 16px, input 16px, card 28px, panel 32px, phone plate 40px.

## 5. Components

Primitives in `src/components/ui/`:
- `Button` / `ButtonLink` / `buttonClass` (`variant: "primary" | "soft" | "danger"`, `size: "md" | "sm"`). Labels start with a verb. 48px tall (44px min touch). The icon side gets less padding. Solid variants share one `btn-solid` CSS mechanism; a new palette only sets `--solid-*`.
- `IconButton`: round 44px icon-only button; `label` becomes its accessible name.
- `Section` / `SectionHeading`: page section container, h2 (`${id}-heading`) + lede with `reveal()`, and `stack` / `split` / `split-wide` layouts with an optional `aside` (e.g. a mascot) centred in the free column space on lg.
- `Tabs`: tablist + one crossfading tabpanel, APG keyboard, equal-width single-line tabs, sliding selection.
- `Avatar`: decorative initials tile. `EmptyState`: inset box with art, focusable title and body.
- `Card`: raised content card (`neu-raised rounded-[28px] p-6 sm:p-8`, `as` any element). Used by testimonials and pricing tiers.
- `Accordion`: APG accordion (h3 + button `aria-expanded`, `region` panels, ArrowUp/Down/Home/End), one open by default, height + opacity ≤250 ms; open row sits inset.
- `Field`: label above input, hint below, error replaces nothing and explains the fix, wired with `aria-invalid` + `aria-describedby`. `FieldMessages`, `useFieldIds`, `labelClass`, `inputClass` and `insetFocus` are shared by every form control.
- `Segmented`: native radios; selected option is raised and shows a check icon. Its selection slides with `SlidingIndicator`.
- `Select`: custom select-only combobox (WAI-ARIA APG pattern: arrow keys, Home, End, Enter, Escape). Neumorphic trigger and popup, no opening animation, 120 ms close fade. Arrow has room from the edge. Native `<select>` is not used.
- `PhoneField`: visible label, a PH-locked country `Select` showing `+63` (other countries disabled, with the reason shown), and a `type="tel"` national number input. Accepts 10 digits after +63, or `09…` / `+63…` forms.
- `SlidingIndicator`: motion `layoutId` pill (`neu-indicator`) rendered inside the selected item. Items that share an `id` slide the pill between them with `spring`.

Patterns:
- **Main button same spot.** "Open Ambag" sits top-right in the sticky header on every screen; in forms the primary action is bottom-right on every step, "Back" bottom-left.
- **Errors explain the fix.** Validate on submit, keep the submit button enabled, focus the first invalid field.
- **Selected states** are inset + check icon/`aria-current`/`aria-selected`, with an accent colour or weight. Selection slides between items with `SlidingIndicator` instead of jumping.
- **Separate destructive actions** below a dashed divider, `danger` text, with a confirm step naming the amount.
- **Empty states teach**: title + what will appear here + how.
- **Disabled buttons explain why** via text linked with `aria-describedby`. Show it when the label alone does not explain the state; when it does (e.g. "Reminder sent to Paolo"), keep the reason `sr-only` so it is not repeated visually.
- **Show progress**: story progress rail, form "Step 1 of 2" with a bar.
- **Preserve scroll position**: closing a detail view returns focus and scroll to its card; anchors clear the sticky header via `scroll-padding-top`.
- **Labels never wrap** in grouped controls (rail steps, tabs, segmented options, header nav): `whitespace-nowrap`, with type or padding shrinking responsively.
- **Equal-width action buttons** in a list: remind buttons in one list share one width.
- **Inset focus rings**: inputs draw their focus ring inside the edge, so overflow never clips it.
- **Layout morphs keep corners**: a surface that morphs (org card to dialog) sets `borderRadius` and shadow through motion `style`, so the radius never pops at the end.
- **No backdrop blur** on dialogs.
- **Nav section state**: header "How it works" is active from `#how-it-works` through the end of the story (all chapters and gaps). Clicking a link activates it at once.
- **Sent reminder**: the button reads "Reminder sent to {name}" with an accent tint.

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
12. Reduced motion: movement becomes a fade; the phone holds the hero pose and crossfades screens; `--press-scale` becomes 1.
13. Loops are rare. The mascot's ambient loops (bob, blink, wave, coin drop, z's) and the Start section's split-the-bill scene are the only looping animations. Everything else plays once or follows state.

Scroll story: native scroll drives `progress` (0..1) from `useStory()`. The phone reads it through MotionValues: `useTransform` maps progress to the pose between stops, and `useSpring` smooths the result with a short settle. Scroll-scrubbed motion follows the finger, so it has no duration. Nothing re-renders React per frame.

Smooth scroll: `SmoothScroll` (`src/components/smooth-scroll.tsx`) runs Lenis for smooth wheel scrolling on desktop. Touch stays native, and reduced motion turns Lenis off entirely. One delegated handler covers every in-page anchor and honours `scroll-padding-top` and `[data-chapter]` `scroll-margin-top`.

Scroll lock: `useScrollLock(locked)` freezes the page while the org dialog or mobile menu is open (Lenis stopped, `overflow` hidden, stable scrollbar gutter) and restores the exact scroll position on close. Never set `overflow` by hand.

Sliding selection: `SlidingIndicator` springs between items (`spring`, no keyframes), so selection follows the user's input and reverses cleanly. Use it for any single-choice group.

Section reveal: sections fade up with `reveal(i)` (`src/components/sections/reveal.ts`): 14px travel, 400 ms, 60 ms stagger, once per element. Org cards lift on hover. The header elevation layer fades in after 8px of scroll (opacity only). The theme toggle icons cross-fade with scale and blur.

## 7. Layout and responsive behaviour

Content max width 72rem (`max-w-6xl`), gutters `px-5 sm:px-6 lg:px-8`. Spacing between groups ≥ 2× spacing inside a group.

| Breakpoint | Width | Layout |
|---|---|---|
| base | 320–639 | One column, nothing sticky in the story. Each chapter card holds step number, title, text and checklist, then that chapter's own screen: `StepPhone` (`src/components/phone/step-phone.tsx`), a static upright phone peeking up from the bottom of an inset well (`h-[22rem]`, `.cv`, `aria-hidden`). No progress bar or step-number rail. |
| `sm` | ≥ 640 | Same, wider cards, 2-up grids. |
| `md` | ≥ 768 | Same as `sm`; chapter card is two columns: text left, phone well right. |
| `lg` | ≥ 1024 | Two columns: text column scrolls (left), `StoryCanvas` sticky (right, `top: var(--header-h)`, `height: calc(100svh - var(--header-h))`) with the 3D phone and the progress rail; the per-chapter phones are hidden and the canvas mounts only here. |
| `xl+` | ≥ 1280 | Same as `lg`; max width caps growth up to 1920+. |

Short landscape screens (height < 500px) on lg+: the canvas is not sticky; it sits inline above the chapters at `70svh`.

Hard rules: no horizontal scroll at any width from 320px up (`scrollWidth <= innerWidth`); touch targets ≥ 44px; hover styles only inside `@media (hover: hover)`; `svh`/`dvh` instead of `vh` for heights.

## 8. Phone

The phone is CSS 3D: plain HTML and CSS in `src/components/phone/`, with no WebGL, canvas, or three.js. The screens are real HTML, so text stays crisp at any angle. The root is `data-story-phone` and `aria-hidden`, a decorative duplicate of the chapter text.

Device:

- Fixed 393×852 design canvas (iPhone 15 ratio), scaled to the stage by the `--phone-scale` CSS variable, which a ResizeObserver sets.
- `perspective` on the stage, `preserve-3d` on the device.
- Parts: body (`--device`), rim, dynamic island, side buttons, and a glass glare that shifts with tilt. The screen uses `--screen`.
- A back plate sits behind the body at a negative `translateZ` for thickness.
- A soft, translucent contact shadow sits under the device (§4 shadow rules apply).

Poses: one pose per stop. `useTransform` maps `progress` onto the poses and `useSpring` smooths the result. Pointer tilt adds at most 4° and runs on fine pointers only.

Screens: built from `screens` in `src/lib/content.ts`. Each stop pushes its screen in like an app: enter +24px with a fade over 220 ms; exit −16px with a fade and blur over 160 ms; rows stagger by 30 ms.


Performance: only `transform`, `opacity`, and `filter` (on exits) animate. Scroll never causes React renders per frame. The WebGL phone was the main cost on low-end devices: it caused nearly all main-thread long tasks in benchmarking, and its textures blurred when tilted. The CSS phone removes three.js and @react-three/fiber from the bundle.

Reduced motion: the phone holds the hero pose and screens crossfade instead of pushing.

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
| `wave` | Hero below the chips on phones only (the phone fills that role from sm up). Sign-in card, join page. |
| `coin` | Utang copy column (lg and up). |
| `sleepy` | Utang empty state for "You owe". |
| `idle` | Utang empty state when nothing is owed to you. Footer (static). |
| `cheer` | Settle-up empty state, the app's All settled panel. |
| `idle` + `cheer` (scene) | Start splitting section (lg and up): `SplitScene` (`src/components/brand/split-scene.tsx`). |
| `hold` + `cheer` (peek) | Start splitting section (below lg): `SplitPeek`, same file. `hold` reaches the left arm out, smiling; he is the only pose with the arm out. |

Rules:
- Always decorative on the page: no `title`, hidden from assistive tech (`aria-hidden`).
- Use only in the moments above.
- Sized about 240–260px in copy columns, centred in the free space beside the text.
- Ambient loops are transform and opacity only, and run only under `prefers-reduced-motion: no-preference`.
- Pass `animated={false}` for a static mascot.

### Split-the-bill scene

`SplitScene` is the one authored mascot moment: in the Start splitting card (lg and up, right side, about 300px of Baryada at xl) Baryada stands behind a low wooden table and splits a ₱960 receipt. One 8 s loop on a single clock, pure SVG + CSS keyframes, only `transform` and `opacity` move:

| Time | Beat |
|---|---|
| 0–1 s | Receipt rests, Baryada blinks and bobs. |
| 1–1.7 s | Dashed cut lines wipe down the two seams. |
| 1.9–2.7 s | Slips slide apart and tilt; ₱960 becomes ₱320 on each. |
| 2.7–4.8 s | A gold coin pops from each slip, arcs over his head and drops into the slot (behind the rim); a small squash on each landing. |
| 4.9–6.9 s | Swaps to `cheer` (arms up, sparkles) with two hops. |
| 7–7.7 s | Slips slide back together and the receipt resets. |

Rules: decorative and `aria-hidden`; the heading carries the meaning. Runs only while on screen and the tab is visible (`useLive`, shared with `Mascot`). Under reduced motion it holds one frame: the three ₱320 slips apart and Baryada cheering. Hidden below lg (`SplitPeek` takes over there). Paper is a fixed warm off-white in both themes; the table uses accent tints of the page background. The mascot layer is clipped at the table's back edge, so the table hides his feet.

#### Mobile peek (below lg)

`SplitPeek` is the phone and tablet version: the table scene needs more width than a phone has. Baryada peeks in from the card's right edge (the card's rounded box clips him, about 64% of his box shows), one arm reaching left, holding a ₱960 receipt (three stacked slips). One 7 s loop on a single clock, pure SVG + CSS, only `transform` and `opacity` move:

| Time | Beat |
|---|---|
| 0–0.7 s | Slides in from the right edge with the receipt. |
| 0.7–1.9 s | Holds it, smiling. |
| 1.9–2.4 s | Dashed cut lines draw across the two seams. |
| 2.5–3.3 s | Slips fan out to the left about his hand (a small overshoot); ₱960 becomes ₱320. |
| 4.1–5.7 s | Swaps to `cheer` (arms up, sparkles) with two small hops; the slips drift off and fade. |
| 5.9–6.6 s | Ducks back out to the right. The receipt resets while he is out of sight (6.6–7 s). |

Placement: a strip at the bottom of the card, flush with its right edge (`right-0`), 240px wide (280px from md). Below 768px the card gets extra bottom padding (`!pb-36`) so the strip sits under the stacked buttons and never touches the heading, body or buttons. From md the buttons sit in one row and the scene sits beside them with the normal padding. Under reduced motion it holds one frame: him peeking, smiling, the three ₱320 slips fanned out.

## 12. App mode

The signed-in app (`/app`, see `docs/APP_PLAN.md`) uses the same brand as the landing page in a calmer, flatter form. The landing page sells in one scroll; the app is a tool opened daily, so it must scan fast.

Visual spec: the phone screens in `src/components/phone/phone-screens.tsx` (Baguio trip, New expense, Scan receipt, Settle up, Utang tracker). The app should look like what the landing page promised.

Same as the landing page:
- Tokens: palette, light and dark themes, radii, Schibsted Grotesk, `formatPeso`.
- Primitives from `src/components/ui`: `Button`, `IconButton`, `Field`, `PhoneField`, `Select`, `Segmented`, `Tabs`, `Avatar`, `EmptyState`, `Card`, `Accordion`.
- Copy rules: plain, direct, no template tells (§3).
- Baryada, only in empty states, success and onboarding (`sleepy`, `idle`, `cheer`, `wave`).

Different in the app:
- **Elevation:**
  - `neu-raised` only for the main card of a screen (group summary, balance) and primary actions.
  - List rows are flat, separated by straight hairline dividers inset to the text.
  - Inset wells only for inputs and selected states.
- **Density:** headings around `text-xl`–`text-2xl`, not the landing page's display sizes. Rows at least 56px tall, controls at least 44px.
- **Money:** amounts are right-aligned in lists. No `tabular-nums` (Schibsted’s tabular figures space commas and periods like a monospace font). Owed to you uses `text-success` and you owe uses `text-accent`, and each also has a sign or label (never colour alone).
- **Navigation and layout by width:**
  - Phones (below md, 768): a thin top bar (logo, theme toggle) and a floating `bg-panel` tab bar at the bottom. One column, 16px side margins.
  - Tablet (md to lg): the bar becomes a compact left rail, 88px wide: logo mark on top, icon over label, theme toggle at the foot. It is the same `bg-panel` separated surface as the sidebar (`rounded-[28px]`, sticky, inset from the viewport). Content is a readable column (`max-w-2xl`, centred in what is left), so the phone layout is never stretched.
  - Desktop (lg+): the rail widens to the 240px sidebar (logo with wordmark, theme toggle beside it, labels beside icons). Content keeps the `max-w-2xl` column, with `lg:px-10`.
  - xl (1280+): pages with a main task and reference material set `data-wide` on their root, which lets the column grow to `max-w-5xl`, and split into a main column plus a 21rem side column: group page (summary, actions, Expenses | Balances, exports), Profile (Account, Payment | install, reminders), Groups (list | setup checklist; once the checklist is hidden the cards run two across). The DOM order stays the phone order. Forms (new expense, settle, members) stay at 672px.
  - There is one theme toggle in the DOM; from md it is `fixed` over the rail (a second toggle once broke hydration of the offline page). The expense form's sticky Cancel/Save bar only reserves space for the floating tab bar below md. No sticky marketing header.
- **Tints:** `bg-panel` is the second neutral layer (nav rail, grouped list rows). `bg-accent-soft` and `bg-success-soft` mark summary tiles and highlights. Tinted surfaces are flat (no neu shadow); text on them stays `foreground`, `muted-foreground`, `accent` or `success`.
- **Motion:** feedback only, ≤200 ms: press scale, tab and segment slide (`SlidingIndicator`), list add/remove fade. No Lenis, no scroll-driven effects, no ambient mascot loops on working screens.
- **States:** every list has an `EmptyState`, every async action has a pending and an error state, and every offline-only limit is explained inline.
