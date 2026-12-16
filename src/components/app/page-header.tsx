import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Every signed-in page header: optional back link, h1, secondary line, optional single action on the right. */
export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <div>
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-extrabold tracking-tight">{title}</h1>
          {subtitle ? <p className="break-words text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

/** Back link with its chevron pinned to the text baseline: flex centring uses line-box metrics, which round differently per
 *  platform and zoom. The chevron path spans y 4–12 of the 16px icon, so its bottom edge on the baseline puts its centre 8px
 *  up; 0.214em (3px at 14px) lowers it to the capitals' centre (cap height 10px). */
export const backLinkInner = (label: ReactNode) => (
  <span className="inline-flex items-baseline gap-1">
    <ChevronLeft aria-hidden className="size-4 shrink-0 translate-y-[0.214em]" />
    {label}
  </span>
);

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
      {backLinkInner(children)}
    </Link>
  );
}
