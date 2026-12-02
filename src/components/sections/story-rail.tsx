"use client";

import { motion, useTransform } from "motion/react";
import { chapters } from "@/lib/content";
import { useStory } from "@/lib/story";

export function StoryRail() {
  const { progress, stop } = useStory();
  const scaleX = useTransform(progress, [0, 1], [0, 1]);
  const active = stop >= 1 ? chapters[stop - 1].id : null;

  return (
    <nav aria-label="Story progress" className="grid gap-2.5">
      <div aria-hidden className="neu-inset h-2 overflow-hidden rounded-full">
        <motion.div style={{ scaleX }} className="h-full origin-left rounded-full bg-accent" />
      </div>
      <ul className="grid grid-cols-4 gap-2">
        {chapters.map((c) => (
          <li key={c.id} className="min-w-0">
            <a
              href={`#chapter-${c.id}`}
              aria-current={active === c.id ? "step" : undefined}
              className="neu-pressable group flex min-h-11 items-center justify-center gap-2 rounded-xl px-1.5 text-xs font-semibold sm:text-sm"
            >
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-lg font-mono text-xs font-bold text-muted-foreground group-aria-[current=step]:bg-accent group-aria-[current=step]:text-accent-solid-foreground"
              >
                {c.step}
              </span>
              <span className="sr-only sm:not-sr-only lg:sr-only xl:not-sr-only sm:truncate">{c.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
