import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps } from "react";

/**
 * Text input with the label above, an optional hint, and an error that explains the fix.
 * Error wiring: aria-invalid + aria-describedby (hint and error ids). Paste is never blocked.
 * Pass `ref` to move focus to the first invalid field on submit.
 */
export function Field({
  label,
  hint,
  error,
  className = "",
  ...input
}: Omit<ComponentProps<"input">, "id"> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="neu-inset mt-2 block min-h-12 w-full rounded-2xl px-4 text-base text-foreground placeholder:text-muted-foreground/80 aria-invalid:outline-2 aria-invalid:-outline-offset-2 aria-invalid:outline-danger"
        {...input}
      />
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
    </div>
  );
}
