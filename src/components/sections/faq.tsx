"use client";

import { Section } from "@/components/ui/section";
import { faq } from "@/lib/content";

// Stub from Main's contract; replaced by its owning worker.
export function Faq() {
  return <Section id={faq.id} title={faq.title}>{null}</Section>;
}
