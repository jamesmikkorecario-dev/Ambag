import { ArrowDown, Receipt, Smartphone, Wallet } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/lib/content";
import { stopMin } from "./story-layout";

// One icon language for all three features: 28px tiles, same shape, same icon size.
const tile = "grid size-7 shrink-0 place-items-center rounded-lg [&_svg]:size-4";
const badges = [
  <span key="g" aria-hidden className={`${tile} bg-accent text-accent-solid-foreground`}><Wallet /></span>,
  <span key="r" aria-hidden className={`${tile} bg-foreground text-background`}><Receipt /></span>,
  <span key="m" aria-hidden className={`${tile} bg-success text-background`}><Smartphone /></span>,
];

// One-time staggered entrance in small groups (`hero-rise`, globals.css). CSS rather than motion so the server-rendered h1 paints without waiting for hydration.
export function StoryHero() {
  return (
    <div className={`flex flex-col justify-center gap-6 py-8 ${stopMin}`}>
      <h1
        className="hero-rise [--i:1] text-[clamp(2.75rem,7vw+0.5rem,5rem)] leading-[1.06] font-extrabold tracking-[-0.045em]"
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
      {/* Passive feature pills: inset (pressed-in), never raised, so they don't read as buttons.
          Below sm: 3 equal cards (icon over short label) so all three stay on one row; sm+: inline chips with full labels. */}
      <div className="hero-rise [--i:4] flex flex-col gap-3">
        <span className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{hero.chipsLabel}</span>
        <ul className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
          {hero.chips.map((chip, i) => (
            <li
              key={chip}
              className="neu-inset flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-xs font-medium whitespace-nowrap sm:flex-row sm:gap-2 sm:py-1.5 sm:pr-3.5 sm:pl-1.5 sm:text-sm"
            >
              {badges[i]}
              <span className="sm:hidden">{hero.chipsShort[i]}</span>
              <span className="hidden sm:inline">{chip}</span>
            </li>
          ))}
        </ul>
      </div>
      <Mascot pose="wave" size={140} className="pointer-events-none mx-auto my-8 size-[120px] shrink-0 min-[360px]:size-[140px] sm:hidden" />
    </div>
  );
}
