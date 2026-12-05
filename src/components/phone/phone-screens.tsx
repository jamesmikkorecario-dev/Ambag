"use client";

import { Camera, Check, ChevronDown, ChevronLeft, HandCoins, Plus, UserRound, UsersRound, Users } from "lucide-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { BalanceAmount } from "@/components/app/group-balance";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { List, ListRow } from "@/components/ui/list";
import { formatPesoCents, screens } from "@/lib/content";
import { easeOut } from "@/lib/motion";

// App-like push: the new screen slides in from the right, the old one drifts left and blurs out.
const push: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.22, ease: easeOut, staggerChildren: 0.03 } },
  exit: { opacity: 0, x: -16, filter: "blur(4px)", transition: { duration: 0.16, ease: easeOut } },
};
const rowIn: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: easeOut } },
};

// The screens redraw the real app (/app) at the phone's own 393px width, so sizes are the app's: same tokens, same primitives.
const money = (n: number) => formatPesoCents(n);
const cents = (n: number) => Math.round(n * 100);
const initials = (name: string) => name.split(" (")[0];
const small = "text-sm text-muted-foreground";

function Row({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div variants={rowIn} className={className}>
      {children}
    </motion.div>
  );
}

const Back = ({ children }: { children: ReactNode }) => (
  <p className="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-semibold text-muted-foreground">
    <ChevronLeft aria-hidden className="size-4 translate-y-px" />
    {children}
  </p>
);

