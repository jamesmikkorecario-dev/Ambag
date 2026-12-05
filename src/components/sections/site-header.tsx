"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { ArrowLeft, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import { LogoMark } from "@/components/brand/logo";
import { useScrollLock } from "@/components/smooth-scroll";
import { ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { cta, legal, nav, signInLink, site } from "@/lib/content";
import { easeOut } from "@/lib/motion";

const menuLink = "neu-item relative isolate flex min-h-12 items-center whitespace-nowrap rounded-[0.875rem] px-4 font-semibold hover:text-accent aria-[current=location]:text-accent";
const linkClass = "neu-item relative isolate flex min-h-11 items-center whitespace-nowrap rounded-[0.875rem] px-3.5 text-sm font-semibold hover:text-accent aria-[current=location]:text-accent";

/** Which nav section holds the read line. "How it works" spans its heading through the whole story. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    let frame = 0;
    // After a nav click the clicked link stays active until scrolling settles, so the
    // smooth scroll past other sections doesn't flicker their links on the way.
    let pinned = false;
    let idle = 0;
    const update = () => {
      frame = 0;
      if (pinned) return;
      const headerH = document.getElementById("top")?.offsetHeight ?? 0;
      const line = headerH + (innerHeight - headerH) * 0.3;
      const box = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
      const story = box("[data-story]");
      // Each nav link owns its section's box; "How it works" also spans the sticky story below its heading.
      const ranges = nav.map(({ href }): [string, number | undefined, number | undefined] => {
        const b = box(href);
        return [href, b?.top, href === "#how-it-works" && story ? Math.max(story.bottom, b?.bottom ?? 0) : b?.bottom];
      });
      const hit = ranges.find(([, top, bottom]) => top !== undefined && bottom !== undefined && top <= line && line < bottom);
      setActive(hit?.[0] ?? null);
    };
    const schedule = () => {
      if (pinned) {
        clearTimeout(idle);
        idle = window.setTimeout(() => {
          pinned = false;
          schedule();
        }, 180);
        return;
      }
      if (!frame) frame = requestAnimationFrame(update);
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[href^='#']");
      const href = a?.getAttribute("href");
      if (href && nav.some((n) => n.href === href)) {
        setActive(href);
        pinned = true;
        clearTimeout(idle);
        idle = window.setTimeout(() => {
          pinned = false;
          schedule();
        }, 1200); // released earlier by the scroll idle timer once the smooth scroll ends
      }
    };
    update();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    document.addEventListener("click", click);
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      document.removeEventListener("click", click);
      ro.disconnect();
    };
  }, []);
  return active;
}

/** The floating pill shared by the landing page and the auth pages. Slots: nav (centre), actions (right), menu (dropdown under the pill). */
function HeaderShell({ logoHref, nav: navSlot, actions, menu }: { logoHref: string; nav?: ReactNode; actions: ReactNode; menu?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(useScroll().scrollY, "change", (y) => setScrolled(y > 8));

  return (
    <header id="top" className="sticky top-0 z-40 h-(--header-h) bg-background px-3 sm:px-6 lg:px-8">
      <div className="relative mx-auto flex h-full max-w-6xl items-center">
        <div className="relative w-full">
          {/* One elevation at a time: resting and scrolled layers cross-fade by opacity only, never box-shadow. */}
          <span aria-hidden data-on={scrolled || undefined} className="neu-raised-sm pointer-events-none absolute inset-0 rounded-[1.375rem] transition-opacity duration-200 ease-out data-on:opacity-0" />
          <span aria-hidden data-on={scrolled || undefined} className="neu-raised pointer-events-none absolute inset-0 rounded-[1.375rem] opacity-0 transition-opacity duration-200 ease-out data-on:opacity-100" />
          <div className="relative flex h-16 w-full items-center justify-between gap-2 rounded-[1.375rem] p-2">
            <a href={logoHref} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-[0.875rem] pr-2">
              <LogoMark variant="tile" size={40} className="overflow-hidden rounded-[0.875rem]" />
              <span className="text-lg font-extrabold tracking-tight max-[379px]:sr-only">{site.name}</span>
            </a>
            {navSlot}
            <div className="flex items-center gap-2">{actions}</div>
          </div>
        </div>
        {menu}
      </div>
    </header>
  );
}

/** Header for the auth pages: the landing pill with the way back instead of the section nav. */
export function AuthHeader() {
  return (
    <HeaderShell
      logoHref="/"
      actions={
        <>
          <ThemeToggle />
          <Link href="/" className={linkClass}>
            <ArrowLeft aria-hidden className="mr-1.5 size-4" />
            {legal.back}
          </Link>
        </>
      }
    />
  );
}

export function SiteHeader() {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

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

  const links = (cls: string, indicator: string, onClick?: () => void) =>
    nav.map((n) => (
      <a key={n.href} href={n.href} onClick={onClick} aria-current={active === n.href ? "location" : undefined} className={cls}>
        {n.label}
        {active === n.href && <SlidingIndicator id={indicator} className="rounded-[inherit]" />}
      </a>
    ));

  return (
    <HeaderShell
      logoHref="#top"
      nav={
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {links(linkClass, "nav-indicator")}
        </nav>
      }
      actions={
        <>
          <ThemeToggle />
          <IconButton
            ref={button}
            label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
            className="lg:hidden"
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </IconButton>
          <a href={signInLink.href} className={`${linkClass} max-sm:hidden`}>
            {signInLink.label}
          </a>
          <ButtonLink href={cta.href} size="sm" className="min-h-11! rounded-[0.875rem]! px-3! text-[13px]! min-[420px]:px-4! min-[420px]:text-sm!">
            {cta.label}
          </ButtonLink>
        </>
      }
      menu={
        <AnimatePresence>
          {open && (
            <motion.nav
              id={menuId}
              key="menu"
              aria-label="Main"
              data-lenis-prevent
              exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.15, ease: easeOut } }}
              className="neu-raised absolute inset-x-0 top-[calc(100%-0.5rem)] flex flex-col gap-1 rounded-[1.375rem] p-2 lg:hidden"
            >
              {links(menuLink, "nav-indicator-mobile", close)}
              {/* Below sm the header row has no room for it. */}
              <a href={signInLink.href} className={`${menuLink} sm:hidden`}>
                {signInLink.label}
              </a>
            </motion.nav>
          )}
        </AnimatePresence>
      }
    />
  );
}
