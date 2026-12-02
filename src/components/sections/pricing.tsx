"use client";

import { Section } from "@/components/ui/section";
import { pricing } from "@/lib/content";

// Stub from Main's contract; replaced by its owning worker.
export function Pricing() {
  return <Section id={pricing.id} title={pricing.title}>{null}</Section>;
}
