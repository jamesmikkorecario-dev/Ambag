"use client";

import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import { STOPS, callouts } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { useStory } from "@/lib/story";

const tone = {
  success: { title: "text-success", dot: "bg-success" },
  accent: { title: "text-foreground", dot: "bg-accent" },
  neutral: { title: "text-foreground", dot: "bg-muted-foreground" },
} as const;

// One slot per card, anchored to a stage corner (mobile: only the first card, bottom-left, hidden when very narrow;
// desktop: top-left and beside the lower-right edge, clear of the action button). `z` is its depth in front of the
// screen, in design px: desktop `z`, below lg `zm`. Different depths parallax against each other.
const slots = [
  { pos: "bottom-3 left-3 origin-bottom-left max-[374px]:hidden lg:top-[8%] lg:bottom-auto lg:left-5 lg:origin-top-left", z: 64, zm: 24 },
  { pos: "max-lg:hidden right-4 bottom-[16%] origin-bottom-right", z: 44, zm: 24 },
];

/** Floating cards rendered inside StoryPhone's 3D space (needs `--phone-scale` and a preserve-3d ancestor). */
export function StoryCallouts() {
  const { stop } = useStory();
  const list = callouts[STOPS[stop]];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 transform-3d">
      {slots.map((slot, i) => (
        <div
          key={slot.z}
          className="absolute inset-0 [transform:translateZ(calc(var(--zm)*var(--phone-scale)))] lg:[transform:translateZ(calc(var(--z)*var(--phone-scale)))]"
          style={{ "--z": `${slot.z}px`, "--zm": `${slot.zm}px` } as CSSProperties}
        >
          {/* Sized in design px and scaled with the phone: floored so text stays legible, capped so it never dwarfs the phone. */}
          <div className={`absolute ${slot.pos}`} style={{ transform: "scale(clamp(0.75, calc(var(--phone-scale) * 1.25), 1.15))" }}>
            <AnimatePresence>
              {list[i] && (
                <motion.div
                  key={stop}
                  className="neu-raised-sm w-max max-w-[210px] rounded-2xl p-3.5 will-change-transform"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease: easeOut } }}
                  exit={{ opacity: 0, y: -4, filter: "blur(4px)", transition: { duration: 0.15, ease: easeOut } }}
                >
                  <p className={`flex items-center gap-2 text-sm font-bold ${tone[list[i].tone].title}`}>
                    <span className={`size-2 shrink-0 rounded-full ${tone[list[i].tone].dot}`} />
                    {list[i].title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{list[i].detail}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}
    </div>
  );
}
