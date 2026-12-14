"use client";

import { LogOut } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { signOut } from "@/app/(app)/app/actions";
import { Button } from "@/components/ui/button";
import { profile } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/client";
import { listQueued } from "@/lib/offline/outbox";

const SW = "/sw.js";
// Keep in step with public/sw.js (PAGES) and src/lib/offline/outbox.ts (DB, STORE, NOTICE_KEY).
const PAGES_PREFIX = "ambag-pages-";
const OUTBOX_DB = "ambag-outbox";
const OUTBOX_STORE = "expenses";
const NOTICE_KEY = "ambag-outbox-notice";

/** Empties the queued-expense store in place; deleting the database would hang on this page's own open connection. */
function clearOutbox() {
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(OUTBOX_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(OUTBOX_STORE, { keyPath: "id" });
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(OUTBOX_STORE, "readwrite");
      tx.objectStore(OUTBOX_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = tx.onabort = () => reject(tx.error);
    };
  });
}

async function unsubscribePush(deleteRow: boolean) {
  const sub = await (await navigator.serviceWorker?.getRegistration(SW))?.pushManager.getSubscription();
  if (!sub) return;
  // The row needs the session, so it can only go while still signed in.
  if (deleteRow) await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}

/**
 * Forgets what the last user left on this device: cached pages, the push subscription and (when `outbox`)
 * unsynced expenses. Each step is independent and best effort, so one failure never blocks sign-out.
 */
export async function clearDeviceData({ outbox }: { outbox: boolean }) {
  sessionStorage.removeItem(NOTICE_KEY);
  // Tab memory (tab-memory.tsx): scroll positions, the groups search and the utang sub-tab belong to this user.
  for (const key of Object.keys(sessionStorage)) if (key.startsWith("ambag:")) sessionStorage.removeItem(key);
  const steps = [
    async () => Promise.all((await caches.keys()).filter((n) => n.startsWith(PAGES_PREFIX)).map((n) => caches.delete(n))),
    () => unsubscribePush(outbox),
    ...(outbox ? [clearOutbox] : []),
  ];
  await Promise.allSettled(steps.map((step) => step()));
}

/** Sign out: wipe this device's copy of the account, then end the session. Queued expenses are deleted too, so those need a confirmation. */
export function SignOutForm({ label }: { label: string }) {
  const [unsynced, setUnsynced] = useState(0);
  const [pending, start] = useTransition();
  const go = () =>
    start(async () => {
      await clearDeviceData({ outbox: true });
      await signOut();
    });
  async function ask() {
    const n = await listQueued().then((q) => q.length, () => 0);
    if (n > 0) setUnsynced(n);
    else go();
  }
  return (
    <div className="relative">
      <Button variant="soft" size="sm" disabled={pending} aria-expanded={unsynced > 0} onClick={ask}>
        <LogOut aria-hidden />
        {label}
      </Button>
      {/* Header action: the confirm drops below the button instead of pushing the header apart. */}
      {unsynced > 0 ? (
        <div role="alert" className="absolute top-full right-0 z-30 mt-2 flex w-72 max-w-[calc(100vw-2.5rem)] flex-col gap-3 rounded-[20px] border border-border bg-accent-soft p-4 shadow-[0_6px_20px_var(--shade)]">
          <p className="font-semibold">{profile.signOutUnsynced(unsynced)}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" size="sm" disabled={pending} onClick={go}>
              {profile.signOutAnyway}
            </Button>
            <Button variant="soft" size="sm" disabled={pending} onClick={() => setUnsynced(0)}>
              {profile.cancel}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Rendered where no session exists (sign-in page): drops what a previous user, or an expired session, left behind. */
export function SignedOutCleanup() {
  // Queued expenses stay: they may be the same person's, signing back in after the session expired.
  useEffect(() => {
    void clearDeviceData({ outbox: false });
  }, []);
  return null;
}
