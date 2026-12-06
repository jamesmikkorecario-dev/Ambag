import type { Metadata } from "next";
import Link from "next/link";
import { InstallCard } from "@/components/app/install-card";
import { PageHeader } from "@/components/app/page-header";
import { ProfileForm } from "@/components/app/profile-form";
import { ProfilePaymentForm } from "@/components/app/profile-payment-form";
import { ProfileQr } from "@/components/app/profile-qr";
import { PushToggle } from "@/components/app/push-toggle";
import { Card } from "@/components/ui/card";
import { SignOutForm } from "@/components/app/session-cleanup";
import { profile as copy, push } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

const heading = "mb-2 text-lg font-bold";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, gcash_number, maya_number, qr_path")
    .eq("user_id", user.id)
    .maybeSingle();
  const qrPath = data?.qr_path ?? null;
  const qrUrl = qrPath ? ((await supabase.storage.from("qr").createSignedUrl(qrPath, 600)).data?.signedUrl ?? null) : null;
  const name = data?.display_name || user.email || "";
  return (
    <div className="space-y-6">
      <PageHeader title={copy.title} subtitle={name === user.email ? name : `${name} · ${user.email}`} action={<SignOutForm label={copy.signOut} />} />

      <Card as="section" aria-labelledby="account-heading" className="p-5 sm:p-6">
        <h2 id="account-heading" className={heading}>
          {copy.accountTitle}
        </h2>
        <ProfileForm displayName={data?.display_name ?? ""} />
      </Card>

      <Card as="section" aria-labelledby="payment-heading" className="space-y-6 p-5 sm:p-6">
        <div>
          <h2 id="payment-heading" className={heading}>
            {copy.payment.title}
          </h2>
          <p className="mb-4 max-w-[65ch] text-muted-foreground">{copy.payment.lede}</p>
          <ProfilePaymentForm gcash={data?.gcash_number ?? ""} maya={data?.maya_number ?? ""} />
        </div>
        <div className="border-t border-border pt-6">
          <h3 id="qr-heading" className="mb-2 font-bold">
            {copy.qr.title}
          </h3>
          <p className="mb-4 max-w-[65ch] text-muted-foreground">{copy.qr.lede}</p>
          <ProfileQr userId={user.id} path={qrPath} url={qrUrl} />
        </div>
      </Card>

      <InstallCard variant="card" />

      <Card as="section" aria-labelledby="push-heading" className="p-5 sm:p-6">
        <h2 id="push-heading" className={heading}>
          {push.title}
        </h2>
        <PushToggle userId={user.id} />
      </Card>

      <nav aria-label={copy.aboutLabel} className="flex flex-wrap justify-center gap-x-1 text-sm">
        {copy.aboutLinks.map((l) => (
          <Link key={l.href} href={l.href} className="flex min-h-11 items-center rounded-lg px-2 font-medium text-muted-foreground underline-offset-4 hover:text-accent hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
