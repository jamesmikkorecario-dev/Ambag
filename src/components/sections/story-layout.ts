/** Scroll distance of one story stop: ~0.9 of the free viewport on mobile, a full viewport beside the sticky phone on lg. */
export const stopMin =
  "min-h-[calc(0.9*(100svh-var(--header-h)-min(52svh,30rem)-4rem))] md:min-h-[calc(0.9*(100svh-var(--header-h)-min(56svh,34rem)-4rem))] lg:min-h-[calc(100svh-var(--header-h))] [@media(max-height:500px)]:min-h-[100svh]";
