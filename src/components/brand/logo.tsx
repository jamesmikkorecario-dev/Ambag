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
 * A single-storey "a" built from two coins: a ring (the bowl) and an edge-on coin (the stem, a capsule). Tops and bottoms align.
 * Where they overlap, a separate lens is drawn in `lens`; without `lens` it is the same ink faded through a mask,
 * so the overlap reads lighter on any background. `bold` (small sizes) thickens the ring and shrinks the counter's detail.
 */
function Glyph({ id, fill, lens, bold }: { id: string; fill: string; lens?: string; bold: boolean }) {
  const ring = { cx: 13, cy: 16, r: bold ? 5.5 : 5.7, fill: "none", strokeWidth: bold ? 4 : 3.6, clipPath: `url(#${id}s)` };
  return (
    <>
      <defs>
        <clipPath id={`${id}s`}>
          <rect x={17.6} y={8.5} width={4.8} height={15} />
        </clipPath>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={4} y={7} width={20} height={19}>
          <rect x={4} y={7} width={20} height={19} fill="#fff" />
          {/* black at 55% over white: the lens keeps 45% of the ink */}
          <circle {...ring} stroke="#000" strokeOpacity={0.55} />
        </mask>
      </defs>
      <g mask={lens ? undefined : `url(#${id}m)`}>
        <circle {...ring} clipPath={undefined} stroke={fill} />
        <rect x={17.6} y={8.5} width={4.8} height={15} rx={2.4} fill={fill} />
      </g>
      {lens && <circle {...ring} stroke={lens} />}
    </>
  );
}

export function LogoMark({ variant = "tile", size = 32, title, className }: MarkProps) {
  const id = useId().replace(/\W/g, "");
  const a11y = title ? { role: "img" as const } : { "aria-hidden": true as const };
  const plain = variant === "plain";
  const bold = size < 24;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={plain ? "4.95 7 18 18" : "0 0 32 32"}
      width={size}
      height={size}
      className={className}
      focusable="false"
      {...a11y}
    >
      {title && <title>{title}</title>}
      {plain ? (
        <Glyph id={id} fill="currentColor" bold={bold} />
      ) : (
        <>
          <defs>
            <linearGradient id={`${id}g`} x1="0.15" y1="0" x2="0.85" y2="1">
              <stop offset="0" stopColor="#c0521f" />
              <stop offset="1" stopColor="#a33d12" />
            </linearGradient>
            <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity={0.3} />
              <stop offset="0.5" stopColor="#fff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <rect width={32} height={32} rx={9} fill={`url(#${id}g)`} />
          <rect width={32} height={32} rx={9} fill={`url(#${id}h)`} />
          <g transform="translate(16 16) scale(1.3) translate(-13.95 -16)">
            <g opacity={0.3} transform="translate(0 0.8)">
              <Glyph id={`${id}x`} fill="#3d1304" lens="#3d1304" bold={bold} />
            </g>
            <Glyph id={id} fill="#f9cfb0" lens="#fff" bold={bold} />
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
