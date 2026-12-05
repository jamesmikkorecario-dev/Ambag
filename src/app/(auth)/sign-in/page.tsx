import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/components/app/safe-next";
import { SignedOutCleanup } from "@/components/app/session-cleanup";
import { SignInForm } from "@/components/app/sign-in-form";
import { EmptyState } from "@/components/ui/empty-state";
import { notConfigured, signIn } from "@/lib/app-content";
import { supabaseEnv } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: signIn.title } };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  if (!supabaseEnv()) return <EmptyState {...notConfigured} />;
  const { next, error, mode } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  const { data } = await (await createClient()).auth.getClaims();
  if (data?.claims) redirect(target);
  // Email links need an email service (SMTP). Off unless configured, so the live site offers password sign-in only.
  return (
    <>
      <SignedOutCleanup />
      <SignInForm
        next={target}
        startInSignUp={mode === "signup"}
        linkFailed={error === "link"}
        emailLinks={process.env.NEXT_PUBLIC_EMAIL_LINK_SIGN_IN === "1"}
        google={process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === "1"}
      />
    </>
  );
}
