import { duration, easeOut } from "@/lib/motion";

/** Fade-up on first entering view. Spread on a motion element; `i` staggers siblings by 60 ms. */
export const reveal = (i = 0) =>
  ({
    initial: { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: duration.slow, ease: easeOut, delay: i * 0.06 },
  }) as const;
