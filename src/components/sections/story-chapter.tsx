"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { StepPhone } from "@/components/phone/step-phone";
import type { chapters } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { chapterMin } from "./story-layout";

export function StoryChapter({ chapter }: { chapter: (typeof chapters)[number] }) {
  return (
    <div className={`flex items-center py-4 lg:py-6 ${chapterMin}`}>
      <motion.article
        id={`chapter-${chapter.id}`}
        data-chapter={chapter.id}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: duration.slow, ease: easeOut }}
        className="neu-raised w-full rounded-[28px] p-6 sm:p-8 md:grid md:grid-cols-2 md:items-center md:gap-8 lg:block"
      >
        <div>
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-solid-foreground">
              {chapter.step}
            </span>
            <h3 className="text-xl font-bold tracking-[-0.02em]">{chapter.title}</h3>
          </div>
          <p className="mt-3 max-w-[65ch] text-muted-foreground">{chapter.body}</p>
          <ul className="mt-5 grid gap-3">
            {chapter.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15px]">
                <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        {/* Below lg this chapter's own screen; on lg the sticky phone beside the text plays that role. */}
        <StepPhone stop={chapter.step} className="mt-6 md:mt-0 lg:hidden" />
      </motion.article>
    </div>
  );
}
