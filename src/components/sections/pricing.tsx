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
    <Section id={pricing.id} title={pricing.title} body={pricing.body} className="cv [--cv-h:1441px] sm:[--cv-h:1323px] md:[--cv-h:920px] lg:[--cv-h:915px]">
      <div className="grid gap-6 md:grid-cols-2">
        {pricing.plans.map((plan, i) => {
          const headingId = `plan-${plan.id}`;
          return (
            <motion.div key={plan.id} {...reveal(i)} className="flex">
              <Card
                as="article"
                aria-labelledby={headingId}
                // The org deal is the focus: a flat accent tint with a soft drop shadow, set apart from the raised Barkada card.
                className={`flex w-full flex-col gap-6 ${"featured" in plan ? "bg-accent-soft! shadow-[0_14px_36px_var(--shade)]!" : ""}`}
              >
                <div className="flex flex-col gap-4">
                  <h3 id={headingId} className="text-xl font-bold tracking-tight">
                    {plan.name}
                  </h3>
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    {"later" in plan ? (
                      <del className="text-2xl font-bold text-muted-foreground decoration-accent decoration-2">
                        <span className="sr-only">{plan.laterLabel}</span>
                        <span aria-hidden>{plan.later}</span>
                      </del>
                    ) : null}
                    <span className="text-5xl leading-none font-extrabold tracking-[-0.04em] tabular-nums">{plan.price}</span>
                    <span className="text-muted-foreground"> {plan.period}</span>
                  </p>
                  {"laterNote" in plan ? <p className="text-sm font-semibold text-accent">{plan.laterNote}</p> : null}
                  <p className="text-muted-foreground">{plan.blurb}</p>
                </div>
                <ul className="flex flex-1 flex-col gap-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-3">
                      <Check aria-hidden className="text-success mt-0.5 size-5 shrink-0" strokeWidth={2.5} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2">
                  <ButtonLink href={plan.cta.href} variant={"later" in plan ? "primary" : "soft"} className="w-full text-center">
                    {plan.cta.label}
                  </ButtonLink>
                  <p className="text-center text-sm text-muted-foreground">{plan.fine}</p>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </Section>
  );
}
