import { ThemeToggle } from "@/components/theme-provider";
import { cta, site } from "@/lib/content";

// Stub from P0 contract; replaced by its owning worker.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 mx-auto flex h-(--header-h) max-w-6xl items-center justify-between px-6">
      <span className="font-bold">{site.name}</span>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <a href={cta.href}>{cta.label}</a>
      </div>
    </header>
  );
}
