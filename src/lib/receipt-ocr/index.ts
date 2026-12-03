/**
 * Browser-only receipt OCR: photo in, parsed receipt plus the processed JPEG out.
 *
 * tesseract.js is imported lazily and loads its worker, WASM core and English language data (a few MB, then
 * cached by the browser) from its default CDN (jsdelivr). So the first scan needs a connection. We keep the
 * default on purpose: self-hosting means shipping ~4 MB of static files; do that only if the CDN becomes a problem.
 */
import { parseReceipt, type ParsedReceipt } from "@/lib/receipt/parse";

const MAX_SIDE = 1600;
const CONTRAST = 1.5;
/** Share of the progress bar spent on downloading language data; recognising gets the rest. */
const LOAD_SHARE = 0.3;

/** Downscale to MAX_SIDE, grayscale and boost contrast: smaller, cleaner input is faster and reads better. */
async function prepare(file: Blob) {
  // from-image applies the EXIF rotation phone cameras rely on.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (gray - 128) * CONTRAST + 128));
  }
  ctx.putImageData(pixels, 0, 0);
  const image = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn’t encode the image"))), "image/jpeg", 0.8),
  );
  return { canvas, image };
}

/**
 * Reads a receipt photo. `onProgress` gets 0 to 1 (language download, then recognition).
 * Aborting `signal` rejects with an AbortError and stops the worker. Rejects with the underlying error when
 * the file isn't a decodable image or the OCR assets can't be fetched.
 */
export async function scanImage(file: Blob, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<{ receipt: ParsedReceipt; image: Blob }> {
  const aborted = new Promise<never>((_, reject) => {
    const stop = () => reject(new DOMException("Scan cancelled", "AbortError"));
    if (signal?.aborted) stop();
    else signal?.addEventListener("abort", stop, { once: true });
  });
  aborted.catch(() => {}); // Marks it handled when the scan finishes first.
  const race = <T>(p: Promise<T>) => Promise.race([p, aborted]);

  const { canvas, image } = await race(prepare(file));
  const { createWorker } = await race(import("tesseract.js"));
  let best = 0;
  const report = (f: number) => onProgress((best = Math.max(best, f)));
  const creating = createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "loading language traineddata") report(m.progress * LOAD_SHARE);
      else if (m.status === "recognizing text") report(LOAD_SHARE + m.progress * (1 - LOAD_SHARE));
    },
  });
  try {
    const worker = await race(creating);
    const { data } = await race(worker.recognize(canvas));
    onProgress(1);
    return { receipt: parseReceipt(data.text), image };
  } finally {
    void creating.then((w) => w.terminate(), () => {});
  }
}
