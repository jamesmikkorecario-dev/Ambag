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
    <Section id={pricing.id} title={pricing.title} body={pricing.body} className="cv [--cv-h:1525px] sm:[--cv-h:1387px] md:[--cv-h:984px] lg:[--cv-h:959px]">
      <div className="grid gap-6 md:grid-cols-2">
        {pricing.plans.map((plan, i) => {
          const headingId = `plan-${plan.id}`;
          return (
            <motion.div key={plan.id} {...reveal(i)} className="flex">
              <Card
                as="article"
                aria-labelledby={headingId}
                // The org deal is the one to notice: an accent outline (full border, not a side stripe; box-shadow rings lose to the neumorphic shadow).
                className={`flex w-full flex-col gap-6 ${"badge" in plan ? "outline-2 -outline-offset-2 outline-accent/50" : ""}`}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 id={headingId} className="text-xl font-bold tracking-tight">
                      {plan.name}
                    </h3>
                    {"badge" in plan ? (
                      <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-bold text-accent">{plan.badge}</span>
                    ) : null}
                  </div>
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
                  {"laterNote" in plan ? <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-foreground">{plan.laterNote}</p> : null}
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
