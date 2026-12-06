import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/** True when the bytes start like a JPEG, PNG or WebP file (the only types the app stores). */
export function isImageBytes(b: Uint8Array): boolean {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x);
  return at(0, 0xff, 0xd8, 0xff) || at(0, 0x89, 0x50, 0x4e, 0x47) || (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50));
}

/**
 * Checks a just-uploaded `receipts` object really is an image (the bucket only checks the MIME type the client claims).
 * Anything else is deleted. Objects are ≤5 MB, so it downloads the whole file rather than a range.
 */
export async function keepIfImage(supabase: SupabaseClient<Database>, path: string): Promise<boolean> {
  const { data } = await supabase.storage.from("receipts").download(path);
  if (data && isImageBytes(new Uint8Array(await data.slice(0, 12).arrayBuffer()))) return true;
  await supabase.storage.from("receipts").remove([path]);
  return false;
}
