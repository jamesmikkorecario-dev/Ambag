"use client";

import type Lenis from "lenis";
import { useEffect } from "react";

/** The live Lenis instance, or null while native scrolling is in use (reduced motion, before mount, or any page without smooth scroll). Type-only import: Lenis itself loads only where smooth-scroll.tsx does. */
let active: Lenis | null = null;
export const setActiveLenis = (lenis: Lenis | null) => {
  active = lenis;
};

/** Scroll the window to `y`: smooth through Lenis when it runs, an instant jump otherwise (reduced motion). */
export function scrollToY(y: number) {
  if (active) active.scrollTo(y, { force: true });
  else window.scrollTo({ top: y });
}

/**
 * Freeze page scrolling without moving it: stops Lenis and hides
 * overflow on <html> with a stable scrollbar gutter, so layout and scrollY stay put.
 */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const lenis = active;
    const html = document.documentElement;
    const y = window.scrollY;
    const hash = location.hash;
    const prev = [html.style.overflow, html.style.scrollbarGutter];
    html.style.scrollbarGutter = "stable";
    html.style.overflow = "hidden";
    lenis?.stop();
    return () => {
      [html.style.overflow, html.style.scrollbarGutter] = prev;
      // Layout under the lock (e.g. a card hidden behind its dialog) can shift scrollY: put it back exactly,
      // unless the lock ended by navigating to an anchor (menu link), and sync Lenis to avoid a stale target.
      if (location.hash === hash) window.scrollTo(0, y);
      lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
      lenis?.start();
    };
  }, [locked]);
}
