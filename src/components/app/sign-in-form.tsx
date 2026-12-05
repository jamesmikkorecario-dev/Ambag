"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { z } from "zod";
import { Mascot } from "@/components/brand/mascot";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
export function SignInForm({ next, startInSignUp, linkFailed, emailLinks, google }: { next: string; startInSignUp: boolean; linkFailed: boolean; emailLinks: boolean; google: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(startInSignUp ? "signup" : "signin");
  const [errors, setErrors] = useState<Errors>(linkFailed ? { form: copy.linkError } : {});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const form = useRef<HTMLFormElement>(null);
  // Until React hydrates, a click would submit the form natively as a GET and put the password in the URL.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  async function withGoogle() {
    setBusy(true);
    const { error } = await createClient()
      .auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` } })
      .catch(() => ({ error: true }));
    // On success the browser is already leaving for Google; only a failure lands here.
    if (error) {
      setErrors({ form: copy.error });
      setBusy(false);
    }
  }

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
    <Card className="sm:p-8">
      <Mascot pose="wave" size={72} />
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 mb-6 max-w-[46ch] text-muted-foreground">{lede}</p>
      {google && mode !== "link" && (
        <>
          <Button type="button" variant="soft" disabled={busy || !hydrated} onClick={withGoogle} className="w-full">
            <GoogleMark />
            {copy.google}
          </Button>
          <p aria-hidden className="my-5 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {copy.or}
            <span className="h-px flex-1 bg-border" />
          </p>
        </>
      )}
      <form ref={form} method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {errors.form && (
          <p role="alert" className="text-sm text-danger">
            {errors.form}
          </p>
        )}
        {mode === "signup" && (
          <Field name="name" autoComplete="name" maxLength={60} label={copy.nameLabel} placeholder={copy.namePlaceholder} error={errors.name} />
        )}
        <Field name="email" type="email" autoComplete="email" maxLength={254} label={copy.emailLabel} placeholder={copy.emailPlaceholder} error={errors.email} />
        {mode !== "link" && (
          <Field
            name="password"
            type="password"
            maxLength={72}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            label={copy.passwordLabel}
            hint={mode === "signup" ? copy.passwordHint : undefined}
            error={errors.password}
          />
        )}
        <Button type="submit" disabled={busy || !hydrated} className="self-end">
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
    </Card>
  );
}

const noop = () => () => {};

/** Google's "G" mark, which Google's branding guidelines require on Google sign-in buttons. */
function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
