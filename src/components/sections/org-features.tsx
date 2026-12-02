"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { FileSpreadsheet, HandCoins, ShieldCheck, Wallet } from "lucide-react";
import { useRef, useState } from "react";
import { orgs } from "@/lib/content";
import { softSpring } from "@/lib/motion";
import { OrgDialog } from "./org-dialog";
import { reveal } from "./reveal";

const icons = { budgets: Wallet, dues: HandCoins, export: FileSpreadsheet, roles: ShieldCheck } as const;

export function OrgFeatures() {
  const reduce = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const active = orgs.features.find((f) => f.id === openId);

  function close() {
    const id = openId;
    setOpenId(null);
    // The card is visible again after this commit; return focus without scrolling.
    requestAnimationFrame(() => id && triggers.current[id]?.focus({ preventScroll: true }));
  }

  return (
    <section
      id="for-orgs"
      aria-labelledby="for-orgs-heading"
      className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28 lg:px-8"
    >
      <motion.h2
        {...reveal()}
        id="for-orgs-heading"
        className="max-w-[18ch] text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em]"
      >
        {orgs.title}
      </motion.h2>
      <motion.p {...reveal(1)} className="mt-4 max-w-[65ch] text-[1.0625rem] text-muted-foreground">
        {orgs.body}
      </motion.p>

      <LayoutGroup>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {orgs.features.map((f, i) => {
            const Icon = icons[f.id];
            return (
              // Lift via the `translate` property so it never fights motion's transform (entrance, layout morph).
              <motion.li
                key={f.id}
                {...reveal(i)}
                className="group flex transition-[translate] duration-150 ease-out motion-safe:hover:-translate-y-[3px]"
              >
                <motion.button
                  ref={(el) => {
                    triggers.current[f.id] = el;
                  }}
                  type="button"
                  layoutId={reduce ? undefined : f.id}
                  transition={softSpring}
                  style={{ borderRadius: "1.75rem" }}
                  onClick={() => setOpenId(f.id)}
                  className={`neu-pressable flex w-full flex-col items-start gap-3 p-6 text-left ${openId === f.id ? "invisible" : ""}`}
                >
                  <span
                    aria-hidden
                    className="neu-inset grid size-12 place-items-center rounded-2xl text-accent transition-[translate] duration-150 ease-out motion-safe:group-hover:translate-x-0.5"
                  >
                    <Icon className="size-6" />
                  </span>
                  <span className="mt-1 text-[1.25rem] font-bold tracking-[-0.02em]">{f.title}</span>
                  <span className="text-muted-foreground">{f.summary}</span>
                  <span className="mt-auto pt-2 font-mono text-xs font-medium text-accent">{f.stat}</span>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>

        <AnimatePresence>
          {active ? (
            <OrgDialog
              key={active.id}
              layoutId={active.id}
              title={active.title}
              icon={(() => {
                const Icon = icons[active.id];
                return <Icon />;
              })()}
              onClose={close}
            >
              <p>{active.detail}</p>
              <p className="mt-4 font-mono text-xs font-medium text-accent">{active.stat}</p>
            </OrgDialog>
          ) : null}
        </AnimatePresence>
      </LayoutGroup>
    </section>
  );
}
