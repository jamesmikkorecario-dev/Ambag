import { ArrowDown, Receipt, Smartphone, Wallet } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { StepPhone } from "@/components/phone/step-phone";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/lib/content";
import { stopMin } from "./story-layout";

const icons = [Wallet, Receipt, Smartphone];

// One-time staggered entrance in small groups (`hero-rise`, globals.css). CSS rather than motion so the server-rendered h1 paints without waiting for hydration.
export function StoryHero() {
  return (
    // Phones: one column. From 700px (where the text still fits beside it) to lg: text beside a static phone (the 3D phone only exists from lg). lg+: text only, the sticky phone sits beside it.
    <div className={`flex flex-col justify-center gap-6 py-8 min-[700px]:grid min-[700px]:grid-cols-[minmax(0,1fr)_14rem] min-[700px]:items-center min-[700px]:gap-x-8 min-[700px]:py-14 md:grid-cols-[minmax(0,1fr)_16rem] md:gap-x-10 lg:flex lg:py-8 ${stopMin}`}>
      <div className="flex flex-col gap-6">
        <h1
          className="hero-rise [--i:1] text-[clamp(2.75rem,7vw+0.5rem,5rem)] leading-[1.06] font-extrabold tracking-[-0.045em] min-[700px]:max-lg:text-[clamp(2.5rem,6vw+0.5rem,4rem)]"
        >
          {hero.titleParts[0]}
          <span className="text-accent">{hero.titleParts[1]}</span>
          {hero.titleParts[2]}
        </h1>
        <p className="hero-rise [--i:2] max-w-[46ch] text-lg text-muted-foreground">
          {hero.body}
        </p>
        <div className="hero-rise [--i:3] flex flex-wrap gap-3">
          <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
          <ButtonLink href={hero.secondary.href} variant="soft" className="group">
            {hero.secondary.label}
            <ArrowDown aria-hidden className="transition-transform duration-(--dur-base) ease-out group-hover:translate-y-0.5" />
          </ButtonLink>
        </div>
        {/* Plain facts, not controls: icon + label, no chip surface. Below sm the short labels keep all three on one row. */}
        <ul className="hero-rise [--i:4] flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground">
          {hero.chips.map((chip, i) => {
            const Icon = icons[i];
            return (
              <li key={chip} className="flex items-center gap-2 whitespace-nowrap">
                <Icon aria-hidden className="size-4 shrink-0 text-accent" />
                <span className="sm:hidden">{hero.chipsShort[i]}</span>
                <span className="hidden sm:inline">{chip}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <StepPhone stop={0} className="hidden h-[26rem]! min-[700px]:block min-[700px]:[--s:0.52]! md:[--s:0.6]! lg:hidden" />
      <Mascot pose="wave" size={140} className="pointer-events-none mx-auto my-8 size-[120px] shrink-0 min-[360px]:size-[140px] min-[700px]:hidden" />
    </div>
  );
}
