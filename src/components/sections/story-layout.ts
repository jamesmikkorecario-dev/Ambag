/** Scroll distance of one story stop: ~0.9 of the free viewport on mobile, a full viewport beside the sticky phone on lg. */
export const stopMin =
  "min-h-[calc(0.9*(100svh-var(--header-h)-var(--story-canvas-h)-var(--story-rail-h)))] lg:min-h-[calc(100svh-var(--header-h))] [@media(max-height:500px)]:min-h-[100svh]";
