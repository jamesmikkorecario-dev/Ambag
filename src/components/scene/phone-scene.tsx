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

/** Soft studio reflections plus the camera distance that fits the whole phone at any canvas aspect. */
function Rig() {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);

  useEffect(() => {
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
  }, [gl, get]);

  useFrame(({ camera, size }) => {
    const t = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2));
    camera.position.z = Math.max(FIT_H / 2 / t, FIT_W / 2 / (t * (size.width / size.height)));
  });
  return null;
}

const placeholder = <div className="size-full rounded-[2.5rem] neu-inset" />;

/** Hands the canvas's invalidate to the DOM wrapper so pointer tilt can wakeRef the demand loop. */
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
  const dpr = useMemo<[number, number]>(() => (matchMedia("(pointer: coarse)").matches ? [1, 1.5] : [1, 2]), []);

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
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ touchAction: "pan-y" }}
        fallback={placeholder}
      >
        <Rig />
        <Wake wakeRef={wakeRef} />
        <directionalLight position={[2.5, 3.5, 4]} intensity={1.6} color="#ffd9b8" />
        <Phone progress={progress} stop={stop} still={still} tilt={tilt} />
      </Canvas>
    </div>
  );
}
