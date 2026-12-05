"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { profile } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/client";

const copy = profile.qr;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Upload, preview and remove the QR Ph image: `qr/<user_id>/qr.<ext>` (the owner may write it) and `profiles.qr_path`. `url` is a short-lived signed URL. */
export function ProfileQr({ userId, path, url }: { userId: string; path: string | null; url: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove">();
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();

  async function run(kind: "upload" | "remove", job: () => Promise<string>) {
    setBusy(kind);
    try {
      setMessage({ text: await job() });
      router.refresh();
    } catch {
      setMessage({ text: copy.error, error: true });
    } finally {
      setBusy(undefined);
    }
  }

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again must still fire change
    if (!file) return;
    const bad = !EXT[file.type] ? copy.badType : file.size > MAX_BYTES ? copy.tooBig : null;
    if (bad) return setMessage({ text: bad, error: true });
    await run("upload", async () => {
      const supabase = createClient();
      const next = `${userId}/qr.${EXT[file.type]}`;
      const up = await supabase.storage.from("qr").upload(next, file, { upsert: true, contentType: file.type });
      if (up.error) throw up.error;
      const row = await supabase.from("profiles").update({ qr_path: next }).eq("user_id", userId);
      if (row.error) throw row.error;
      if (path && path !== next) await supabase.storage.from("qr").remove([path]);
      return copy.uploaded;
    });
  }

  const remove = () =>
    run("remove", async () => {
      const supabase = createClient();
      const row = await supabase.from("profiles").update({ qr_path: null }).eq("user_id", userId);
      if (row.error) throw row.error;
      const gone = await supabase.storage.from("qr").remove([path!]);
      if (gone.error) throw gone.error;
      return copy.removed;
    });

  return (
    <div className="flex flex-col gap-4">
      {url ? (
        // Signed Storage URL, not optimisable by next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={copy.alt} width={192} height={192} className="size-48 rounded-2xl bg-white object-contain" />
      ) : null}
      <input ref={input} type="file" accept={Object.keys(EXT).join(",")} hidden onChange={upload} />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="soft" disabled={!!busy} onClick={() => input.current?.click()}>
          {busy === "upload" ? copy.uploading : path ? copy.replace : copy.upload}
        </Button>
        {path ? (
          <Button variant="soft" disabled={!!busy} className="text-danger!" onClick={remove}>
            {busy === "remove" ? copy.removing : copy.remove}
          </Button>
        ) : null}
      </div>
      <p role="status" className={`text-sm ${message?.error ? "text-danger" : "text-muted-foreground"}`}>
        {message?.text}
      </p>
    </div>
  );
}
