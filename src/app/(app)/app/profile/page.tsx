import type { Metadata } from "next";
import { ProfileForm } from "@/components/app/profile-form";
import { Button } from "@/components/ui/button";
import { profile as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "../actions";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
      <p className="text-sm font-semibold">{copy.emailLabel}</p>
      <p className="mb-6 text-muted-foreground">{user.email}</p>
      <ProfileForm displayName={data?.display_name ?? ""} />
      <form action={signOut} className="mt-10 border-t border-dashed border-border pt-6">
        <Button type="submit" variant="soft">
          {copy.signOut}
        </Button>
      </form>
    </>
  );
}
