import { Mascot } from "@/components/brand/mascot";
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
        {/* Walks a loop in the free space (globals.css `walk-*`): x and y run as two sine-like eases a quarter cycle
            apart, which traces an ellipse; it shrinks toward the back and turns to face the way it walks. */}
        <div aria-hidden className="pointer-events-none absolute right-16 bottom-10 hidden [--walk-h:44px] [--walk-w:150px] lg:block xl:right-24 xl:[--walk-w:300px]">
          <div className="walk-x">
            <div className="walk-y">
              <div className="walk-face">
                <Mascot pose="idle" walk size={240} className="size-[200px] xl:size-[240px]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
