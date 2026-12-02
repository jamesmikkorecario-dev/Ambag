import type { ComponentProps } from "react";

/** Round 44px icon-only button; `label` is its accessible name. Children = the (aria-hidden) icon. */
export function IconButton({
  label,
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`neu-pressable grid size-11 shrink-0 place-items-center rounded-full ${className}`}
      {...props}
    />
  );
}
