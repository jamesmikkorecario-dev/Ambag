"use client";

import { motion } from "motion/react";
import { footer, site } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { reveal } from "./reveal";

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-5 pt-10 pb-12 sm:px-6 lg:px-8">
      <motion.div {...reveal()} className="flex flex-col gap-6 border-t border-dashed border-border pt-10 md:flex-row md:items-center md:justify-between">
        <a href="#" className="flex min-h-11 items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <span aria-hidden className="neu-raised-sm grid size-9 place-items-center rounded-xl text-accent">
            A
          </span>
          {site.name}
        </a>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {footer.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-flex min-h-11 items-center text-sm font-semibold hover:text-accent">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </motion.div>
      <motion.div {...reveal(1)} className="mt-6 flex items-center gap-3">
        <Mascot pose="idle" size={40} animated={false} className="shrink-0" />
        <p className="max-w-[65ch] text-sm text-muted-foreground">{footer.note}</p>
      </motion.div>
    </footer>
  );
}
