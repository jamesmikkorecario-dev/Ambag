import { formatCentavos } from "@/lib/money/format";

/** Signed balance: + (success colour) when owed to you, − (accent) when you owe, plain when even. The sign carries the meaning, colour only backs it up. */
export function BalanceAmount({ cents, label }: { cents: number; label?: string }) {
  const sign = cents > 0 ? "+" : cents < 0 ? "−" : "";
  const tone = cents > 0 ? "text-success" : cents < 0 ? "text-accent" : "text-muted-foreground";
  return (
    <>
      <span className={`block font-semibold tabular-nums ${tone}`}>
        {sign}
        {formatCentavos(Math.abs(cents))}
      </span>
      {label ? <span className="block text-xs text-muted-foreground">{label}</span> : null}
    </>
  );
}
