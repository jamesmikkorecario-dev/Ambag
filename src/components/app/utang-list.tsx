"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { List } from "@/components/ui/list";
import { StatusRegion } from "./settle-action";
import { Tabs } from "@/components/ui/tabs";
import { utang as copy } from "@/lib/app-content";
import { formatCentavos } from "@/lib/money/format";
import type { ReminderRow } from "@/app/(app)/app/utang/db";
import { BalanceAmount } from "./group-balance";
import { useSessionState } from "./tab-memory";
import { UtangOwedActions } from "./utang-owed-row";

export type UtangRow = {
  key: string;
  groupId: string;
  groupName: string;
  /** The other person's member id and name; `guest` when they have no account. */
  personId: string;
  personName: string;
  guest: boolean;
  /** My member id in this group. */
  meId: string;
  /** Centavos, always positive. */
  amount: number;
  /** A payment between us is waiting for the receiver to confirm. */
  pending: boolean;
  /** Only on "owed to you" rows. */
  reminder?: ReminderRow;
};

function Row({ row, owed }: { row: UtangRow; owed: boolean }) {
  return (
    <li>
      <div className="flex min-h-14 items-center gap-3 py-2">
        <Avatar name={row.personName} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold">{row.personName}</span>
          <span className="block break-words text-sm text-muted-foreground">{row.groupName}</span>
          {row.pending ? (
            <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <Clock aria-hidden className="size-3.5" />
              {copy.pending}
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-right">
          <BalanceAmount cents={owed ? row.amount : -row.amount} label={owed ? copy.owesYou : copy.youOwe} />
        </span>
      </div>
      {owed ? (
        <UtangOwedActions row={row} />
      ) : (
        <div className="pb-3 pl-12">
          <Link
            href={`/app/groups/${row.groupId}/settle`}
            aria-label={copy.payLabel(row.personName, formatCentavos(row.amount))}
            className={buttonClass("primary", "sm")}
          >
            {copy.pay}
          </Link>
        </div>
      )}
    </li>
  );
}

/** "Owed to you" / "You owe" tabs over the cross-group rows computed on the server. */
export function UtangList({ owed, owe }: { owed: UtangRow[]; owe: UtangRow[] }) {
  const [stored, setStored] = useSessionState("ambag:utang-tab", "0");
  const tab = stored === "1" ? 1 : 0;
  const setTab = (i: number) => setStored(String(i));
  const rows = tab === 0 ? owed : owe;
  return (
    <>
      <StatusRegion />
      <Tabs label={copy.tabsLabel} tabs={copy.tabs} value={tab} onChange={setTab} indicatorId="utang-tabs" panelClassName="mt-3">
      {rows.length === 0 ? (
        <EmptyState
          title={tab === 0 ? copy.owedEmptyTitle : copy.oweEmptyTitle}
          art={<Mascot pose={tab === 0 ? "idle" : "sleepy"} size={72} />}
          className="py-6!"
        />
      ) : (
        <List label={copy.tabs[tab]}>
          {rows.map((r) => (
            <Row key={r.key} row={r} owed={tab === 0} />
          ))}
        </List>
      )}
      </Tabs>
    </>
  );
}
