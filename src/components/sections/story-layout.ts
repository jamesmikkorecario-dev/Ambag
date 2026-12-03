/** Scroll distance of one story stop: ~0.9 of the free viewport on mobile, a full viewport beside the sticky phone on lg. */
export const stopMin =
  "min-h-[calc(0.9*(100svh-var(--header-h)-var(--story-canvas-h)-var(--story-rail-h)))] lg:min-h-[calc(100svh-var(--header-h))] [@media(max-height:500px)]:min-h-[100svh]";

/** Chapter stops are shorter on lg (half the free viewport, capped on tall screens) so cards don't float in empty space. */
export const chapterMin =
  "min-h-[calc(0.9*(100svh-var(--header-h)-var(--story-canvas-h)-var(--story-rail-h)))] lg:min-h-(--chapter-h) [@media(max-height:500px)]:min-h-[100svh]";

/**
 * Space after the last chapter on lg so the story (and its sticky phone) still spans the viewport when the last card
 * sits centred: half a viewport below its centre, minus the half stop it already has.
 */
export const storyEndPad = "lg:pb-[calc(50svh-var(--chapter-h)/2)] [@media(max-height:500px)]:pb-0";
