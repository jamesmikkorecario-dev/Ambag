import { StoryCanvas } from "@/components/scene/story-canvas";
import { chapters, storyHeading } from "@/lib/content";
import { StoryProvider } from "@/lib/story";
import { StoryCallouts } from "./story-callouts";
import { StoryChapter } from "./story-chapter";
import { StoryHero } from "./story-hero";
import { StoryRail } from "./story-rail";

export function Story() {
  return (
    <StoryProvider className="mx-auto max-w-6xl px-5 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-10 lg:px-8">
      {/* Sticky phone column: spans the whole story so the phone stays pinned from hero to last chapter. */}
      <div
        data-story-canvas
        className="sticky top-(--header-h) z-20 order-first -mx-5 flex flex-col gap-2 bg-background px-5 pt-2 pb-3 sm:-mx-6 sm:px-6 lg:order-none lg:col-start-2 lg:row-start-1 lg:mx-0 lg:h-[calc(100svh-var(--header-h))] lg:self-start lg:px-0 lg:pb-6 [@media(max-height:500px)]:static [@media(max-height:500px)]:h-[70svh]"
      >
        <div className="neu-inset relative h-[min(52svh,30rem)] overflow-hidden rounded-3xl md:h-[min(56svh,34rem)] lg:h-auto lg:min-h-0 lg:flex-1 lg:rounded-[40px] [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:flex-1">
          <StoryCanvas />
          <StoryCallouts />
        </div>
        <StoryRail />
      </div>

      <div className="lg:col-start-1 lg:row-start-1">
        <StoryHero />
        <section id={storyHeading.id} aria-labelledby="how-it-works-title" className="py-10">
          <h2 id="how-it-works-title" className="text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
            {storyHeading.title}
          </h2>
          <p className="mt-4 max-w-[65ch] text-muted-foreground">{storyHeading.body}</p>
        </section>
        {chapters.map((c) => (
          <StoryChapter key={c.id} chapter={c} />
        ))}
      </div>
    </StoryProvider>
  );
}
