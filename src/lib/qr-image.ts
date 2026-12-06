import { maskName, parseQrPh } from "@/lib/qrph";

export type QrView = { image: string; name: string };

/** Server side: a stored QR Ph payload drawn as a PNG data URL, plus the masked account name. Null when there is no payload. */
export async function qrView(payload: string | null | undefined): Promise<QrView | null> {
  if (!payload) return null;
  const { toDataURL } = await import("qrcode");
  return { image: await toDataURL(payload, { margin: 2, width: 448 }), name: maskName(parseQrPh(payload)?.name ?? "") };
}
