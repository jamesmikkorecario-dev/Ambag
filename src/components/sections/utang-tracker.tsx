"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Bell } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { buttonClass } from "@/components/ui/button";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { formatPeso, utang } from "@/lib/content";
import { Mascot } from "@/components/brand/mascot";
import { reveal } from "@/lib/motion";
import { UtangForgive } from "./utang-forgive";

const avatar = "neu-inset grid size-11 shrink-0 place-items-center rounded-xl font-bold";

export function UtangTracker() {
  const reduce = useReducedMotion();
  const uid = useId();
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState(() => [...utang.owedToYou]);
  const [reminded, setReminded] = useState(() => new Set(utang.owedToYou.filter((r) => "remindedToday" in r).map((r) => r.id)));
  const [status, setStatus] = useState("");
  const [refocus, setRefocus] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectRef = useRef<HTMLDivElement>(null);
  const emptyRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (refocus) (selectRef.current?.querySelector<HTMLElement>("[role=combobox]") ?? emptyRef.current)?.focus();
  }, [refocus]);

  function onTabKey(e: KeyboardEvent) {
    const n = utang.tabs.length;
    const next = { ArrowRight: (tab + 1) % n, ArrowLeft: (tab + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  function remind(name: string, id: string) {
    if (reminded.has(id)) return; // aria-disabled: stays focusable, ignores clicks
    setReminded(new Set(reminded).add(id));
    setStatus(utang.sentStatus(name));
  }

  const fade = { duration: reduce ? 0.15 : 0.1 };
  const tabId = (i: number) => `${uid}-tab-${i}`;

  return (
    <section
      id="utang-tracker"
      aria-labelledby="utang-tracker-heading"
      className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-6 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16 lg:px-8"
    >
      <div className="flex flex-col">
        <motion.h2
          {...reveal()}
          id="utang-tracker-heading"
          className="text-[clamp(2rem,4vw+0.5rem,3.25rem)] leading-[1.02] font-extrabold tracking-[-0.035em]"
        >
          {utang.title}
        </motion.h2>
        <motion.p {...reveal(1)} className="mt-4 max-w-[65ch] text-[1.0625rem] text-muted-foreground">
          {utang.body}
        </motion.p>
        <div className="mt-8 hidden flex-1 place-items-center lg:grid">
          <Mascot pose="coin" size={260} className="pointer-events-none" />
        </div>
      </div>

      <motion.div {...reveal(1)} className="neu-raised min-w-0 rounded-[2rem] p-4 sm:p-6">
        <div
          role="tablist"
          aria-label="Utang filter"
          onKeyDown={onTabKey}
          className="grid grid-cols-3 gap-2"
        >
          {utang.tabs.map((label, i) => (
            <button
              key={label}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={tabId(i)}
              type="button"
              role="tab"
              aria-selected={tab === i}
              aria-controls={`${uid}-panel`}
              tabIndex={tab === i ? 0 : -1}
              onClick={() => setTab(i)}
              className="neu-item relative inline-flex min-h-11 items-center justify-center rounded-xl px-2 text-[13px] whitespace-nowrap text-muted-foreground sm:text-sm aria-selected:font-semibold aria-selected:text-accent forced-colors:aria-selected:outline-2 forced-colors:aria-selected:outline-[CanvasText]"
            >
              {tab === i ? <SlidingIndicator id="utang-tabs" className="rounded-xl" /> : null}
              {label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            id={`${uid}-panel`}
            role="tabpanel"
            aria-labelledby={tabId(tab)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            className="mt-5"
          >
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
                            <span aria-hidden className={avatar}>
                              {r.name[0]}
                            </span>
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
                <Empty {...utang.empty.owedToYou} pose="idle" headingRef={emptyRef} />
              )
            ) : tab === 1 ? (
              <Empty {...utang.empty.youOwe} pose="sleepy" />
            ) : (
              <ul>
                {utang.settled.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-4 first:pt-0 last:border-b-0">
                    <span aria-hidden className={avatar}>
                      {r.name[0]}
                    </span>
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
          </motion.div>
        </AnimatePresence>

        <p role="status" className="sr-only">
          {status}
        </p>
      </motion.div>
    </section>
  );
}

function Empty({ title, body, pose, headingRef }: { title: string; body: string; pose: "sleepy" | "idle"; headingRef?: React.Ref<HTMLHeadingElement> }) {
  return (
    <div className="neu-inset flex flex-col items-center gap-2 rounded-2xl px-6 py-10 text-center">
      <Mascot pose={pose} size={120} />
      <h3 ref={headingRef} tabIndex={-1} className="text-[1.25rem] font-bold tracking-[-0.02em]">
        {title}
      </h3>
      <p className="max-w-[40ch] text-muted-foreground">{body}</p>
    </div>
  );
}
