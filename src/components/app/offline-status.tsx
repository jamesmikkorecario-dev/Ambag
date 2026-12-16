"use client";

import { CloudUpload, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { saveExpense } from "@/app/(app)/app/groups/[id]/expenses/actions";
import { Button } from "@/components/ui/button";
import { offline as copy } from "@/lib/app-content-offline";
import { useOnline, useQueued } from "@/lib/offline/hooks";
import { NOTICE_KEY, OUTBOX_EVENT, syncOutbox } from "@/lib/offline/outbox";

const NOTICE_MS = 8000;

/**
 * Mounted once in the app shell. Registers the service worker, syncs the outbox (on load, when the
 * connection returns, when the tab becomes visible, and on "Sync now"), and shows the offline banner,
 * the "n to sync" pill and the "saved on this phone" notice.
 */
export function OfflineStatus() {
  const router = useRouter();
  const online = useOnline();
  const queued = useQueued();
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState(false);

  const sync = useCallback(
    async (retryRejected = false) => {
      setSyncing(true);
      try {
        // Fresh server data (the group's expense list) once something landed.
        if ((await syncOutbox(saveExpense, { retryRejected })).sent) router.refresh();
      } catch {
        // IndexedDB unavailable: nothing was queued either, so there is nothing to retry.
      } finally {
        setSyncing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    const auto = () => navigator.onLine && void sync();
    const onVisible = () => document.visibilityState === "visible" && auto();
    auto();
    window.addEventListener("online", auto);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", auto);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  useEffect(() => {
    // A queued save can be followed by a full page load (offline route changes fall back to one): carry the notice across it.
    const carried = Date.now() - Number(sessionStorage.getItem(NOTICE_KEY)) < NOTICE_MS;
    const timer = carried ? window.setTimeout(() => setNotice(true)) : undefined;
    const onChange = (e: Event) => (e as CustomEvent).detail === "queued" && setNotice(true);
    window.addEventListener(OUTBOX_EVENT, onChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OUTBOX_EVENT, onChange);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(false), NOTICE_MS);
    return () => window.clearTimeout(t);
  }, [notice]);

  const pending = queued?.length ?? 0;
  return (
    <div role="status" className="mb-4 flex flex-col gap-2 empty:hidden">
      {online ? null : (
        <p className="neu-inset flex items-start gap-2 rounded-xl px-3 py-2 text-sm">
          <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {copy.banner} {copy.needsConnection}
          </span>
        </p>
      )}
      {notice && pending ? <p className="text-sm font-semibold">{copy.queued}</p> : null}
      {pending ? (
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CloudUpload aria-hidden className="size-4 shrink-0" />
            {copy.pending(pending)}
          </p>
          <Button variant="soft" size="sm" disabled={!online || syncing} onClick={() => sync(true)}>
            {syncing ? copy.syncing : copy.syncNow}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
