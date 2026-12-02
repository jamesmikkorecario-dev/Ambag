"use client";

import { Heart } from "lucide-react";
import { useRef, useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatPeso, utang } from "@/lib/content";

type Row = { id: string; name: string; group: string; amount: number };

/** Forgive zone: pick someone, then confirm inline before anything is removed. */
export function UtangForgive({
  rows,
  selectRef,
  onForgive,
}: {
  rows: readonly Row[];
  selectRef: Ref<HTMLDivElement>;
  onForgive: (row: Row) => void;
}) {
  const [picked, setPicked] = useState(rows[0]?.id);
  const [confirming, setConfirming] = useState(false);
  const forgiveBtn = useRef<HTMLButtonElement>(null);
  const row = rows.find((r) => r.id === picked) ?? rows[0];
  if (!row) return null;
  const amount = formatPeso(row.amount);
  const [forgiveVerb, ...rest] = utang.forgive.label(row.name).split(" ");
  const forgiveRest = rest.join(" ");

  return (
    <div className="mt-10 border-t border-dashed border-border pt-8">
      <h3 className="text-[1.25rem] font-bold tracking-[-0.02em]">{utang.forgiveHeading}</h3>
      {/* One row at every width: on phones the button shows just its verb (the rest stays in its accessible name). */}
      <div className="mt-4 flex items-end gap-3">
        <div ref={selectRef} className="min-w-0 flex-1">
          <Select
            label={utang.forgiveSelectLabel}
            value={row.id}
            onChange={(v) => {
              setPicked(v);
              setConfirming(false);
            }}
            options={rows.map((r) => ({ value: r.id, label: r.name, description: `${r.group} · ${formatPeso(r.amount)}` }))}
          />
        </div>
        <Button ref={forgiveBtn} variant="soft" className="text-danger" onClick={() => setConfirming(true)}>
          <Heart aria-hidden />
          {forgiveVerb}
          {/* Leading space keeps the accessible name "Forgive X's utang"; -ml-1 cancels it visually next to the flex gap. */}
          <span className="sr-only sm:not-sr-only sm:-ml-1 sm:whitespace-nowrap">{` ${forgiveRest}`}</span>
        </Button>
      </div>
      {confirming ? (
        <div role="group" aria-label={utang.forgive.label(row.name)} className="neu-inset mt-4 rounded-2xl p-4">
          <p className="text-sm">{utang.forgive.warning(row.name, amount)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="soft"
              onClick={() => {
                setConfirming(false);
                forgiveBtn.current?.focus();
              }}
            >
              {utang.forgive.cancel}
            </Button>
            <button
              type="button"
              className="btn-danger inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-2xl px-5 text-[15px] font-semibold"
              onClick={() => {
                setConfirming(false);
                onForgive(row);
              }}
            >
              {utang.forgive.confirm(amount)}
            </button>

          </div>
        </div>
      ) : null}
    </div>
  );
}
