import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/components/app/safe-next";
import { SignInForm } from "@/components/app/sign-in-form";
import { EmptyState } from "@/components/ui/empty-state";
import { notConfigured, signIn } from "@/lib/app-content";
import { supabaseEnv } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: `${signIn.title} · Ambag` };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  if (!supabaseEnv()) return <EmptyState {...notConfigured} />;
  const { next, error } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  const { data } = await (await createClient()).auth.getUser();
  if (data.user) redirect(target);
  return (
    <>
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{signIn.title}</h1>
      <p className="mt-2 mb-6 max-w-[46ch] text-muted-foreground">{signIn.lede}</p>
      <SignInForm next={target} linkFailed={error === "link"} />
    </>
  );
}
