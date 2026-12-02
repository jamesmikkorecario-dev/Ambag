"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { MathUtils, Shape, type CanvasTexture, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { STOPS } from "@/lib/content";
import type { MotionValue } from "motion/react";
import { SCREEN_H, SCREEN_W, createScreenTextures, loadFonts, paintScreen, readPalette, type Palette } from "./screen-texture";

// iPhone-15-like proportions in scene units (screen ratio 393:852).
const BODY_W = 1;
const BODY_H = 2.09;
const DEPTH = 0.09;
const BEVEL = 0.012;
const RADIUS = 0.17;
const SCREEN_PLANE_W = 0.93;
const SCREEN_PLANE_H = (SCREEN_PLANE_W * SCREEN_H) / SCREEN_W;
const FRONT_Z = DEPTH / 2 + BEVEL;

const DEG = Math.PI / 180;
const LAST = STOPS.length - 1;
/** Per stop: rotX, rotY, rotZ (deg), posX, posY. Hero matches the approved mockup. */
const POSES: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [6, -12, 1.5, 0, 0],
  [3, 15, -1, 0.05, 0],
  [-4, -14, 1.2, -0.05, 0.03],
  [5, 12, -1.5, 0.05, -0.03],
  [4, -10, 1, -0.04, 0],
];
const ENTER_RISE = 0.4;
const FADE_SECONDS = 0.2;
const MAX_TILT = 4 * DEG;

const EXTRUDE_OPTS = { depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 5, curveSegments: 28 };
const EXTRUDE_OPTS_LOW = { ...EXTRUDE_OPTS, bevelSegments: 2, curveSegments: 12 };

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/**
 * One CanvasTexture per stop. Only the current stop is painted up front; the rest follow one per idle slice
 * (a full set is several long tasks on weak CPUs). `ensure` paints a stale stop synchronously if it is about to be shown.
 */
function useScreenTextures(current: RefObject<{ base: number }>, low: boolean) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const [state, setState] = useState<{ textures: CanvasTexture[]; device: string; ensure: (i: number) => void } | null>(null);

  useEffect(() => {
    const textures = createScreenTextures(Math.min(low ? 2 : 8, gl.capabilities.getMaxAnisotropy()), low ? 1.5 : 2);
    const painted = textures.map(() => "");
    let alive = true;
    let key = "";
    let generation = 0;
    let palette: Palette | null = null;
    const idle = (fn: () => void) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn) : setTimeout(fn, 50));
    const ensure = (i: number) => {
      if (!palette || painted[i] === key) return;
      paintScreen(textures[i], i, palette);
      painted[i] = key;
    };
    const redraw = () => {
      const p = readPalette();
      const k = Object.values(p).join();
      if (k === key) return; // unrelated <html> class change: nothing to repaint or re-upload
      key = k;
      palette = p;
      const gen = ++generation;
      const order = textures.map((_, i) => (current.current.base + i) % textures.length);
      const step = (n: number) => {
        if (!alive || gen !== generation || n >= order.length) return;
        ensure(order[n]);
        gl.initTexture(textures[order[n]]); // upload now, not as a hitch on first show
        invalidate();
        idle(() => step(n + 1));
      };
      step(0);
      setState((s) => (s && s.textures === textures && s.device === p.device ? s : { textures, device: p.device, ensure }));
    };
    loadFonts().then(() => alive && redraw());
    // next-themes toggles a class on <html>; the media query covers a system change without it.
    const observer = new MutationObserver(() => alive && redraw());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", redraw);
    return () => {
      alive = false;
      observer.disconnect();
      media.removeEventListener("change", redraw);
      textures.forEach((t) => t.dispose());
      setState(null);
    };
  }, [gl, invalidate, current, low]);

  return state;
}

type PhoneProps = {
  progress: MotionValue<number>;
  stop: number;
  still: boolean;
  /** Low-tier device: cheaper geometry, texture and materials (no environment map to reflect). */
  low: boolean;
  /** Pointer position in -1..1 (fine pointers only), written by the wrapper. */
  tilt: RefObject<{ x: number; y: number }>;
};

