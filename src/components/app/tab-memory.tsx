"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const read = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage blocked: the state just doesn't survive
  }
};
const write = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {}
};

/** `useState` for a string that outlives the page: it survives leaving the tab and coming back (per browser tab, no server). SSR and hydration see `initial`. */
export function useSessionState(key: string, initial: string) {
  const value = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => void listeners.delete(cb)),
    () => read(key) ?? initial,
    () => initial,
  );
  const set = useCallback((next: string) => {
    write(key, next);
    listeners.forEach((cb) => cb());
  }, [key]);
  return [value, set] as const;
}

const scrollKey = (path: string) => `ambag:scroll:${path}`;
const INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Puts the page at `y` once it is tall enough, and keeps it there while content streams in (or Next's own scroll-to-top lands). A touch, wheel or key press hands control back. */
function restore(y: number) {
  const start = performance.now();
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    INPUT.forEach((type) => removeEventListener(type, stop));
  };
  const tick = () => {
    const over = performance.now() - start > 1500;
    if ((over || document.documentElement.scrollHeight - innerHeight >= y) && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: "instant" });
    if (over) stop();
    else raf = requestAnimationFrame(tick);
  };
  INPUT.forEach((type) => addEventListener(type, stop, { passive: true }));
  tick();
  return stop;
}

/**
 * iOS tab-bar behaviour for the app's tab roots. Links marked `data-app-tab="<root>"`:
 * - leaving a root by any link remembers its scroll; coming back through a tab link restores it (a first visit starts at top);
 * - tapping the tab you are on scrolls to top; from a page under it, goes to the root (and its remembered scroll).
 * Back/forward are left to Next.
 */
export function useTabMemory(roots: readonly string[]) {
  const pathname = usePathname();
  const pending = useRef<string | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a[href]");
      if (!link) return;
      const here = location.pathname;
      const tab = link.getAttribute("data-app-tab");
      if (tab === here) {
        e.preventDefault();
        if (scrollY > 0) scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        return;
      }
      if (roots.includes(here)) write(scrollKey(here), String(Math.round(scrollY)));
      pending.current = tab;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [roots]);

  useEffect(() => {
    if (pending.current !== pathname) return;
    pending.current = null;
    const y = Number(read(scrollKey(pathname)));
    if (y > 0) return restore(y);
  }, [pathname]);
}
