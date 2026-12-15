import type { Metadata } from "next";
import { ExpenseForm } from "@/components/app/expense-form";
import { expense as copy } from "@/lib/app-content-expense";
import { blankInput } from "@/lib/expense/form";
import { loadGroup } from "../load";

export const metadata: Metadata = { title: `${copy.newTitle} · Ambag` };

// Fixed zone: Ambag is PHP-only, and the server's UTC date is yesterday for the first 8 hours of a Manila day.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

export default async function NewExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, group, members, me } = await loadGroup(id);
  const { data: kind } = await supabase.from("groups").select("kind").eq("id", id).single();
  return (
    <div className="xl:max-w-2xl">
      <ExpenseForm
        initial={blankInput(id, members.map((m) => m.id), me.id, today())}
        members={members}
        backHref={`/app/groups/${id}`}
        isOrg={kind?.kind === "org"}
        header={
          <>
            <h1 className="text-2xl font-extrabold tracking-tight">{copy.newTitle}</h1>
            <p className="text-muted-foreground">{copy.inGroup(group.name)}</p>
          </>
        }
      />
    </div>
  );
}
