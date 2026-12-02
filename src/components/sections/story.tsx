import { StoryCanvas } from "@/components/scene/story-canvas";
import { hero } from "@/lib/content";
import { StoryProvider } from "@/lib/story";

// Stub from P0 contract; replaced by its owning worker.
export function Story() {
  return (
    <StoryProvider>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-5xl font-bold">{hero.title}</h1>
        <div className="h-[60vh]" data-story-canvas>
          <StoryCanvas />
        </div>
      </section>
    </StoryProvider>
  );
}
