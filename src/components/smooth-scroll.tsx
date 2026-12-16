"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { setActiveLenis } from "./scroll-lock";

const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

/**
 * Window-level smooth scroll. Lenis still scrolls the real window, so `useScroll` and the story
 * progress keep reading native `scrollY`. Touch stays native; reduced motion = no Lenis at all.
 * The tree never remounts when Lenis turns on or off.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname(); // re-run on navigation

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

  // Motion's reduced-motion setting is only needed on the landing page, so only it ships the library.
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

function start() {
  const lenis = new Lenis({ duration: 1, easing: easeOutExpo, smoothWheel: true, syncTouch: false, autoRaf: true });
  setActiveLenis(lenis);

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
    lenis.destroy();
    setActiveLenis(null);
  };
}
