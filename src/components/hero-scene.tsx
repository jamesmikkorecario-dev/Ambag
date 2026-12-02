"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useRef } from "react";
import type { Group } from "three";

/** The floating shape: slow spin, tilts toward the pointer. Static under reduced motion. */
function Shape({ color, still }: { color: string; still: boolean }) {
  const group = useRef<Group>(null);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g || still) return;
    g.rotation.y += delta * 0.25;
    // Ease toward the pointer instead of snapping to it.
    g.rotation.x += (state.pointer.y * 0.4 - g.rotation.x) * 0.05;
    g.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.12;
  });
  return (
    <group ref={group} rotation={[0.4, 0.6, 0]}>
      <mesh>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.25} flatShading />
      </mesh>
      <mesh scale={1.65}>
        <torusGeometry args={[1, 0.012, 16, 160]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  const still = useReducedMotion() ?? false;
  const dark = useTheme().resolvedTheme === "dark";
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 45 }}
      dpr={[1, 2]}
      // Reduced motion: render once, never animate.
      frameloop={still ? "demand" : "always"}
      fallback={<div className="size-full rounded-3xl bg-surface" />}
    >
      <ambientLight intensity={dark ? 0.35 : 0.7} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-4, -2, 2]} intensity={dark ? 12 : 6} color="#ffd2b3" />
      <Shape color={dark ? "#ff985c" : "#b54718"} still={still} />
    </Canvas>
  );
}
