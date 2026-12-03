"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldMessages, inputClass } from "@/components/ui/field";
import { List, ListRow } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { expense as copy } from "@/lib/app-content-expense";
import { MODES, sumOptional, type Errors, type ExpenseInput } from "@/lib/expense/build";
import { blankItem, centavosToInput } from "@/lib/expense/form";
import { formatCentavos, parsePeso } from "@/lib/money/format";
import type { Split } from "@/lib/money";
import { ExpenseStepper } from "./expense-stepper";

export type MemberRow = { id: string; name: string; isMe: boolean };
export const memberLabel = (m: MemberRow) => (m.isMe ? `${m.name} (${copy.you})` : m.name);

const legend = "text-sm font-semibold";
const row = "flex min-h-14 items-center gap-3 py-2";
const check = "size-5 shrink-0 accent-accent";

/** A group-level error the form can focus (data-invalid) and a screen reader reads with the group. */
export function Invalid({ error, children }: { error?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div data-invalid={error ? "true" : undefined} tabIndex={error ? -1 : undefined} aria-describedby={error ? id : undefined}>
      {children}
      <FieldMessages errorId={id} error={error} />
    </div>
  );
}

const toggle = (list: string[], id: string, on: boolean) => (on ? [...list, id] : list.filter((x) => x !== id));

type Props = {
  input: ExpenseInput;
  set: (patch: Partial<ExpenseInput>) => void;
  members: MemberRow[];
  shares: Split;
  errors: Errors;
};

