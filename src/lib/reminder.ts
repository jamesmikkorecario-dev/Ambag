import { formatCentavos } from "@/lib/money/format";

/** The friendly nudge a creditor sends. `amount` is centavos. */
export const reminderText = ({ debtor, amount, group }: { debtor: string; amount: number; group: string }) =>
  `Hi ${debtor}! Paalala lang sa ${formatCentavos(amount)} for ${group}.`;

export const REMINDER_EVERY_DAYS = [1, 3, 7] as const;

/** "Dec 6", always in Manila time so the server render and the browser agree. */
export const formatReminderDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });
