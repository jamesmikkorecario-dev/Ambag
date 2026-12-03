import Link from "next/link";
import type { ReactNode } from "react";

/** Flat list with straight hairline dividers (DESIGN.md §12): the app's default for rows. */
export function List({ label, children, className = "" }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={`divide-y divide-border ${className}`}>
      {children}
    </ul>
  );
}

const row = "flex min-h-14 items-center gap-3 py-2";

/** One row: optional leading (avatar/icon), main text, trailing (amount/meta). With `href` the whole row is a link. */
export function ListRow({
  href,
  leading,
  title,
  subtitle,
  trailing,
}: {
  href?: string;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
}) {
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        {subtitle ? <span className="block truncate text-sm text-muted-foreground">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="shrink-0 text-right">{trailing}</span> : null}
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={`${row} rounded-lg hover:text-accent`}>
          {body}
        </Link>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}
