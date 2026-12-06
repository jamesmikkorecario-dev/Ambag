"use client";

import { HeartHandshake } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatPeso, utang } from "@/lib/content";

type Row = { id: string; name: string; group: string; amount: number };

/** Demo of the app's Forgive: pick someone, confirm inline, the row goes away (sample data only, nothing is saved). */
export function UtangForgive({ rows, onForgive }: { rows: readonly Row[]; onForgive: (row: Row) => void }) {
  const [picked, setPicked] = useState(rows[0]?.id);
  const [confirming, setConfirming] = useState(false);
  const forgiveBtn = useRef<HTMLButtonElement>(null);
  const row = rows.find((r) => r.id === picked) ?? rows[0];
  if (!row) return null;
  const amount = formatPeso(row.amount);

  return (
    <div className="mt-8 border-t border-dashed border-border pt-6">
      <h3 className="text-[1.25rem] font-bold tracking-[-0.02em]">{utang.forgiveHeading}</h3>
      <div className="mt-4 flex items-end gap-3">
        <div className="min-w-0 flex-1">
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
        <Button ref={forgiveBtn} variant="soft" aria-label={utang.forgive.label(row.name)} onClick={() => setConfirming(true)}>
          <HeartHandshake aria-hidden />
          Forgive
        </Button>
      </div>
      {confirming ? (
        <div role="group" aria-label={utang.forgive.label(row.name)} className="neu-inset mt-4 rounded-2xl p-4">
          <p className="text-sm">{utang.forgive.warning(row.name, amount)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                setConfirming(false);
                forgiveBtn.current?.focus();
              }}
            >
              {utang.forgive.cancel}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setConfirming(false);
                onForgive(row);
              }}
            >
              {utang.forgive.confirm(amount)}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
