/**
 * QR Ph (EMVCo merchant-presented QR, as GCash and Maya show in "My QR") payload checks. Pure: runs in the browser
 * before upload and again in the Server Action, which is the one that counts.
 *
 * Rules: ≤512 chars; strict TLV (2-digit tag, 2-digit length, value) with nothing left over; tag 00 = "01" first;
 * each top-level tag once; 58 = "PH"; 53 = "608" when present; some account tag in 26–51 (GUID not checked: GCash,
 * Maya and the banks each use their own); 63 last with a CRC-16/CCITT-FALSE over everything up to and including "6304".
 */
export const QRPH_MAX = 512;

export type QrPh = {
  /** Merchant/account name (tag 59), as printed in the QR; "" when absent. */
  name: string;
};

export function crc16(text: string): string {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= (text.charCodeAt(i) & 0xff) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Top-level `[tag, value]` pairs, or null when the text isn't exactly a run of well-formed TLVs. */
function tlv(text: string): [string, string][] | null {
  const out: [string, string][] = [];
  for (let i = 0; i < text.length; ) {
    const head = text.slice(i, i + 4);
    if (!/^\d{4}$/.test(head)) return null;
    const end = i + 4 + Number(head.slice(2));
    if (end > text.length) return null;
    out.push([head.slice(0, 2), text.slice(i + 4, end)]);
    i = end;
  }
  return out;
}

/** The parsed payload when it is a valid QR Ph payment code, else null. */
export function parseQrPh(raw: string): QrPh | null {
  const payload = raw.trim();
  if (payload.length > QRPH_MAX || !payload.startsWith("000201")) return null;
  const tags = tlv(payload);
  if (!tags || new Set(tags.map(([t]) => t)).size !== tags.length) return null;
  const get = (t: string) => tags.find(([id]) => id === t)?.[1];
  const [lastId, crc] = tags[tags.length - 1];
  if (lastId !== "63" || crc.length !== 4 || crc.toUpperCase() !== crc16(payload.slice(0, -4))) return null;
  if (get("58") !== "PH" || (get("53") !== undefined && get("53") !== "608")) return null;
  if (!tags.some(([id, v]) => Number(id) >= 26 && Number(id) <= 51 && v)) return null;
  return { name: get("59") ?? "" };
}

/** "JUAN DELA CRUZ" → "J**N D**A C**Z": enough for a friend to sanity-check, not enough to copy the name. */
export function maskName(name: string): string {
  return name.replace(/\S{3,}/g, (w) => w[0] + "*".repeat(w.length - 2) + w[w.length - 1]);
}
