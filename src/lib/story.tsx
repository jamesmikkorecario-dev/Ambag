"use client";

import { useMotionValueEvent, useScroll, type MotionValue } from "motion/react";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { STOPS } from "./content";

/**
 * Scroll story contract shared by the 3D scene and the page sections.
 *
 * The story wrapper spans the hero plus the four chapters. Native scroll drives it (no scroll-jacking).
 * - `progress`: 0..1 across the wrapper (scroll start of wrapper at viewport top → wrapper end at viewport bottom).
 *   Stop i sits at progress i / (STOPS.length - 1). Read it in useFrame / useTransform; it never re-renders React.
 * - `stop`: nearest stop index (0 = hero overview, 1..4 = chapters). React state; changes only at boundaries.
 */
type Story = { progress: MotionValue<number>; stop: number };

const StoryContext = createContext<Story | null>(null);

export function StoryProvider({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [stop, setStop] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const next = Math.round(p * (STOPS.length - 1));
    setStop((s) => (s === next ? s : next));
  });
  return (
    <StoryContext value={{ progress: scrollYProgress, stop }}>
      <div ref={ref} data-story className={className}>
        {children}
      </div>
    </StoryContext>
  );
}

export function useStory(): Story {
  const story = useContext(StoryContext);
  if (!story) throw new Error("useStory must be used inside <StoryProvider>");
  return story;
}
