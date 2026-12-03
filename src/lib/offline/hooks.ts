"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { listQueued, OUTBOX_EVENT, type QueuedExpense } from "./outbox";

const subscribe = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

/** `navigator.onLine`; true on the server. It can say true on a dead network, so saves still fall back to the outbox on failure. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

/** Expenses waiting in the outbox (oldest first); undefined until IndexedDB has answered. Stays current as the outbox changes. */
export function useQueued() {
  const [queued, setQueued] = useState<QueuedExpense[]>();
  useEffect(() => {
    let live = true;
    const load = () =>
      listQueued().then(
        (q) => live && setQueued(q),
        () => live && setQueued([]),
      );
    load();
    window.addEventListener(OUTBOX_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(OUTBOX_EVENT, load);
    };
  }, []);
  return queued;
}
