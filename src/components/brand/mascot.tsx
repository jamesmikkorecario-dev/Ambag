"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type MascotPose = "idle" | "wave" | "coin" | "sleepy" | "cheer";

type Props = {
  pose?: MascotPose;
  /** Rendered pixel size (square). */
  size?: number;
  /** Accessible name. When omitted the mascot is decorative and hidden from assistive tech. */
  title?: string;
  /** Ambient loops (bob, blink, wave, coin drop, z's). Always off under prefers-reduced-motion. */
  animated?: boolean;
  /** Walk cycle: feet step and the body waddles (replaces the bob). The caller moves the mascot; this only animates the legs. */
  walk?: boolean;
  className?: string;
};

const INK = "#2f160a"; // fixed deep brown: reads on terracotta in both themes
const GOLD = "#e9b44c";
const GOLD_RIM = "#b8801f";
const CHEEK = "#f6a597";
const SPARKLE = "M0-10C1.5-3 3-1.5 10 0 3 1.5 1.5 3 0 10-1.5 3-3 1.5-10 0-3-1.5-1.5-3 0-10Z";

// Only transform + opacity move, and only when the user has not asked for reduced motion.
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  .am-anim .am-bob { animation: am-bob 3.2s ease-in-out infinite; }
  .am-anim .am-blink { transform-box: fill-box; transform-origin: center; animation: am-blink 4s infinite; }
  .am-anim .am-wave { transform-box: fill-box; transform-origin: 50% 100%; animation: am-wave var(--d, 1.2s) ease-in-out var(--delay, 0s) infinite; }
  .am-anim .am-coin { animation: am-coin 2.4s ease-in-out infinite; }
  .am-anim .am-z { transform-box: fill-box; transform-origin: center; animation: am-z 3s ease-out var(--delay, 0s) infinite backwards; }
  .am-anim .am-spark { transform-box: fill-box; transform-origin: center; animation: am-spark 1.8s ease-in-out var(--delay, 0s) infinite; }
  .am-anim.am-walk .am-bob { transform-box: view-box; transform-origin: 100px 180px; animation: am-waddle 0.7s ease-in-out infinite; }
  .am-anim.am-walk .am-foot { transform-box: fill-box; transform-origin: center; animation: am-step 0.7s ease-in-out var(--delay, 0s) infinite; }
}
@keyframes am-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes am-blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
@keyframes am-wave { 0%, 100% { transform: rotate(calc(var(--a, 12deg) * -1)); } 50% { transform: rotate(var(--a, 12deg)); } }
@keyframes am-coin {
  0% { transform: translateY(-6px); opacity: 0; }
  15% { transform: translateY(0); opacity: 1; }
  45% { transform: translateY(0); opacity: 1; }
  85% { transform: translateY(36px); opacity: 1; }
  100% { transform: translateY(36px); opacity: 0; }
}
@keyframes am-z { 0% { transform: translate(0, 2px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(5px, -9px); opacity: 0; } }
@keyframes am-spark { 0%, 100% { transform: scale(0.6); opacity: 0.4; } 50% { transform: scale(1.1); opacity: 1; } }
@keyframes am-waddle {
  0%, 100% { transform: rotate(-4deg); }
  25%, 75% { transform: translateY(-4px); }
  50% { transform: rotate(4deg); }
}
@keyframes am-step { 0%, 50%, 100% { transform: translateY(0); } 25% { transform: translateY(-7px); } }
`;

const stroke = { fill: "none", stroke: INK, strokeWidth: 4.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** An arm is a stubby ellipse tucked behind the body, so only its outer end shows. */
function Arm({ x, y, rot, wave, style }: { x: number; y: number; rot: number; wave?: boolean; style?: CSSProperties }) {
  return (
    <g className={wave ? "am-wave" : undefined} style={style}>
      <ellipse cx={x} cy={y} rx={12} ry={21} transform={`rotate(${rot} ${x} ${y})`} fill="var(--accent-solid-to)" />
    </g>
  );
}

const Sparkle = ({ x, y, s = 1, delay }: { x: number; y: number; s?: number; delay: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="am-spark" d={SPARKLE} fill={GOLD} style={{ "--delay": delay } as CSSProperties} />
  </g>
);

const Zed = ({ x, y, s, delay }: { x: number; y: number; s: number; delay: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="am-z" d="M0 0h10l-10 12h10" fill="none" stroke="var(--accent)" strokeWidth={3.4 / s} strokeLinecap="round" strokeLinejoin="round" style={{ "--delay": delay } as CSSProperties} />
  </g>
);

export function Mascot({ pose = "idle", size = 160, title, animated = true, walk = false, className }: Props) {
  const id = useId().replace(/\W/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!animated || !el) return;
    let visible = false;
    const sync = () => setLive(visible && !document.hidden);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: "100px" });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, [animated]);
  const a11y = title ? { role: "img" as const } : { "aria-hidden": true as const };
  const happy = pose === "coin" || pose === "cheer";
  const raised = pose === "cheer";

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`${animated && live ? "am-anim " : ""}${walk ? "am-walk " : ""}${className ?? ""}`}
      style={{ contain: "paint" }}
      focusable="false"
      {...a11y}
    >
      {title && <title>{title}</title>}
      {animated && <style>{CSS}</style>}
      <defs>
        <linearGradient id={`${id}c`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={{ stopColor: "var(--accent-solid-from)" }} />
          <stop offset="1" style={{ stopColor: "var(--accent-solid-to)" }} />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0.5" stopColor={INK} stopOpacity={0} />
          <stop offset="1" stopColor={INK} stopOpacity={0.26} />
        </radialGradient>
      </defs>

      {/* contact shadow stays put while the body bobs */}
      <ellipse cx={100} cy={187} rx={54} ry={7} fill="var(--shade)" />

      <g className="am-bob">
        {/* arms and feet sit behind the body */}
        {pose === "wave" ? (
          <>
            <Arm x={30} y={128} rot={18} />
            <Arm x={176} y={86.5} rot={28} wave />
          </>
        ) : raised ? (
          <>
            <Arm x={24} y={86.5} rot={-28} wave style={{ "--a": "7deg", "--d": "0.9s" } as CSSProperties} />
            <Arm x={176} y={86.5} rot={28} wave style={{ "--a": "7deg", "--d": "0.9s", "--delay": "-0.45s" } as CSSProperties} />
          </>
        ) : (
          <>
            <Arm x={30} y={128} rot={18} />
            <Arm x={170} y={128} rot={-18} />
          </>
        )}
        <ellipse className="am-foot" cx={74} cy={172} rx={16} ry={10} fill="var(--accent-solid-to)" />
        <ellipse className="am-foot" cx={126} cy={172} rx={16} ry={10} fill="var(--accent-solid-to)" style={{ "--delay": "-0.35s" } as CSSProperties} />

        {pose === "coin" && (
          <g className="am-coin">
            <circle cx={100} cy={21} r={14} fill={GOLD} stroke={GOLD_RIM} strokeWidth={2.5} />
            <circle cx={100} cy={21} r={8.5} fill="none" stroke={GOLD_RIM} strokeWidth={1.6} opacity={0.7} />
            <path d="M92 17a9 9 0 0 1 6-5" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
          </g>
        )}

        {/* body: clay gradient, spherical shade, upper-left highlight */}
        <ellipse cx={100} cy={112} rx={66} ry={60} fill={`url(#${id}c)`} />
        <ellipse cx={100} cy={112} rx={66} ry={60} fill={`url(#${id}s)`} />
        <ellipse cx={68} cy={84} rx={22} ry={12} transform="rotate(-35 68 84)" fill="#fff" opacity={0.3} />
        <circle cx={54} cy={100} r={3.5} fill="#fff" opacity={0.3} />

        {/* rim + coin slot */}
        <rect x={62} y={43} width={76} height={18} rx={9} fill={INK} opacity={0.2} />
        <rect x={62} y={40} width={76} height={18} rx={9} fill={`url(#${id}c)`} />
        <rect x={72} y={42.5} width={40} height={2.5} rx={1.25} fill="#fff" opacity={0.35} />
        <rect x={84} y={46} width={32} height={6} rx={3} fill={INK} />

        {/* face */}
        {pose === "sleepy" ? (
          <>
            <path d="M70 108q8 5 16 0M114 108q8 5 16 0" {...stroke} />
            <path d="M93 128q7 4 14 0" {...stroke} />
          </>
        ) : (
          <>
            {happy ? (
              <path d="M70 112q8-11 16 0M114 112q8-11 16 0" {...stroke} />
            ) : (
              <g className="am-blink">
                <circle cx={78} cy={108} r={7.5} fill={INK} />
                <circle cx={122} cy={108} r={7.5} fill={INK} />
                <circle cx={80.6} cy={105} r={2.5} fill="#fff" />
                <circle cx={124.6} cy={105} r={2.5} fill="#fff" />
              </g>
            )}
            {pose === "cheer" ? (
              <>
                <path d="M86 124q14 28 28 0Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
                <path d="M92 136q8-6 16 0q-8 6-16 0Z" fill={CHEEK} />
              </>
            ) : (
              <path d={pose === "coin" ? "M86 126q14 14 28 0" : "M91 127q9 7 18 0"} {...stroke} />
            )}
          </>
        )}
        <ellipse cx={60} cy={126} rx={9} ry={6} fill={CHEEK} opacity={0.75} />
        <ellipse cx={140} cy={126} rx={9} ry={6} fill={CHEEK} opacity={0.75} />
      </g>

      {pose === "sleepy" && (
        <>
          <Zed x={146} y={38} s={1} delay="0s" />
          <Zed x={162} y={22} s={0.75} delay="1s" />
          <Zed x={174} y={8} s={0.55} delay="2s" />
        </>
      )}
      {raised && (
        <>
          <Sparkle x={48} y={34} s={0.9} delay="0s" />
          <Sparkle x={156} y={28} delay="0.6s" />
          <Sparkle x={100} y={16} s={0.6} delay="1.2s" />
        </>
      )}
    </svg>
  );
}
