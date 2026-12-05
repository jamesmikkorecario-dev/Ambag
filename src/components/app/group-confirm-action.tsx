"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { members as copy } from "@/lib/app-content";
import type { ActionResult } from "./group-rpc";
import { useAction } from "./group-use-action";

/** Destructive action behind a confirm step (DESIGN: danger colour, explicit confirm). */
export function GroupConfirmAction({
  label,
  ariaLabel,
  variant = "soft",
  prompt,
  confirmLabel,
  action,
}: {
  label: string;
  /** Accessible name when the visible label is short (e.g. "Remove" for a member row). */
  ariaLabel?: string;
  variant?: "soft" | "danger";
  prompt: string;
  confirmLabel: string;
  action: () => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { run, pending, result } = useAction(action);
  const error = result && !result.ok ? result.error : undefined;

  if (!open) {
    return (
      <Button ref={trigger} variant={variant} size="sm" aria-label={ariaLabel} className={variant === "soft" ? "min-w-21 text-danger!" : "min-w-21"} onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div role="group" aria-label={ariaLabel ?? label} className="flex w-full flex-col gap-3">
      <p className="text-sm">{prompt}</p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button
          size="sm"
          variant="soft"
          autoFocus
          onClick={() => {
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        >
          {copy.cancel}
        </Button>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run()}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
