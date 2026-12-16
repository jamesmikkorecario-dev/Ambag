"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { members as copy } from "@/lib/app-content";
import type { ActionResult } from "./group-rpc";
import { useAction } from "./group-use-action";

/** Action behind a confirm step. Destructive by default (DESIGN: danger colour, explicit confirm); `neutral` for ones that are not (e.g. forgiving an utang). */
export function GroupConfirmAction({
  label,
  ariaLabel,
  variant = "soft",
  prompt,
  confirmLabel,
  neutral = false,
  success,
  action,
}: {
  label: string;
  /** Accessible name when the visible label is short (e.g. "Remove" for a member row). */
  ariaLabel?: string;
  variant?: "soft" | "danger";
  prompt: string;
  confirmLabel: string;
  neutral?: boolean;
  /** Announced in the page's status region once the action works. */
  success?: string;
  action: () => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { run, pending, result } = useAction(action, success);
  const promptId = useId();
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const error = result && !result.ok ? result.error : undefined;

  if (!open) {
    return (
      <Button ref={trigger} variant={variant} size="sm" aria-label={ariaLabel} className={variant === "soft" && !neutral ? "min-w-21 text-danger!" : "min-w-21"} onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div
      role="group"
      aria-label={ariaLabel ?? label}
      className="flex w-full flex-col gap-3"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <p id={promptId} className="text-sm">
        {prompt}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button size="sm" variant="soft" autoFocus onClick={close}>
          {copy.cancel}
        </Button>
        <Button size="sm" variant={neutral ? "primary" : "danger"} disabled={pending} aria-describedby={promptId} onClick={() => run()}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
