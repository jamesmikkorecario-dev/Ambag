// Motion tokens (seconds, for `motion`). CSS mirrors live in globals.css (--dur-*, --ease-out).
// Rules (docs/DESIGN.md#motion): UI motion <= 400 ms, ease-out, springs for drag/layout,
// animate transform + opacity only, interruptible, reduced motion swaps movement for fades.

export const duration = {
  /** Hover, frequent toggles: no animation. */
  instant: 0,
  /** Toggles, press feedback. */
  fast: 0.1,
  /** Default UI transition. */
  base: 0.2,
  /** Upper bound for any UI transition (Doherty threshold). */
  slow: 0.4,
} as const;

/** Start fast, settle slowly: a click feels instant. */
export const easeOut = [0.23, 1, 0.32, 1] as const;

/** Snappy UI spring: menus, chips, selection indicators. */
export const spring = { type: "spring", stiffness: 420, damping: 36, mass: 1 } as const;

/** Softer spring: layout morphs (card → detail) and the 3D phone settling. */
export const softSpring = { type: "spring", stiffness: 170, damping: 26, mass: 1 } as const;

/** Exits are subtler than entrances: shorter travel, fade + 4px blur. */
export const exit = { opacity: 0, y: -6, filter: "blur(4px)" } as const;

/** Fade-up on first entering view. Spread on a motion element; `i` staggers siblings by 60 ms. */
export const reveal = (i = 0) =>
  ({
    initial: { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: duration.slow, ease: easeOut, delay: i * 0.06 },
  }) as const;
