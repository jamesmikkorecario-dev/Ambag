import { exportCopy } from "@/lib/app-content-export";
import { type Cell, pesoDecimal, toCsv } from "./csv";
import { type ExportData, memberSummary, paidByNames } from "./load";

const c = exportCopy.csv;

export function buildExportCsv(data: ExportData): string {
  const nameOfUser = new Map(data.members.flatMap((m) => (m.user_id ? [[m.user_id, m.display_name] as const] : [])));
  const rows: Cell[][] = [
    [...c.expenseHeader],
    ...data.expenses.map((e) => [
      e.spent_on,
      e.title,
      e.category ?? c.uncategorized,
      pesoDecimal(e.total),
      paidByNames(e, data.members),
      exportCopy.splitMode[e.split_mode] ?? e.split_mode,
      exportCopy.approval[e.approval_status] ?? e.approval_status,
      nameOfUser.get(e.created_by) ?? "",
      e.receipt_path ? c.yes : c.no,
    ]),
    ...(data.pending ? [[exportCopy.pendingNote(data.pending)]] : []),
    [],
    [...c.memberHeader],
    ...memberSummary(data).map((m) => [m.name, pesoDecimal(m.paid), pesoDecimal(m.share), pesoDecimal(m.balance)]),
  ];
  return toCsv(rows);
}
