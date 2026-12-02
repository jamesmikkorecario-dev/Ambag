"use client";

import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useStory } from "@/lib/story";
import { PHONE_H, PHONE_W, PhoneFrame } from "./phone-frame";
import { PhoneScreens } from "./phone-screens";

// Pose per stop: [rotX, rotY, rotZ, x, y] in deg / design px. Stop i sits at progress i / 4.
const POSES: ReadonlyArray<readonly number[]> = [
  [6, -12, 1.5, 0, 0],
  [3, 15, -1, 8, 0],
  [-4, -14, 1.2, -8, 4],
  [5, 12, -1.5, 8, -4],
  [4, -10, 1, -6, 0],
];
const STOPS_AT = [0, 0.25, 0.5, 0.75, 1];
const SPRING = { stiffness: 140, damping: 26 };
const TILT = 4; // max pointer tilt, deg

// Phone plus the extra width/height its max tilt adds, and how much of the stage that box may fill.
// The contact shadow may extend past the box; the stage clips it softly.
const FIT_W = 440;
const FIT_H = 920;
const FILL = 0.94;

/** Scroll-follow value for one pose channel; `live` (0 = reduced motion) blends it back to the hero pose. */
function usePoseChannel(progress: MotionValue<number>, i: number, live: MotionValue<number>) {
  const spring = useSpring(
    useTransform(
      progress,
      STOPS_AT,
      POSES.map((p) => p[i]),
    ),
    SPRING,
  );
  const hero = POSES[0][i];
  return useTransform([spring, live], ([s, l]: number[]) => hero + (s - hero) * l);
}

/**
 * CSS 3D phone with real HTML screens. Fills its parent (which must be positioned and clip overflow).
 * `children` render in the same 3D space (depth callouts). Scale comes from `--phone-scale`, set by a ResizeObserver.
 */
export function StoryPhone({ children }: { children?: ReactNode }) {
  const { progress, stop } = useStory();
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useSpring(0, SPRING);
  const px = useSpring(0, SPRING);
  const py = useSpring(0, SPRING);

  useEffect(() => {
    live.set(reduce ? 0 : 1);
  }, [live, reduce]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--phone-scale", String(Math.min((el.clientWidth * FILL) / FIT_W, (el.clientHeight * FILL) / FIT_H)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rx = usePoseChannel(progress, 0, live);
  const ry = usePoseChannel(progress, 1, live);
  const rotateZ = usePoseChannel(progress, 2, live);
  const x = usePoseChannel(progress, 3, live);
  const y = usePoseChannel(progress, 4, live);
  const rotateX = useTransform([rx, py, live], ([r, p, l]: number[]) => r - p * TILT * l);
  const rotateY = useTransform([ry, px, live], ([r, p, l]: number[]) => r + p * TILT * l);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div
      ref={rootRef}
      data-story-phone
      aria-hidden
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="absolute inset-0 overflow-hidden select-none"
      // Perspective scales with the phone so the foreshortening looks the same at every size.
      style={{ "--phone-scale": 0.4, perspective: "calc(1400px * var(--phone-scale))" } as CSSProperties}
    >
      <motion.div className="absolute inset-0 transform-3d will-change-transform" style={{ rotateX, rotateY, rotateZ }}>
        <div
          className="absolute top-1/2 left-1/2 transform-3d"
          style={{ width: PHONE_W, height: PHONE_H, transform: "translate(-50%, -50%) scale(var(--phone-scale))" }}
        >
          <PhoneFrame rotateX={rotateX} rotateY={rotateY} x={x} y={y}>
            <PhoneScreens stop={stop} />
          </PhoneFrame>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
