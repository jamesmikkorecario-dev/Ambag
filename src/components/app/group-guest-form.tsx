"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { addGuest } from "@/app/(app)/app/groups/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { members as copy } from "@/lib/app-content";
import { useAction } from "./group-use-action";

export function GroupGuestForm({ groupId }: { groupId: string }) {
  const { run, pending, result } = useAction(addGuest);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const failed = result && !result.ok ? result : undefined;
  useEffect(() => {
    if (result?.ok) form.current?.reset();
    else if (failed?.fieldErrors?.name) input.current?.focus();
  }, [result, failed]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    run(groupId, new FormData(e.currentTarget));
  }

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {failed && !failed.fieldErrors ? (
        <p role="alert" className="text-sm text-danger">
          {failed.error}
        </p>
      ) : null}
      <Field
        ref={input}
        name="name"
        label={copy.guestNameLabel}
        hint={copy.addGuestHint}
        autoComplete="off"
        error={failed?.fieldErrors?.name}
      />
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? copy.addingGuest : copy.addGuest}
      </Button>
    </form>
  );
}
