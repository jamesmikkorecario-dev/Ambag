"use client";

import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useScrollLock } from "@/components/smooth-scroll";

export const morph = { type: "spring", stiffness: 380, damping: 34 } as const;

/** Modal for one org feature. Shares `layoutId` with its card so it grows from / shrinks to the card. */
export function OrgDialog({
  layoutId,
  title,
  icon,
  onClose,
  children,
}: {
  layoutId: string;
  title: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [animating, setAnimating] = useState(false);

  useScrollLock(true);
  useEffect(() => {
    closeBtn.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const f = panel.current!.querySelectorAll<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])");
        const first = f[0];
        const last = f[f.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === panel.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !panel.current!.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-background/80"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        layoutId={reduce ? undefined : layoutId}
        initial={reduce ? { opacity: 0 } : undefined}
        animate={reduce ? { opacity: 1 } : undefined}
        exit={reduce ? { opacity: 0 } : undefined}
        transition={reduce ? { duration: 0.15 } : morph}
        onLayoutAnimationStart={() => setAnimating(true)}
        onLayoutAnimationComplete={() => setAnimating(false)}
        // borderRadius via style (px) lets motion counter-scale the corners during the morph.
        style={{ borderRadius: 32, willChange: animating ? "transform" : undefined }}
        tabIndex={-1}
        data-lenis-prevent
        className="neu-raised relative max-h-[85dvh] w-full max-w-lg overflow-y-auto p-6 outline-none sm:p-8"
      >
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15, delay: reduce ? 0 : 0.08 }}
        >
          <div className="flex items-start justify-between gap-4">
            <span aria-hidden className="neu-inset grid size-12 shrink-0 place-items-center rounded-2xl text-accent [&_svg]:size-6">
              {icon}
            </span>
            <button
              ref={closeBtn}
              type="button"
              onClick={onClose}
              className="neu-pressable inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold"
            >
              <X aria-hidden className="size-4" />
              Close
            </button>
          </div>
          <h3 id={titleId} className="mt-5 text-[1.25rem] font-bold tracking-[-0.02em]">
            {title}
          </h3>
          <div className="mt-3 max-w-[65ch] text-muted-foreground">{children}</div>
        </motion.div>
      </motion.div>
    </div>
  );
}
