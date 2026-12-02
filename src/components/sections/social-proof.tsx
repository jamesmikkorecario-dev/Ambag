"use client";

import { motion } from "motion/react";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { proof } from "@/lib/content";
import { reveal } from "@/lib/motion";

export function SocialProof() {
  return (
    <Section id={proof.id} title={proof.title} headingClassName="max-w-[22ch]">
      <motion.div {...reveal(2)} className="neu-inset grid gap-8 rounded-[28px] p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-12">
        <dl className="flex flex-col-reverse gap-3">
          <dt className="text-[0.9375rem] text-muted-foreground">{proof.stat.label}</dt>
          <dd className="flex items-center gap-4">
            <span className="text-[clamp(3rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em] tabular-nums">{proof.stat.value}</span>
            <span aria-hidden className="flex -space-x-2">
              {proof.testimonials.map((t) => (
                <Avatar key={t.name} name={t.name} size="sm" className="ring-2 ring-background" />
              ))}
            </span>
          </dd>
        </dl>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 md:border-l md:border-border md:pl-12">
          {proof.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="text-2xl font-bold tracking-tight tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </motion.div>

      <ul className="mt-8 grid gap-6 lg:grid-cols-3">
        {proof.testimonials.map((t, i) => (
          <motion.li key={t.name} {...reveal(i)} className="flex">
            <Card as="figure" className="relative flex w-full flex-col gap-6">
              <span aria-hidden className="text-accent absolute top-3 right-6 text-[5rem] leading-none font-extrabold opacity-30 select-none">
                &ldquo;
              </span>
              <blockquote className="relative text-[1.0625rem] leading-relaxed text-pretty">{t.quote}</blockquote>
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
