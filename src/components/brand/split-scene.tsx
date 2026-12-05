"use client";

import type { CSSProperties } from "react";
import { Mascot, useLive } from "@/components/brand/mascot";

/**
 * Start-section vignette: Baryada behind a low table splits a ₱960 receipt into three ₱320 slips and pockets a coin
 * from each. One 8 s loop, every keyframe on the same clock (percentages below are of 8 s):
 *   0–12 receipt rests · 12–22 cut lines draw · 24–34 slips slide apart, ₱960 becomes ₱320 · 35–60 three coins fly
 *   into the slot (a "gulp" squash on each landing) · 61–86 cheer and two hops · 88–95 slips rejoin · 96–100 rest.
 * The markup is the reduced-motion frame (slips apart, Baryada happy). Animation only runs while `live`
 * (on screen, tab visible) and only under prefers-reduced-motion: no-preference; only transform and opacity move.
 * Layers: scene SVG (table, slips, coins) under the Mascots, which are clipped at the table's back edge so he stands behind it.
 */
const W = 360;
const H = 300;
const TABLE_BACK = 178; // y of the table's back edge: the mascot is clipped here
const SLOT = { x: 180, y: 58 }; // coin slot on his head (mascot box is 220 units at x 70)
const SLIP_Y = 184;
const SLIP_W = 76;
const SLIP_H = 32;
const COIN_Y = 196;

const INK = "#2f160a";
const GOLD = "#e9b44c";
const GOLD_RIM = "#b8801f";
const PAPER = "#fbf4e8";
const BAR = "#d3c5b3";
const CUT = "#a33d12";

// Slips as cut: abutting at cx, then sliding by dx and turning by rot. `delay` is when each coin leaves.
const SLIPS = [
  { cx: 104, dx: -28, rot: -3, bars: [40, 28], delay: 2.7 },
  { cx: 180, dx: 0, rot: 0, bars: [36, 46], delay: 3.2 },
  { cx: 256, dx: 28, rot: 3, bars: [30, 38], delay: 3.7 },
];
const SEAMS = [142, 218];

const wood = "color-mix(in oklab, var(--accent) 24%, var(--background))";
const woodFront = "color-mix(in oklab, var(--accent) 42%, var(--background))";
const woodBack = "color-mix(in oklab, var(--accent) 30%, var(--background))";

const CSS = `
.bs-cheer { opacity: 1; }
.bs-idle { opacity: 0; }
.bs-slip { transform-box: fill-box; transform-origin: center; transform: translate(var(--dx)) rotate(var(--rot)); }
.bs-each, .bs-total { transform-box: fill-box; transform-origin: center; }
.bs-total, .bs-lines, .bs-coin-y { opacity: 0; }
.bs-cover { transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(0); }
.bs-coin-y, .bs-coin-f { transform-box: fill-box; transform-origin: center; }
.bs-hop { transform-origin: 50% 90%; }
@media (prefers-reduced-motion: no-preference) {
  .bs-live .bs-slip { animation: bs-slip 8s var(--ease-out) infinite; }
  .bs-live .bs-total { animation: bs-total 8s var(--ease-out) infinite; }
  .bs-live .bs-each { animation: bs-each 8s var(--ease-out) infinite; }
  .bs-live .bs-lines { animation: bs-lines 8s linear infinite; }
  .bs-live .bs-cover { animation: bs-cover 8s var(--ease-out) var(--delay) infinite backwards; }
  .bs-live .bs-coin-x { animation: bs-coin-x 8s ease-in var(--delay) infinite backwards; }
  .bs-live .bs-coin-y { animation: bs-coin-y 8s cubic-bezier(0.25, 0.6, 0.4, 1) var(--delay) infinite backwards; }
  .bs-live .bs-coin-f { animation: bs-coin-f 8s ease-in-out var(--delay) infinite backwards; }
  .bs-live .bs-hop { animation: bs-hop 8s var(--ease-out) infinite; }
  .bs-live .bs-idle { animation: bs-idle 8s var(--ease-out) infinite; }
  .bs-live .bs-cheer { animation: bs-cheer 8s var(--ease-out) infinite; }
}
@keyframes bs-slip {
  0%, 24%, 94%, 100% { transform: none; }
  34%, 87% { transform: translate(var(--dx)) rotate(var(--rot)); }
}
@keyframes bs-total { 0%, 24%, 94%, 100% { opacity: 1; } 29%, 88% { opacity: 0; } }
@keyframes bs-each {
  0%, 26%, 91%, 100% { opacity: 0; transform: scale(0.7); }
  31%, 87% { opacity: 1; transform: none; }
}
@keyframes bs-lines { 0%, 24% { opacity: 1; } 27%, 100% { opacity: 0; } }
@keyframes bs-cover {
  0% { transform: scaleY(1); animation-timing-function: linear; }
  8%, 84% { transform: scaleY(0); }
  84.01%, 100% { transform: scaleY(1); }
}
@keyframes bs-coin-x { 0% { transform: translateX(0); } 14%, 100% { transform: translateX(var(--dx)); } }
@keyframes bs-coin-y {
  0% { transform: translateY(0) scale(0.3); opacity: 0; }
  2% { opacity: 1; }
  8% { transform: translateY(var(--ap)) scale(1); animation-timing-function: ease-in; }
  14% { transform: translateY(var(--end)) scale(1); opacity: 1; }
  14.1%, 100% { transform: translateY(var(--end)) scale(1); opacity: 0; }
}
@keyframes bs-coin-f { 0%, 8% { transform: scaleX(1); } 14%, 100% { transform: scaleX(0.15); } }
@keyframes bs-hop {
  0%, 47%, 51%, 53.3%, 57.2%, 59.5%, 63%, 75%, 86.5%, 100% { transform: none; }
  48.2%, 54.5% { transform: scale(1.035, 0.965); }
  60.7% { transform: scale(1.04, 0.96); }
  64% { transform: scale(1.05, 0.94); }
  68% { transform: translateY(-5.5%) scale(0.97, 1.05); animation-timing-function: ease-in; }
  72% { transform: scale(1.05, 0.95); }
  78% { transform: scale(1.04, 0.96); }
  81% { transform: translateY(-3%) scale(0.98, 1.03); animation-timing-function: ease-in; }
  84% { transform: scale(1.03, 0.97); }
}
@keyframes bs-idle {
  0%, 60.5%, 91.5%, 100% { opacity: 1; }
  60.6%, 90% { opacity: 0; }
}
@keyframes bs-cheer {
  0%, 59%, 91.5%, 100% { opacity: 0; }
  60.5%, 91.4% { opacity: 1; }
}
`;

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const vars = (v: Record<string, string | number>) => v as CSSProperties;

