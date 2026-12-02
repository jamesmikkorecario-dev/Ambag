import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { hero, site } from "@/lib/content";

export const alt = "Ambag — split the bill, not the barkada";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const asset = async (name: string) =>
  `data:image/svg+xml;base64,${(await readFile(join(process.cwd(), "public/brand", name))).toString("base64")}`;

export default async function OpengraphImage() {
  const [mark, mascot] = await Promise.all([asset("mark-tile.svg"), asset("baryada-wave.svg")]);
  const [a, b, c] = hero.titleParts;
  /* eslint-disable @next/next/no-img-element */
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#f1e8de", color: "#2a1f17", padding: 80, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <img src={mark} width={120} height={120} alt="" />
            <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -3 }}>{site.name}</div>
          </div>
          {/* Two fixed lines: Satori renders a wrapped span's leading space as an indent. */}
          <div style={{ display: "flex", flexDirection: "column", marginTop: 48, fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            <div style={{ display: "flex" }}>
              <span style={{ whiteSpace: "pre" }}>{a}</span>
              <span style={{ color: "#a8461a" }}>{b}</span>
            </div>
            <span>{c.trim()}</span>
          </div>
          <div style={{ marginTop: 32, fontSize: 28, color: "#6b5646" }}>{site.tagline}</div>
        </div>
        <img src={mascot} width={320} height={320} alt="" />
      </div>
    ),
    size,
  );
}
