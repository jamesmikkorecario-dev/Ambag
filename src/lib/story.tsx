"use client";

import { useMotionValue, useMotionValueEvent, useScroll, type MotionValue } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { STOPS } from "./content";

/**
 * Scroll story contract shared by the 3D scene and the page sections.
 *
 * The story wrapper spans the hero plus the four chapters. Native scroll drives it (no scroll-jacking).
 * - `progress`: 0..1. Stop i sits exactly at i / (STOPS.length - 1): stop 0 = top of the story,
 *   stop k = chapter k centred in the reading area. Between stops it interpolates linearly, so uneven
 *   block heights never misalign the phone. Read it in useFrame / useTransform; it never re-renders React.
 * - `stop`: nearest stop index (0 = hero overview, 1..4 = chapters). React state; changes only at boundaries.
 *
 * Reading area: the viewport below the header, minus the sticky canvas when it sits on top (below lg).
 */
type Story = { progress: MotionValue<number>; stop: number };

const StoryContext = createContext<Story | null>(null);
const LAST = STOPS.length - 1;

export function StoryProvider({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const anchors = useRef<number[]>([]);
  const progress = useMotionValue(0);
  const { scrollY } = useScroll();
  const [stop, setStop] = useState(0);

  // Reading line, in viewport px (see `readingLine`). Measured per layout, not per scroll event.
  const lineOffset = useRef(0);
  const measureLine = () => {
    lineOffset.current = readingLine(ref.current ?? document);
  };

  const update = (y: number) => {
    const a = anchors.current;
    if (a.length < 2) return;
    const line = y + lineOffset.current;
    let u = 0;
    if (line >= a[LAST]) u = LAST;
    else if (line > a[0]) {
      const i = a.findIndex((v, k) => line >= v && line < a[k + 1]);
      u = i + (line - a[i]) / (a[i + 1] - a[i]);
    }
    progress.set(u / LAST);
    const next = Math.round(u);
    setStop((s) => (s === next ? s : next));
  };

  useMotionValueEvent(scrollY, "change", update);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      measureLine();
      const docTop = (r: DOMRect) => r.top + scrollY.get();
      // Measure each chapter's stop wrapper: the article itself starts translated by its reveal animation.
      const chapters = [...el.querySelectorAll("[data-chapter]")].map((c) => {
        const r = (c.parentElement ?? c).getBoundingClientRect();
        return docTop(r) + r.height / 2;
      });
      // Stop 0: the reading line at the scroll position where the story starts (its top under the sticky header).
      const canvas = el.querySelector("[data-story-canvas]");
      const stickyTop = canvas ? parseFloat(getComputedStyle(canvas).top) || 0 : 0;
      const start = Math.max(0, docTop(el.getBoundingClientRect()) - stickyTop);
      anchors.current = [Math.min(start + lineOffset.current, chapters[0] - 1), ...chapters];
      update(scrollY.get());
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measure once per mount; ResizeObserver handles layout changes
  }, []);

  return (
    <StoryContext value={{ progress, stop }}>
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

/**
 * Reading line, in viewport px: centre of the free area. A sticky canvas spanning most of the width sits above the
 * text (below lg); once stuck its bottom is constant. On lg the canvas sits beside the text, so it is the viewport centre.
 */
export function readingLine(root: ParentNode = document) {
  const canvas = root.querySelector("[data-story-canvas]");
  const r = canvas?.getBoundingClientRect();
  const style = canvas ? getComputedStyle(canvas) : null;
  const covers = r && style && r.width > innerWidth * 0.6 && style.position === "sticky";
  return ((covers ? (parseFloat(style.top) || 0) + r.height : 0) + innerHeight) / 2;
}
