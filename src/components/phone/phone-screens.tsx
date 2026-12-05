"use client";

import { AnimatePresence, motion, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { formatPeso, formatPesoCents, screens } from "@/lib/content";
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

const TONE = { success: "text-success", accent: "text-accent", muted: "text-muted-foreground", neutral: "text-foreground" } as const;
const AVATAR = ["bg-accent/15 text-accent", "bg-success/15 text-success", "bg-foreground/10 text-foreground"] as const;
const GRADIENT = "bg-[linear-gradient(160deg,var(--accent-solid-from),var(--accent-solid-to))]";

const signed = (n: number) => (n < 0 ? `−${formatPeso(-n)}` : `+${formatPeso(n)}`);

function Row({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div variants={rowIn} className={className}>
      {children}
    </motion.div>
  );
}

const Svg = ({ className, children }: { className: string; children: ReactNode }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {children}
  </svg>
);
const Chevron = () => (
  <Svg className="size-3.5">
    <path d="M10 3 5 8l5 5" />
  </Svg>
);
const Check = () => (
  <Svg className="size-3.5 text-accent">
    <path d="m3 8.5 3.2 3L13 4.5" />
  </Svg>
);
const Arrow = () => (
  <Svg className="size-4 shrink-0 text-muted-foreground">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </Svg>
);

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const tone = AVATAR[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR.length];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${tone}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}

function Header({ back, title, meta }: { back: string; title: string; meta?: string }) {
  return (
    <div className="mb-5">
      <p className="flex items-center gap-1 text-[15px] font-semibold text-accent">
        <Chevron />
        {back}
      </p>
      <div className="mt-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-[28px] leading-none font-extrabold tracking-[-0.03em]">{title}</h3>
        {meta && <span className="text-[14px] text-muted-foreground">{meta}</span>}
      </div>
    </div>
  );
}

function Action({ children }: { children: ReactNode }) {
  return (
    <Row className="mt-auto flex h-14 shrink-0 items-center justify-center rounded-full bg-foreground text-[16px] font-bold text-screen">
      {children}
    </Row>
  );
}

