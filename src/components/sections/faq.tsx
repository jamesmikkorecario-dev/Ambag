"use client";

import { Mascot } from "@/components/brand/mascot";
import { Accordion } from "@/components/ui/accordion";
import { Section } from "@/components/ui/section";
import { faq } from "@/lib/content";

const items = faq.items.map((f, i) => ({ id: `q${i}`, title: f.q, content: f.a }));

export function Faq() {
  return (
    <Section
      id={faq.id}
      title={faq.title}
      layout="split"
      className="cv [--cv-h:830px] sm:[--cv-h:788px] md:[--cv-h:860px] lg:[--cv-h:775px]"
      aside={<Mascot pose="idle" size={220} className="pointer-events-none size-[180px] xl:size-[220px]" />}
    >
      <Accordion items={items} defaultOpen="q0" />
    </Section>
  );
}
