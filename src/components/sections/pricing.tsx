"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { pricing } from "@/lib/content";
import { reveal } from "@/lib/motion";

export function Pricing() {
  return (
    <Section id={pricing.id} title={pricing.title} body={pricing.body} className="cv [--cv-h:1008px] sm:[--cv-h:1040px] md:[--cv-h:600px] lg:[--cv-h:610px]">
      <ul className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
        {pricing.tiers.map((tier, i) => (
          <motion.li key={tier.id} {...reveal(i)} className="flex">
            <Card
              as="article"
              aria-labelledby={`tier-${tier.id}`}
              className={`flex w-full flex-col gap-6 ${tier.featured ? "outline-accent/30 outline-2" : ""}`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex min-h-7 items-center justify-between gap-3">
                  <h3 id={`tier-${tier.id}`} className="text-xl font-bold tracking-tight">
                    {tier.name}
                  </h3>
                  {tier.featured ? (
                    <span className="rounded-full bg-accent text-accent-solid-foreground px-3 py-1 text-xs font-semibold whitespace-nowrap">{tier.badge}</span>
                  ) : null}
                </div>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-5xl leading-none font-extrabold tracking-[-0.04em] tabular-nums">{tier.price}</span>
                  <span className="text-muted-foreground"> {tier.period}</span>
                </p>
                <p className="text-muted-foreground">{tier.blurb}</p>
              </div>
              <ul className="flex flex-1 flex-col gap-3">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <Check aria-hidden className="text-success mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <ButtonLink href={tier.cta.href} variant={tier.featured ? "primary" : "soft"} className="w-full whitespace-normal text-center">
                {tier.cta.label}
              </ButtonLink>
            </Card>
          </motion.li>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm text-muted-foreground">{pricing.note}</p>
    </Section>
  );
}
