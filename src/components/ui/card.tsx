import type { ElementType, ReactNode } from "react";

/** Raised content card (DESIGN.md: raised = cards). Pass `as` for semantic elements (article, figure…). */
export function Card({ as: Tag = "div", className = "", children, ...props }: { as?: ElementType; className?: string; children: ReactNode; "aria-labelledby"?: string }) {
  return (
    <Tag className={`neu-raised rounded-[28px] p-6 sm:p-8 ${className}`} {...props}>
      {children}
    </Tag>
  );
}
