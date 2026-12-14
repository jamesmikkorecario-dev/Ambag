"use client";

import { CodeXml } from "lucide-react";
import { motion } from "motion/react";
import { footer, site } from "@/lib/content";
import { LogoMark } from "@/components/brand/logo";
import { Mascot } from "@/components/brand/mascot";
import { reveal } from "@/lib/motion";

export function SiteFooter() {
  return (
    <footer className="cv [--cv-h:549px] min-[400px]:[--cv-h:495px] sm:[--cv-h:513px] md:[--cv-h:409px] lg:[--cv-h:345px] mx-auto max-w-6xl px-4 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
      <div className="neu-raised flex flex-col gap-6 rounded-[1.75rem] p-5 sm:p-8">
        <motion.div {...reveal()} className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <a href="#" className="flex min-h-11 items-center gap-2.5 text-lg font-extrabold tracking-tight">
            <LogoMark variant="tile" size={40} className="overflow-hidden rounded-[0.875rem]" />
            {site.name}
          </a>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-1">
              {footer.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="neu-item flex min-h-11 items-center justify-center rounded-[0.875rem] px-2 text-center text-[13px] font-semibold whitespace-nowrap min-[360px]:px-4 min-[360px]:text-sm hover:text-accent">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </motion.div>
        <motion.div {...reveal(1)} className="flex flex-col items-center gap-4 border-t border-dashed border-border pt-6">
          <div className="flex items-center justify-center gap-4">
            <Mascot pose="idle" size={48} animated={false} className="shrink-0" />
            <p className="max-w-[65ch] text-sm text-muted-foreground">{footer.note}</p>
          </div>
          <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[13px] text-muted-foreground">
            {footer.legal.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="flex min-h-11 items-center rounded-lg px-2 font-medium hover:text-accent">
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={footer.source.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-medium hover:text-accent"
              >
                <CodeXml aria-hidden className="size-4" />
                {footer.source.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </motion.div>
      </div>
    </footer>
  );
}
