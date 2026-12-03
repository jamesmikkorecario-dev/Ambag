import type { Metadata } from "next";
import { ProfileForm } from "@/components/app/profile-form";
import { ProfilePaymentForm } from "@/components/app/profile-payment-form";
import { ProfileQr } from "@/components/app/profile-qr";
import { PushToggle } from "@/components/app/push-toggle";
import { Button } from "@/components/ui/button";
import { profile as copy, push } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "../actions";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

const heading = "mb-2 text-xl font-bold tracking-[-0.02em]";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, gcash_number, maya_number, qr_path")
    .eq("user_id", user.id)
    .maybeSingle();
  const qrPath = data?.qr_path ?? null;
  const qrUrl = qrPath ? ((await supabase.storage.from("qr").createSignedUrl(qrPath, 600)).data?.signedUrl ?? null) : null;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
      <p className="text-sm font-semibold">{copy.emailLabel}</p>
      <p className="mb-6 text-muted-foreground">{user.email}</p>
      <ProfileForm displayName={data?.display_name ?? ""} />

      <section aria-labelledby="payment-heading" className="mt-10">
        <h2 id="payment-heading" className={heading}>
          {copy.payment.title}
        </h2>
        <p className="mb-4 max-w-[65ch] text-muted-foreground">{copy.payment.lede}</p>
        <ProfilePaymentForm gcash={data?.gcash_number ?? ""} maya={data?.maya_number ?? ""} />
      </section>

      <section aria-labelledby="qr-heading" className="mt-10">
        <h2 id="qr-heading" className={heading}>
          {copy.qr.title}
        </h2>
        <p className="mb-4 max-w-[65ch] text-muted-foreground">{copy.qr.lede}</p>
        <ProfileQr userId={user.id} path={qrPath} url={qrUrl} />
      </section>

      <section aria-labelledby="push-heading" className="mt-10">
        <h2 id="push-heading" className={heading}>
          {push.title}
        </h2>
        <PushToggle userId={user.id} />
      </section>

      <form action={signOut} className="mt-10 border-t border-dashed border-border pt-6">
        <Button type="submit" variant="soft">
          {copy.signOut}
        </Button>
      </form>
    </>
  );
}
