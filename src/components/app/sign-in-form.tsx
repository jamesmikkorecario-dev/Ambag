"use client";

import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Mascot } from "@/components/brand/mascot";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { signIn } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/client";

type State = { status: "idle" | "sending" | "error" } | { status: "sent"; email: string };

export function SignInForm({ next, linkFailed }: { next: string; linkFailed: boolean }) {
  const [state, setState] = useState<State>({ status: "idle" });
  const [fieldError, setFieldError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z.email().safeParse(new FormData(e.currentTarget).get("email"));
    if (!parsed.success) {
      setFieldError(signIn.emailInvalid);
      input.current?.focus();
      return;
    }
    setFieldError(undefined);
    setState({ status: "sending" });
    const { error } = await createClient().auth.signInWithOtp({
      email: parsed.data,
      options: { emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
    });
    setState(error ? { status: "error" } : { status: "sent", email: parsed.data });
  }

  if (state.status === "sent") {
    return (
      <div role="status" className="neu-inset flex flex-col items-center gap-2 rounded-2xl px-6 py-10 text-center">
        <Mascot pose="wave" size={96} />
        <h2 className="text-xl font-bold tracking-[-0.02em]">{signIn.sentTitle}</h2>
        <p className="max-w-[40ch] text-muted-foreground">{signIn.sentBody(state.email)}</p>
        {process.env.NODE_ENV === "development" && <p className="text-sm text-muted-foreground">{signIn.devTip}</p>}
        <Button variant="soft" size="sm" className="mt-2" onClick={() => setState({ status: "idle" })}>
          {signIn.sentRetry}
        </Button>
      </div>
    );
  }

  const sending = state.status === "sending";
  const banner = state.status === "error" ? signIn.error : linkFailed ? signIn.linkError : null;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {banner && (
        <p role="alert" className="text-sm text-danger">
          {banner}
        </p>
      )}
      <Field
        ref={input}
        name="email"
        type="email"
        autoComplete="email"
        label={signIn.emailLabel}
        placeholder={signIn.emailPlaceholder}
        error={fieldError}
      />
      <Button type="submit" disabled={sending} className="self-end">
        {sending ? signIn.sending : signIn.submit}
      </Button>
    </form>
  );
}
