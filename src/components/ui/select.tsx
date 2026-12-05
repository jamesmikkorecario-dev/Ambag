"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FieldMessages, insetFocus, labelClass } from "./field";
import { SlidingIndicator } from "./sliding-indicator";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Shown in the trigger instead of `label` (e.g. a short dial code). */
  triggerLabel?: string;
  description?: string;
  disabled?: boolean;
  /** Replaces `description` on a disabled option. */
  disabledReason?: string;
  icon?: ReactNode;
};

const MAX_LIST_PX = 256;

/**
 * Custom select-only combobox (WAI-ARIA APG). Focus stays on the button; the listbox is driven with
 * aria-activedescendant. The highlight (a SlidingIndicator) follows the active option, a check marks the value.
 */
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  hideLabel,
  className = "",
  buttonClassName = "",
  popupClassName = "w-full min-w-48",
  id,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  hint?: string;
  hideLabel?: boolean;
  className?: string;
  buttonClassName?: string;
  popupClassName?: string;
  id?: string;
}) {
  const base = useId();
  const buttonId = id ?? `${base}-button`;
  const labelId = `${base}-label`;
  const listId = `${base}-list`;
  const hintId = hint ? `${base}-hint` : undefined;
  const optionId = (i: number) => `${base}-opt-${i}`;

  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", timer: 0 });

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  // Next enabled index from `from` in direction `dir` (no wrap); stays put at the end.
  const move = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i].disabled) return i;
    return from;
  };
  const edge = (dir: 1 | -1) => move(dir === 1 ? -1 : options.length, dir);

  const openMenu = (to?: number) => {
    const rect = button.current!.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setUp(below < Math.min(MAX_LIST_PX, options.length * 44 + 12) && rect.top > below);
    setActive(to ?? (selectedIndex >= 0 ? selectedIndex : edge(1)));
    setOpen(true);
  };
  const commit = (i: number) => {
    const option = options[i];
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  const typeahead = (char: string) => {
    const t = typed.current;
    window.clearTimeout(t.timer);
    t.text += char.toLowerCase();
    t.timer = window.setTimeout(() => (t.text = ""), 500);
    const from = open ? active : selectedIndex;
    // A single (or repeated) letter cycles to the next match; a longer prefix stays on the current one.
    const start = t.text.length === 1 ? from + 1 : from;
    for (let n = 0; n < options.length; n++) {
      const i = (((start + n) % options.length) + options.length) % options.length;
      if (!options[i].disabled && options[i].label.toLowerCase().startsWith(t.text)) {
        if (open) setActive(i);
        else openMenu(i);
        return;
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key;
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (!open) {
      if (key === "Enter" || key === " " || key === "ArrowDown" || key === "ArrowUp") {
        stop();
        openMenu();
      } else if (key === "Home" || key === "End") {
        stop();
        openMenu(edge(key === "Home" ? 1 : -1));
      } else if (key.length === 1) typeahead(key);
      return;
    }
    switch (key) {
      case "ArrowDown":
      case "ArrowUp":
        stop();
        setActive(move(active, key === "ArrowDown" ? 1 : -1));
        break;
      case "Home":
      case "End":
        stop();
        setActive(edge(key === "Home" ? 1 : -1));
        break;
      case "Enter":
        stop();
        commit(active);
        break;
      case " ":
        stop();
        if (typed.current.text) typeahead(key);
        else commit(active);
        break;
      case "Escape":
        stop();
        setOpen(false);
        break;
      case "Tab":
        commit(active);
        setOpen(false);
        break;
      default:
        if (key.length === 1) typeahead(key);
    }
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // Keep the active option visible inside the scroller without scrolling the page.
  useEffect(() => {
    const ul = list.current;
    const li = open ? (document.getElementById(optionId(active)) as HTMLElement | null) : null;
    if (!ul || !li) return;
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight)
      ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  return (
    <div ref={root} className={className}>
      <label id={labelId} htmlFor={buttonId} className={hideLabel ? "sr-only" : labelClass}>
        {label}
      </label>
      <div className={`relative ${hideLabel ? "" : "mt-2"}`}>
        <button
          ref={button}
          id={buttonId}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={labelId}
          aria-describedby={hintId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          title={selected?.label}
          // Safari does not focus a button on click; the key handler (Escape, arrows) needs focus here.
          onClick={(e) => {
            e.currentTarget.focus();
            if (open) setOpen(false);
            else openMenu();
          }}
          onKeyDown={onKeyDown}
          // Space activates a button on keyup; the keydown handler already handled it.
          onKeyUp={(e) => e.key === " " && e.preventDefault()}
          className={`neu-inset flex min-h-12 w-full items-center rounded-2xl pr-11 pl-4 text-left text-base text-foreground ${insetFocus} ${buttonClassName}`}
        >
          <span className="flex min-w-0 items-center gap-2 whitespace-nowrap">
            {selected?.icon}
            <span className="truncate">{selected?.triggerLabel ?? selected?.label}</span>
          </span>
          <ChevronDown
            aria-hidden
            className={`absolute top-1/2 right-4 -mt-2 size-4 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </button>
        <AnimatePresence>
          {open ? (
            <motion.ul
              layoutScroll
              ref={list}
              id={listId}
              role="listbox"
              aria-labelledby={labelId}
              data-lenis-prevent
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              onMouseDown={(e) => e.preventDefault()}
              className={`neu-raised absolute left-0 z-50 max-h-64 overflow-y-auto rounded-2xl p-1.5 ${up ? "bottom-full mb-2" : "top-full mt-2"} ${popupClassName}`}
            >
              {options.map((option, i) => {
                const detail = option.disabled ? (option.disabledReason ?? option.description) : option.description;
                return (
                  <li
                    key={option.value}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === selectedIndex}
                    aria-disabled={option.disabled || undefined}
                    onClick={() => commit(i)}
                    onPointerMove={() => !option.disabled && i !== active && setActive(i)}
                    className={`neu-item flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 text-base ${
                      option.disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer text-foreground"
                    }`}
                  >
                    {i === active ? <SlidingIndicator id={`${base}-indicator`} className="rounded-xl" /> : null}
                    {option.icon}
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate ${i === selectedIndex ? "font-semibold" : ""}`} title={option.label}>
                        {option.label}
                      </span>
                      {detail ? <span className="block text-sm text-muted-foreground">{detail}</span> : null}
                    </span>
                    {i === selectedIndex ? <Check aria-hidden className="size-4 shrink-0 text-accent" /> : null}
                  </li>
                );
              })}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </div>
      <FieldMessages hintId={hintId} hint={hint} />
    </div>
  );
}
