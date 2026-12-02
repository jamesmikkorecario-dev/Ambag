"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import { LogoMark } from "@/components/brand/logo";
import { useScrollLock } from "@/components/smooth-scroll";
import { ButtonLink } from "@/components/ui/button";
import { cta, nav, site } from "@/lib/content";
import { easeOut } from "@/lib/motion";

const linkClass = "neu-ghost flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold hover:text-accent";

/** Which nav section is in view. Chapters count as "How it works". */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const map = new Map<Element, string>();
    for (const n of nav) {
      const el = document.querySelector(n.href);
      if (el) map.set(el, n.href);
    }
    document.querySelectorAll("[data-chapter]").forEach((el) => map.set(el, "#how-it-works"));
    const live = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) live.add(e.target);
          else live.delete(e.target);
        }
        const hrefs = new Set([...live].map((el) => map.get(el)));
        setActive(nav.find((n) => hrefs.has(n.href))?.href ?? null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    map.forEach((_, el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

export function SiteHeader() {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(useScroll().scrollY, "change", (y) => setScrolled(y > 8));
  useScrollLock(open);

  const close = () => setOpen(false);

  // Escape returns focus to the menu button; link clicks leave focus to the anchor navigation.

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = (cls: string, onClick?: () => void) =>
    nav.map((n) => (
      <a key={n.href} href={n.href} onClick={onClick} aria-current={active === n.href ? "location" : undefined} className={cls}>
        {n.label}
      </a>
    ));

  return (
    <header id="top" className="sticky top-0 z-40 h-(--header-h) bg-background px-3 sm:px-6 lg:px-8">
      <div className="relative mx-auto flex h-full max-w-6xl items-center">
        <div className="relative w-full">
          {/* One elevation at a time: resting and scrolled layers cross-fade by opacity only, never box-shadow. */}
          <span aria-hidden data-on={scrolled || undefined} className="neu-raised-sm pointer-events-none absolute inset-0 rounded-full transition-opacity duration-200 ease-out data-on:opacity-0" />
          <span aria-hidden data-on={scrolled || undefined} className="neu-raised pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-200 ease-out data-on:opacity-100" />
        <div className="relative flex h-14 w-full items-center justify-between gap-2 rounded-full px-1.5 md:pr-2 md:pl-2.5">
          <a href="#top" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full pr-2">
            <LogoMark variant="tile" size={40} />
            <span className="text-lg font-extrabold tracking-tight max-[379px]:sr-only">{site.name}</span>
          </a>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links(linkClass)}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              ref={button}
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((o) => !o)}
              className="neu-pressable grid size-11 shrink-0 place-items-center rounded-full md:hidden"
            >
              <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
              {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </button>
            <ButtonLink href={cta.href} size="sm" className="min-h-11! px-3! text-[13px]! min-[380px]:px-4! min-[380px]:text-sm!">
              {cta.label}
            </ButtonLink>
          </div>
        </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.nav
              id={menuId}
              key="menu"
              aria-label="Main"
              data-lenis-prevent
              exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.15, ease: easeOut } }}
              className="neu-raised absolute inset-x-0 top-[calc(100%-0.5rem)] flex flex-col gap-1 rounded-3xl p-2 md:hidden"
            >
              {links("neu-ghost flex min-h-12 items-center rounded-2xl px-4 font-semibold hover:text-accent", close)}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