/** PageHeader: optional back link, title, secondary line, one action on the right. */
function Header({ back, title, sub, action }: { back?: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div>
      {back ? <Back>{back}</Back> : null}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-2xl font-extrabold tracking-tight">{title}</p>
          {sub ? <p className="truncate text-sm text-muted-foreground">{sub}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

const Tint = ({ tone, children }: { tone: "success" | "accent"; children: ReactNode }) => (
  <div className={`rounded-[28px] p-5 ${tone === "success" ? "bg-success-soft" : "bg-accent-soft"}`}>{children}</div>
);

const SectionTitle = ({ children }: { children: ReactNode }) => <p className="text-lg font-bold">{children}</p>;

/** Field look: label above an inset well (the real Field/Select, without the input). */
function Well({ label, children, chevron }: { label: string; children: ReactNode; chevron?: boolean }) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="neu-inset relative mt-1.5 flex min-h-11 items-center rounded-2xl px-4 text-base">
        {children}
        {chevron ? <ChevronDown aria-hidden className="absolute top-1/2 right-4 -mt-2 size-4 text-muted-foreground" /> : null}
      </div>
    </div>
  );
}

function Segmented({ legend, options, active }: { legend: string; options: readonly string[]; active: number }) {
  return (
    <div>
      <p className="text-sm font-semibold">{legend}</p>
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-2">
        {options.map((o, i) => (
          <span
            key={o}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-semibold whitespace-nowrap ${
              i === active ? "neu-indicator text-foreground" : "text-muted-foreground"
            }`}
          >
            {i === active && <Check aria-hidden className="size-3.5 shrink-0 text-accent" />}
            {o}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The form's sticky bar: Cancel soft on the left, primary on the right. */
function FormBar({ cancel, action }: { cancel: string; action: string }) {
  return (
    <Row className="-mx-4 mt-auto flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-2">
      <span className={buttonClass("soft", "md")}>{cancel}</span>
      <span className={buttonClass("primary", "md")}>{action}</span>
    </Row>
  );
}

const FormHeader = ({ title, sub, scan, disabled }: { title: string; sub: string; scan: string; disabled?: boolean }) => (
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0">
      <p className="text-2xl font-extrabold tracking-tight">{title}</p>
      <p className="text-muted-foreground">{sub}</p>
    </div>
    <span className={buttonClass("soft", "sm", `shrink-0 ${disabled ? "opacity-55" : ""}`)}>
      <Camera aria-hidden />
      {scan}
    </span>
  </div>
);

function Overview() {
  const s = screens.overview;
  return (
    <>
      <Row>
        <Header
          back={s.back}
          title={s.title}
          sub={s.subtitle}
          action={
            <span className={buttonClass("soft", "sm")}>
              <Users aria-hidden />
              {s.members}
            </span>
          }
        />
      </Row>
      <Row className="space-y-4">
        <Tint tone="success">
          <p className="text-3xl font-extrabold tracking-tight text-success">{s.headline}</p>
          <p className="mt-1 text-sm text-muted-foreground">{s.totalLine}</p>
        </Tint>
        <div className="flex gap-3">
          <span className={buttonClass("primary", "md", "flex-1")}>
            <Plus aria-hidden />
            {s.add}
          </span>
          <span className={buttonClass("soft", "md", "flex-1")}>{s.settle}</span>
        </div>
      </Row>
      <Row className="space-y-2">
        <SectionTitle>{s.expensesTitle}</SectionTitle>
        <List>
          {s.expenses.map((e) => (
            <ListRow key={e.title} leading={<Avatar name={e.payer} size="sm" />} title={e.title} subtitle={e.sub} trailing={<span className="block font-semibold">{money(e.amount)}</span>} />
          ))}
        </List>
      </Row>
      <Row className="space-y-2">
        <SectionTitle>{s.peopleTitle}</SectionTitle>
        <List>
          {s.people.map((p) => (
            <ListRow key={p.name} leading={<Avatar name={initials(p.name)} size="sm" />} title={p.name} trailing={<BalanceAmount cents={cents(p.balance)} />} />
          ))}
        </List>
      </Row>
    </>
  );
}

function Add() {
  const s = screens.add;
  return (
    <>
      <Row>
        <FormHeader title={s.title} sub={s.sub} scan={s.scan} />
      </Row>
      <Row className="space-y-3">
        <Well label={s.titleLabel}>{s.expense}</Well>
        <Well label={s.amountLabel}>{s.amount}</Well>
        <Well label={s.paidByLabel} chevron>
          {s.paidBy}
        </Well>
      </Row>
      <Row>
        <Segmented legend={s.splitLegend} options={s.splitModes} active={s.activeSplit} />
      </Row>
      <Row>
        <p className="text-sm font-semibold">{s.equalLegend}</p>
        <List>
          {s.shares.map((r) => (
            <li key={r.name} className="flex min-h-11 items-center gap-3 py-1.5">
              <span className="grid size-5 shrink-0 place-items-center rounded bg-accent text-accent-solid-foreground">
                <Check aria-hidden className="size-3.5" strokeWidth={3} />
              </span>
              <Avatar name={initials(r.name)} size="sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
              <span>{money(r.amount)}</span>
            </li>
          ))}
        </List>
      </Row>
      <FormBar cancel={s.cancel} action={s.action} />
    </>
  );
}

function Scan() {
  const s = screens.scan;
  return (
    <>
      <Row>
        <FormHeader title={s.title} sub={s.sub} scan={s.scan} disabled />
      </Row>
      <Row className="neu-inset flex flex-col gap-4 rounded-2xl p-4">
        <p className="text-lg font-bold tracking-[-0.02em]">{s.panelTitle}</p>
        <p className={small}>{s.hint}</p>
        <List>
          {s.lines.map((l) => (
            <ListRow key={l.item} title={l.qty > 1 ? `${l.item} ×${l.qty}` : l.item} trailing={money(l.amount)} />
          ))}
        </List>
        <div className="flex items-center justify-between gap-3">
          <span className={buttonClass("soft", "sm")}>{s.another}</span>
          <span className={buttonClass("primary", "sm")}>{s.action}</span>
        </div>
      </Row>
    </>
  );
}

// A stand-in for the receiver's uploaded QR: a 21×21 grid with the three finder squares and hashed modules.
const QR = (() => {
  const n = 21;
  const finder = (x: number, y: number) => {
    const d = Math.max(Math.abs(x - 3), Math.abs(y - 3));
    return d === 3 || d <= 1;
  };
  let d = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const corner = (x < 7 || x > 13) && (y < 7 || y > 13) && !(x > 13 && y > 13);
      const on = corner ? finder(x % 14 < 7 ? x : x - 14, y % 14 < 7 ? y : y - 14) : (x * 7 + y * 13 + x * y * 3) % 5 < 2;
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }
  return d;
})();

function Settle() {
  const s = screens.settle;
  return (
    <>
      <Row>
        <Back>{s.back}</Back>
        <p className="mt-1 text-2xl font-extrabold tracking-tight">{s.title}</p>
        <p className="text-sm text-muted-foreground">{s.group}</p>
      </Row>
      <Row>
        <Tint tone="success">
          <p className="text-3xl font-extrabold tracking-tight text-success">{s.headline}</p>
        </Tint>
      </Row>
      <Row>
        <SectionTitle>{s.yourTitle}</SectionTitle>
        <div className="py-2">
          <div className="flex min-h-14 items-center gap-3">
            <Avatar name="Andeng" />
            <span className="min-w-0 flex-1 truncate font-semibold">{s.pay}</span>
            <span className="shrink-0 font-semibold">{money(s.amount)}</span>
            <ChevronDown aria-hidden className="size-4 shrink-0 rotate-180 text-muted-foreground" />
          </div>
          <div className="flex flex-col gap-3 pt-2 pb-1">
            <svg viewBox="-1 -1 23 23" aria-hidden className="size-28 self-center rounded-2xl border border-border bg-white p-1.5 text-[#2a1f17]">
              <path d={QR} fill="currentColor" />
            </svg>
            <CopyRow label={s.numberLabel} value={s.number} copy={s.copy} />
            <CopyRow label={s.sendLabel} value={money(s.amount)} copy={s.copy} />
            <p className={small}>{s.instruction}</p>
          </div>
        </div>
      </Row>
      <Row className="mt-auto flex flex-col gap-2">
        <p className={small}>{s.paidNote}</p>
        <span className={buttonClass("primary", "md", "self-end")}>{s.action}</span>
      </Row>
    </>
  );
}

const CopyRow = ({ label, value, copy }: { label: string; value: string; copy: string }) => (
  <div className="flex min-h-11 items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="truncate font-semibold">{value}</p>
    </div>
    <span className={buttonClass("soft", "sm")}>{copy}</span>
  </div>
);

function Utang() {
  const s = screens.utang;
  const tiles = [
    { label: s.owedLabel, text: `+${money(s.owed)}`, tint: "bg-success-soft", tone: "text-success" },
    { label: s.oweLabel, text: `−${money(s.owe)}`, tint: "bg-accent-soft", tone: "text-accent" },
  ];
  return (
    <>
      <Row>
        <Header title={s.title} sub={s.lede} />
      </Row>
      <Row className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className={`rounded-[20px] p-4 ${t.tint}`}>
            <p className="text-sm text-muted-foreground">{t.label}</p>
            <p className={`mt-1 text-xl font-extrabold tracking-tight ${t.tone}`}>{t.text}</p>
          </div>
        ))}
      </Row>
      <Row>
        <div className="grid grid-cols-2 gap-2">
          {s.tabs.map((t, i) => (
            <span
              key={t}
              className={`flex min-h-11 items-center justify-center rounded-xl px-2 text-[13px] ${i === 0 ? "neu-indicator font-semibold text-accent" : "text-muted-foreground"}`}
            >
              {t}
            </span>
          ))}
        </div>
        <List className="mt-3">
          {s.rows.map((r, i) => (
            <li key={r.name}>
              <div className="flex min-h-14 items-center gap-3 py-2">
                <Avatar name={r.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">{r.group}</span>
                </span>
                <span className="shrink-0 text-right">
                  <BalanceAmount cents={cents(r.amount)} label={s.owesYou} />
                </span>
              </div>
              <div className="flex flex-col gap-3 pb-3 pl-12">
                <div className="flex gap-2">
                  <span className={buttonClass("primary", "sm")}>{s.remind}</span>
                  <span className={buttonClass("soft", "sm")}>{s.schedule}</span>
                </div>
                {i === 0 ? <p className={small}>{s.copied}</p> : null}
              </div>
            </li>
          ))}
        </List>
      </Row>
    </>
  );
}

const VIEWS = [Overview, Add, Scan, Settle, Utang];
const NAV_ICONS = [UsersRound, HandCoins, UserRound];
const NAV_ACTIVE = [0, 0, 0, 0, 1];

/** The app's floating tab bar (app-nav.tsx), `bg-panel` with the active tab on an accent-soft pill. */
function Nav({ active }: { active: number }) {
  return (
    <div className="absolute inset-x-3 bottom-[22px] z-10 rounded-[24px] border border-border bg-panel p-1.5 shadow-[0_6px_20px_var(--shade)]">
      <ul className="flex gap-1">
        {screens.nav.map((label, i) => {
          const Icon = NAV_ICONS[i];
          return (
            <li
              key={label}
              className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold ${i === active ? "bg-accent-soft text-accent" : "text-muted-foreground"}`}
            >
              <Icon aria-hidden className="size-5" />
              {label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Status bar, one live screen (plus the exiting one), tab bar, home indicator. Plain DOM so text stays crisp at any tilt. */
export function PhoneScreens({ stop }: { stop: number }) {
  // One variant set for everyone: MotionConfig reducedMotion="user" drops the x travel (SSR-safe, unlike branching here).
  const View = VIEWS[stop];
  return (
    <div className="absolute inset-0 bg-background text-foreground">
      <div className="absolute inset-x-0 top-0 z-10 flex h-[54px] items-center justify-between px-9 pt-1 text-[15px] font-bold">
        <span>9:41</span>
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 18 12" className="h-3 w-[18px] fill-current">
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg viewBox="0 0 27 13" className="h-3 w-[27px]">
            <rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4" />
            <rect x="2" y="2" width="19" height="9" rx="2.2" fill="currentColor" />
            <rect x="24" y="4" width="2" height="5" rx="1" fill="currentColor" opacity=".4" />
          </svg>
        </span>
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={stop}
          variants={push}
          initial="hidden"
          animate="show"
          exit="exit"
          className="absolute inset-0 flex flex-col gap-4 px-4 pt-[54px] pb-[80px]"
        >
          <View />
        </motion.div>
      </AnimatePresence>
      <Nav active={NAV_ACTIVE[stop]} />
      <div className="absolute bottom-2 left-1/2 z-10 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-foreground" />
    </div>
  );
}
