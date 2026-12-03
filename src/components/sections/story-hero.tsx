"use client";

import { motion } from "motion/react";
import { ArrowDown, Receipt, Smartphone, Wallet } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { stopMin } from "./story-layout";

// One icon language for all three features: 28px tiles, same shape, same icon size.
const tile = "grid size-7 shrink-0 place-items-center rounded-lg [&_svg]:size-4";
const badges = [
  <span key="g" aria-hidden className={`${tile} bg-accent text-accent-solid-foreground`}><Wallet /></span>,
  <span key="m" aria-hidden className={`${tile} bg-success text-background`}><Smartphone /></span>,
  <span key="r" aria-hidden className={`${tile} bg-foreground text-background`}><Receipt /></span>,
];

export function StoryHero() {
  // One-time staggered entrance in small groups; reduced motion = plain fade.
  const group = (i: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: duration.slow, ease: easeOut, delay: i * 0.06 },
  });

  return (
    <div className={`flex flex-col justify-center gap-6 py-8 ${stopMin}`}>
      <motion.div {...group(0)} className="flex items-center gap-3">
        <p className="neu-inset inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 font-mono text-[0.6875rem] font-medium tracking-wide whitespace-nowrap text-muted-foreground sm:px-4 sm:text-xs">
          <span aria-hidden className="size-2 rounded-full bg-accent" />
          {hero.eyebrow}
        </p>
        {/* Negative margin keeps the row at pill height so the h1 doesn't drop. */}
        <Mascot pose="wave" size={112} className="pointer-events-none -my-9 hidden size-[88px] shrink-0 sm:block lg:size-28" />
      </motion.div>
      <motion.h1
        {...group(1)}
        className="text-[clamp(2.75rem,7vw+0.5rem,5rem)] leading-[1.06] font-extrabold tracking-[-0.045em]"
      >
        {hero.titleParts[0]}
        <span className="text-accent">{hero.titleParts[1]}</span>
        {hero.titleParts[2]}
      </motion.h1>
      <motion.p {...group(2)} className="max-w-[46ch] text-lg text-muted-foreground">
        {hero.body}
      </motion.p>
      <motion.div {...group(3)} className="flex flex-wrap gap-3">
        <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
        <ButtonLink href={hero.secondary.href} variant="soft" className="group">
          {hero.secondary.label}
          <ArrowDown aria-hidden className="transition-transform duration-(--dur-base) ease-out group-hover:translate-y-0.5" />
        </ButtonLink>
      </motion.div>
      {/* Passive feature pills: inset (pressed-in), never raised, so they don't read as buttons.
          Below sm: 3 equal cards (icon over short label) so all three stay on one row; sm+: inline chips with full labels. */}
      <motion.div {...group(4)} className="flex flex-col gap-3">
        <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{hero.chipsLabel}</span>
        <ul className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
          {hero.chips.map((chip, i) => (
            <li
              key={chip}
              className="neu-inset flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-xs font-medium whitespace-nowrap sm:flex-row sm:gap-2 sm:py-1.5 sm:pr-3.5 sm:pl-1.5 sm:text-sm"
            >
              {badges[i]}
              <span className="sm:hidden">{hero.chipsShort[i]}</span>
              <span className="hidden sm:inline">{chip}</span>
            </li>
          ))}
        </ul>
      </motion.div>
      <Mascot pose="wave" size={140} className="pointer-events-none mx-auto my-8 size-[120px] shrink-0 min-[360px]:size-[140px] sm:hidden" />
    </div>
  );
}
