"use client";

import { useActionState, useEffect, useRef } from "react";
import { updatePaymentDetails, type PaymentState } from "@/app/(app)/app/profile/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { profile } from "@/lib/app-content";

const copy = profile.payment;

export function ProfilePaymentForm({ gcash, maya }: { gcash: string; maya: string }) {
  const [state, action, pending] = useActionState<PaymentState, FormData>(updatePaymentDetails, {});
  const refs = { gcash: useRef<HTMLInputElement>(null), maya: useRef<HTMLInputElement>(null) };
  useEffect(() => {
    if (state.invalid) refs[state.invalid[0]].current?.focus();
    // refs are stable objects; only a new result should move focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const field = (key: "gcash" | "maya", label: string, initial: string) => (
    <Field
      ref={refs[key]}
      name={key}
      label={label}
      hint={copy.hint}
      defaultValue={state.values?.[key] ?? initial}
      inputMode="tel"
      autoComplete="off"
      error={state.invalid?.includes(key) ? copy.invalid : undefined}
    />
  );
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {field("gcash", copy.gcashLabel, gcash)}
      {field("maya", copy.mayaLabel, maya)}
      <div className="flex items-center justify-end gap-4">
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
