"use client";

import { motion } from "motion/react";
import { ArrowDown, Receipt } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/lib/content";
import { duration, easeOut } from "@/lib/motion";
import { stopMin } from "./story-layout";

const badges = [
  <span key="g" aria-hidden className="grid size-5 place-items-center rounded-md bg-accent text-[0.625rem] font-bold text-accent-solid-foreground">G</span>,
  <span key="m" aria-hidden className="grid size-5 place-items-center rounded-md bg-success text-[0.625rem] font-bold text-background">M</span>,
  <span key="r" aria-hidden className="grid size-5 place-items-center rounded-md bg-foreground text-background"><Receipt className="size-3" /></span>,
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
        className="text-[clamp(2.75rem,7vw+0.5rem,5rem)] leading-[0.98] font-extrabold tracking-[-0.045em]"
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
      {/* Not interactive, so not raised: a quiet feature line instead of button-like chips. */}
      <motion.div {...group(4)} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-mono text-xs tracking-wide text-muted-foreground">{hero.chipsLabel}</span>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-foreground">
          {hero.chips.map((chip, i) => (
            <li key={chip} className="flex items-center gap-2 whitespace-nowrap">
              {i > 0 && <span aria-hidden className="mr-2 hidden h-4 w-px bg-border sm:block" />}
              {badges[i]}
              {chip}
            </li>
          ))}
        </ul>
      </motion.div>
      <Mascot pose="wave" size={140} className="pointer-events-none mx-auto my-8 size-[120px] shrink-0 min-[360px]:size-[140px] sm:hidden" />
    </div>
  );
}
