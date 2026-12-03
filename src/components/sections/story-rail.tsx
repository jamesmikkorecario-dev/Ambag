"use client";

import { motion, useTransform } from "motion/react";
import type { MouseEvent } from "react";
import { scrollToY } from "@/components/smooth-scroll";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { spring } from "@/lib/motion";
import { chapters } from "@/lib/content";
import { readingLine, useStory } from "@/lib/story";

/** Centre the chapter on the reading line, the same point that decides the active step, so click and highlight agree. */
function goTo(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const card = document.getElementById(`chapter-${id}`);
  if (!card || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.pushState(null, "", `#chapter-${id}`);
  // The stop wrapper, not the article: the article may still carry its reveal offset.
  const r = (card.parentElement ?? card).getBoundingClientRect();
  scrollToY(Math.max(0, scrollY + r.top + r.height / 2 - readingLine()));
  card.tabIndex = -1;
  card.style.outline = "none";
  card.focus({ preventScroll: true });
}

export function StoryRail() {
  const { progress, stop } = useStory();
  const scaleX = useTransform(progress, [0, 1], [0, 1]);
  const active = stop >= 1 ? chapters[stop - 1].id : null;

  return (
    <nav aria-label="Story progress" className="grid gap-2.5">
      <div aria-hidden className="neu-inset h-2 overflow-hidden rounded-full">
        <motion.div style={{ scaleX }} className="h-full origin-left rounded-full bg-accent" />
      </div>
      <ul className="flex justify-between gap-1">
        {chapters.map((c) => (
          <li key={c.id} className="min-w-0 flex-none">
            <a
              href={`#chapter-${c.id}`}
              onClick={(e) => goTo(e, c.id)}
              aria-current={active === c.id ? "step" : undefined}
              className="neu-item group relative isolate flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold"
            >
              {/* Pressed pill only where the label shows; number-only layouts use the sliding badge alone (one cue). */}
              {active === c.id && <SlidingIndicator id="rail-indicator" className="rounded-xl hidden sm:block lg:hidden xl:block" />}
              <span
                aria-hidden
                className="relative isolate grid size-7 shrink-0 place-items-center text-xs font-bold text-muted-foreground group-aria-[current=step]:text-accent-solid-foreground sm:size-6"
              >
                {active === c.id && (
                  <motion.span layoutId="rail-badge" className="absolute inset-0 -z-10 bg-accent" style={{ borderRadius: 8 }} transition={spring} />
                )}
                {c.step}
              </span>
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap lg:sr-only xl:not-sr-only xl:whitespace-nowrap">{c.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