function Segmented({ options, active }: { options: readonly string[]; active: number }) {
  return (
    <Row className="flex rounded-2xl bg-background p-1">
      {options.map((o, i) => (
        <span
          key={o}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-[14px] ${
            i === active ? "bg-screen font-bold text-foreground shadow-[0_1px_4px_var(--shade)]" : "font-medium text-muted-foreground"
          }`}
        >
          {i === active && <Check />}
          {o}
        </span>
      ))}
    </Row>
  );
}

const card = "flex items-center gap-3.5 rounded-2xl bg-background px-4";

function Overview() {
  const s = screens.overview;
  return (
    <>
      <Header back={s.back} title={s.title} meta={s.meta} />
      <Row className={`relative overflow-hidden rounded-3xl p-6 text-accent-solid-foreground ${GRADIENT}`}>
        <span className="absolute -top-10 -right-8 size-36 rounded-full bg-white/10" />
        <span className="absolute -right-2 -bottom-12 size-32 rounded-full bg-white/10" />
        <p className="relative text-[14px] font-medium opacity-85">{s.totalLabel}</p>
        <p className="relative mt-1.5 text-[44px] leading-tight font-extrabold tracking-[-0.03em]">{formatPesoCents(s.total)}</p>
        <p className="relative mt-3.5 inline-block rounded-full bg-white/20 px-3.5 py-1.5 text-[13px] font-semibold">{s.meta}</p>
      </Row>
      <div className="mt-4 flex flex-col gap-2.5">
        {s.rows.map((r) => (
          <Row key={r.name} className={`${card} min-h-16`}>
            <Avatar name={r.name} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold">{r.name}</p>
              <p className="truncate text-[13px] text-muted-foreground">{r.note}</p>
            </div>
            <p className={`flex items-center gap-1 text-[16px] font-bold ${TONE[r.tone]}`}>
              {r.tone === "muted" && <Check />}
              {r.amount === 0 ? formatPeso(0) : r.tone === "neutral" ? formatPeso(r.amount) : signed(r.amount)}
            </p>
          </Row>
        ))}
      </div>
      <Action>{s.action}</Action>
    </>
  );
}

function Add() {
  const s = screens.add;
  return (
    <>
      <Header back={s.back} title={s.title} />
      <Row className="rounded-3xl bg-background p-6">
        <p className="text-[13px] text-muted-foreground">Expense</p>
        <p className="mt-1 text-[24px] font-bold tracking-[-0.02em]">{s.expense}</p>
        <p className="mt-3 text-[46px] leading-none font-extrabold tracking-[-0.035em]">{formatPeso(s.amount)}</p>
        <p className="mt-4 inline-block rounded-full bg-screen px-3.5 py-1.5 text-[13px] font-semibold text-muted-foreground">
          Paid by <span className="text-foreground">{s.paidBy}</span>
        </p>
      </Row>
      <div className="mt-4">
        <Segmented options={s.splitModes} active={s.activeSplit} />
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {s.shares.map((r) => (
          <Row key={r.name} className={`${card} min-h-14 py-2`}>
            <Avatar name={r.name} size={38} />
            <p className="flex-1 text-[16px] font-semibold">{r.name}</p>
            <p className="text-[16px] font-bold">{formatPeso(r.amount)}</p>
          </Row>
        ))}
      </div>
      <Action>{s.action}</Action>
    </>
  );
}

function Scan() {
  const s = screens.scan;
  return (
    <>
      <Header back={s.back} title={s.title} />
      <Row className="inline-flex items-center gap-2 self-start rounded-full bg-success/15 px-3.5 py-2 text-[13px] font-semibold text-success">
        <span className="size-2 rounded-full bg-success" />
        {s.status}
      </Row>
      {/* Receipt grows to fill the screen; lines spread evenly. */}
      <Row className="relative mt-4 mb-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-background px-6 pt-6 pb-5">
        <div className="flex flex-1 flex-col justify-evenly">
          {s.lines.map((l) => (
            <div key={l.item} className="flex items-baseline justify-between gap-3 text-[15px]">
              <p className="min-w-0 truncate">
                {l.item} {l.qty > 1 && <span className="text-muted-foreground">×{l.qty}</span>}
              </p>
              <p className="font-semibold">{formatPesoCents(l.amount)}</p>
            </div>
          ))}
        </div>
        <div className="my-4 border-t border-dashed border-muted-foreground/40" />
        <div className="flex items-baseline justify-between">
          <p className="text-[17px] font-bold">Total</p>
          <p className="text-[30px] font-extrabold tracking-[-0.03em]">{formatPesoCents(s.total)}</p>
        </div>
        {/* Scanner sweep, parked mid-receipt (no loop). */}
        <div className="pointer-events-none absolute inset-x-0 top-[56%]">
          <div className="h-16 -translate-y-full bg-linear-to-t from-accent/25 to-transparent" />
          <div className="h-[2px] bg-accent shadow-[0_0_10px_var(--accent)]" />
        </div>
      </Row>
      <Action>{s.action}</Action>
    </>
  );
}

function Settle() {
  const s = screens.settle;
  return (
    <>
      <Header back={s.back} title={s.title} />
      <Row className="mb-4 text-[15px] leading-snug text-muted-foreground">{s.note}</Row>
      <div className="flex flex-col gap-3">
        {s.transfers.map((t) => (
          <Row key={t.from + t.to} className={`${card} min-h-[92px] py-4`}>
            <div className="flex items-center gap-1.5">
              <Avatar name={t.from} size={42} />
              <Arrow />
              <Avatar name={t.to} size={42} />
            </div>
            <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">
              {t.from} → {t.to}
            </p>
            <p className={`text-[16px] font-bold ${t.to === "You" ? "text-success" : t.from === "You" ? "text-accent" : ""}`}>
              {t.to === "You" ? signed(t.amount) : t.from === "You" ? signed(-t.amount) : formatPeso(t.amount)}
            </p>
          </Row>
        ))}
      </div>
      <Row className={`${card} mt-5 min-h-16 justify-between py-3`}>
        <div className="min-w-0">
          <p className="text-[13px] text-muted-foreground">{s.payTitle} · {s.numberLabel}</p>
          <p className="text-[16px] font-bold">{s.number}</p>
        </div>
        <span className="rounded-xl bg-screen px-3.5 py-2 text-[13px] font-semibold">{s.copy}</span>
      </Row>
      <Action>{s.action}</Action>
    </>
  );
}

function Utang() {
  const s = screens.utang;
  return (
    <>
      <Header back={s.back} title={s.title} />
      <Segmented options={s.tabs} active={0} />
      <div className="mt-4 flex flex-col gap-3">
        {s.rows.map((r) => (
          <Row key={r.name} className={`${card} min-h-[88px]`}>
            <Avatar name={r.name} size={46} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold">{r.name}</p>
              <p className="truncate text-[13px] text-muted-foreground">{r.group}</p>
            </div>
            <div className="text-right">
              <p className="text-[16px] font-bold text-success">{signed(r.amount)}</p>
              <p className="text-[13px] text-muted-foreground">{r.days} days</p>
            </div>
          </Row>
        ))}
      </div>
      <Row className="mt-5 rounded-3xl rounded-bl-lg bg-accent/10 p-5 text-[16px] leading-snug">{s.reminder}</Row>
      <Action>{s.action}</Action>
    </>
  );
}

const VIEWS = [Overview, Add, Scan, Settle, Utang];

/** Status bar, one live screen (plus the exiting one), home indicator. Plain DOM so text stays crisp at any tilt. */
export function PhoneScreens({ stop }: { stop: number }) {
  // One variant set for everyone: MotionConfig reducedMotion="user" drops the x travel (SSR-safe, unlike branching here).
  const View = VIEWS[stop];
  return (
    <div className="absolute inset-0 bg-screen text-foreground">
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
          className="absolute inset-0 flex flex-col px-5 pt-[60px] pb-[34px]"
        >
          <View />
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-2 left-1/2 z-10 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-foreground" />
    </div>
  );
}
