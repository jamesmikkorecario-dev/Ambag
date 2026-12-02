"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import type { ReactNode } from "react";

/** Logical size of the device in design px: screen 393×852 plus a 12px bezel. */
export const BEZEL = 12;
export const PHONE_W = 393 + BEZEL * 2;
export const PHONE_H = 852 + BEZEL * 2;

// Depth plates behind the body so the thickness shows when the phone tilts. [translateZ px, % of black mixed in]
const PLATES = [
  [-10, 55],
  [-6.5, 40],
  [-3, 25],
] as const;

const RADIUS = "rounded-[58px]";

type Pose = { rotateX: MotionValue<number>; rotateY: MotionValue<number>; x: MotionValue<number>; y: MotionValue<number> };

/** CSS-only device: body, edge plates, side buttons, glass glare and contact shadow. `children` is the screen content. */
export function PhoneFrame({ rotateX, rotateY, x, y, children }: Pose & { children: ReactNode }) {
  // Glare and shadow follow the tilt so the flat layers read as depth.
  const glareOpacity = useTransform(rotateY, [-22, 0, 22], [0.5, 0.12, 0.5]);
  const glareX = useTransform(rotateY, [-22, 22], [140, -140]);
  const shadowOpacity = useTransform([rotateX, rotateY], ([rx, ry]: number[]) => 0.42 - (Math.abs(rx) + Math.abs(ry)) * 0.01);
  const shadowScale = useTransform(rotateY, [-22, 0, 22], [0.8, 1, 0.8]);
  const shadowX = useTransform(rotateY, [-22, 22], [18, -18]);

  return (
    <motion.div className="absolute inset-0 transform-3d" style={{ x, y }}>
      <motion.div
        className="absolute -bottom-7 left-[8%] h-12 w-[84%]"
        style={{
          z: -12,
          x: shadowX,
          scaleX: shadowScale,
          opacity: shadowOpacity,
          background: "radial-gradient(closest-side, var(--device), transparent)",
        }}
      />
      {PLATES.map(([z, black]) => (
        <div
          key={z}
          className={`absolute inset-0 ${RADIUS}`}
          style={{ transform: `translateZ(${z}px)`, background: `color-mix(in oklab, var(--device), black ${black}%)` }}
        />
      ))}
      <div
        className={`absolute inset-0 ${RADIUS}`}
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--device), white 18%), var(--device) 35%, color-mix(in oklab, var(--device), black 15%))",
          boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.16), inset 0 0 0 2.5px rgb(0 0 0 / 0.35)",
        }}
      />
      {/* Side buttons: left silent + volume, right power. Sit mid-thickness. */}
      {[
        "-left-[3px] top-[118px] h-8 rounded-l-sm",
        "-left-[3px] top-[178px] h-14 rounded-l-sm",
        "-left-[3px] top-[248px] h-14 rounded-l-sm",
        "-right-[3px] top-[196px] h-[92px] rounded-r-sm",
      ].map((c) => (
        <div
          key={c}
          className={`absolute w-[3px] bg-device ${c}`}
          style={{ transform: "translateZ(-5px)", boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.14)" }}
        />
      ))}
      <div className="absolute overflow-hidden rounded-[46px] bg-screen" style={{ inset: BEZEL, transform: "translateZ(0.5px)" }}>
        {children}
        <div className="absolute top-[11px] left-1/2 z-20 h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />
        <motion.div
          className="pointer-events-none absolute inset-y-0 -inset-x-1/4 z-30"
          style={{
            x: glareX,
            opacity: glareOpacity,
            background:
              "linear-gradient(115deg, transparent 34%, rgb(255 255 255 / 0.3) 46%, rgb(255 255 255 / 0.06) 56%, transparent 66%)",
          }}
        />
      </div>
    </motion.div>
  );
}
