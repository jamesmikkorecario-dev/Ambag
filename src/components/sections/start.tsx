import { SplitScene } from "@/components/brand/split-scene";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { start } from "@/lib/content";

export function Start() {
  return (
    <div className="cv [--cv-h:454px] sm:[--cv-h:377px] md:[--cv-h:442px] lg:[--cv-h:459px] px-3 pb-6 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-[72rem] rounded-[2.5rem] bg-[color-mix(in_oklab,var(--accent)_6%,var(--background))] shadow-[var(--neu-inset)]">
        <Section
          id={start.id}
          title={start.title}
          body={start.body}
          bodyClassName="max-w-[46ch]"
          headingClassName="max-w-[18ch]"
          className="!py-14 md:!py-20"
        >
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href={start.primary.href}>{start.primary.label}</ButtonLink>
            <ButtonLink href={start.secondary.href} variant="soft">
              {start.secondary.label}
            </ButtonLink>
          </div>
        </Section>
        {/* Decorative vignette in the free space beside the text; lg and up only, the CTAs are the point on phones. */}
        <SplitScene className="pointer-events-none absolute top-1/2 right-8 hidden w-[360px] -translate-y-1/2 lg:block xl:right-12 xl:w-[490px]" />
      </div>
    </div>
  );
}
