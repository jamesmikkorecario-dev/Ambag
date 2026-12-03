"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "./group-rpc";

/** Calls a Server Action inside a transition: `pending` while it runs, `result` after. Keeps typed field values (no form reset). */
export function useAction<A extends unknown[], T extends object = object>(action: (...args: A) => Promise<ActionResult<T>>) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult<T>>();
  const run = (...args: A) => start(async () => setResult(await action(...args)));
  return { run, pending, result };
}
