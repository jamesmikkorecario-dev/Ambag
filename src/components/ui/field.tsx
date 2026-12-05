import { CircleAlert } from "lucide-react";
import { useId, type ChangeEvent, type ComponentProps } from "react";
import { sanitizeMoney } from "@/lib/input-filter";

/**
 * Inset focus ring: sits inside the control so parents with overflow never clip it.
 * `!` because the global :focus-visible rule (unlayered) otherwise wins the offset.
 */
export const insetFocus = "focus-visible:outline-2 focus-visible:-outline-offset-2! focus-visible:outline-accent";

/** Shared by Field and PhoneField so both inputs look identical. */
export const inputClass = `neu-inset block min-h-12 w-full rounded-2xl px-4 text-base text-foreground placeholder:text-muted-foreground/80 aria-invalid:outline-2 aria-invalid:-outline-offset-2 aria-invalid:outline-danger ${insetFocus}`;

/** Shared label look for Field, PhoneField and Select. */
export const labelClass = "block text-sm font-semibold";

/**
 * Props that make an input a peso field: decimal keypad and a filter on every keystroke and paste.
 * The filtered text is written back to the event target, so handlers reading `e.target.value` only ever see clean text.
 */
export const moneyProps = (onChange?: (e: ChangeEvent<HTMLInputElement>) => void) => ({
  inputMode: "decimal" as const,
  autoComplete: "off",
  onChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.value !== sanitizeMoney(e.target.value)) e.target.value = sanitizeMoney(e.target.value);
    onChange?.(e);
  },
});

/** Ids and aria-describedby for a control with an optional hint and error (error read first). */
export function useFieldIds(hint?: string, error?: string) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return { id, hintId, errorId, describedBy: [errorId, hintId].filter(Boolean).join(" ") || undefined };
}

/** Error (with icon) then hint, below a control. Renders nothing for absent parts. */
export function FieldMessages({ errorId, error, hintId, hint }: { errorId?: string; error?: string; hintId?: string; hint?: string }) {
  return (
    <>
      {error ? (
        <p id={errorId} className="mt-2 flex gap-1.5 text-sm text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-2 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </>
  );
}

/**
 * Text input with the label above, an optional hint, and an error that explains the fix.
 * Error wiring: aria-invalid + aria-describedby (hint and error ids). Paste is never blocked.
 * Pass `ref` to move focus to the first invalid field on submit. `money` makes it a peso field (see `moneyProps`).
 */
export function Field({
  label,
  hint,
  error,
  className = "",
  money,
  ...input
}: Omit<ComponentProps<"input">, "id"> & { label: string; hint?: string; error?: string; money?: boolean }) {
  const { id, hintId, errorId, describedBy } = useFieldIds(hint, error);
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClass} mt-2`}
        {...input}
        {...(money ? moneyProps(input.onChange) : {})}
      />
      <FieldMessages errorId={errorId} error={error} hintId={hintId} hint={hint} />
    </div>
  );
}
