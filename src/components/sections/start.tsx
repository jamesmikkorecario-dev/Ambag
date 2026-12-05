import { SplitPeek, SplitScene } from "@/components/brand/split-scene";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { start } from "@/lib/content";

export function Start() {
  return (
    <div className="cv [--cv-h:542px] min-[400px]:[--cv-h:454px] min-[500px]:[--cv-h:456px] sm:[--cv-h:460px] md:[--cv-h:442px] lg:[--cv-h:459px] px-3 pb-6 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-[72rem] overflow-hidden rounded-[2.5rem] bg-[color-mix(in_oklab,var(--accent)_6%,var(--background))] shadow-[var(--neu-inset)]">
        <Section
          id={start.id}
          title={start.title}
          body={start.body}
          bodyClassName="max-w-[46ch]"
          headingClassName="max-w-[18ch]"
          className="!py-14 !pb-36 min-[400px]:max-[499px]:!pb-14 md:!py-20"
        >
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href={start.primary.href}>{start.primary.label}</ButtonLink>
            <ButtonLink href={start.secondary.href} variant="soft">
              {start.secondary.label}
            </ButtonLink>
          </div>
        </Section>
        {/* Decorative vignettes: below lg Baryada peeks in from the right edge, level with the buttons where the stacked buttons
            leave room (400-499px; width tracks that free space) and from md; elsewhere in a strip below them. From lg the table scene. */}
        <SplitPeek className="pointer-events-none absolute right-0 bottom-3 w-[240px] min-[400px]:max-[499px]:bottom-14 min-[400px]:max-[499px]:w-[min(240px,calc(120vw-332px))] md:bottom-20 md:w-[280px] lg:hidden" />
        <SplitScene className="pointer-events-none absolute top-1/2 right-8 hidden w-[360px] -translate-y-1/2 lg:block xl:right-12 xl:w-[490px]" />
      </div>
    </div>
  );
}
