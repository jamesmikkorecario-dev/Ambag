"use client";

import { motion } from "motion/react";
import { Quote } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { proof } from "@/lib/content";
import { reveal } from "@/lib/motion";

export function SocialProof() {
  return (
    <Section id={proof.id} title={proof.title} headingClassName="max-w-[22ch]" className="cv [--cv-h:1107px] sm:[--cv-h:1140px] md:[--cv-h:980px] lg:[--cv-h:625px]">
      <motion.div {...reveal(2)} className="neu-inset grid gap-8 rounded-[28px] p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-12">
        <dl className="flex flex-col-reverse gap-3">
          <dt className="text-[0.9375rem] text-muted-foreground">{proof.stat.label}</dt>
          <dd className="flex items-center gap-4">
            <span className="text-[clamp(3rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em]">{proof.stat.value}</span>
            <span aria-hidden className="flex -space-x-1">
              {proof.testimonials.map((t) => (
                <Avatar key={t.name} name={t.name} size="sm" className="rounded-full! bg-accent! text-[0.6875rem] text-accent-solid-foreground shadow-none! ring-2 ring-background" />
              ))}
            </span>
          </dd>
        </dl>
        {/* Phones: one row of three with hairline dividers (no orphan stat); sm+: open row; md+: beside the lead stat. */}
        <dl className="grid grid-cols-3 divide-x divide-border border-t border-border pt-6 sm:gap-x-6 sm:divide-x-0 md:border-t-0 md:border-l md:pt-0 md:pl-12">
          {proof.stats.map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col-reverse justify-end gap-1 px-2 first:pl-0 last:pr-0 min-[360px]:px-3 sm:px-0">
              <dt className="text-xs leading-snug text-muted-foreground sm:text-sm">{s.label}</dt>
              <dd className="text-lg font-bold tracking-tight whitespace-nowrap min-[360px]:text-xl sm:text-2xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </motion.div>

      <ul className="mt-8 grid gap-6 lg:grid-cols-3">
        {proof.testimonials.map((t, i) => (
          <motion.li key={t.name} {...reveal(i)} className="flex">
            <Card as="figure" className="flex w-full flex-col gap-6">
              <Quote aria-hidden className="size-8 fill-accent/20 text-accent" />
              <blockquote className="-mt-2 text-[1.0625rem] leading-relaxed text-pretty">{t.quote}</blockquote>
              <figcaption className="mt-auto flex items-center gap-3">
                <Avatar name={t.name} />
                <span className="min-w-0">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-sm text-muted-foreground">{t.role}</span>
                </span>
              </figcaption>
            </Card>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}
