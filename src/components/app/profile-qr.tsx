"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { removeQr, saveQr } from "@/app/(app)/app/profile/actions";
import { Button } from "@/components/ui/button";
import { profile } from "@/lib/app-content";
import { readQr } from "@/lib/qr-decode";
import type { QrView } from "@/lib/qr-image";
import { parseQrPh } from "@/lib/qrph";
import type { ActionResult } from "./group-rpc";
import { callAction } from "./group-use-action";

const copy = profile.qr;
const MAX_BYTES = 20 * 1024 * 1024;

/** Upload, preview and remove the QR Ph code. The picture is read in the browser and never stored: only the checked payload is (`profiles.qr_payload`). */
export function ProfileQr({ qr }: { qr: QrView | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove">();
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();

  async function run(kind: "upload" | "remove", job: () => Promise<{ text: string; error?: boolean }>) {
    setBusy(kind);
    const result = await job();
    setMessage(result);
    if (!result.error) router.refresh();
    setBusy(undefined);
  }

  const save = async (job: Promise<ActionResult>, done: string) => {
    const r = await callAction(job);
    return r.ok ? { text: done } : { text: r.error, error: true };
  };

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again must still fire change
    if (!file) return;
    if (file.size > MAX_BYTES) return setMessage({ text: copy.tooBig, error: true });
    await run("upload", async () => {
      let text: string | null;
      try {
        text = await readQr(file);
      } catch {
        return { text: copy.unreadable, error: true };
      }
      if (!text) return { text: copy.notFound, error: true };
      if (!parseQrPh(text)) return { text: copy.notQrPh, error: true };
      return save(saveQr(text), copy.uploaded);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {qr ? (
        <div className="flex flex-col gap-2">
          {/* Data URL drawn on the server: plain <img>, no optimisation. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.image} alt={copy.alt} width={192} height={192} className="size-48 rounded-2xl bg-white object-contain" />
          {qr.name ? <p className="text-sm text-muted-foreground">{copy.accountName(qr.name)}</p> : null}
        </div>
      ) : null}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload} />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="soft" disabled={!!busy} onClick={() => input.current?.click()}>
          {busy === "upload" ? copy.uploading : qr ? copy.replace : copy.upload}
        </Button>
        {qr ? (
          <Button variant="soft" disabled={!!busy} className="text-danger!" onClick={() => run("remove", () => save(removeQr(), copy.removed))}>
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
