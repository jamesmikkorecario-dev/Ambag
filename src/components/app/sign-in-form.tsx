"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Mascot } from "@/components/brand/mascot";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { signIn as copy } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "link";
type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

const schema = {
  name: z.string().trim().min(1).max(60),
  email: z.email(),
  password: z.string().min(8).max(72), // 72: bcrypt ignores bytes past this
};

/**
 * Password sign-in and sign-up (works without an email service), plus the magic-link flow when email sending is
 * configured (`emailLinks`). Errors name the fix; the first invalid field gets focus.
 */
export function SignInForm({ next, linkFailed, emailLinks }: { next: string; linkFailed: boolean; emailLinks: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [errors, setErrors] = useState<Errors>(linkFailed ? { form: copy.linkError } : {});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const form = useRef<HTMLFormElement>(null);

  const switchTo = (m: Mode) => {
    setMode(m);
    setErrors({});
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = schema.email.safeParse(String(data.get("email") ?? "").trim());
    const password = schema.password.safeParse(data.get("password") ?? "");
    const name = schema.name.safeParse(data.get("name") ?? "");
    const next_: Errors = {};
    if (mode === "signup" && !name.success) next_.name = copy.nameInvalid;
    if (!email.success) next_.email = copy.emailInvalid;
    if (mode !== "link" && !password.success) next_.password = copy.passwordInvalid;
    setErrors(next_);
    if (Object.keys(next_).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setBusy(true);
    const auth = createClient().auth;
    try {
      if (mode === "link") {
        const { error } = await auth.signInWithOtp({
          email: email.data!,
          options: { emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
        });
        if (error) return setErrors({ form: copy.error });
        return setSentTo(email.data);
      }
      const { data: res, error } =
        mode === "signup"
          ? await auth.signUp({ email: email.data!, password: password.data!, options: { data: { full_name: name.data } } })
          : await auth.signInWithPassword({ email: email.data!, password: password.data! });
      if (error) {
        const code = error.code ?? "";
        return setErrors({
          form:
            code === "invalid_credentials"
              ? copy.wrongPassword
              : code === "user_already_exists" || code === "email_exists"
                ? copy.emailTaken
                : code === "weak_password"
                  ? copy.passwordInvalid
                  : copy.error,
        });
      }
      // Sign-up with an existing email returns no session and no error (enumeration protection): treat as taken.
      if (!res.session) return setErrors({ form: copy.emailTaken });
      router.replace(next);
      router.refresh();
    } catch {
      setErrors({ form: copy.error });
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div role="status" className="neu-inset flex flex-col items-center gap-2 rounded-2xl px-6 py-10 text-center">
        <Mascot pose="wave" size={96} />
        <h2 className="text-xl font-bold tracking-[-0.02em]">{copy.sentTitle}</h2>
        <p className="max-w-[40ch] text-muted-foreground">{copy.sentBody(sentTo)}</p>
        {process.env.NODE_ENV === "development" && <p className="text-sm text-muted-foreground">{copy.devTip}</p>}
        <Button variant="soft" size="sm" className="mt-2" onClick={() => setSentTo(undefined)}>
          {copy.sentRetry}
        </Button>
      </div>
    );
  }

  const title = mode === "signup" ? copy.signupTitle : copy.title;
  const lede = mode === "signup" ? copy.signupLede : mode === "link" ? copy.linkLede : copy.lede;
  const submit = busy ? (mode === "link" ? copy.sending : copy.signingIn) : mode === "signup" ? copy.signUpSubmit : mode === "link" ? copy.submit : copy.signInSubmit;
  const linkButton = "min-h-11 self-start text-sm font-semibold underline underline-offset-4 hover:text-accent";

  return (
    <>
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{title}</h1>
      <p className="mt-2 mb-6 max-w-[46ch] text-muted-foreground">{lede}</p>
      <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {errors.form && (
          <p role="alert" className="text-sm text-danger">
            {errors.form}
          </p>
        )}
        {mode === "signup" && (
          <Field name="name" autoComplete="name" label={copy.nameLabel} placeholder={copy.namePlaceholder} error={errors.name} />
        )}
        <Field name="email" type="email" autoComplete="email" label={copy.emailLabel} placeholder={copy.emailPlaceholder} error={errors.email} />
        {mode !== "link" && (
          <Field
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            label={copy.passwordLabel}
            hint={mode === "signup" ? copy.passwordHint : undefined}
            error={errors.password}
          />
        )}
        <Button type="submit" disabled={busy} className="self-end">
          {submit}
        </Button>
        <div className="mt-2 flex flex-col gap-1 border-t border-dashed border-border pt-4">
          {mode !== "link" && (
            <button type="button" className={linkButton} onClick={() => switchTo(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? copy.toSignUp : copy.toSignIn}
            </button>
          )}
          {emailLinks && (
            <button type="button" className={linkButton} onClick={() => switchTo(mode === "link" ? "signin" : "link")}>
              {mode === "link" ? copy.usePassword : copy.useLink}
            </button>
          )}
        </div>
      </form>
    </>
  );
}
