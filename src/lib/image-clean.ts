/** Browser-only: decode a picked image and re-encode it, so no EXIF (GPS, camera) or non-image payload survives. */

/** Longest side kept. Receipts and payment screenshots stay readable at this size. */
export const CLEAN_MAX_SIDE = 2000;

export type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

/** Decodes with EXIF rotation applied. Rejects when the file isn't an image the browser can read. */
export async function decodeImage(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // Fall through to <img>: some engines reject blobs createImageBitmap can still show.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws `image` scaled so its longest side is at most `maxSide`. */
export function drawScaled(image: Decoded, maxSide: number, background?: string) {
  const k = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * k));
  canvas.height = Math.max(1, Math.round(image.height * k));
  const ctx = canvas.getContext("2d", { willReadFrequently: !background })!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

/** A fresh JPEG of `file`, at most 2000px on its longest side. Rejects when `file` isn't a readable image. */
export async function cleanImage(file: Blob): Promise<Blob> {
  const image = await decodeImage(file);
  try {
    // JPEG has no alpha: paint white first so a transparent PNG screenshot doesn't turn black.
    const { canvas } = drawScaled(image, CLEAN_MAX_SIDE, "#fff");
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85));
  } finally {
    image.close();
  }
}
