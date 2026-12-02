import { ImageResponse } from "next/og";
import { renderToStaticMarkup } from "react-dom/server";
import { LogoMark } from "@/components/brand/logo";
import { Mascot } from "@/components/brand/mascot";
import { hero, site } from "@/lib/content";

export const alt = "Ambag — split the bill, not the barkada";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Satori cannot resolve CSS variables, so pin the light-theme values.
const COLORS: Record<string, string> = {
  "accent-solid-from": "#c0521f",
  "accent-solid-to": "#a33d12",
  accent: "#a8461a",
  background: "#f1e8de",
  foreground: "#2a1f17",
  highlight: "#ffffff",
  shade: "#d5c5b3",
  success: "#276b43",
};

const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export default function OpengraphImage() {
  const mascot = renderToStaticMarkup(<Mascot pose="wave" animated={false} size={320} />).replace(
    /var\(--([\w-]+)\)/g,
    (m, name: string) => COLORS[name] ?? m,
  );
  const [a, b, c] = hero.titleParts;
  /* eslint-disable @next/next/no-img-element */
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#f1e8de", color: "#2a1f17", padding: 80, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <img src={uri(renderToStaticMarkup(<LogoMark size={120} />))} width={120} height={120} alt="" />
            <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -3 }}>{site.name}</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 48, fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            <span style={{ whiteSpace: "pre" }}>{a}</span>
            <span style={{ color: "#a8461a" }}>{b}</span>
            <span style={{ whiteSpace: "pre" }}>{c}</span>
          </div>
          <div style={{ marginTop: 32, fontSize: 28, color: "#6b5646" }}>{site.tagline}</div>
        </div>
        <img src={uri(mascot)} width={320} height={320} alt="" />
      </div>
    ),
    size,
  );
}
