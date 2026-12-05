"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { profile } from "@/lib/app-content";
import { updateDisplayName, type ProfileState } from "@/app/(app)/app/profile/actions";

export function ProfileForm({ displayName }: { displayName: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateDisplayName, {});
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.invalid) input.current?.focus();
  }, [state]);
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <Field
        ref={input}
        name="display_name"
        label={profile.nameLabel}
        hint={profile.nameHint}
        defaultValue={displayName}
        autoComplete="name"
        maxLength={60}
        error={state.invalid ? profile.nameInvalid : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className={`text-sm ${state.error ? "text-danger" : "text-muted-foreground"}`}>
          {state.error ? profile.saveError : state.saved ? profile.saved : null}
        </p>
        <Button type="submit" disabled={pending}>
          {pending ? profile.saving : profile.save}
        </Button>
      </div>
    </form>
  );
}
