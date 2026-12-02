"use client";

import { Section } from "@/components/ui/section";
import { proof } from "@/lib/content";

// Stub from Main's contract; replaced by its owning worker.
export function SocialProof() {
  return <Section id={proof.id} title={proof.title}>{null}</Section>;
}
