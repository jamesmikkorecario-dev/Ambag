"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Mascot } from "@/components/brand/mascot";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { pricing } from "@/lib/content";
import { reveal } from "@/lib/motion";

export function Pricing() {
  const { plan } = pricing;
  return (
    <Section
      id={pricing.id}
      title={pricing.title}
      body={pricing.body}
      layout="split"
      aside={<Mascot pose="cheer" size={220} className="pointer-events-none size-[180px] xl:size-[220px]" />}
      className="cv [--cv-h:900px] sm:[--cv-h:785px] md:[--cv-h:857px] lg:[--cv-h:720px]"
    >
      <motion.div {...reveal()}>
        <Card as="article" aria-labelledby="plan-name" className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <h3 id="plan-name" className="text-xl font-bold tracking-tight">
              {plan.name}
            </h3>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <del className="text-2xl font-bold text-muted-foreground decoration-accent decoration-2">
                <span className="sr-only">{plan.laterLabel}</span>
                <span aria-hidden>{plan.later}</span>
              </del>
              <span className="text-5xl leading-none font-extrabold tracking-[-0.04em] tabular-nums">{plan.price}</span>
              <span className="text-muted-foreground"> {plan.period}</span>
            </p>
            <p className="text-sm text-muted-foreground">{plan.laterNote}</p>
            <p className="text-muted-foreground">{plan.blurb}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-3">
                <Check aria-hidden className="text-success mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <ButtonLink href={plan.cta.href} className="w-full text-center">
            {plan.cta.label}
          </ButtonLink>
        </Card>
      </motion.div>
    </Section>
  );
}
