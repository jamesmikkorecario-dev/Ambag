"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { settle as copy } from "@/lib/app-content-settle";
import type { ActionResult } from "./group-rpc";
import { useAction } from "./group-use-action";

/** One settle action. With `prompt` it asks first (the prompt names the amount); without, it runs on press. Pending and error states included. */
export function SettleAction({
  label,
  ariaLabel,
  prompt,
  confirmLabel,
  variant = "primary",
  action,
}: {
  label: string;
  ariaLabel?: string;
  prompt?: string;
  confirmLabel?: string;
  variant?: "primary" | "soft";
  action: () => Promise<ActionResult>;
}) {
  const [asking, setAsking] = useState(false);
  const { run, pending, result } = useAction(action);
  const error = result && !result.ok ? result.error : undefined;

  const errorLine = error ? (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  ) : null;

  if (prompt && asking) {
    return (
      <div role="group" aria-label={label} className="flex flex-col gap-3">
        <p className="text-sm">{prompt}</p>
        {errorLine}
        <div className="flex items-center gap-3">
          <Button size="sm" variant="soft" autoFocus onClick={() => setAsking(false)}>
            {copy.no}
          </Button>
          <Button size="sm" disabled={pending} onClick={() => run()}>
            {pending ? copy.sending : confirmLabel}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {errorLine}
      <Button size="sm" variant={variant} aria-label={ariaLabel} className="self-start" disabled={pending} onClick={prompt ? () => setAsking(true) : () => run()}>
        {pending ? copy.sending : label}
      </Button>
    </div>
  );
}
