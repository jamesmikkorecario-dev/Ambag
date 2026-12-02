import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Mascot, type MascotPose } from "@/components/brand/mascot";
import { cta, earlyAccess, mascot, nav, site, utang } from "@/lib/content";

export const metadata: Metadata = { title: "Ambag brand sheet", robots: { index: false } };

const poses: MascotPose[] = ["idle", "wave", "coin", "sleepy", "cheer"];
const panel = "neu-raised rounded-3xl p-5 sm:p-8";
const label = "text-sm font-semibold text-muted-foreground";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function BrandPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-4xl font-extrabold tracking-[-0.03em]">Ambag brand sheet</h1>

      <Section title="Logo">
        <div className={`${panel} space-y-8`}>
          <Logo size={72} />
          <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
            {[128, 64, 32, 16].map((s) => (
              <figure key={s} className="space-y-2">
                <LogoMark size={s} title={`Ambag mark ${s}px`} />
                <figcaption className={label}>{s}px</figcaption>
              </figure>
            ))}
            <figure className="space-y-2">
              <LogoMark variant="plain" size={64} title="Ambag mark, plain" />
              <figcaption className={label}>plain, ink</figcaption>
            </figure>
            <figure className="space-y-2">
              <LogoMark variant="plain" size={16} title="Ambag mark, plain 16px" />
              <figcaption className={label}>plain 16px</figcaption>
            </figure>
          </div>
        </div>
        <div className="rounded-3xl bg-[#2a221c] p-5 text-[#f3e9df] sm:p-8">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
            <Logo size={56} />
            <Logo size={32} />
            <LogoMark size={128} title="Ambag mark on dark, 128px" />
            <LogoMark variant="plain" size={40} title="Ambag mark, plain on dark" />
            <LogoMark variant="plain" size={16} title="Ambag mark, plain 16px on dark" />
          </div>
        </div>
      </Section>

      <Section title={`Mascot: ${mascot.name}`}>
        <div className={`${panel} grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5`}>
          {poses.map((pose) => (
            <figure key={pose} className="flex flex-col items-center gap-2">
              <Mascot pose={pose} title={`${mascot.name}, ${pose}`} className="h-auto w-full max-w-40" />
              <figcaption className={label}>{pose}</figcaption>
            </figure>
          ))}
        </div>
        <div className={`${panel} flex justify-center`}>
          <Mascot pose="wave" size={280} title={`${mascot.name} waving`} className="h-auto w-full max-w-70" />
        </div>
      </Section>

      <Section title="In context">
        <div className="neu-raised-sm flex h-14 items-center justify-between gap-2 rounded-full px-1.5 md:pl-2.5">
          <Logo size={40} className="pr-2" />
          <nav aria-label="Mock header nav" className="hidden gap-5 text-sm font-semibold md:flex">
            {nav.map((n) => (
              <span key={n.href}>{n.label}</span>
            ))}
          </nav>
          <span className="btn-accent flex min-h-11 items-center rounded-full px-4 text-sm font-semibold max-[379px]:px-3 max-[379px]:text-[13px]">
            {cta.label}
          </span>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className={`${panel} flex flex-col items-center gap-3 text-center`}>
            <Mascot pose="sleepy" size={128} title={`${mascot.name} sleeping`} />
            <h3 className="text-xl font-extrabold">{utang.empty.youOwe.title}</h3>
            <p className="text-muted-foreground">{utang.empty.youOwe.body}</p>
          </div>
          <div className={`${panel} flex flex-col items-center gap-3 text-center`}>
            <Mascot pose="cheer" size={128} title={`${mascot.name} cheering`} />
            <h3 className="text-xl font-extrabold">{earlyAccess.success.title}</h3>
            <p className="text-muted-foreground">{earlyAccess.success.body("Maria")}</p>
          </div>
        </div>
        <p className={label}>{site.name} brand sheet. Temporary page for approval.</p>
      </Section>
    </main>
  );
}
