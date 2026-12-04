"use client";

import { earlyAccess } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { Section } from "@/components/ui/section";
import { EarlyForm } from "./early-form";

export function EarlyAccess() {
  return (
    <div className="cv [--cv-h:795px] sm:[--cv-h:785px] md:[--cv-h:840px] lg:[--cv-h:685px] px-3 pb-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[72rem] rounded-[2.5rem] bg-[color-mix(in_oklab,var(--accent)_6%,var(--background))] shadow-[var(--neu-inset)]">
        <Section
          id="early-access"
          title={earlyAccess.title}
          body={earlyAccess.body}
          bodyClassName="max-w-[46ch]"
          layout="split"
          className="!py-14 md:!py-20"
          aside={<Mascot pose="wave" size={260} className="pointer-events-none size-[200px] xl:size-[260px]" />}
        >
          <EarlyForm />
        </Section>
      </div>
    </div>
  );
}
