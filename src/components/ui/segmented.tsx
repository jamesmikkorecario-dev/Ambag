import { Check } from "lucide-react";
import { useId } from "react";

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
      <div className="neu-inset mt-2 flex flex-wrap gap-1.5 rounded-2xl p-1.5">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-[scale] duration-[var(--dur-base)] ease-out has-checked:neu-raised-sm has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent active:scale-[var(--press-scale)]"
          >
            <input
              type="radio"
              name={group}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {value === option ? <Check aria-hidden className="size-3.5 text-accent" /> : null}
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
