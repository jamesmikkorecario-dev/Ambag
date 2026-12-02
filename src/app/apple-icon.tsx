import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const svg = (await readFile(join(process.cwd(), "public/brand/mark-tile.svg"))).toString("base64");
  // Full-bleed: iOS applies its own corner mask.
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={`data:image/svg+xml;base64,${svg}`} width={180} height={180} alt="" />, size);
}
