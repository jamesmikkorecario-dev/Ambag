import type { Metadata } from "next";
import { InviteJoinForm } from "@/components/app/invite-join-form";
import { Mascot } from "@/components/brand/mascot";
import { join as copy } from "@/lib/app-content";

export const metadata: Metadata = { title: `${copy.title} · Ambag`, robots: { index: false } };

export default async function JoinPage({ params }: PageProps<"/app/join/[token]">) {
  const { token } = await params;
  return (
    <div className="xl:max-w-2xl">
      <Mascot pose="wave" size={96} />
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{copy.title}</h1>
      <p className="mt-1 mb-6 max-w-[46ch] text-sm text-muted-foreground">{copy.body}</p>
      <InviteJoinForm token={token} />
    </div>
  );
}
