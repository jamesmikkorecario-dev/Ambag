import type { ComponentProps } from "react";

type Variant = "primary" | "soft" | "danger";
type Size = "md" | "sm";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl font-semibold whitespace-nowrap select-none disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0";
const variants: Record<Variant, string> = {
  primary: "btn-accent",
  soft: "neu-pressable text-foreground",
  danger: "btn-danger",
};
// Icon side gets slightly less padding (optical balance); min-h keeps 44px touch targets.
const sizes: Record<Size, string> = {
  md: "min-h-12 px-5 text-[15px] has-[>svg:last-child]:pr-4 has-[>svg:first-child]:pl-4",
  sm: "min-h-11 px-3.5 text-sm rounded-xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

/** Native <button>. Default type="button" so it never submits by accident. */
export function Button({
  variant,
  size,
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

/** Native <a> styled as a button (navigation, in-page anchors). */
export function ButtonLink({
  variant,
  size,
  className = "",
  ...props
}: ComponentProps<"a"> & { variant?: Variant; size?: Size }) {
  return <a className={buttonClass(variant, size, className)} {...props} />;
}
