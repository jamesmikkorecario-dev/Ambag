"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { push as copy } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/client";

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const SW = "/sw.js";

// null on the server and during hydration, then the real answer.
const supportedNow = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const useSupported = () => useSyncExternalStore(() => () => {}, supportedNow, () => null);

// shortcut: `push_subscriptions` is newer than the generated types; drop the cast after the next `npm run db:types`.
const subscriptions = () => (createClient() as unknown as SupabaseClient).from("push_subscriptions");

function keyBytes(base64Url: string) {
  const raw = atob(base64Url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Turns push reminders on or off for this browser: service worker + push subscription + a `push_subscriptions` row. */
export function PushToggle({ userId }: { userId: string }) {
  const supported = useSupported();
  const [on, setOn] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker
      .getRegistration(SW)
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setOn(!!sub && Notification.permission === "granted"));
  }, [supported]);

  async function toggle() {
    setBusy(true);
    setMessage(undefined);
    try {
      if (on) {
        const sub = await (await navigator.serviceWorker.getRegistration(SW))?.pushManager.getSubscription();
        if (sub) {
          const { error } = await subscriptions().delete().eq("endpoint", sub.endpoint);
          if (error) throw error;
          await sub.unsubscribe();
        }
        setOn(false);
      } else {
        if ((await Notification.requestPermission()) !== "granted") return setMessage(copy.denied);
        await navigator.serviceWorker.register(SW);
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_KEY!) });
        const { p256dh, auth } = sub.toJSON().keys ?? {};
        const { error } = await subscriptions().upsert({ user_id: userId, endpoint: sub.endpoint, p256dh, auth }, { onConflict: "endpoint" });
        if (error) {
          await sub.unsubscribe();
          throw error;
        }
        setOn(true);
      }
    } catch {
      setMessage(copy.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground">{copy.lede}</p>
      {!VAPID_KEY ? (
        <p className="text-sm text-muted-foreground">{copy.notConfigured}</p>
      ) : supported === false ? (
        <>
          <p className="text-sm text-muted-foreground">{copy.unsupported}</p>
          <p className="text-sm text-muted-foreground">{copy.ios}</p>
        </>
      ) : supported ? (
        <>
          <Button variant="soft" disabled={busy || on === undefined} onClick={toggle} className="self-start">
            {busy ? copy.working : on ? copy.off : copy.on}
          </Button>
          <p role="status" className={`text-sm ${message === copy.error ? "text-danger" : "text-muted-foreground"}`}>
            {message ?? (on === undefined ? null : on ? copy.isOn : copy.isOff)}
          </p>
        </>
      ) : null}
    </div>
  );
}
