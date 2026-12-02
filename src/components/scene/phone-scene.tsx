"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MathUtils, PMREMGenerator, type PerspectiveCamera } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useStory } from "@/lib/story";
import { Phone } from "./phone-model";

const FOV = 30;
// Phone bounds incl. rotation and pose shifts, times ~8% margin on each side.
const FIT_W = 1.2 * 1.16;
const FIT_H = 2.2 * 1.16;
// Adaptive DPR: step down when the average rendered frame over this many frames exceeds the budget (s).
const SLOW_WINDOW = 40;
const SLOW_FRAME = 0.022;

/** Weak CPU/RAM or a small touch device: render cheaper. Decided once on mount. */
function detectTier() {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const low =
    (navigator.hardwareConcurrency ?? 8) <= 4 ||
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ||
    (coarse && innerWidth < 768);
  const dpr: number | [number, number] = low ? 1 : coarse ? [1, 1.5] : [1, 1.75];
  return { low, dpr };
}

/** Soft studio reflections (full tier) plus the camera distance that fits the whole phone at any canvas aspect. */
function Rig({ low }: { low: boolean }) {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);
  const frames = useRef({ sum: 0, n: 0 });

  useEffect(() => {
    if (low) return; // PMREM + room scene is a startup cost weak GPUs don't need; lights stand in for it
    // Read the scene via get(): it is R3F's mutable root object, not React state.
    const { scene } = get();
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, get, low]);

  useFrame(({ camera, size, viewport, setDpr, invalidate }, delta) => {
    const t = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2));
    camera.position.z = Math.max(FIT_H / 2 / t, FIT_W / 2 / (t * (size.width / size.height)));

    // Adaptive resolution: this only runs on rendered frames, and a long gap is idle time, not slowness.
    // Steps down only, so a borderline device can't oscillate.
    const f = frames.current;
    if (delta > 0.1 || viewport.dpr <= 1) {
      f.sum = f.n = 0;
      return;
    }
    f.sum += delta;
    if (++f.n < SLOW_WINDOW) return;
    if (f.sum / f.n > SLOW_FRAME) {
      setDpr(Math.max(1, viewport.dpr - 0.5));
      invalidate();
    }
    f.sum = f.n = 0;
  });
  return null;
}

const placeholder = <div className="size-full rounded-[2.5rem] neu-inset" />;

/** Hands the canvas's invalidate to the DOM wrapper so pointer tilt can wake the demand loop. */
function Wake({ wakeRef }: { wakeRef: { current: () => void } }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    wakeRef.current = invalidate;
    return () => {
      wakeRef.current = () => {};
    };
  }, [wakeRef, invalidate]);
  return null;
}

export default function PhoneScene() {
  const { progress, stop } = useStory();
  const still = useReducedMotion() ?? false;
  const wrap = useRef<HTMLDivElement>(null);
  const tilt = useRef({ x: 0, y: 0 });
  const wakeRef = useRef<() => void>(() => {});
  const [visible, setVisible] = useState(true);
  const { low, dpr } = useMemo(() => detectTier(), []);

  // Stop rendering while the canvas is off-screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrap}
      className="size-full"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        tilt.current.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        tilt.current.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        wakeRef.current();
      }}
      onPointerLeave={() => {
        tilt.current.x = tilt.current.y = 0;
        wakeRef.current();
      }}
    >
      <Canvas
        camera={{ fov: FOV, near: 0.1, far: 30, position: [0, 0, 6] }}
        dpr={dpr}
        frameloop={visible ? "demand" : "never"}
        gl={{ antialias: !low, alpha: true, powerPreference: "high-performance" }}
        style={{ touchAction: "pan-y" }}
        fallback={placeholder}
      >
        <Rig low={low} />
        <Wake wakeRef={wakeRef} />
        {low && <hemisphereLight args={["#fff4e8", "#8a7d74", 2.2]} />}
        <directionalLight position={[2.5, 3.5, 4]} intensity={1.6} color="#ffd9b8" />
        <Phone progress={progress} stop={stop} still={still} low={low} tilt={tilt} />
      </Canvas>
    </div>
  );
}
