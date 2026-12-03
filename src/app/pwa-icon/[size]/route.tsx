import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The 192 and 512 px PNGs Chrome wants in the web app manifest, drawn like apple-icon.tsx.
export const dynamicParams = false;
export const generateStaticParams = () => [{ size: "192" }, { size: "512" }];

export async function GET(_req: Request, { params }: RouteContext<"/pwa-icon/[size]">) {
  const px = Number((await params).size);
  const svg = (await readFile(join(process.cwd(), "public/brand/mark-tile.svg"))).toString("base64");
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={`data:image/svg+xml;base64,${svg}`} width={px} height={px} alt="" />, { width: px, height: px });
}
