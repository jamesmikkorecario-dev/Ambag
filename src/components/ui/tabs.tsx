"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { SlidingIndicator } from "./sliding-indicator";

/**
 * Tablist with a sliding indicator and one crossfading tabpanel (WAI-ARIA APG: arrows, Home/End, roving tabindex).
 * `children` is the content of the selected panel.
 */
export function Tabs({
  label,
  tabs,
  value,
  onChange,
  indicatorId,
  panelClassName = "mt-5",
  children,
}: {
  label: string;
  tabs: readonly string[];
  value: number;
  onChange: (i: number) => void;
  indicatorId: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabId = (i: number) => `${uid}-tab-${i}`;

  function onKeyDown(e: KeyboardEvent) {
    const n = tabs.length;
    const next = { ArrowRight: (value + 1) % n, ArrowLeft: (value + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        className="grid gap-2"
      >
        {tabs.map((text, i) => (
          <button
            key={text}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={tabId(i)}
            type="button"
            role="tab"
            aria-selected={value === i}
            aria-controls={`${uid}-panel`}
            tabIndex={value === i ? 0 : -1}
            onClick={() => onChange(i)}
            className="neu-item relative inline-flex min-h-11 items-center justify-center rounded-xl px-2 text-[13px] whitespace-nowrap text-muted-foreground sm:text-sm aria-selected:font-semibold aria-selected:text-accent forced-colors:aria-selected:outline-2 forced-colors:aria-selected:outline-[CanvasText]"
          >
            {value === i ? <SlidingIndicator id={indicatorId} className="rounded-xl" /> : null}
            {text}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={value}
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={tabId(value)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.1 }}
          className={panelClassName}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
