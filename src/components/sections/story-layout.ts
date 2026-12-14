/** Scroll distance of the hero stop on phones and lg: the free viewport below the header (the whole viewport on short landscape lg screens). 700px to lg sizes to its content: text beside a phone needs no extra height. */
export const stopMin =
  "max-[699px]:min-h-[calc(100svh-var(--header-h))] lg:min-h-[calc(100svh-var(--header-h))] [@media(min-width:64rem)_and_(max-height:500px)]:min-h-[100svh]";

/** Chapter stops are shorter on lg (half the free viewport, capped on tall screens) so cards don't float in empty space. Below lg they are as tall as their content. */
export const chapterMin = "lg:min-h-(--chapter-h) [@media(min-width:64rem)_and_(max-height:500px)]:min-h-[100svh]";

/**
 * Space after the last chapter on lg so the story (and its sticky phone) still spans the viewport when the last card
 * sits centred: half a viewport below its centre, minus the half stop it already has.
 */
export const storyEndPad = "lg:pb-[calc(50svh-var(--chapter-h)/2)] [@media(max-height:500px)]:pb-0";
