"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updatePaymentDetails, type PaymentState } from "@/app/(app)/app/profile/actions";
import { Button } from "@/components/ui/button";
import { PhoneField } from "@/components/ui/phone-field";
import { profile } from "@/lib/app-content";

const copy = profile.payment;

/** Stored 09XXXXXXXXX → the national part PhoneField shows ("917 123 4567"). */
const toNational = (stored: string) => {
  const d = stored.replace(/^0/, "");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
};
/** What PhoneField holds → what the action accepts: blank stays blank, a typed 0 or +63 is kept, anything else gets +63. */
const toSubmit = (national: string) => {
  const s = national.trim();
  return !s || /^(0|\+)/.test(s) ? s : `+63${s}`;
};

export function ProfilePaymentForm({ gcash, maya }: { gcash: string; maya: string }) {
  const [state, action, pending] = useActionState<PaymentState, FormData>(updatePaymentDetails, {});
  const [typed, setTyped] = useState({ gcash: toNational(gcash), maya: toNational(maya) });
  const refs = { gcash: useRef<HTMLInputElement>(null), maya: useRef<HTMLInputElement>(null) };
  useEffect(() => {
    if (state.invalid) refs[state.invalid[0]].current?.focus();
    // refs are stable objects; only a new result should move focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const field = (key: "gcash" | "maya", label: string) => (
    <>
      <PhoneField
        ref={refs[key]}
        label={label}
        hint={copy.hint}
        placeholder="917 123 4567"
        value={typed[key]}
        onChange={(v) => setTyped((t) => ({ ...t, [key]: v }))}
        error={state.invalid?.includes(key) ? copy.invalid : undefined}
      />
      <input type="hidden" name={key} value={toSubmit(typed[key])} />
    </>
  );
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {field("gcash", copy.gcashLabel)}
      {field("maya", copy.mayaLabel)}
      <div className="flex items-center justify-between gap-3">
        <p role="status" className={`text-sm ${state.error ? "text-danger" : "text-muted-foreground"}`}>
          {state.error ? copy.error : state.saved ? copy.saved : null}
        </p>
        <Button type="submit" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </Button>
      </div>
    </form>
  );
}
