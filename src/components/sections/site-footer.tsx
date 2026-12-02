import { footer } from "@/lib/content";

// Stub from P0 contract; replaced by its owning worker.
export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-6 py-10 text-sm text-muted-foreground">
      <p>{footer.note}</p>
    </footer>
  );
}
