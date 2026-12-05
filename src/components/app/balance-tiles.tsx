import { formatCentavos } from "@/lib/money/format";

/** Two flat tinted totals: what friends owe you and what you owe (signed, so colour is never the only cue). */
export function BalanceTiles({ owed, owe, owedLabel, oweLabel }: { owed: number; owe: number; owedLabel: string; oweLabel: string }) {
  const tiles = [
    { label: owedLabel, amount: owed, sign: "+", tint: "bg-success-soft", text: "text-success" },
    { label: oweLabel, amount: owe, sign: "−", tint: "bg-accent-soft", text: "text-accent" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 max-[360px]:grid-cols-1">
      {tiles.map(({ label, amount, sign, tint, text }) => (
        <div key={label} className={`rounded-[20px] p-4 sm:p-5 ${tint}`}>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={`mt-1 text-xl font-extrabold tracking-tight sm:text-2xl ${text}`}>{amount ? `${sign}${formatCentavos(amount)}` : formatCentavos(0)}</p>
        </div>
      ))}
    </div>
  );
}
