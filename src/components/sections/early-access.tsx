"use client";

import { motion } from "motion/react";
import { earlyAccess } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { EarlyForm } from "./early-form";
import { reveal } from "@/lib/motion";

export function EarlyAccess() {
  return (
    <section
      id="early-access"
      aria-labelledby="early-access-heading"
      className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-6 md:py-28 lg:grid-cols-2 lg:items-stretch lg:gap-16 lg:px-8"
    >
      <div className="flex flex-col">
        <motion.h2
          {...reveal()}
          id="early-access-heading"
          className="text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em]"
        >
          {earlyAccess.title}
        </motion.h2>
        <motion.p {...reveal(1)} className="mt-4 max-w-[46ch] text-[1.0625rem] text-muted-foreground">
          {earlyAccess.body}
        </motion.p>
        <div className="mt-8 hidden flex-1 place-items-center lg:grid">
          <Mascot pose="wave" size={260} className="pointer-events-none size-[200px] xl:size-[260px]" />
        </div>
      </div>
      <motion.div {...reveal(1)} className="min-w-0">
        <EarlyForm />
      </motion.div>
    </section>
  );
}
