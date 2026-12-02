"use client";

import Lenis from "lenis";
import Snap from "lenis/snap";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** The live Lenis instance, or null while native scrolling is in use (reduced motion, before mount). */
let active: Lenis | null = null;

/**
 * Window-level smooth scroll. Lenis still scrolls the real window, so `useScroll` and the story
 * progress keep reading native `scrollY`. Touch stays native; reduced motion = no Lenis at all.
 * Rendered as a plain pass-through so the tree never remounts when Lenis turns on or off.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname(); // re-run on navigation: the story (snap points) may mount or unmount

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = reduce.matches ? undefined : start();
    };
    sync();
    reduce.addEventListener("change", sync);
    return () => {
      reduce.removeEventListener("change", sync);
      stop?.();
    };
  }, [pathname]);

  return children;
}

function start() {
  const lenis = new Lenis({ duration: 1, easing: easeOutExpo, smoothWheel: true, syncTouch: false, autoRaf: true });
  active = lenis;
  const unsnap = snapStory(lenis);

  // One delegated handler for every in-page link. Lenis reads scroll-padding-top and the target's
  // scroll-margin-top itself, so targets land exactly where native anchors do (below header / phone).
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href^='#']");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const hash = a.getAttribute("href")!;
    const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (hash.length > 1 && !el) return; // unknown id: leave it to the browser
    e.preventDefault();
    if (location.hash !== (hash === "#" ? "" : hash)) history.pushState(null, "", hash);
    // After this event: closing the mobile menu restarts Lenis, which would cancel a scroll begun now.
    requestAnimationFrame(() => lenis.scrollTo(!el || el.id === "top" ? 0 : el, { force: true }));
    if (el) {
      // Keyboard users continue from the target; the sticky header (#top) is only focusable this way.
      if (!el.matches("a[href],button,input,select,textarea,[tabindex]")) {
        el.tabIndex = -1;
        el.style.outline = "none";
      }
      el.focus({ preventScroll: true });
    }
  };
  document.addEventListener("click", onClick);

  return () => {
    document.removeEventListener("click", onClick);
    unsnap?.();
    lenis.destroy();
    if (active === lenis) active = null;
  };
}

/**
 * Soft snap, story only: one point per story stop, at the scroll position where src/lib/story.tsx
 * puts that stop (stop 0 = story start under the header, stop k = chapter k centred on the reading line).
 * Proximity type, so scrolling toward the lower sections is never pulled back unless a stop is within 25% of the viewport.
 */
function snapStory(lenis: Lenis) {
  const story = document.querySelector<HTMLElement>("[data-story]");
  if (!story || !matchMedia("(pointer: fine)").matches) return;
  const snap = new Snap(lenis, { type: "proximity", distanceThreshold: "25%", debounce: 250, duration: 0.6, easing: easeOutCubic });
  let remove: (() => void)[] = [];

  const measure = () => {
    remove.forEach((r) => r());
    const docTop = (r: DOMRect) => r.top + scrollY;
    const canvas = story.querySelector<HTMLElement>("[data-story-canvas]");
    const cs = canvas && getComputedStyle(canvas);
    const stickyTop = parseFloat(cs?.top ?? "") || 0;
    const cr = canvas?.getBoundingClientRect();
    // Same reading line as story.tsx: free area below a full-width sticky canvas, else the viewport centre.
    const covers = cs?.position === "sticky" && cr!.width > innerWidth * 0.6;
    const line = ((covers ? stickyTop + cr!.height : 0) + innerHeight) / 2;
    // Chapter wrappers are not transformed by the entrance animation, unlike the articles inside them.
    const centres = [...story.querySelectorAll("[data-chapter]")].map((c) => {
      const r = c.parentElement!.getBoundingClientRect();
      return docTop(r) + r.height / 2;
    });
    if (!centres.length) return;
    const start = Math.max(0, docTop(story.getBoundingClientRect()) - stickyTop);
    const points = [Math.min(start, centres[0] - 1 - line), ...centres.map((c) => c - line)];
    remove = points.map((p) => snap.add(Math.round(p)));
  };

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(story);
  return () => {
    ro.disconnect();
    snap.destroy();
  };
}

/**
 * Freeze page scrolling without moving it: stops Lenis (which also pauses snap) and hides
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
