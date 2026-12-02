"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { reveal } from "@/lib/motion";

/** Section title block: motion h2 (id `${id}-heading`) + optional lede, both with reveal(). */
export function SectionHeading({
  id,
  title,
  body,
  bodyClassName = "max-w-[65ch]",
  className = "",
}: {
  id: string;
  title: ReactNode;
  body?: ReactNode;
  bodyClassName?: string;
  className?: string;
}) {
  return (
    <>
      <motion.h2
        {...reveal()}
        id={`${id}-heading`}
        className={`text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em] ${className}`}
      >
        {title}
      </motion.h2>
      {body ? (
        <motion.p {...reveal(1)} className={`mt-4 text-[1.0625rem] text-muted-foreground ${bodyClassName}`}>
          {body}
        </motion.p>
      ) : null}
    </>
  );
}

const frame = "mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28 lg:px-8";
const splits = {
  split: "grid gap-12 lg:grid-cols-2 lg:items-stretch lg:gap-16",
  "split-wide": "grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16",
} as const;

/**
 * Page section with the standard container and heading wiring (aria-labelledby the heading).
 * "stack": heading, then children. "split" / "split-wide": heading (+ `aside`, lg only) beside children.
 * `headingClassName` is applied to the h2 (e.g. a max-width).
 */
export function Section({
  id,
  title,
  body,
  bodyClassName,
  headingClassName,
  layout = "stack",
  aside,
  className = "",
  children,
}: {
  id: string;
  title: ReactNode;
  body?: ReactNode;
  bodyClassName?: string;
  headingClassName?: string;
  layout?: "stack" | "split" | "split-wide";
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const heading = <SectionHeading id={id} title={title} body={body} bodyClassName={bodyClassName} className={headingClassName} />;
  if (layout === "stack")
    return (
      <section id={id} aria-labelledby={`${id}-heading`} className={`${frame} ${className}`}>
        {heading}
        <div className="mt-12">{children}</div>
      </section>
    );
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={`${frame} ${splits[layout]} ${className}`}>
      <div className="flex flex-col">
        {heading}
        {aside ? <div className="mt-8 hidden flex-1 place-items-center lg:grid">{aside}</div> : null}
      </div>
      <motion.div {...reveal(1)} className="min-w-0">
        {children}
      </motion.div>
    </section>
  );
}
