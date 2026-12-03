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

/** Calls a Server Action inside a transition: `pending` while it runs, `result` after. Keeps typed field values (no form reset). */
export function useAction<A extends unknown[], T extends object = object>(action: (...args: A) => Promise<ActionResult<T>>) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult<T>>();
  const run = (...args: A) => start(async () => setResult(await callAction(action(...args))));
  return { run, pending, result };
}
