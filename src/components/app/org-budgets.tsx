"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { deleteBudget, saveBudget } from "@/app/(app)/app/groups/[id]/org/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { List } from "@/components/ui/list";
import { Select } from "@/components/ui/select";
import { org as copy } from "@/lib/app-content-org";
import { budgetMeter, pesoInput } from "@/lib/org/amounts";
import { ORG_CATEGORIES, type OrgCategory } from "@/lib/org/categories";
import type { BudgetUsageRow } from "@/lib/org/db";
import { GroupConfirmAction } from "./group-confirm-action";
import type { ActionResult } from "./group-rpc";
import { callAction } from "./group-use-action";

const isCategory = (c: string | null): c is OrgCategory => ORG_CATEGORIES.some((x) => x === c);

/** Spent against budget per category, from the `budget_usage` view. Owner/treasurer set the limits. */
export function OrgBudgets({ groupId, rows, canEdit }: { groupId: string; rows: BudgetUsageRow[]; canEdit: boolean }) {
  const [category, setCategory] = useState<OrgCategory>(ORG_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const amountInput = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<Extract<ActionResult, { ok: false }>>();

  useEffect(() => {
    if (failed?.fieldErrors?.amount) amountInput.current?.focus();
  }, [failed]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await callAction(saveBudget({ groupId, category, amount }));
      setFailed(r.ok ? undefined : r);
      if (r.ok) setAmount("");
    });
  }
  function edit(c: OrgCategory, budget: number | null) {
    setCategory(c);
    setAmount(pesoInput(budget));
    amountInput.current?.focus();
  }

  // Budgeted categories first.
  const sorted = [...rows].sort((a, b) => Number(b.budget !== null) - Number(a.budget !== null));

  return (
    <div className="flex flex-col gap-8">
      {sorted.length === 0 ? (
        <EmptyState title={copy.budgets.emptyTitle} body={canEdit ? copy.budgets.emptyBody : copy.budgets.emptyBodyMember} />
      ) : (
        <List label={copy.budgets.listLabel}>
          {sorted.map((r) => {
            const name = r.category ?? copy.uncategorized;
            const cat = isCategory(r.category) ? r.category : null;
            const meter = r.budget === null ? null : budgetMeter(r.spent, r.budget);
            const text = r.budget === null ? copy.budgets.spentNoBudget(r.spent) : copy.budgets.spentOf(r.spent, r.budget, meter!.pct);
            return (
              <li key={r.category ?? ""} className="flex flex-col gap-2 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-semibold">{name}</span>
                  <span className="text-sm">{text}</span>
                </div>
                {meter && r.budget !== null ? (
                  <>
                    <div
                      role="meter"
                      aria-label={copy.budgets.meterLabel(name)}
                      aria-valuemin={0}
                      aria-valuemax={r.budget}
                      aria-valuenow={Math.min(r.spent, r.budget)}
                      aria-valuetext={text}
                      className="neu-inset h-2.5 overflow-hidden rounded-full"
                    >
                      <div className={`h-full rounded-full ${meter.over ? "bg-danger" : "bg-accent"}`} style={{ width: `${meter.fill}%` }} />
                    </div>
                    {meter.over ? <p className="text-sm font-semibold text-danger">{copy.budgets.over(meter.over)}</p> : null}
                  </>
                ) : null}
                {canEdit && cat ? (
                  <div className="flex flex-wrap items-start gap-3">
                    <Button size="sm" variant="soft" aria-label={copy.budgets.edit(cat)} onClick={() => edit(cat, r.budget)}>
                      {copy.budgets.editLabel}
                    </Button>
                    {r.budget !== null ? (
                      <GroupConfirmAction
                        label={copy.budgets.remove(cat)}
                        prompt={copy.budgets.removeConfirm(cat, r.budget)}
                        confirmLabel={copy.budgets.removeYes}
                        action={() => deleteBudget({ groupId, category: cat })}
                      />
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </List>
      )}

      {canEdit ? (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.budgets.formTitle}</h2>
          {failed && !failed.fieldErrors ? (
            <p role="alert" className="text-sm text-danger">
              {failed.error}
            </p>
          ) : null}
          <Select label={copy.categoryLabel} value={category} onChange={setCategory} options={ORG_CATEGORIES.map((c) => ({ value: c, label: c }))} hint={copy.budgets.formHint} />
          <Field
            ref={amountInput}
            label={copy.budgets.amountLabel}
            inputMode="decimal"
            autoComplete="off"
            placeholder={copy.budgets.amountPlaceholder}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={failed?.fieldErrors?.amount}
          />
          <Button type="submit" disabled={pending} className="self-end">
            {pending ? copy.saving : copy.budgets.save}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
