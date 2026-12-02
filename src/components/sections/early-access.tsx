"use client";

import { earlyAccess } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { Section } from "@/components/ui/section";
import { EarlyForm } from "./early-form";

export function EarlyAccess() {
  return (
    <Section
      id="early-access"
      title={earlyAccess.title}
      body={earlyAccess.body}
      bodyClassName="max-w-[46ch]"
      layout="split"
      aside={<Mascot pose="wave" size={260} className="pointer-events-none size-[200px] xl:size-[260px]" />}
    >
      <EarlyForm />
    </Section>
  );
}
