/** Browser-only: find a QR code in a picked image and return its text. jsQR is loaded only when this runs. */
import { decodeImage, drawScaled } from "@/lib/image-clean";

/** Full size first (a clean screenshot decodes best as-is), then ~1000px (big, noisy photos decode better smaller). */
const SIDES = [2400, 1000];

export async function readQr(file: Blob): Promise<string | null> {
  const image = await decodeImage(file);
  try {
    const { default: jsQR } = await import("jsqr");
    for (const side of SIDES) {
      if (side < SIDES[0] && Math.max(image.width, image.height) <= side) break; // already tried at this size
      const { canvas, ctx } = drawScaled(image, side, "#fff");
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hit = jsQR(px.data, px.width, px.height);
      if (hit?.data) return hit.data;
    }
    return null;
  } finally {
    image.close();
  }
}
