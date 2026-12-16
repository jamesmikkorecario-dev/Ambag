"use client";

import { useState, useTransition } from "react";
import { offline } from "@/lib/app-content-offline";
import type { ActionResult } from "./group-rpc";

/**
 * A Server Action call that can't throw: offline or a dropped connection rejects the fetch, which would otherwise
 * escape the transition and crash the page. Returns a result that names the fix instead.
 */
export function callAction<T extends object>(promise: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return promise.catch(() => ({ ok: false as const, error: navigator.onLine ? offline.actionFailed : offline.actionOffline }));
}

export const STATUS_EVENT = "ambag:status";

/** Says `message` in the page's `StatusRegion`, which outlives the row that was just removed by the refresh. */
export const announce = (message: string) => window.dispatchEvent(new CustomEvent(STATUS_EVENT, { detail: message }));

/** Calls a Server Action inside a transition: `pending` while it runs, `result` after. Keeps typed field values (no form reset). `success` is announced when it works. */
export function useAction<A extends unknown[], T extends object = object>(action: (...args: A) => Promise<ActionResult<T>>, success?: string) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult<T>>();
  const run = (...args: A) =>
    start(async () => {
      const r = await callAction(action(...args));
      setResult(r);
      if (r.ok && success) announce(success);
    });
  return { run, pending, result };
}
