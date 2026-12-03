import { Minus, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";

/** − value + with 44px targets. `lessLabel`/`moreLabel` name the buttons for screen readers. */
export function ExpenseStepper({
  value,
  min = 0,
  max = 999,
  onChange,
  lessLabel,
  moreLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  lessLabel: string;
  moreLabel: string;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <IconButton label={lessLabel} disabled={value <= min} onClick={() => onChange(value - 1)} className="disabled:opacity-55">
        <Minus aria-hidden className="size-4" />
      </IconButton>
      <output aria-live="polite" className="w-8 text-center font-semibold tabular-nums">
        {value}
      </output>
      <IconButton label={moreLabel} disabled={value >= max} onClick={() => onChange(value + 1)} className="disabled:opacity-55">
        <Plus aria-hidden className="size-4" />
      </IconButton>
    </div>
  );
}
