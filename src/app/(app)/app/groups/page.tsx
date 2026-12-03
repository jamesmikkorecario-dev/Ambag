import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/components/brand/mascot";
import { EmptyState } from "@/components/ui/empty-state";
import { groups as copy } from "@/lib/app-content";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function GroupsPage() {
  const { supabase } = await requireUser();
  // RLS limits this to groups the user is a member of.
  const { data: groups, error } = await supabase.from("groups").select("id, name, kind").order("created_at", { ascending: false });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
      {error ? (
        <p role="alert" className="text-danger">
          {copy.loadError}
        </p>
      ) : groups.length === 0 ? (
        <EmptyState title={copy.emptyTitle} body={copy.emptyBody} art={<Mascot pose="idle" size={96} />} />
      ) : (
        <ul className="divide-y divide-border">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/app/groups/${g.id}`} className="flex min-h-14 items-center justify-between gap-4 py-2">
                <span className="font-semibold">{g.name}</span>
                <span className="text-sm text-muted-foreground">{copy.kind[g.kind]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
