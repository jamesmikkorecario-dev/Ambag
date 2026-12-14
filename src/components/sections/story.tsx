import { SectionHeading } from "@/components/ui/section";
import { chapters, storyHeading } from "@/lib/content";
import { StoryProvider } from "@/lib/story";
import { StoryCanvas } from "./story-canvas";
import { StoryChapter } from "./story-chapter";
import { StoryHero } from "./story-hero";
import { storyEndPad } from "./story-layout";

export function Story() {
  return (
    <StoryProvider className="mx-auto max-w-6xl px-5 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-10 lg:px-8">
      {/* lg+: sticky phone column spanning the whole story, pinned from hero to last chapter. Below lg: nothing sticky, each chapter carries its own phone. */}
      <StoryCanvas />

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
