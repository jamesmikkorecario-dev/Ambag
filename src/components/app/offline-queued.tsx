"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { List, ListRow } from "@/components/ui/list";
import { offline as copy } from "@/lib/app-content-offline";
import { buildExpense } from "@/lib/expense/build";
import { useQueued } from "@/lib/offline/hooks";
import { remove, type QueuedExpense } from "@/lib/offline/outbox";
import { formatCentavos } from "@/lib/money/format";

const GROUP_HOME = /^\/app\/groups\/([^/]+)$/;

/** Every member id the input mentions, so `buildExpense` can total it without the group's member list. */
function totalOf({ input }: QueuedExpense) {
  const ids = [...input.payers.map((p) => p.memberId), ...input.equal, ...Object.keys(input.shares), ...Object.keys(input.exact), ...input.items.flatMap((i) => i.members)];
  return buildExpense(input, [...new Set(ids)]).total;
}

/** On a group's home page: this group's expenses that are saved on the phone but not on the server yet. */
export function OfflineQueuedRows() {
  const groupId = GROUP_HOME.exec(usePathname())?.[1];
  const rows = useQueued()?.filter((q) => q.groupId === groupId);
  if (!rows?.length) return null;
  return (
    <section aria-labelledby="waiting-heading" className="mb-6">
      <h2 id="waiting-heading" className="mb-1 text-xl font-bold tracking-[-0.02em]">
        {copy.waitingTitle}
      </h2>
      <List label={copy.waitingTitle}>
        {rows.map((q) => {
          const total = totalOf(q);
          return (
            <ListRow
              key={q.id}
              title={q.input.title}
              subtitle={q.lastError ? copy.failed(q.lastError) : copy.waiting}
              trailing={
                <span className="flex items-center gap-3">
                  {total === null ? null : <span className="font-semibold">{formatCentavos(total)}</span>}
                  {q.lastError ? (
                    <Button variant="danger" size="sm" aria-label={copy.discardLabel(q.input.title)} onClick={() => void remove(q.id)}>
                      {copy.discard}
                    </Button>
                  ) : null}
                </span>
              }
            />
          );
        })}
      </List>
    </section>
  );
}
