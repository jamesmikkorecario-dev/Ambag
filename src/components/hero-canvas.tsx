"use client";

import dynamic from "next/dynamic";

// WebGL is browser-only; the placeholder keeps the layout stable until three.js loads.
const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <div className="size-full rounded-3xl bg-surface" />,
});

export function HeroCanvas() {
  return (
    <div aria-hidden className="aspect-square w-full max-w-[560px] touch-pan-y" data-hero-canvas>
      <HeroScene />
    </div>
  );
}
