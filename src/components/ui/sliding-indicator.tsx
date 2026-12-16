/**
 * Selection surface inside the selected item (an item with `neu-item`, so it is `relative isolate` and the indicator sits behind its content).
 * It fades in on the item that becomes selected: CSS only, so small widgets don't ship the motion library. `id` is unused (nothing to share
 * between items any more); it stays so call sites keep reading the same.
 */
export function SlidingIndicator({ className = "rounded-xl" }: { id?: string; className?: string }) {
  return <span aria-hidden className={`neu-indicator fade-in absolute inset-0 -z-10 ${className}`} />;
}