export function Phone({ progress, stop, still, low, tilt }: PhoneProps) {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const frameloop = useThree((s) => s.frameloop);
  const group = useRef<Group>(null);
  const baseMesh = useRef<Mesh>(null);
  const topMesh = useRef<Mesh>(null);
  // Mutable animation state; never React state, so no re-render per frame.
  const a = useRef({ u: 0, enter: -ENTER_RISE, tx: 0, ty: 0, base: stop, top: stop, w: 1 });
  const screens = useScreenTextures(a, low);
  const textures = screens?.textures;
  const body = useMemo(() => roundedRect(BODY_W - 2 * BEVEL, BODY_H - 2 * BEVEL, RADIUS - BEVEL), []);
  // Reflective metal needs an environment; without one (low tier) keep it mostly diffuse so it still reads.
  const metalness = (v: number) => (low ? v * 0.35 : v);

  // Wake demand/never loops when the stop changes or rendering resumes.
  useEffect(() => invalidate(), [stop, frameloop, invalidate]);
  useEffect(() => progress.on("change", () => invalidate()), [progress, invalidate]);

  // Build every shader once the materials exist, off the main thread where supported, so the first scroll doesn't hitch.
  useEffect(() => {
    if (!textures) return;
    const { scene, camera } = get();
    void gl.compileAsync(scene, camera);
  }, [textures, gl, get]);

  useFrame((_, delta) => {
    const g = group.current;
    const bm = baseMesh.current;
    const tm = topMesh.current;
    if (!g || !bm || !tm || !screens) return;
    const s = a.current;
    const dt = Math.min(delta, 0.05);
    let rx = POSES[0][0];
    let ry = POSES[0][1];
    let rz = POSES[0][2];
    let px = 0;
    let py = 0;

    if (still) {
      // Hold the hero pose; crossfade screens for ~200 ms, rendering only while fading.
      if (stop !== s.top) {
        s.base = s.top;
        s.top = stop;
        s.w = 0;
      }
      if (s.w < 1) {
        s.w = Math.min(1, s.w + dt / FADE_SECONDS);
        invalidate();
      } else s.base = s.top; // fade done: the opaque base alone is drawn
      s.enter = 0;
    } else {
      s.u = MathUtils.damp(s.u, progress.get() * LAST, 8, dt);
      const u = MathUtils.clamp(s.u, 0, LAST);
      const i = Math.min(Math.floor(u), LAST - 1);
      const f = MathUtils.smoothstep(u - i, 0, 1);
      const [ax, ay, az, bx, by] = POSES[i];
      const [cx, cy, cz, dx, dy] = POSES[i + 1];
      rx = MathUtils.lerp(ax, cx, f);
      ry = MathUtils.lerp(ay, cy, f);
      rz = MathUtils.lerp(az, cz, f);
      px = MathUtils.lerp(bx, dx, f);
      py = MathUtils.lerp(by, dy, f);

      const k = Math.round(u);
      const d = u - k;
      const nb = k + (d > 0 ? 1 : -1);
      s.base = k;
      s.top = nb >= 0 && nb <= LAST ? nb : k;
      s.w = 0.5 * MathUtils.smoothstep(Math.abs(d), 0.35, 0.5);

      s.enter = MathUtils.damp(s.enter, 0, 7, dt);
      s.tx = MathUtils.damp(s.tx, tilt.current.x, 6, dt);
      s.ty = MathUtils.damp(s.ty, tilt.current.y, 6, dt);

      // Keep rendering until every damped value has settled.
      const target = progress.get() * LAST;
      if (
        Math.abs(target - s.u) > 1e-4 ||
        Math.abs(s.enter) > 1e-4 ||
        Math.abs(tilt.current.x - s.tx) > 1e-4 ||
        Math.abs(tilt.current.y - s.ty) > 1e-4
      )
        invalidate();
    }

    g.rotation.set(rx * DEG - s.ty * MAX_TILT, ry * DEG + s.tx * MAX_TILT, rz * DEG);
    g.position.set(px, py + s.enter, 0);

    // At most two screens draw: the opaque base, plus the fading neighbour only while blending.
    const show = s.w > 0 && s.top !== s.base;
    screens.ensure(s.base);
    const baseMat = bm.material as MeshBasicMaterial;
    if (baseMat.map !== screens.textures[s.base]) baseMat.map = screens.textures[s.base];
    tm.visible = show;
    if (show) {
      screens.ensure(s.top);
      const topMat = tm.material as MeshBasicMaterial;
      if (topMat.map !== screens.textures[s.top]) topMat.map = screens.textures[s.top];
      topMat.opacity = s.w;
    }
  });

  if (!screens) return null;
  const metal = { color: screens.device, metalness: metalness(0.6), roughness: low ? 0.45 : 0.32 } as const;

  return (
    <group ref={group}>
      <mesh position-z={-DEPTH / 2}>
        <extrudeGeometry args={[body, low ? EXTRUDE_OPTS_LOW : EXTRUDE_OPTS]} />
        <meshStandardMaterial {...metal} />
      </mesh>

      {/* Screen: an opaque base (rounded corners cut by alpha test) and one blended plane for the neighbouring stop. */}
      <mesh ref={baseMesh} position-z={FRONT_Z + 0.001}>
        <planeGeometry args={[SCREEN_PLANE_W, SCREEN_PLANE_H]} />
        <meshBasicMaterial map={screens.textures[0]} alphaTest={0.5} alphaToCoverage={!low} toneMapped={false} />
      </mesh>
      <mesh ref={topMesh} position-z={FRONT_Z + 0.0015}>
        <planeGeometry args={[SCREEN_PLANE_W, SCREEN_PLANE_H]} />
        <meshBasicMaterial map={screens.textures[0]} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Side buttons */}
      {(
        [
          [-1, 0.72, 0.09],
          [-1, 0.45, 0.15],
          [-1, 0.2, 0.15],
          [1, 0.4, 0.24],
        ] as const
      ).map(([side, y, h]) => (
        <mesh key={`${side}${y}`} position={[side * (BODY_W / 2 + 0.003), y, 0]}>
          <boxGeometry args={[0.014, h, 0.034]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      ))}

      {/* Rear camera island */}
      <group position={[0.2, BODY_H / 2 - 0.3, -FRONT_Z - 0.008]}>
        <mesh>
          <boxGeometry args={[0.4, 0.4, 0.018]} />
          <meshStandardMaterial color="#3a3330" metalness={metalness(0.4)} roughness={0.5} />
        </mesh>
        {(
          [
            [-0.09, 0.09],
            [-0.09, -0.09],
            [0.09, 0],
          ] as const
        ).map(([x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.012]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.07, 0.07, 0.014, low ? 16 : 32]} />
            <meshStandardMaterial color="#0c0a09" metalness={metalness(0.8)} roughness={0.15} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
