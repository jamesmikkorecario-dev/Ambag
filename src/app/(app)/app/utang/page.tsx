import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { UtangList, type UtangRow } from "@/components/app/utang-list";
import { utang as copy } from "@/lib/app-content";
import { formatCentavos } from "@/lib/money/format";
import { loadPlans } from "@/lib/settle/plan";
import { requireUser } from "@/lib/supabase/server";
import { REMINDER_COLUMNS, remindersTable, type ReminderRow } from "./db";

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

export default async function UtangPage() {
  const { supabase, user } = await requireUser();
  const owed: UtangRow[] = [];
  const owe: UtangRow[] = [];
  try {
    const plans = await loadPlans(supabase, user.id);
    const { data, error } = await remindersTable(supabase)
      .select(REMINDER_COLUMNS)
      .in("group_id", plans.map((p) => p.groupId));
    if (error) throw error;
    const reminders = new Map((data as ReminderRow[]).map((r) => [`${r.group_id}:${r.debtor_member}:${r.creditor_member}`, r]));

    for (const plan of plans) {
      const me = plan.me;
      if (!me) continue;
      for (const t of plan.transfers) {
        const iAmOwed = t.to.id === me.id;
        if (!iAmOwed && t.from.id !== me.id) continue;
        const other = iAmOwed ? t.from : t.to;
        (iAmOwed ? owed : owe).push({
          key: `${plan.groupId}:${other.id}`,
          groupId: plan.groupId,
          groupName: plan.groupName,
          personId: other.id,
          personName: other.name,
          guest: other.userId === null,
          meId: me.id,
          amount: t.amount,
          pending: plan.pending.some((s) => [s.from.id, s.to.id].includes(other.id) && [s.from.id, s.to.id].includes(me.id)),
          reminder: iAmOwed ? reminders.get(`${plan.groupId}:${other.id}:${me.id}`) : undefined,
        });
      }
    }
  } catch {
    return (
      <>
        <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
        <p role="alert" className="text-danger">
          {copy.loadError}
        </p>
      </>
    );
  }
  const total = (rows: UtangRow[]) => formatCentavos(rows.reduce((sum, r) => sum + r.amount, 0));
  const byAmount = (a: UtangRow, b: UtangRow) => b.amount - a.amount;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
      <Card className="mb-5 p-5 sm:p-6">
        <p className="font-semibold">{copy.totals(total(owed), total(owe))}</p>
      </Card>
      <UtangList owed={owed.sort(byAmount)} owe={owe.sort(byAmount)} />
    </>
  );
}
