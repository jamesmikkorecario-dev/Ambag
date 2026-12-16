import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { exportCopy } from "@/lib/app-content-export";
import { shortDay } from "@/lib/org/amounts";
import { loadExport, memberSummary, paidByNames } from "@/lib/export/load";
import { formatCentavos } from "@/lib/money/format";
import { requireUser } from "@/lib/supabase/server";
import { PrintButton } from "./print-button";
import { BackLink } from "@/components/app/page-header";

const copy = exportCopy.report;
export const metadata: Metadata = { title: `${copy.title} · Ambag` };

// Hides the app chrome (layout marks it with data-app-chrome), forces black on white, A4 margins.
const printCss = `@media print {
  @page { size: A4; margin: 15mm; }
  [data-app-chrome] { display: none !important; }
  .report { color-scheme: light; color: black; background: white; max-width: none; }
  .report * { color: black !important; }
  .report tr, .report section { break-inside: avoid; }
}`;

const th = "py-2 pr-3 text-left text-sm font-semibold";
const td = "border-t border-border py-2 pr-3 align-top";
const num = "text-right";
const signed = (c: number) => (c > 0 ? `+${formatCentavos(c)}` : c < 0 ? `−${formatCentavos(-c)}` : formatCentavos(0));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {/* Scrolls sideways on a phone, so keyboard users must be able to focus it. */}
      <div role="region" aria-label={title} tabIndex={0} className="overflow-x-auto print:overflow-visible">
        {children}
      </div>
    </section>
  );
}

export default async function ReportPage({ params }: PageProps<"/app/groups/[id]/report">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const data = await loadExport(supabase, id);
  if (!data) notFound();

  const org = data.group.kind === "org";
  const name = (memberId: string) => data.members.find((m) => m.id === memberId)?.display_name ?? "?";
  const total = data.expenses.reduce((s, e) => s + e.total, 0);
  const settled = data.settlements.reduce((s, t) => s + t.amount, 0);
  const days = data.expenses.map((e) => e.spent_on); // ordered by date already
  const period = days.length ? copy.period(shortDay(days[0]), shortDay(days[days.length - 1])) : copy.noExpenses;

  const spentBy = new Map<string, number>();
  for (const e of data.expenses) spentBy.set(e.category ?? exportCopy.csv.uncategorized, (spentBy.get(e.category ?? exportCopy.csv.uncategorized) ?? 0) + e.total);
  const categories = [...new Set([...spentBy.keys(), ...data.budgets.keys()])];

  return (
    <div className="report">
      <style>{printCss}</style>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink href={`/app/groups/${id}`}>{copy.back}</BackLink>
        <PrintButton label={copy.print} />
      </div>

      <header className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{copy.title}</h1>
        <p className="text-lg font-semibold">{data.group.name}</p>
        <p className="text-sm text-muted-foreground">{period}</p>
        <p className="text-sm text-muted-foreground">
          {copy.generated(shortDay(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })))} · {copy.brand}
        </p>
      </header>

      <Section title={copy.totalSpent}>
        <p className="text-2xl font-bold">{formatCentavos(total)}</p>
        <p className="text-sm text-muted-foreground">
          {copy.expenseCount(data.expenses.length)} · {copy.settled}: {formatCentavos(settled)}
        </p>
        {data.pending ? <p className="text-sm font-semibold">{exportCopy.pendingNote(data.pending)}</p> : null}
      </Section>

      {org || data.expenses.some((e) => e.category) ? (
        <Section title={copy.byCategory}>
          <table className="w-full">
            <thead>
              <tr>
                <th className={th}>{copy.category}</th>
                {org ? <th className={`${th} ${num}`}>{copy.budget}</th> : null}
                <th className={`${th} ${num}`}>{copy.spent}</th>
                {org ? <th className={`${th} ${num}`}>{copy.remaining}</th> : null}
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => {
                const spent = spentBy.get(c) ?? 0;
                const budget = data.budgets.get(c);
                return (
                  <tr key={c}>
                    <td className={td}>{c}</td>
                    {org ? <td className={`${td} ${num}`}>{budget === undefined ? copy.noBudget : formatCentavos(budget)}</td> : null}
                    <td className={`${td} ${num}`}>{formatCentavos(spent)}</td>
                    {org ? <td className={`${td} ${num}`}>{budget === undefined ? "" : budget >= spent ? copy.left(budget - spent) : copy.over(spent - budget)}</td> : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>
      ) : null}

      <Section title={copy.expenses}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>{copy.date}</th>
              <th className={th}>{copy.expenseTitle}</th>
              <th className={th}>{copy.paidBy}</th>
              <th className={`${th} ${num}`}>{copy.amount}</th>
            </tr>
          </thead>
          <tbody>
            {data.expenses.map((e) => (
              <tr key={e.id}>
                <td className={`${td} whitespace-nowrap`}>{shortDay(e.spent_on)}</td>
                <td className={td}>{e.title}</td>
                <td className={td}>{paidByNames(e, data.members)}</td>
                <td className={`${td} ${num}`}>{formatCentavos(e.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {org && data.dues.length ? (
        <Section title={copy.dues}>
          <table className="w-full">
            <thead>
              <tr>
                <th className={th}>{copy.expenseTitle}</th>
                <th className={th}>{copy.paid}</th>
                <th className={`${th} ${num}`}>{copy.collected}</th>
              </tr>
            </thead>
            <tbody>
              {data.dues.map((d) => (
                <tr key={d.id}>
                  <td className={td}>
                    {d.title} · {copy.duesEach(d.amount)}
                  </td>
                  <td className={td}>{copy.duesRow(d.paid, data.members.length)}</td>
                  <td className={`${td} ${num}`}>{formatCentavos(d.paid * d.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      ) : null}

      {data.settlements.length ? (
        <Section title={copy.settlements}>
          <table className="w-full">
            <tbody>
              {data.settlements.map((s, i) => (
                <tr key={i}>
                  <td className={td}>
                    {s.method === "forgiven" ? copy.forgaveRow(name(s.to_member), name(s.from_member)) : copy.settlementRow(name(s.from_member), name(s.to_member))}
                    {s.self_confirmed ? <span className="ml-2 text-sm font-semibold text-danger">{copy.selfConfirmed}</span> : null}
                  </td>
                  <td className={`${td} ${num}`}>{formatCentavos(s.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      ) : null}

      <Section title={copy.balances}>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>{copy.member}</th>
              <th className={`${th} ${num}`}>{copy.paid}</th>
              <th className={`${th} ${num}`}>{copy.share}</th>
              <th className={`${th} ${num}`}>{copy.balance}</th>
            </tr>
          </thead>
          <tbody>
            {memberSummary(data).map((m, i) => (
              <tr key={i}>
                <td className={td}>{m.name}</td>
                <td className={`${td} ${num}`}>{formatCentavos(m.paid)}</td>
                <td className={`${td} ${num}`}>{formatCentavos(m.share)}</td>
                <td className={`${td} ${num}`}>{signed(m.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {org ? (
        <section className="mt-12 grid gap-10 sm:grid-cols-3">
          {copy.signatures.map((role) => (
            <div key={role} className="pt-10">
              <div className="border-t border-foreground pt-1 text-sm">
                <p className="font-semibold">{role}</p>
                <p className="text-muted-foreground">{copy.signLine}</p>
              </div>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
