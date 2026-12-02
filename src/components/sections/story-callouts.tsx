"use client";

import { AnimatePresence, motion } from "motion/react";
import { STOPS, callouts } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { useStory } from "@/lib/story";

const tone = {
  success: { title: "text-success", dot: "bg-success" },
  accent: { title: "text-foreground", dot: "bg-accent" },
  neutral: { title: "text-foreground", dot: "bg-muted-foreground" },
} as const;

// One slot per card: position around the phone (mobile: only the first card, bottom-left, hidden when very narrow)
// and its depth in front of the screen, in design px (scaled with the phone). Different depths parallax against each other.
const slots = [
  { pos: "bottom-6 left-6 max-[374px]:hidden lg:top-10 lg:bottom-auto lg:left-10", z: 64 },
  { pos: "max-lg:hidden lg:right-10 lg:bottom-12", z: 44 },
];

/** Floating cards rendered inside StoryPhone's 3D space (needs `--phone-scale` and a preserve-3d ancestor). */
export function StoryCallouts() {
  const { stop } = useStory();
  const list = callouts[STOPS[stop]];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 transform-3d">
      {slots.map((slot, i) => (
        <div key={slot.z} className="absolute inset-0" style={{ transform: `translateZ(calc(${slot.z}px * var(--phone-scale)))` }}>
          <AnimatePresence>
            {list[i] && (
              <motion.div
                key={stop}
                className={`neu-raised-sm absolute max-w-[13rem] rounded-2xl p-3 will-change-transform lg:max-w-[16rem] lg:p-4 ${slot.pos}`}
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
      ))}
    </div>
  );
}
