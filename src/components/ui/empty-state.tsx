import type { ReactNode, Ref } from "react";

/** Inset box with optional art, a focusable title (for programmatic focus) and body. */
export function EmptyState({
  title,
  body,
  art,
  headingRef,
  className = "",
}: {
  title: string;
  body?: string;
  art?: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}) {
  return (
    <div className={`neu-inset flex flex-col items-center gap-2 rounded-2xl px-6 py-10 text-center ${className}`}>
      {art}
      <h3 ref={headingRef} tabIndex={-1} className="text-[1.25rem] font-bold tracking-[-0.02em]">
        {title}
      </h3>
      {body ? <p className="max-w-[40ch] text-muted-foreground">{body}</p> : null}
    </div>
  );
}
