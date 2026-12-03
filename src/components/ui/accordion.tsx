"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { duration, easeOut } from "@/lib/motion";

type Item = { id: string; title: string; content: ReactNode };

/** WAI-ARIA accordion in one raised container; the open row sits in an inset well. Arrows/Home/End move between headers. */
export function Accordion({
  items,
  defaultOpen = null,
  type = "single",
}: {
  items: readonly Item[];
  headingLevel?: 3;
  defaultOpen?: string | null;
  type?: "single" | "multiple";
}) {
  const base = useId();
  const [open, setOpen] = useState<readonly string[]>(defaultOpen ? [defaultOpen] : []);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const toggle = (id: string) =>
    setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : type === "single" ? [id] : [...o, id]));

  const onKeyDown = (e: KeyboardEvent) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const n = items.length;
    const next = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    buttons.current[next]?.focus();
  };

  return (
    <div onKeyDown={onKeyDown} className="neu-raised rounded-[28px] p-2">
      {items.map((item, i) => {
        const isOpen = open.includes(item.id);
        const btnId = `${base}-${item.id}-btn`;
        const panelId = `${base}-${item.id}-panel`;
        // Straight hairline between two closed rows only: a border on a rounded row curves at its ends and makes rows look stacked.
        const divider = i < items.length - 1 && !isOpen && !open.includes(items[i + 1].id);
        return (
          <div
            key={item.id}
            className={`relative rounded-[22px] ${isOpen ? "neu-indicator my-1.5 first:mt-0 last:mb-0" : ""}`}
          >
            {divider ? <span aria-hidden className="absolute inset-x-5 bottom-0 h-px bg-border" /> : null}
            <h3>
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => toggle(item.id)}
                className="neu-item flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-[22px] px-5 py-3 text-left text-[1.0625rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="min-w-0 text-pretty">{item.title}</span>
                <Plus
                  aria-hidden
                  className={`size-5 shrink-0 text-accent transition-transform duration-200 ease-out ${isOpen ? "rotate-45" : ""}`}
                />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  key="panel"
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: duration.base + 0.03, ease: easeOut }}
                  className="overflow-hidden"
                >
                  <div className="max-w-[60ch] px-5 pt-1 pb-5 text-muted-foreground">{item.content}</div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
