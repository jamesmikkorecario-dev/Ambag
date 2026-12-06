"use client";

import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { hideSetup } from "@/app/(app)/app/groups/setup-actions";
import { promptInstall, Steps, useInstallState } from "@/components/app/install-card";
import { Button } from "@/components/ui/button";
import { install as installCopy, setup as copy } from "@/lib/app-content";

type Item = { key: string; label: string; done: boolean; href?: string };

const rowClass = "flex min-h-11 w-full items-center gap-3 rounded-xl py-1.5 text-left";

/** "Get set up" panel on the Groups page. The first three items come from the server; installing is a device fact, read on the client. */
export function SetupChecklist({ pay, invite, expense, payHref, inviteHref, expenseHref }: {
  pay: boolean;
  invite: boolean;
  expense: boolean;
  payHref: string;
  inviteHref: string;
  expenseHref: string;
}) {
  const { mode, installed } = useInstallState();
  const [open, setOpen] = useState(!(pay || invite || expense)); // mobile only: collapsed once something is done
  const [installOpen, setInstallOpen] = useState(false);
  const [wasIncomplete, setWasIncomplete] = useState(false);
  const [pending, start] = useTransition();

  const items: Item[] = [
    { key: "pay", label: copy.items.pay, done: pay, href: payHref },
    { key: "invite", label: copy.items.invite, done: invite, href: inviteHref },
    { key: "expense", label: copy.items.expense, done: expense, href: expenseHref },
    ...(installed || mode !== "none" ? [{ key: "install", label: copy.items.install, done: installed }] : []),
  ];
  const done = items.filter((i) => i.done).length;
  const complete = done === items.length;
  if (!complete && !wasIncomplete) setWasIncomplete(true);
  // All done: say so once, only if it happened while looking at the page; a reload finds nothing to show.
  if (complete) {
    return wasIncomplete ? (
      <p role="status" className="rounded-[20px] bg-success-soft px-4 py-3 font-semibold text-success">
        {copy.allSet}
      </p>
    ) : null;
  }

  return (
    <section aria-labelledby="setup-heading" className="rounded-[20px] bg-accent-soft p-4 sm:p-5">
      <button type="button" aria-expanded={open} aria-controls="setup-items" onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 text-left lg:pointer-events-none">
        <h2 id="setup-heading" className="font-bold">
          {copy.title}
        </h2>
        <span className="flex-1 text-sm text-muted-foreground">· {copy.progress(done, items.length)}</span>
        <ChevronRight aria-hidden className={`size-5 text-muted-foreground transition-transform lg:hidden ${open ? "rotate-90" : ""}`} />
      </button>
      <div role="progressbar" aria-label={copy.title} aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} className="mt-1 h-1.5 overflow-hidden rounded-full bg-foreground/10">
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <div id="setup-items" className={`${open ? "" : "max-lg:hidden"} mt-2`}>
        <ul>
          {items.map((i) => (
            <li key={i.key}>
              {i.done ? (
                <span className={`${rowClass} text-muted-foreground line-through`}>
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                    <Check className="size-4" />
                  </span>
                  <span className="sr-only">Done: </span>
                  {i.label}
                </span>
              ) : i.href ? (
                <Link href={i.href} className={rowClass}>
                  <span aria-hidden className="size-6 shrink-0 rounded-full border-2 border-muted-foreground/50" />
                  <span className="flex-1 font-medium">{i.label}</span>
                  <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                </Link>
              ) : (
                <>
                  <button type="button" aria-expanded={installOpen} onClick={() => setInstallOpen(!installOpen)} className={rowClass}>
                    <span aria-hidden className="size-6 shrink-0 rounded-full border-2 border-muted-foreground/50" />
                    <span className="flex-1 font-medium">{i.label}</span>
                    <ChevronRight aria-hidden className={`size-5 text-muted-foreground transition-transform ${installOpen ? "rotate-90" : ""}`} />
                  </button>
                  {installOpen && (
                    <div className="space-y-3 pb-2 pl-9 text-sm">
                      {mode === "native" ? (
                        <>
                          <p>{installCopy.lede}</p>
                          <Button size="sm" onClick={promptInstall}>
                            {installCopy.action}
                          </Button>
                        </>
                      ) : mode === "ios" ? (
                        <>
                          <p>{installCopy.iosLede}</p>
                          <Steps />
                        </>
                      ) : (
                        <p>{installCopy.iosOther}</p>
                      )}
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-1 flex justify-end">
          <Button size="sm" variant="soft" disabled={pending} onClick={() => start(() => hideSetup())}>
            {copy.hide}
          </Button>
        </div>
      </div>
    </section>
  );
}
