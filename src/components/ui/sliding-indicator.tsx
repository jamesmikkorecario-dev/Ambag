"use client";

import { motion } from "motion/react";
import { spring } from "@/lib/motion";

// motion only corrects border radius during a layout slide when it is an inline numeric style, so read it from the class.
const RADII: Record<string, number> = { "rounded-lg": 8, "rounded-xl": 12, "rounded-2xl": 16, "rounded-full": 9999 };

/**
 * Selection surface that slides between items sharing `id`. Render it inside the selected item
 * (an item with `neu-item`, so it is `relative isolate` and the indicator sits behind its content).
 */
export function SlidingIndicator({ id, className = "rounded-xl" }: { id: string; className?: string }) {
  const radius = RADII[className.split(" ").find((c) => c in RADII) ?? "rounded-xl"];
  return (
    <motion.span
      layoutId={id}
      aria-hidden
      className={`neu-indicator absolute inset-0 -z-10 ${className}`}
      style={{ borderRadius: radius }}
      transition={spring}
    />
  );
}
