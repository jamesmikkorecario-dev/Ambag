"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { BalanceAmount } from "@/components/app/group-balance";
import { useSessionState } from "@/components/app/tab-memory";
import { Avatar } from "@/components/ui/avatar";
import { groups as copy, groupSearch as t } from "@/lib/app-content";

type Row = { id: string; name: string; kind: "barkada" | "org"; balance: number };

/** Below this many groups the list fits a screen, so there is no field. */
const MIN_GROUPS = 6;

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Groups list with an iOS-style search field under the title. It sits in the page flow, so it scrolls away with the title and is back at the top. */
export function GroupSearch({ rows, tiles }: { rows: Row[]; tiles: ReactNode }) {
  // Kept across tab switches. A stored query is ignored while the field is hidden (fewer than MIN_GROUPS groups).
  const [stored, setQuery] = useSessionState("ambag:groups-q", "");
  const input = useRef<HTMLInputElement>(null);
  const searchable = rows.length >= MIN_GROUPS;
  const query = searchable ? stored : "";

  useEffect(() => {
    if (!searchable) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (e.key !== "/" || typing || e.metaKey || e.ctrlKey || e.altKey || !matchMedia("(min-width: 1024px)").matches) return;
      e.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [searchable]);

  const q = fold(query.trim());
  const shown = q ? rows.filter((g) => fold(g.name).includes(q) || fold(copy.kind[g.kind]).includes(q)) : rows;

  return (
    <>
      {searchable ? (
        <div className="relative">
          <label htmlFor="group-search" className="sr-only">
            {t.label}
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={input}
            id="group-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={t.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            className="neu-inset h-11 w-full rounded-full pr-11 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              aria-label={t.clear}
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
              className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center text-muted-foreground"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
          <p role="status" aria-live="polite" className="sr-only">
            {t.count(shown.length)}
          </p>
        </div>
      ) : null}
      {tiles}
      {shown.length === 0 ? (
        <p className="neu-inset rounded-2xl px-6 py-6 text-center text-muted-foreground">{t.none(query.trim())}</p>
      ) : (
        /* Each group is its own pressable card: raised at rest, sinks when pressed (DESIGN §4 neu-pressable). */
        <ul aria-label={copy.title} className="flex flex-col gap-3 @3xl:grid @3xl:grid-cols-2">
          {shown.map((g) => (
            <li key={g.id}>
              <Link href={`/app/groups/${g.id}`} className="neu-pressable flex min-h-[72px] items-center gap-3 rounded-[20px] px-4 py-3">
                <Avatar name={g.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{g.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">{copy.kind[g.kind]}</span>
                </span>
                <span className="shrink-0 text-right">
                  <BalanceAmount cents={g.balance} label={copy.balance[g.balance > 0 ? "owed" : g.balance < 0 ? "owe" : "even"]} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
