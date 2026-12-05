"use client";

/* eslint-disable react-hooks/refs -- the refs are only read inside pointer/click handlers and timers, never during render */

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { inputClass } from "@/components/ui/field";
import { sanitizeDigits } from "@/lib/input-filter";

const HOLD_DELAY = 400;
const HOLD_EVERY = 90;
const HOLD_FASTEST = 40;

/**
 * − value + with 44px targets. The number can be typed (digits only, clamped to min..max) and holding − or +
 * repeats, faster the longer it is held. `lessLabel`/`moreLabel`/`valueLabel` name the controls for screen readers.
 */
export function ExpenseStepper({
  value,
  min = 0,
  max = 999,
  onChange,
  lessLabel,
  moreLabel,
  valueLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  lessLabel: string;
  moreLabel: string;
  valueLabel: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  // Held steps run from a timer, so they read the latest value here instead of a stale closure.
  const current = useRef(value);
  const timer = useRef<number>(undefined);
  useEffect(() => {
    current.current = value;
  }, [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);

  /** One step; false when already at the bound. */
  function step(dir: 1 | -1) {
    const next = clamp(current.current + dir);
    if (next === current.current) return false;
    current.current = next;
    setDraft(null);
    onChange(next);
    return true;
  }

  const hold = (dir: 1 | -1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    stop();
    if (!step(dir)) return;
    let wait = HOLD_DELAY;
    const tick = () => {
      timer.current = window.setTimeout(() => {
        if (!step(dir)) return;
        wait = wait === HOLD_DELAY ? HOLD_EVERY : Math.max(HOLD_FASTEST, wait - 5);
        tick();
      }, wait);
    };
    tick();
  };
  // Pointer presses step on pointerdown; a click with no pointer (detail 0) is the keyboard.
  const key = (dir: 1 | -1) => (e: MouseEvent) => {
    if (e.detail === 0) step(dir);
  };
  const release = { onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onContextMenu: (e: MouseEvent) => e.preventDefault() };
  const touchSafe = "touch-manipulation select-none [-webkit-touch-callout:none] disabled:opacity-55";

  return (
    <div className="flex shrink-0 items-center">
      <IconButton label={lessLabel} disabled={value <= min} onPointerDown={hold(-1)} onClick={key(-1)} {...release} className={touchSafe}>
        <Minus aria-hidden className="size-4" />
      </IconButton>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={valueLabel}
        value={draft ?? String(value)}
        onChange={(e) => {
          const digits = sanitizeDigits(e.target.value, String(max).length);
          setDraft(digits);
          if (digits) {
            const n = clamp(Number(digits));
            current.current = n;
            onChange(n);
            if (n !== Number(digits)) setDraft(String(n));
          }
        }}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => setDraft(null)}
        className={`${inputClass} mx-1 min-h-11! w-14! rounded-xl px-1! text-center font-semibold`}
      />
      <IconButton label={moreLabel} disabled={value >= max} onPointerDown={hold(1)} onClick={key(1)} {...release} className={touchSafe}>
        <Plus aria-hidden className="size-4" />
      </IconButton>
    </div>
  );
}
