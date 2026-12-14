"use client";

import { useMotionValue } from "motion/react";
import { PHONE_H, PHONE_W, PhoneFrame } from "./phone-frame";
import { PhoneScreens } from "./phone-screens";

/**
 * One chapter's screen in an upright, static phone for layouts without the sticky 3D phone (below lg).
 * The phone peeks up from the bottom of an inset well, so the top of the screen stays big enough to read.
 * Size is pure CSS (`--s`); nothing animates, and `.cv` skips the work while the well is off screen.
 */
export function StepPhone({ stop, className = "" }: { stop: number; className?: string }) {
  const still = useMotionValue(0);
  return (
    <div
      aria-hidden
      data-step-phone
      className={`cv neu-inset relative h-[22rem] overflow-hidden rounded-3xl bg-[color-mix(in_oklab,var(--accent)_6%,var(--background))]! [--cv-h:352px] [--s:0.6] min-[420px]:[--s:0.7] md:[--s:0.6] select-none ${className}`}
    >
      <div
        className="absolute top-6 left-1/2 origin-top"
        style={{ width: PHONE_W, height: PHONE_H, transform: "translateX(-50%) scale(var(--s))" }}
      >
        <PhoneFrame rotateX={still} rotateY={still} x={still} y={still}>
          <PhoneScreens stop={stop} />
        </PhoneFrame>
      </div>
    </div>
  );
}
