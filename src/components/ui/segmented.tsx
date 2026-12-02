import { Check } from "lucide-react";
import { useId } from "react";
import { SlidingIndicator } from "./sliding-indicator";

/**
 * Single-choice control built on native radios (arrow keys, form semantics for free).
 * Selected option looks pressed in AND shows a check icon, so state never relies on shadow/colour alone.
 */
export function Segmented<T extends string>({
  legend,
  options,
  value,
  onChange,
  name,
  hint,
  className = "",
}: {
  legend: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  name?: string;
  hint?: string;
  className?: string;
}) {
  const auto = useId();
  const group = name ?? auto;
  const hintId = hint ? `${group}-hint` : undefined;
  return (
    <fieldset className={className} aria-describedby={hintId}>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="neu-item flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-semibold whitespace-nowrap text-muted-foreground has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent sm:px-3 sm:text-sm"
          >
            <input
              type="radio"
              name={group}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {value === option ? (
              <>
                <SlidingIndicator id={`${group}-indicator`} className="rounded-xl" />
                <Check aria-hidden className="size-3.5 shrink-0 text-accent" />
              </>
            ) : null}
            {option}
          </label>
        ))}
      </div>
      {hint ? (
        <p id={hintId} className="mt-2 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}
