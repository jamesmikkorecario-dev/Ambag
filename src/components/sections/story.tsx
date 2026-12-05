import { StoryPhone } from "@/components/phone/story-phone";
import { SectionHeading } from "@/components/ui/section";
import { chapters, site, storyHeading } from "@/lib/content";
import { StoryProvider } from "@/lib/story";
import { StoryChapter } from "./story-chapter";
import { StoryHero } from "./story-hero";
import { StoryRail } from "./story-rail";
import { storyEndPad } from "./story-layout";

export function Story() {
  return (
    <StoryProvider className="mx-auto max-w-6xl px-5 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-10 lg:px-8">
      {/* Sticky phone column: spans the whole story so the phone stays pinned from hero to last chapter. */}
      <div
        data-story-canvas
        className="sticky top-(--header-h) z-20 order-first -mx-5 flex flex-col gap-2 bg-background px-5 pt-2 pb-3 sm:-mx-6 sm:px-6 lg:order-none lg:col-start-2 lg:row-start-1 lg:mx-0 lg:h-[calc(100svh-var(--header-h))] lg:self-start lg:px-0 lg:pb-6 [@media(max-height:500px)]:static [@media(max-height:500px)]:h-[70svh]"
      >
        <div className="neu-inset relative h-(--story-canvas-h) overflow-hidden rounded-3xl lg:h-auto lg:min-h-0 lg:flex-1 lg:rounded-[40px] [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:flex-1">
          <StoryPhone />
          <p className="absolute bottom-2.5 left-4 z-10 text-xs text-muted-foreground">{site.sampleData}</p>
        </div>
        <StoryRail />
      </div>

      <div className={`lg:col-start-1 lg:row-start-1 ${storyEndPad}`}>
        <StoryHero />
        <section id={storyHeading.id} aria-labelledby={`${storyHeading.id}-heading`} className="py-10">
          <SectionHeading id={storyHeading.id} title={storyHeading.title} body={storyHeading.body} />
        </section>
        {chapters.map((c) => (
          <StoryChapter key={c.id} chapter={c} />
        ))}
      </div>
    </StoryProvider>
  );
}
