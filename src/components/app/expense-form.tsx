"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { saveExpense } from "@/app/(app)/app/groups/[id]/expenses/actions";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass, Button } from "@/components/ui/button";
import { Field, inputClass, moneyProps } from "@/components/ui/field";
import { List } from "@/components/ui/list";
import { Select } from "@/components/ui/select";
import { expense as copy, expenseErrors } from "@/lib/app-content-expense";
import { org } from "@/lib/app-content-org";
import { buildExpense, expenseInputSchema, sumOptional, type ExpenseInput } from "@/lib/expense/build";
import { centavosToInput } from "@/lib/expense/form";
import { formatCentavos } from "@/lib/money/format";
import { ORG_CATEGORIES } from "@/lib/org/categories";
import { useOnline } from "@/lib/offline/hooks";
import { queueExpense } from "@/lib/offline/outbox";
import { ExpenseScanButton } from "./expense-scan";
import { ExpenseSplit, Invalid, memberLabel, type MemberRow } from "./expense-split";

/** Add/edit expense form. State is the raw input; the preview and validation run the same builder the server runs. */
export function ExpenseForm({
  initial,
  members,
  backHref,
  note,
  isOrg = false,
  header,
  children,
}: {
  initial: ExpenseInput;
  members: MemberRow[];
  backHref: string;
  note?: string;
  isOrg?: boolean;
  /** Page title block; "Scan receipt" sits at its right. */
  header: ReactNode;
  /** Shown between the header and the first field. */
  children?: ReactNode;
}) {
  const online = useOnline();
  const router = useRouter();
  const [input, setInput] = useState(initial);
  // Generated once per form so a retried save updates the same expense instead of adding a second one.
  const [newId] = useState(() => initial.id ?? crypto.randomUUID());
  const [attempted, setAttempted] = useState(false);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const draftKey = `ambag-expense-draft:${initial.groupId}:${initial.id ?? "new"}`;

  // A draft left by a save that never finished (session expired, tab closed) comes back; it is cleared once a save succeeds.
  useEffect(() => {
    const saved = sessionStorage.getItem(draftKey);
    const parsed = saved ? expenseInputSchema.safeParse(JSON.parse(saved)) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists after hydration
    if (parsed?.success && parsed.data.groupId === initial.groupId) setInput(parsed.data);
  }, [draftKey, initial.groupId]);

  const set = (patch: Partial<ExpenseInput>) => setInput((s) => ({ ...s, ...patch }));
  const built = useMemo(() => buildExpense(input, members.map((m) => m.id)), [input, members]);
  const errors = attempted ? built.errors : {};
  const itemMode = input.mode === "item";

  useEffect(() => {
    if (tick) form.current?.querySelector<HTMLElement>('[aria-invalid="true"],[data-invalid="true"]')?.focus();
  }, [tick]);

  const multi = input.payers.length > 1 || input.payers[0].amount !== undefined;
  const payerId = input.payers.find((p) => p.amount === undefined || sumOptional([p.amount]) > 0)?.memberId ?? input.payers[0].memberId;
  const setPayerAmount = (id: string, amount: string) =>
    set({ payers: input.payers.some((p) => p.memberId === id) ? input.payers.map((p) => (p.memberId === id ? { ...p, amount } : p)) : [...input.payers, { memberId: id, amount }] });
  const toggleSplitPayment = (on: boolean) =>
    set({
      payers: on
        ? members.map((m) => ({ memberId: m.id, amount: m.id === payerId && built.total ? centavosToInput(built.total) : "" }))
        : [{ memberId: payerId }],
    });
  const paidLeft = (built.total ?? 0) - sumOptional(input.payers.map((p) => p.amount ?? ""));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAttempted(true);
    setError(null);
    if (!built.payload) {
      setTick((t) => t + 1);
      return;
    }
    start(async () => {
      const raw = { ...input, id: newId };
      sessionStorage.setItem(draftKey, JSON.stringify(raw));
      try {
        // undefined = no connection (or the call failed before an answer): keep it on the phone and send it later, same id.
        const r = online ? await saveExpense(raw).catch(() => undefined) : undefined;
        if (r && !r.ok) {
          if (r.expired) return router.push(`/sign-in?next=${encodeURIComponent(location.pathname)}`);
          return setError(r.error);
        }
        if (!r) await queueExpense(raw);
        sessionStorage.removeItem(draftKey);
        router.push(backHref);
      } catch {
        setError(expenseErrors.saveFailed);
      }
    });
  }

  // The sticky bar (about 10rem with the tab bar) never covers a focused control: every control scrolls into view clear of it.
  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-6 [&_:is(input,button,a,select,[tabindex])]:scroll-mb-44">
      <ExpenseScanButton
        groupId={input.groupId}
        expenseId={newId}
        members={members}
        disabled={!online}
        onScanned={(p) => set({ ...p, title: input.title || p.title })}
      >
        {header}
      </ExpenseScanButton>
      {children}
      {note ? <p className="neu-inset rounded-2xl px-4 py-3 text-sm">{note}</p> : null}
      <Field
        label={copy.titleLabel}
        placeholder={copy.titlePlaceholder}
        value={input.title}
        onChange={(e) => set({ title: e.target.value })}
        error={errors.title}
        autoComplete="off"
        maxLength={80}
        enterKeyHint="next"
      />
      <Field
        label={copy.amountLabel}
        money
        placeholder={copy.amountPlaceholder}
        value={itemMode ? formatCentavos(built.total ?? 0) : input.amount}
        onChange={(e) => set({ amount: e.target.value })}
        readOnly={itemMode}
        hint={itemMode ? copy.amountItemsHint : undefined}
        error={errors.amount}
      />
      <Field label={copy.dateLabel} type="date" value={input.spentOn} onChange={(e) => set({ spentOn: e.target.value })} error={errors.spentOn} />
      {isOrg ? (
        <Select
          label={org.expenseCategoryLabel}
          hint={org.expenseCategoryHint}
          value={input.category ?? ""}
          onChange={(c) => set({ category: ORG_CATEGORIES.find((x) => x === c) })}
          options={[{ value: "", label: org.uncategorized }, ...ORG_CATEGORIES.map((c) => ({ value: c as string, label: c }))]}
        />
      ) : null}

      <div className="flex flex-col gap-2">
        {multi ? (
          <Invalid error={errors.payers}>
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold">{copy.whoPaidLegend}</legend>
              <List>
                {members.map((m) => {
                  const p = input.payers.find((x) => x.memberId === m.id);
                  return (
                    <li key={m.id} className="flex min-h-14 items-center gap-3 py-2">
                      <Avatar name={m.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate font-semibold">{memberLabel(m)}</span>
                      <input
                        placeholder={copy.amountPlaceholder}
                        aria-label={copy.payerAmountLabel(m.name)}
                        aria-invalid={errors[`payer.${m.id}`] ? true : undefined}
                        value={p?.amount ?? ""}
                        {...moneyProps((e) => setPayerAmount(m.id, e.target.value))}
                        className={`${inputClass} w-32! text-right`}
                      />
                    </li>
                  );
                })}
              </List>
              {Object.keys(errors).some((k) => k.startsWith("payer.")) ? (
                <p className="mt-2 text-sm text-danger">{expenseErrors.payerAmount}</p>
              ) : null}
              {built.total !== null ? (
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  {copy.remaining(paidLeft)}
                </p>
              ) : null}
            </fieldset>
          </Invalid>
        ) : (
          <Select
            label={copy.paidByLabel}
            value={payerId}
            onChange={(id) => set({ payers: [{ memberId: id }] })}
            options={members.map((m) => ({ value: m.id, label: memberLabel(m), triggerLabel: memberLabel(m) }))}
          />
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-5 shrink-0 accent-accent" checked={multi} onChange={(e) => toggleSplitPayment(e.target.checked)} />
          <span>
            <span className="block font-semibold">{copy.splitPayment}</span>
            <span className="block text-sm text-muted-foreground">{copy.splitPaymentHint}</span>
          </span>
        </label>
      </div>

      <ExpenseSplit input={input} set={set} members={members} shares={built.shares} errors={errors} />

      {error ?? errors.members ? (
        <p role="alert" className="text-danger">
          {error ?? errors.members}
        </p>
      ) : null}

      {/* Phones: sticks to the screen bottom and runs behind the floating tab bar (0.5rem inset + 62px bar = 4.375rem), so its
          own background hides the page under and around the bar; the padding keeps the buttons 0.5rem above it. On short screens (landscape, zoom) it scrolls with the page instead. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background px-4 pt-2 pb-[calc(4.875rem+env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 md:pb-2 [@media(max-height:40rem)]:static">
        <Link href={backHref} className={buttonClass("soft")}>
          {copy.cancel}
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </Button>
      </div>
    </form>
  );
}
