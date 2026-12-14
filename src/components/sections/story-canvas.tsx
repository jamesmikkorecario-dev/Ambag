"use client";

import { useSyncExternalStore } from "react";
import { StoryPhone } from "@/components/phone/story-phone";
import { StoryRail } from "./story-rail";

const LG = "(min-width: 64rem)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(LG);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** lg+ only: the sticky 3D phone and its progress rail. Below lg each chapter carries its own static phone, so none of this mounts. */
export function StoryCanvas() {
  // Server snapshot is true: the CSS `hidden` below hides it until hydration unmounts it on small screens.
  const lg = useSyncExternalStore(subscribe, () => matchMedia(LG).matches, () => true);
  if (!lg) return null;
  return (
    <div
      data-story-canvas
      className="sticky top-(--header-h) z-20 col-start-2 row-start-1 hidden h-[calc(100svh-var(--header-h))] flex-col gap-2 self-start bg-background pt-2 pb-6 lg:flex [@media(max-height:500px)]:static [@media(max-height:500px)]:h-[70svh]"
    >
      {/* Same warm tint as the Start card, so the dark phone body stands off it in dark mode. */}
      <div className="neu-inset relative min-h-0 flex-1 overflow-hidden rounded-[40px] bg-[color-mix(in_oklab,var(--accent)_6%,var(--background))]!">
        <StoryPhone />
      </div>
      <StoryRail />
    </div>
  );
}
