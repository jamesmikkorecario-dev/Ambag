import { appNav } from "@/lib/app-content";

/** Route `loading.tsx` for groups, utang and profile (not the offline page, which the service worker precaches whole). Instant feedback while a signed-in screen loads: a quiet skeleton in the app's layout (title, summary tiles, bordered rows). */
export function AppLoading() {
  const bar = "rounded-lg bg-foreground/8";
  return (
    <div role="status" aria-label={appNav.loading} className="space-y-8 motion-safe:animate-pulse">
      <div className="space-y-2">
        <div className={`h-8 w-40 ${bar}`} />
        <div className={`h-4 w-52 ${bar}`} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="h-[84px] rounded-[20px] bg-foreground/5" />
        <div className="h-[84px] rounded-[20px] bg-foreground/5" />
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-panel">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-[72px] items-center gap-3 px-4 py-3">
            <div className={`size-11 rounded-xl ${i % 2 ? "bg-foreground/5" : "bg-foreground/8"}`} />
            <div className={`h-4 flex-1 ${bar}`} />
            <div className={`h-4 w-20 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
