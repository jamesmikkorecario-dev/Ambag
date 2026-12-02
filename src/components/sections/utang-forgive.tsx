"use client";

import { Heart } from "lucide-react";
import { useId, useRef, useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { formatPeso, utang } from "@/lib/content";

type Row = { id: string; name: string; amount: number };

/** Forgive zone: pick someone, then confirm inline before anything is removed. */
export function UtangForgive({
  rows,
  selectRef,
  onForgive,
}: {
  rows: readonly Row[];
  selectRef: Ref<HTMLSelectElement>;
  onForgive: (row: Row) => void;
}) {
  const selectId = useId();
  const [picked, setPicked] = useState(rows[0]?.id);
  const [confirming, setConfirming] = useState(false);
  const forgiveBtn = useRef<HTMLButtonElement>(null);
  const row = rows.find((r) => r.id === picked) ?? rows[0];
  if (!row) return null;
  const amount = formatPeso(row.amount);

  return (
    <div className="mt-10 border-t border-dashed border-border pt-8">
      <h3 className="text-[1.25rem] font-bold tracking-[-0.02em]">{utang.forgiveHeading}</h3>
      <label htmlFor={selectId} className="mt-4 block text-sm font-semibold">
        {utang.forgiveSelectLabel}
      </label>
      <select
        id={selectId}
        ref={selectRef}
        value={row.id}
        onChange={(e) => {
          setPicked(e.target.value);
          setConfirming(false);
        }}
        className="neu-inset mt-2 block min-h-12 w-full rounded-2xl px-4 text-base text-foreground"
      >
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name} · {formatPeso(r.amount)}
          </option>
        ))}
      </select>
      <Button ref={forgiveBtn} variant="soft" className="mt-4 text-danger" onClick={() => setConfirming(true)}>
        <Heart aria-hidden />
        {utang.forgive.label(row.name)}
      </Button>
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
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-danger px-5 text-[15px] font-semibold text-background active:scale-[var(--press-scale)]"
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
