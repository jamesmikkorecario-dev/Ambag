const sizes = { sm: "size-9 rounded-lg text-sm", md: "size-11 rounded-xl" } as const;

/** Decorative initials tile (first letter of the first two words). */
export function Avatar({ name, size = "md", className = "" }: { name: string; size?: keyof typeof sizes; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span aria-hidden className={`neu-inset grid shrink-0 place-items-center font-bold ${sizes[size]} ${className}`}>
      {initials}
    </span>
  );
}
