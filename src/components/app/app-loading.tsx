import { appNav } from "@/lib/app-content";

/** Route `loading.tsx` for groups, utang and profile (not the offline page, which the service worker precaches whole). Instant feedback while a signed-in screen loads: a quiet skeleton in the app's layout (title, main card, rows). */
export function AppLoading() {
  const bar = "rounded-lg bg-foreground/8";
  return (
    <div role="status" aria-label={appNav.loading} className="motion-safe:animate-pulse">
      <div className={`mt-6 h-7 w-40 ${bar}`} />
      <div className="neu-raised mt-6 flex flex-col gap-3 rounded-[28px] p-6">
        <div className={`h-7 w-56 ${bar}`} />
        <div className={`h-4 w-32 ${bar}`} />
      </div>
      <div className="mt-8 divide-y divide-border">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex min-h-14 items-center gap-3 py-2">
            <div className={`h-4 flex-1 ${bar}`} />
            <div className={`h-4 w-20 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
