"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Bell } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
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
  const [rows, setRows] = useState(() => [...utang.owedToYou]);
  const [reminded, setReminded] = useState(() => new Set(utang.owedToYou.filter((r) => "remindedToday" in r).map((r) => r.id)));
  const [status, setStatus] = useState("");
  const [refocus, setRefocus] = useState(0);
  const selectRef = useRef<HTMLDivElement>(null);
  const emptyRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (refocus) (selectRef.current?.querySelector<HTMLElement>("[role=combobox]") ?? emptyRef.current)?.focus();
  }, [refocus]);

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
          {tab === 0 ? (
            rows.length ? (
              <ul>
                <AnimatePresence mode="popLayout" initial={false}>
                  {rows.map((r) => {
                    const done = reminded.has(r.id);
                    const noteId = `${uid}-note-${r.id}`;
                    return (
                      <motion.li
                        key={r.id}
                        layout={!reduce}
                        exit={{ opacity: 0, filter: reduce ? "none" : "blur(4px)" }}
                        transition={{ duration: 0.2 }}
                        className="border-b border-border py-4 first:pt-0 last:border-b-0"
                      >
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
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            ) : (
              <EmptyState {...utang.empty.owedToYou} art={<Mascot pose="idle" size={120} />} headingRef={emptyRef} />
            )
          ) : tab === 1 ? (
            <EmptyState {...utang.empty.youOwe} art={<Mascot pose="sleepy" size={120} />} />
          ) : (
            <ul>
              {utang.settled.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-4 first:pt-0 last:border-b-0">
                  <Avatar name={r.name} size="md" />
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.group} · via {r.via}
                    </p>
                  </div>
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Check aria-hidden className="size-4" />
                    {formatPeso(r.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {tab === 0 && rows.length ? (
            <UtangForgive
              rows={rows}
              selectRef={selectRef}
              onForgive={(row) => {
                setRows((rs) => rs.filter((x) => x.id !== row.id));
                setStatus(utang.forgive.done(row.name));
                setRefocus((n) => n + 1);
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
