"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Bell } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Section } from "@/components/ui/section";
import { Tabs } from "@/components/ui/tabs";
import { formatPeso, utang } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { UtangForgive } from "./utang-forgive";

export function UtangTracker() {
  const reduce = useReducedMotion();
  const uid = useId();
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState<readonly (typeof utang.owedToYou)[number][]>(utang.owedToYou);
  const emptyRef = useRef<HTMLHeadingElement>(null);
  const [reminded, setReminded] = useState(() => new Set(utang.owedToYou.filter((r) => "remindedToday" in r).map((r) => r.id)));
  const [status, setStatus] = useState("");

  function remind(name: string, id: string) {
    if (reminded.has(id)) return; // aria-disabled: stays focusable, ignores clicks
    setReminded(new Set(reminded).add(id));
    setStatus(utang.sentStatus(name));
  }

  return (
    <Section
      id="utang-tracker"
      title={utang.title}
      body={utang.body}
      layout="split-wide"
      aside={<Mascot pose="coin" size={260} className="pointer-events-none" />}
    >
      <div className="neu-raised rounded-[2rem] p-4 sm:p-6">
        <Tabs label="Utang filter" tabs={utang.tabs} value={tab} onChange={setTab} indicatorId="utang-tabs" panelClassName="mt-5">
          {tab === 0 && rows.length === 0 ? (
            <EmptyState {...utang.empty.owedToYou} art={<Mascot pose="idle" size={120} />} headingRef={emptyRef} />
          ) : tab === 0 ? (
            <ul>
              {rows.map((r) => {
                const done = reminded.has(r.id);
                const noteId = `${uid}-note-${r.id}`;
                return (
                  <li key={r.id} className="border-b border-border py-4 first:pt-0 last:border-b-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-3 sm:grid sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                      <Avatar name={r.name} size="md" />
                      <div className="flex min-w-0 flex-1 basis-32 items-center justify-between gap-3 sm:basis-auto">
                        <div className="min-w-0">
                          <p className="font-semibold">{r.name}</p>
                          <p className="truncate text-sm text-muted-foreground" title={`${r.group} · ${r.days} days`}>
                            {r.group} · {r.days} days
                          </p>
                        </div>
                        <p className="shrink-0 whitespace-nowrap font-bold text-success">+{formatPeso(r.amount)}</p>
                      </div>
                      <button
                        type="button"
                        aria-disabled={done}
                        aria-describedby={done ? noteId : undefined}
                        onClick={() => remind(r.name, r.id)}
                        className={
                          done
                            ? "neu-inset inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[color-mix(in_oklab,var(--accent)_10%,var(--background))] px-3.5 text-sm font-semibold text-accent aria-disabled:cursor-not-allowed sm:w-56"
                            : `${buttonClass("soft", "sm", "w-full justify-center sm:w-56")} aria-disabled:cursor-not-allowed`
                        }
                      >
                        <span className="relative grid size-4 place-items-center">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={done ? "check" : "bell"}
                              aria-hidden
                              className="col-start-1 row-start-1"
                              initial={{ opacity: 0, scale: reduce ? 1 : 0.25, filter: reduce ? "none" : "blur(4px)" }}
                              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                              exit={{ opacity: 0, scale: reduce ? 1 : 0.25, filter: reduce ? "none" : "blur(4px)" }}
                              transition={{ duration: 0.2 }}
                            >
                              {done ? <Check className="size-4" /> : <Bell className="size-4" />}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        {done ? utang.sentLabel(r.name) : utang.remindLabel(r.name)}
                      </button>
                    </div>
                    {done ? (
                      <p id={noteId} className="sr-only">
                        {utang.remindedNote(r.name)}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState {...utang.empty.youOwe} art={<Mascot pose="sleepy" size={120} />} />
          )}
          {tab === 0 && rows.length ? (
            <UtangForgive
              rows={rows}
              onForgive={(row) => {
                setRows((rs) => rs.filter((x) => x.id !== row.id));
                setStatus(utang.forgive.done(row.name));
                // Last one gone: move focus to the empty state so it isn't lost with the removed controls.
                if (rows.length === 1) requestAnimationFrame(() => emptyRef.current?.focus());
              }}
            />
          ) : null}
        </Tabs>

        <p role="status" className="sr-only">
          {status}
        </p>
      </div>
    </Section>
  );
}
