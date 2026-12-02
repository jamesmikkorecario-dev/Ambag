"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import type { chapters } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { stopMin } from "./story-layout";

export function StoryChapter({ chapter }: { chapter: (typeof chapters)[number] }) {
  const reduce = useReducedMotion();
  return (
    <div className={`flex items-center py-6 ${stopMin}`}>
      <motion.article
        id={`chapter-${chapter.id}`}
        data-chapter={chapter.id}
        initial={{ opacity: 0, y: reduce ? 0 : 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: duration.slow, ease: easeOut }}
        className="neu-raised w-full rounded-[28px] p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-accent font-mono text-sm font-bold text-accent-solid-foreground">
            {chapter.step}
          </span>
          <p className="font-mono text-sm font-medium tracking-wide text-accent">{chapter.label}</p>
        </div>
        <h3 className="mt-5 text-xl font-bold tracking-[-0.02em]">{chapter.title}</h3>
        <p className="mt-3 max-w-[65ch] text-muted-foreground">{chapter.body}</p>
        <ul className="mt-5 grid gap-3">
          {chapter.points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[15px]">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
              {p}
            </li>
          ))}
        </ul>
      </motion.article>
    </div>
  );
}
