import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExpenseDelete } from "@/components/app/expense-delete";
import { ExpenseForm } from "@/components/app/expense-form";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { List, ListRow } from "@/components/ui/list";
import { expense as copy } from "@/lib/app-content-expense";
import { inputFromSaved } from "@/lib/expense/form";
import { formatCentavos } from "@/lib/money/format";
import { loadGroup } from "../load";

export const metadata: Metadata = { title: `${copy.editTitle} · Ambag` };

export default async function ExpensePage({ params }: { params: Promise<{ id: string; expenseId: string }> }) {
  const { id, expenseId } = await params;
  const { supabase, user, group, members, me } = await loadGroup(id);
  const { data: e } = await supabase
    .from("expenses")
    .select(
      "id, title, total, spent_on, split_mode, created_by, expense_payers(member_id, amount), expense_shares(member_id, amount), expense_items(label, amount, qty, expense_item_members(member_id))",
    )
    .eq("id", expenseId)
    .eq("group_id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!e) notFound();

  const back = `/app/groups/${id}`;
  const total = formatCentavos(e.total);
  const name = (memberId: string) => members.find((m) => m.id === memberId)?.name ?? "";
  const canEdit = e.created_by === user.id || me.role === "owner" || me.role === "treasurer";

  if (!canEdit) {
    const date = new Date(`${e.spent_on}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    return (
      <>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">{e.title}</h1>
        <p className="text-muted-foreground">
          {copy.inGroup(group.name)} · {date}
        </p>
        <p className="mt-4 text-2xl font-bold tabular-nums">{total}</p>
        <h2 className="mt-6 text-sm font-semibold">{copy.whoPaidLegend}</h2>
        <List>
          {e.expense_payers.map((p) => (
            <ListRow key={p.member_id} leading={<Avatar name={name(p.member_id)} size="sm" />} title={name(p.member_id)} trailing={<span className="tabular-nums">{formatCentavos(p.amount)}</span>} />
          ))}
        </List>
        <h2 className="mt-6 text-sm font-semibold">{copy.previewLegend}</h2>
        <List>
          {e.expense_shares.map((s) => (
            <ListRow key={s.member_id} leading={<Avatar name={name(s.member_id)} size="sm" />} title={name(s.member_id)} trailing={<span className="tabular-nums">{formatCentavos(s.amount)}</span>} />
          ))}
        </List>
        <p className="mt-6 text-sm text-muted-foreground">{copy.readOnlyNote}</p>
        <Link href={back} className={`${buttonClass("soft")} mt-4`}>
          {copy.backToGroup}
        </Link>
      </>
    );
  }

  const { input, approximated } = inputFromSaved(
    {
      id: e.id,
      groupId: id,
      title: e.title,
      total: e.total,
      spentOn: e.spent_on,
      mode: e.split_mode,
      payers: e.expense_payers.map((p) => ({ memberId: p.member_id, amount: p.amount })),
      shares: e.expense_shares.map((s) => ({ memberId: s.member_id, amount: s.amount })),
      items: e.expense_items.map((i) => ({ label: i.label, amount: i.amount, qty: i.qty, memberIds: i.expense_item_members.map((m) => m.member_id) })),
    },
    members.map((m) => m.id),
  );
  return (
    <>
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{copy.editTitle}</h1>
      <p className="mb-6 text-muted-foreground">{copy.inGroup(group.name)}</p>
      <ExpenseForm initial={input} members={members} backHref={back} note={approximated ? copy.shareNote : undefined} />
      <ExpenseDelete groupId={id} expenseId={e.id} amount={total} backHref={back} />
    </>
  );
}
