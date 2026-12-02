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

// Desktop: around the phone. Mobile: only the first card, bottom-left, hidden when very narrow.
const pos = [
  "bottom-5 left-5 max-[374px]:hidden lg:top-10 lg:bottom-auto lg:left-8",
  "max-lg:hidden lg:right-8 lg:bottom-12",
];

export function StoryCallouts() {
  const { stop } = useStory();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={stop}
          className="absolute inset-0"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease: easeOut } }}
          exit={{
            opacity: 0,
            y: -4,
            filter: "blur(4px)",
            transition: { duration: 0.15, ease: easeOut },
          }}
        >
          {callouts[STOPS[stop]].map((c, i) => (
            <div key={c.title} className={`neu-raised-sm absolute max-w-[13rem] rounded-2xl p-3 lg:max-w-[16rem] lg:p-4 ${pos[i] ?? "max-lg:hidden"}`}>
              <p className={`flex items-center gap-2 text-sm font-bold ${tone[c.tone].title}`}>
                <span className={`size-2 shrink-0 rounded-full ${tone[c.tone].dot}`} />
                {c.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{c.detail}</p>
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
