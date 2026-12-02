import { useId } from "react";

type MarkProps = {
  variant?: "tile" | "plain";
  /** Rendered pixel size (square). */
  size?: number;
  /** Accessible name. Omit when the mark sits next to the wordmark: it is then hidden from assistive tech. */
  title?: string;
  className?: string;
};

/*
 * The single-storey "a": a ring coin (bowl) and a capsule coin (stem), tops and bottoms aligned. Both are drawn translucent,
 * so where they overlap the alpha stacks and the shared "ambag" reads as a denser lens.
 */
function Coins({ color, dy = 0 }: { color: string; dy?: number }) {
  return (
    <g transform={`translate(0 ${dy})`} fill={color} fillOpacity={0.78} stroke={color} strokeOpacity={0.78}>
      <circle cx={14.75} cy={17.5} r={5.05} fill="none" strokeWidth={4.9} />
      <rect x={18.75} y={10} width={6} height={15} rx={3} stroke="none" />
    </g>
  );
}

export function LogoMark({ variant = "tile", size = 32, title, className }: MarkProps) {
  const id = useId().replace(/\W/g, "");
  const a11y = title ? { role: "img" as const } : { "aria-hidden": true as const };
  const plain = variant === "plain";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={plain ? "6.75 8.25 18.5 18.5" : "0 0 32 32"}
      width={size}
      height={size}
      className={className}
      focusable="false"
      {...a11y}
    >
      {title && <title>{title}</title>}
      {plain ? (
        <Coins color="currentColor" />
      ) : (
        <>
          <defs>
            <linearGradient id={`${id}g`} x1="0.15" y1="0" x2="0.85" y2="1">
              <stop offset="0" style={{ stopColor: "var(--accent-solid-from)" }} />
              <stop offset="1" style={{ stopColor: "var(--accent-solid-to)" }} />
            </linearGradient>
            <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity={0.3} />
              <stop offset="0.5" stopColor="#fff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect width={32} height={32} rx={9} fill={`url(#${id}g)`} />
          <rect width={32} height={32} rx={9} fill={`url(#${id}h)`} />
          <g transform="translate(16 16) scale(1.4) translate(-16 -17.5)">
            <g opacity={0.3}>
              <Coins color="#3d1304" dy={0.8} />
            </g>
            <Coins color="#fffaf3" />
          </g>
        </>
      )}
    </svg>
  );
}

type LogoProps = MarkProps & {
  /** Extra classes for the wordmark. It inherits a font size of 0.7 × `size`; override with a text-* class. */
  wordmarkClassName?: string;
};

/** Mark + "Ambag" wordmark. The wordmark is real text, so the mark is decorative unless `title` is given. */
export function Logo({ size = 32, variant = "tile", title, className, wordmarkClassName }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-[0.35em] ${className ?? ""}`} style={{ fontSize: size * 0.7 }}>
      <LogoMark size={size} variant={variant} title={title} />
      <span className={`font-sans leading-none font-extrabold tracking-[-0.03em] ${wordmarkClassName ?? ""}`}>Ambag</span>
    </span>
  );
}
