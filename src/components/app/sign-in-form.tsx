"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { signIn as copy } from "@/lib/app-content";

// supabase-js only loads when it is needed (warmed on first focus), so the sign-in page's first paint doesn't wait on it.
const loadSupabase = () => import("@/lib/supabase/client").then((m) => m.createClient());

type Mode = "signin" | "link";
type Errors = Partial<Record<"email" | "password" | "form", string>>;

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const passwordOk = (v: string) => v.length >= 8 && v.length <= 72; // 72: bcrypt ignores bytes past this

/**
 * New accounts are created with Google only (the database rejects password sign-ups). Existing accounts can still sign
 * in with their password (works without an email service), plus the magic-link flow when email sending is configured
 * (`emailLinks`). Errors name the fix; the first invalid field gets focus.
 */
export function SignInForm({ next, linkFailed, emailLinks, google }: { next: string; linkFailed: boolean; emailLinks: boolean; google: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [errors, setErrors] = useState<Errors>(linkFailed ? { form: copy.linkError } : {});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  // Until React hydrates, a click would submit the form natively as a GET and put the password in the URL.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  async function withGoogle() {
    setBusy(true);
    const { error } = await loadSupabase()
      .then((c) => c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` } }))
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
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const next_: Errors = {};
    if (!emailOk(email)) next_.email = copy.emailInvalid;
    if (mode !== "link" && !passwordOk(password)) next_.password = copy.passwordInvalid;
    setErrors(next_);
    if (Object.keys(next_).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setBusy(true);
    try {
      const auth = (await loadSupabase()).auth;
      if (mode === "link") {
        const { error } = await auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
        });
        // A 400 is the server refusing to create an account for an unknown email; its message says to use Google.
        if (error) return setErrors({ form: error.status === 400 ? error.message : copy.error });
        return setSentTo(email);
      }
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) return setErrors({ form: error.code === "invalid_credentials" ? copy.wrongPassword : copy.error });
      router.replace(next);
      router.refresh();
    } catch {
      setErrors({ form: copy.error });
    } finally {
      setBusy(false);
      // The submit button the focus was on is disabled while busy, so focus fell to <body>: land on the error instead.
      requestAnimationFrame(() => alert.current?.focus());
    }
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">{copy.sentTitle}</h1>
        <p className="max-w-[40ch] text-muted-foreground">{copy.sentBody(sentTo)}</p>
        {process.env.NODE_ENV === "development" && <p className="text-sm text-muted-foreground">{copy.devTip}</p>}
        <Button variant="soft" size="sm" className="mt-3 self-start" onClick={() => setSentTo(undefined)}>
          {copy.sentRetry}
        </Button>
      </div>
    );
  }

  const lede = mode === "link" ? copy.linkLede : google ? copy.lede : undefined;
  const submit = busy ? (mode === "link" ? copy.sending : copy.signingIn) : mode === "link" ? copy.submit : copy.signInSubmit;
  const linkButton = "min-h-11 self-start text-sm font-semibold underline underline-offset-4 hover:text-accent";

  return (
    <div>
      <h1 className={`text-2xl font-extrabold tracking-tight ${lede ? "" : "mb-4"}`}>{copy.title}</h1>
      {lede ? <p className="mt-2 mb-4 max-w-[46ch] text-muted-foreground">{lede}</p> : null}
      {google && mode !== "link" && (
        <>
          <Button type="button" disabled={busy || !hydrated} onClick={withGoogle} className="w-full">
            <GoogleMark />
            {copy.google}
          </Button>
          <p aria-hidden className="my-3 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {copy.or}
            <span className="h-px flex-1 bg-border" />
          </p>
          <p className="mb-3 text-sm text-muted-foreground">{copy.passwordNote}</p>
        </>
      )}
      <form ref={form} method="post" onSubmit={onSubmit} onFocus={() => void loadSupabase()} noValidate className="flex flex-col gap-3">
        {errors.form && (
          <p ref={alert} tabIndex={-1} role="alert" className="text-sm text-danger outline-none">
            {errors.form}
          </p>
        )}
        <Field name="email" type="email" autoComplete="email" maxLength={254} label={copy.emailLabel} placeholder={copy.emailPlaceholder} error={errors.email} />
        {mode !== "link" && (
          <Field
            name="password"
            type="password"
            maxLength={72}
            autoComplete="current-password"
            label={copy.passwordLabel}
            error={errors.password}
          />
        )}
        <Button type="submit" variant={google && mode !== "link" ? "soft" : "primary"} disabled={busy || !hydrated} className="self-end">
          {!hydrated || busy ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:hidden" /> : null}
          {submit}
        </Button>
        {emailLinks && (
          <div className="mt-1 flex flex-col gap-0.5 border-t border-dashed border-border pt-2">
            <button type="button" className={linkButton} onClick={() => switchTo(mode === "link" ? "signin" : "link")}>
              {mode === "link" ? copy.usePassword : copy.useLink}
            </button>
          </div>
        )}
      </form>
    </div>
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