export function SplitScene({ className = "" }: { className?: string }) {
  const [ref, live] = useLive<HTMLDivElement>(true);
  return (
    <div ref={ref} aria-hidden className={`${live ? "bs-live " : ""}${className}`} style={{ aspectRatio: `${W} / ${H}` }}>
      <style>{CSS}</style>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" focusable="false">
        <ellipse cx={180} cy={132} rx={150} ry={128} fill="color-mix(in oklab, var(--accent) 9%, var(--background))" />
        <ellipse cx={180} cy={292} rx={152} ry={6} fill="var(--shade)" />

        {/* table: back legs, front legs, front edge, top */}
        <path d="M60 220h10l-2 54h-6zM290 220h10l-2 54h-6z" fill={woodBack} />
        <path d="M34 236h16l-2 54H38zM310 236h16l-2 54h-8z" fill={woodFront} />
        <rect x={12} y={220} width={336} height={18} rx={6} fill={woodFront} />
        <path d={`M38 ${TABLE_BACK}H322L348 222H12Z`} fill={wood} stroke={wood} strokeWidth={6} strokeLinejoin="round" />
        <path d="M18 222.5H342" stroke="#fff" strokeOpacity={0.3} strokeWidth={1.5} strokeLinecap="round" />

        {/* receipt: three abutting slips */}
        {SLIPS.map(({ cx, dx, rot, bars }, i) => (
          <g key={cx} className="bs-slip" style={vars({ "--dx": `${dx}px`, "--rot": `${rot}deg` })}>
            <rect x={cx - SLIP_W / 2} y={SLIP_Y + 2} width={SLIP_W} height={SLIP_H} rx={3} fill="var(--shade)" />
            <rect x={cx - SLIP_W / 2} y={SLIP_Y} width={SLIP_W} height={SLIP_H} rx={3} fill={PAPER} />
            {bars.map((w, j) => (
              <rect key={j} x={cx - SLIP_W / 2 + 8} y={SLIP_Y + 6 + j * 6} width={w} height={3} rx={1.5} fill={BAR} />
            ))}
            {i === 1 && <text className="bs-total" x={cx} y={SLIP_Y + 28} textAnchor="middle" style={{ font: "800 14px var(--font-sans)" }} fill={INK}>₱960</text>}
            <text className="bs-each" x={cx} y={SLIP_Y + 28} textAnchor="middle" style={{ font: "800 14px var(--font-sans)" }} fill={INK}>₱320</text>
          </g>
        ))}

        {/* cut lines: a paper-coloured cover over each wipes away top to bottom */}
        <g className="bs-lines" stroke={CUT} strokeWidth={1.5} strokeDasharray="3.5 3" strokeLinecap="round">
          {SEAMS.map((x) => <line key={x} x1={x} y1={SLIP_Y + 2} x2={x} y2={SLIP_Y + SLIP_H - 2} />)}
        </g>
        {SEAMS.map((x, i) => (
          <rect key={x} className="bs-cover" x={x - 2.5} y={SLIP_Y} width={5} height={SLIP_H} fill={PAPER} style={vars({ "--delay": `${0.96 + i * 0.24}s` })} />
        ))}

        {/* coins leave the split slips (x, y, flip on separate groups so each gets its own curve) and drop behind the rim */}
        {SLIPS.map(({ cx, dx, delay }) => (
          <g key={cx} transform={`translate(${cx + dx} ${COIN_Y})`} style={vars({ "--delay": `${delay}s`, "--dx": `${SLOT.x - cx - dx}px`, "--ap": `${16 - COIN_Y}px`, "--end": `${SLOT.y - COIN_Y}px` })}>
            <g className="bs-coin-x">
              <g className="bs-coin-y">
                <g className="bs-coin-f">
                  <circle r={8.5} fill={GOLD} stroke={GOLD_RIM} strokeWidth={1.6} />
                  <circle r={5} fill="none" stroke={GOLD_RIM} strokeWidth={1} opacity={0.7} />
                  <path d="M-5.2-2.6a5.8 5.8 0 0 1 3.8-3.2" fill="none" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" opacity={0.7} />
                </g>
              </g>
            </g>
          </g>
        ))}
      </svg>

      {/* Baryada: idle until the coins are in, then cheers; clipped at the table's back edge */}
      <div className="absolute inset-0" style={{ clipPath: `inset(-10% -10% ${pct(H - TABLE_BACK, H)} -10%)` }}>
        <div className="bs-hop absolute top-0" style={{ left: pct(70, W), width: pct(220, W), aspectRatio: "1" }}>
          <Mascot pose="idle" size={220} className="bs-idle absolute inset-0 size-full" />
          <Mascot pose="cheer" size={220} className="bs-cheer absolute inset-0 size-full" />
        </div>
      </div>
    </div>
  );
}
