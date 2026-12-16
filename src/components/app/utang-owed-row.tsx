"use client";

import { useId, useState } from "react";
import { deleteReminder, saveReminder, setReminderPaused } from "@/app/(app)/app/utang/actions";
import { forgiveDebt } from "@/app/(app)/app/groups/[id]/settle/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { reminder as copy, utang } from "@/lib/app-content";
import { settle } from "@/lib/app-content-settle";
import { formatCentavos } from "@/lib/money/format";
import { formatReminderDate, REMINDER_EVERY_DAYS, reminderText } from "@/lib/reminder";
import { GroupConfirmAction } from "./group-confirm-action";
import { useAction } from "./group-use-action";
import type { UtangRow } from "./utang-list";

const options = REMINDER_EVERY_DAYS.map((d) => ({ value: String(d), label: `Every ${copy.every[d]}` }));

type Note = "shared" | "copied" | "failed";

/** Remind (share sheet, else copy) and Schedule (push) actions under one "owed to you" row. */
export function UtangOwedActions({ row }: { row: UtangRow }) {
  const { reminder } = row;
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<Note>();
  const [every, setEvery] = useState(String(reminder?.every_days ?? 3));
  const save = useAction(saveReminder);
  const pause = useAction(setReminderPaused);
  const busy = save.pending || pause.pending;
  const failed = [save.result, pause.result].some((r) => r && !r.ok);

  async function remind() {
    const text = reminderText({ debtor: row.personName, amount: row.amount, group: row.groupName });
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return setNote("shared");
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNote("copied");
    } catch {
      setNote("failed");
    }
  }

  return (
    <div className="flex flex-col gap-3 pb-3 pl-12">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" aria-label={utang.remindLabel(row.personName)} onClick={remind}>
          {utang.remind}
        </Button>
        <Button
          size="sm"
          variant="soft"
          disabled={row.guest}
          aria-label={utang.scheduleLabel(row.personName)}
          aria-expanded={row.guest ? undefined : open}
          aria-controls={row.guest ? undefined : panelId}
          onClick={() => setOpen(!open)}
        >
          {utang.schedule}
        </Button>
        {row.pending ? null : (
          <GroupConfirmAction
            neutral
            label={settle.forgive}
            ariaLabel={settle.forgiveLabel(row.personName)}
            prompt={settle.forgivePrompt(row.personName, formatCentavos(row.amount))}
            confirmLabel={settle.forgiveYes(formatCentavos(row.amount))}
            success={settle.forgiveDone(formatCentavos(row.amount), row.personName)}
            action={() => forgiveDebt({ groupId: row.groupId, debtorId: row.personId, creditorId: row.meId, amount: row.amount })}
          />
        )}
      </div>
      <p role="status" className={`text-sm ${note === "failed" ? "text-danger" : "text-muted-foreground"}`}>
        {note ? { shared: utang.shared, copied: utang.copied, failed: utang.copyFailed }[note] : null}
      </p>
      {row.guest ? <p className="text-sm text-muted-foreground">{utang.guestNote}</p> : null}
      {reminder ? (
        <p className="text-sm text-muted-foreground">
          {reminder.paused ? copy.paused : copy.summary(copy.every[reminder.every_days] ?? `${reminder.every_days} days`, formatReminderDate(reminder.next_at))}
        </p>
      ) : null}
      {open && !row.guest ? (
        <div id={panelId} className="flex flex-col gap-3">
          <Select label={copy.everyLabel} value={every} onChange={setEvery} options={options} className="max-w-56" />
          <p className="text-sm text-muted-foreground">{copy.pushNote}</p>
          {failed ? (
            <p role="alert" className="text-sm text-danger">
              {copy.error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={busy} onClick={() => save.run(row.groupId, row.personId, row.meId, Number(every))}>
              {save.pending ? copy.saving : reminder ? copy.save : copy.start}
            </Button>
            {reminder ? (
              <Button size="sm" variant="soft" disabled={busy} onClick={() => pause.run(reminder.id, !reminder.paused)}>
                {reminder.paused ? copy.resume : copy.pause}
              </Button>
            ) : null}
          </div>
          {reminder ? (
            <div>
              <GroupConfirmAction
                label={copy.stop}
                prompt={copy.stopPrompt(row.personName, formatCentavos(row.amount))}
                confirmLabel={copy.stopConfirm}
                action={() => deleteReminder(reminder.id)}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
