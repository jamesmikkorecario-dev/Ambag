"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { settle as copy } from "@/lib/app-content-settle";
import type { ActionResult } from "./group-rpc";
import { STATUS_EVENT, useAction } from "./group-use-action";

/** Polite live region for action results; rendered once per page so it survives the row that triggered the message. */
export function StatusRegion() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    const on = (e: Event) => setMessage((e as CustomEvent<string>).detail);
    window.addEventListener(STATUS_EVENT, on);
    return () => window.removeEventListener(STATUS_EVENT, on);
  }, []);
  return (
    <p role="status" className={message ? "mb-4 rounded-2xl bg-success-soft px-4 py-3 text-sm font-semibold text-success" : "sr-only"}>
      {message}
    </p>
  );
}

/** One settle action. With `prompt` it asks first (the prompt names the amount); without, it runs on press. Pending and error states included. */
export function SettleAction({
  label,
  ariaLabel,
  prompt,
  confirmLabel,
  variant = "primary",
  success,
  action,
}: {
  label: string;
  ariaLabel?: string;
  prompt?: string;
  confirmLabel?: string;
  variant?: "primary" | "soft";
  /** Announced in the page's status region once the action works. */
  success?: string;
  action: () => Promise<ActionResult>;
}) {
  const [asking, setAsking] = useState(false);
  const { run, pending, result } = useAction(action, success);
  const promptId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const error = result && !result.ok ? result.error : undefined;

  const errorLine = error ? (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  ) : null;

  const close = () => {
    setAsking(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };

  if (prompt && asking) {
    return (
      <div
        role="group"
        aria-label={label}
        className="flex flex-col gap-3"
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
      >
        <p id={promptId} className="text-sm">
          {prompt}
        </p>
        {errorLine}
        <div className="flex items-center gap-3">
          <Button size="sm" variant="soft" autoFocus onClick={close}>
            {copy.no}
          </Button>
          <Button size="sm" disabled={pending} aria-describedby={promptId} onClick={() => run()}>
            {pending ? copy.sending : confirmLabel}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {errorLine}
      <Button ref={trigger} size="sm" variant={variant} aria-label={ariaLabel} className="self-start" disabled={pending} onClick={prompt ? () => setAsking(true) : () => run()}>
        {pending ? copy.sending : label}
      </Button>
    </div>
  );
}
