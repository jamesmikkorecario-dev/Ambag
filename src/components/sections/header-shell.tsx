"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-provider";
import { legal, site } from "@/lib/content";

export const linkClass = "neu-item relative isolate flex min-h-11 items-center whitespace-nowrap rounded-[0.875rem] px-3.5 text-sm font-semibold hover:text-accent aria-[current=location]:text-accent";

/** The floating pill shared by the landing page and the auth pages (no motion library, so /sign-in does not ship it). Slots: nav (centre), actions (right), menu (dropdown under the pill). */
export function HeaderShell({ logoHref, nav: navSlot, actions, menu }: { logoHref: string; nav?: ReactNode; actions: ReactNode; menu?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header id="top" className="sticky top-0 z-40 h-(--header-h) bg-background px-4 sm:px-6 lg:px-8">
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