/** Split mode switch plus the per-member controls for the chosen mode. Rows show the live amount each person owes. */
export function ExpenseSplit({ input, set, members, shares, errors }: Props) {
  const ids = members.map((m) => m.id);
  const amount = (id: string) => formatCentavos(shares[id] ?? 0);
  return (
    <div className="flex flex-col gap-5">
      <Segmented
        legend={copy.splitLegend}
        options={MODES.map((m) => copy.modes[m])}
        value={copy.modes[input.mode]}
        onChange={(label) => {
          const mode = MODES.find((m) => copy.modes[m] === label) ?? "equal";
          // Opening Exact from another mode starts from the amounts already worked out, not a blank slate.
          const seed = mode === "exact" && !Object.keys(input.exact).length;
          set({ mode, ...(seed ? { exact: Object.fromEntries(Object.entries(shares).map(([id, c]) => [id, centavosToInput(c)])) } : {}) });
        }}
      />

      {input.mode === "equal" && (
        <Invalid error={errors.split}>
          <fieldset className="min-w-0">
            <legend className={legend}>{copy.equalLegend}</legend>
            <List>
              {members.map((m) => {
                const on = input.equal.includes(m.id);
                return (
                  <li key={m.id}>
                    <label className={`${row} cursor-pointer`}>
                      <input type="checkbox" className={check} checked={on} onChange={(e) => set({ equal: toggle(input.equal, m.id, e.target.checked) })} />
                      <Avatar name={m.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate font-semibold">{memberLabel(m)}</span>
                      <span className="tabular-nums">{on ? amount(m.id) : ""}</span>
                    </label>
                  </li>
                );
              })}
            </List>
          </fieldset>
        </Invalid>
      )}

      {input.mode === "share" && (
        <Invalid error={errors.split}>
          <fieldset className="min-w-0">
            <legend className={legend}>{copy.shareLegend}</legend>
            <List>
              {members.map((m) => {
                const w = input.shares[m.id] ?? 0;
                return (
                  <li key={m.id} className={row}>
                    <Avatar name={m.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{memberLabel(m)}</span>
                      <span className="block text-sm text-muted-foreground tabular-nums">
                        {copy.shareCount(w)} · {w > 0 ? amount(m.id) : formatCentavos(0)}
                      </span>
                    </span>
                    <ExpenseStepper
                      value={w}
                      max={1000}
                      onChange={(v) => set({ shares: { ...input.shares, [m.id]: v } })}
                      lessLabel={copy.shareFewer(m.name)}
                      moreLabel={copy.shareMore(m.name)}
                    />
                  </li>
                );
              })}
            </List>
          </fieldset>
        </Invalid>
      )}

      {input.mode === "exact" && <ExactRows {...{ input, set, members, errors }} />}

      {input.mode === "item" && <ItemRows {...{ input, set, members, errors, ids }} />}

      {input.mode === "item" && (
        <List label={copy.previewLegend}>
          {members
            .filter((m) => (shares[m.id] ?? 0) > 0)
            .map((m) => (
              <ListRow key={m.id} leading={<Avatar name={m.name} size="sm" />} title={memberLabel(m)} trailing={<span className="tabular-nums">{amount(m.id)}</span>} />
            ))}
        </List>
      )}
    </div>
  );
}

function ExactRows({ input, set, members, errors }: Omit<Props, "shares">) {
  const total = parsePeso(input.amount);
  const fieldError = members.map((m) => errors[`exact.${m.id}`]).find(Boolean);
  return (
    <Invalid error={errors.split}>
      <fieldset className="min-w-0">
        <legend className={legend}>{copy.exactLegend}</legend>
        <List>
          {members.map((m) => (
            <li key={m.id} className={row}>
              <Avatar name={m.name} size="sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">{memberLabel(m)}</span>
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder={copy.amountPlaceholder}
                aria-label={copy.exactAmountLabel(m.name)}
                aria-invalid={errors[`exact.${m.id}`] ? true : undefined}
                value={input.exact[m.id] ?? ""}
                onChange={(e) => set({ exact: { ...input.exact, [m.id]: e.target.value } })}
                className={`${inputClass} w-32! text-right tabular-nums`}
              />
            </li>
          ))}
        </List>
        <FieldMessages error={fieldError} />
        {total !== null ? (
          <p role="status" className="mt-2 text-sm text-muted-foreground tabular-nums">
            {copy.remaining(total - sumOptional(members.map((m) => input.exact[m.id] ?? "")))}
          </p>
        ) : null}
      </fieldset>
    </Invalid>
  );
}

function ItemRows({ input, set, members, errors, ids }: Omit<Props, "shares"> & { ids: string[] }) {
  const setItem = (i: number, patch: Partial<ExpenseInput["items"][number]>) =>
    set({ items: input.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  return (
    <div className="flex flex-col gap-4">
      <Invalid error={errors.item}>
        <p className={legend}>{copy.itemsLegend}</p>
        <ul className="divide-y divide-border">
          {input.items.map((it, i) => (
            <li key={i} className="flex flex-col gap-3 py-4">
              <Field
                label={`${copy.itemLabel(i + 1)}: ${copy.itemName.toLowerCase()}`}
                placeholder={copy.itemNamePlaceholder}
                value={it.label}
                onChange={(e) => setItem(i, { label: e.target.value })}
                error={errors[`item.${i}.label`]}
                autoComplete="off"
              />
              <div className="grid grid-cols-[1fr_auto] items-start gap-3">
                <Field
                  label={copy.itemPrice}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder={copy.amountPlaceholder}
                  value={it.amount}
                  onChange={(e) => setItem(i, { amount: e.target.value })}
                  error={errors[`item.${i}.amount`]}
                />
                <div>
                  <p className={legend}>{copy.itemQty}</p>
                  <div className="mt-2 min-h-12">
                    <ExpenseStepper value={it.qty} min={1} onChange={(v) => setItem(i, { qty: v })} lessLabel={`${copy.itemQtyFewer}: ${copy.itemLabel(i + 1)}`} moreLabel={`${copy.itemQtyMore}: ${copy.itemLabel(i + 1)}`} />
                  </div>
                </div>
              </div>
              <Invalid error={errors[`item.${i}.members`]}>
                <fieldset className="min-w-0">
                  <legend className={legend}>{copy.itemMembers}</legend>
                  <div className="flex flex-wrap gap-x-5">
                    {members.map((m) => (
                      <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-2">
                        <input type="checkbox" className={check} checked={it.members.includes(m.id)} onChange={(e) => setItem(i, { members: toggle(it.members, m.id, e.target.checked) })} />
                        {memberLabel(m)}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </Invalid>
              <div className="flex justify-end">
                <Button variant="soft" size="sm" aria-label={copy.itemRemove(i + 1)} onClick={() => set({ items: input.items.filter((_, k) => k !== i) })}>
                  <Trash2 aria-hidden />
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <Button variant="soft" onClick={() => set({ items: [...input.items, blankItem(ids)] })}>
          <Plus aria-hidden />
          {copy.itemAdd}
        </Button>
      </Invalid>
      <div className="grid grid-cols-2 items-start gap-3">
        <Field label={copy.serviceLabel} inputMode="decimal" autoComplete="off" placeholder={copy.amountPlaceholder} value={input.service} onChange={(e) => set({ service: e.target.value })} error={errors.service} />
        <Field label={copy.taxLabel} inputMode="decimal" autoComplete="off" placeholder={copy.amountPlaceholder} value={input.tax} onChange={(e) => set({ tax: e.target.value })} error={errors.tax} />
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">{copy.extraHint}</p>
    </div>
  );
}
