"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { reviewExpense, setThreshold } from "@/app/(app)/app/groups/[id]/org/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { List } from "@/components/ui/list";
import { org as copy } from "@/lib/app-content-org";
import { formatCentavos } from "@/lib/money/format";
import { pesoInput, shortDay } from "@/lib/org/amounts";
import { useAction } from "./group-use-action";
import { SettleAction } from "./settle-action";

export type PendingItem = { id: string; title: string; total: number; spentOn: string; by: string; own: boolean };

/** Expenses waiting for an officer, and the amount from which members' expenses wait. */
export function OrgApprovals({ groupId, pending, canReview, threshold, canSetThreshold }: { groupId: string; pending: PendingItem[]; canReview: boolean; threshold: number | null; canSetThreshold: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.approvals.waitingTitle(pending.length)}</h2>
        {pending.length === 0 ? (
          <EmptyState title={copy.approvals.emptyTitle} body={copy.approvals.emptyBody} />
        ) : (
          <List label={copy.approvals.listLabel}>
            {pending.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{p.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{copy.approvals.by(p.by, shortDay(p.spentOn))}</span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatCentavos(p.total)}</span>
                </div>
                {canReview && !p.own ? (
                  <div className="flex flex-wrap items-start gap-3">
                    <SettleAction
                      label={copy.approvals.approve}
                      ariaLabel={copy.approvals.approveLabel(p.title, p.total)}
                      prompt={copy.approvals.approvePrompt(p.total, p.by)}
                      confirmLabel={copy.approvals.approveYes}
                      action={() => reviewExpense({ groupId, expenseId: p.id, approve: true })}
                    />
                    <SettleAction
                      variant="soft"
                      label={copy.approvals.reject}
                      ariaLabel={copy.approvals.rejectLabel(p.title, p.total)}
                      prompt={copy.approvals.rejectPrompt(p.total, p.by)}
                      confirmLabel={copy.approvals.rejectYes}
                      action={() => reviewExpense({ groupId, expenseId: p.id, approve: false })}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{p.own ? (canReview ? copy.approvals.ownNote : copy.approvals.yours) : null}</p>
                )}
              </li>
            ))}
          </List>
        )}
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.approvals.thresholdTitle}</h2>
        {canSetThreshold ? (
          <ThresholdForm groupId={groupId} threshold={threshold} />
        ) : (
          <>
            <p role="status">{copy.approvals.thresholdNow(threshold)}</p>
            <p className="text-sm text-muted-foreground">{copy.approvals.thresholdHint}</p>
          </>
        )}
      </section>
    </div>
  );
}

function ThresholdForm({ groupId, threshold }: { groupId: string; threshold: number | null }) {
  const [amount, setAmount] = useState(pesoInput(threshold));
  const input = useRef<HTMLInputElement>(null);
  const { run, pending, result } = useAction(setThreshold);
  const failed = result && !result.ok ? result : undefined;
  useEffect(() => {
    if (failed?.fieldErrors?.amount) input.current?.focus();
  }, [failed]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run({ groupId, amount });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p role="status">{copy.approvals.thresholdNow(threshold)}</p>
      {failed && !failed.fieldErrors ? (
        <p role="alert" className="text-sm text-danger">
          {failed.error}
        </p>
      ) : null}
      <Field
        ref={input}
        label={copy.approvals.thresholdLabel}
        hint={`${copy.approvals.thresholdHint} ${copy.approvals.thresholdOff}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="1,000"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={failed?.fieldErrors?.amount}
      />
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? copy.saving : copy.approvals.thresholdSave}
      </Button>
    </form>
  );
}
