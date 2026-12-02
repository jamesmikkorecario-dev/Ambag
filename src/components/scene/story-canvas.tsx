"use client";

import dynamic from "next/dynamic";

// WebGL is browser-only; the inset placeholder (same size as the canvas) keeps layout stable until three.js loads.
const PhoneScene = dynamic(() => import("./phone-scene"), {
  ssr: false,
  loading: () => <div className="size-full rounded-[2.5rem] neu-inset" />,
});

/** Fills its parent; decorative (aria-hidden). */
export function StoryCanvas() {
  return (
    <div aria-hidden className="size-full">
      <PhoneScene />
    </div>
  );
}
