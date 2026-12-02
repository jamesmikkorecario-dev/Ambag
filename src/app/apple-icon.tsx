import { ImageResponse } from "next/og";
import { renderToStaticMarkup } from "react-dom/server";
import { LogoMark } from "@/components/brand/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // Full-bleed: iOS applies its own corner mask.
  const svg = renderToStaticMarkup(<LogoMark size={180} />).replaceAll('rx="9"', 'rx="0"');
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={180} height={180} alt="" />, size);
}
