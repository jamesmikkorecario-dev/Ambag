import type { Metadata } from "next";
import { Mascot } from "@/components/brand/mascot";
import { EmptyState } from "@/components/ui/empty-state";
import { utang } from "@/lib/app-content";

export const metadata: Metadata = { title: `${utang.title} · Ambag` };

export default function UtangPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{utang.title}</h1>
      <EmptyState title={utang.emptyTitle} body={utang.emptyBody} art={<Mascot pose="sleepy" size={96} />} />
    </>
  );
}
