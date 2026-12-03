"use client";

import { Check, ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createDues, setDuesPaid } from "@/app/(app)/app/groups/[id]/org/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { List } from "@/components/ui/list";
import { group } from "@/lib/app-content";
import { org as copy } from "@/lib/app-content-org";
import { formatCentavos } from "@/lib/money/format";
import { shortDay } from "@/lib/org/amounts";
import type { DuesPaymentRow, DuesRow } from "@/lib/org/db";
import { SettleAction } from "./settle-action";
import type { ActionResult } from "./group-rpc";
import { callAction } from "./group-use-action";

type Person = { id: string; name: string };

/** Dues with a who-paid checklist. Everyone sees their own status; owner/treasurer tick members off. */
export function OrgDues({ groupId, dues, payments, members, meId, canEdit }: { groupId: string; dues: DuesRow[]; payments: DuesPaymentRow[]; members: Person[]; meId: string | null; canEdit: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = dues.find((d) => d.id === openId);
  const paidFor = (duesId: string) => payments.filter((p) => p.dues_id === duesId);

  if (open) {
    const paid = new Map(paidFor(open.id).map((p) => [p.member_id, p.paid_on]));
    return (
      <div className="flex flex-col gap-4">
        <Button variant="soft" size="sm" className="self-start" onClick={() => setOpenId(null)}>
          <ChevronLeft aria-hidden />
          {copy.dues.back}
        </Button>
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em]">{open.title}</h2>
          <p className="text-sm text-muted-foreground">
            {copy.dues.paidCount(paid.size, members.length)} · {copy.dues.collected(paid.size * open.amount)}
          </p>
        </div>
        <List label={copy.dues.checklistLabel(open.title)}>
          {members.map((m) => {
            const on = paid.get(m.id);
            const name = m.id === meId ? `${m.name} (${group.you})` : m.name;
            return (
              <li key={m.id} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 py-2">
                <Avatar name={m.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{name}</span>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    {on ? <Check aria-hidden className="size-4 text-success" /> : null}
                    {on ? copy.dues.paidOn(shortDay(on)) : copy.dues.notPaid}
                  </span>
                </span>
                {canEdit ? (
                  on ? (
                    <SettleAction
                      variant="soft"
                      label={copy.dues.markUnpaid}
                      ariaLabel={copy.dues.markUnpaidLabel(m.name)}
                      prompt={copy.dues.markUnpaidPrompt(m.name, open.amount)}
                      confirmLabel={copy.dues.markUnpaidYes}
                      action={() => setDuesPaid({ groupId, duesId: open.id, memberId: m.id, paid: false })}
                    />
                  ) : (
                    <SettleAction label={copy.dues.markPaid} ariaLabel={copy.dues.markPaidLabel(m.name)} action={() => setDuesPaid({ groupId, duesId: open.id, memberId: m.id, paid: true })} />
                  )
                ) : null}
              </li>
            );
          })}
        </List>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {dues.length === 0 ? (
        <EmptyState title={copy.dues.emptyTitle} body={canEdit ? copy.dues.emptyBody : copy.dues.emptyBodyMember} />
      ) : (
        <List label={copy.dues.listLabel}>
          {dues.map((d) => {
            const done = paidFor(d.id);
            const mine = meId ? done.some((p) => p.member_id === meId) : null;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(d.id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-lg py-3 text-left hover:text-accent"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{d.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {d.due_on ? copy.dues.due(shortDay(d.due_on)) : copy.dues.noDate} · {copy.dues.paidCount(done.length, members.length)} · {copy.dues.collected(done.length * d.amount)}
                    </span>
                    {mine === null ? null : (
                      <span className="mt-1 flex items-center gap-1 text-sm font-semibold">
                        {mine ? <Check aria-hidden className="size-4 text-success" /> : null}
                        {mine ? copy.dues.mine.paid : copy.dues.mine.unpaid}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-semibold">{formatCentavos(d.amount)}</span>
                </button>
              </li>
            );
          })}
        </List>
      )}
      {canEdit ? <DuesForm groupId={groupId} /> : null}
    </div>
  );
}

function DuesForm({ groupId }: { groupId: string }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueOn, setDueOn] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<Extract<ActionResult, { ok: false }>>();

  useEffect(() => {
    if (failed?.fieldErrors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [failed]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await callAction(createDues({ groupId, title, amount, dueOn }));
      setFailed(r.ok ? undefined : r);
      if (r.ok) {
        setTitle("");
        setAmount("");
        setDueOn("");
      }
    });
  }

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.dues.formTitle}</h2>
      {failed && !failed.fieldErrors ? (
        <p role="alert" className="text-sm text-danger">
          {failed.error}
        </p>
      ) : null}
      <Field label={copy.dues.titleLabel} placeholder={copy.dues.titlePlaceholder} autoComplete="off" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} error={failed?.fieldErrors?.title} />
      <Field label={copy.dues.amountLabel} inputMode="decimal" autoComplete="off" placeholder="500" value={amount} onChange={(e) => setAmount(e.target.value)} error={failed?.fieldErrors?.amount} />
      <Field label={copy.dues.dateLabel} type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} error={failed?.fieldErrors?.dueOn} />
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? copy.saving : copy.dues.create}
      </Button>
    </form>
  );
}
