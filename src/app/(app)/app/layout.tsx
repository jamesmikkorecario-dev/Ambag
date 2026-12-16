import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppNav } from "@/components/app/app-nav";
import { OfflineQueuedRows } from "@/components/app/offline-queued";
import { OfflineStatus } from "@/components/app/offline-status";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-provider";
import { EmptyState } from "@/components/ui/empty-state";
import { notConfigured } from "@/lib/app-content";
import { shell } from "@/lib/app-content-group";
import { supabaseEnv } from "@/lib/supabase/client";

// Dynamic: every page reads the user's cookies. Without it a no-env build would prerender these routes.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, appleWebApp: { capable: true, title: "Ambag", statusBarStyle: "default" } };
// Lets the tab bar pad for the home-indicator inset.
export const viewport: Viewport = { viewportFit: "cover" };

export default function AppLayout({ children }: { children: ReactNode }) {
  const configured = supabaseEnv();
  return (
    <div className={`flex min-h-dvh flex-col ${configured ? "md:flex-row md:p-3" : ""}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-panel focus:px-4 focus:py-3 focus:font-semibold focus:shadow-[0_6px_20px_var(--shade)]">
        {shell.skipLink}
      </a>
      {/* The rail precedes the header in the DOM so from md its logo comes before the floating theme toggle in Tab order (both are fixed, so layout is unchanged). */}
      {/* Floating bottom tab bar on phones; from md a separated rail (own `bg-panel` layer) with logo, nav and theme toggle: icons over labels at 88px, full width on lg.
          Fixed, not sticky: a sticky rail moved with touchpad overscroll and got nudged at fractional zoom at the end of a page. */}
      {configured ? (
        <div
          data-app-chrome
          className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 rounded-[24px] border border-border bg-panel p-1.5 shadow-[0_6px_20px_var(--shade)] sm:inset-x-6 md:top-3 md:right-auto md:bottom-auto md:left-3 md:flex md:h-[calc(100dvh-1.5rem)] md:w-22 md:flex-col md:rounded-[28px] md:p-2 md:shadow-none lg:w-60 lg:p-4"
        >
          <Link href="/app/groups" aria-label="Ambag" className="mb-4 hidden min-h-12 items-center justify-center md:inline-flex lg:justify-start lg:px-3">
            <Logo size={32} wordmarkClassName="max-lg:hidden" />
          </Link>
          <AppNav />
        </div>
      ) : null}
      {/* One theme toggle in the DOM (a second one broke hydration of the offline page). From md the top bar leaves the flow and the
          toggle floats over the rail: centred at its foot while it is 88px wide (inset 12px, toggle 44px), beside the logo on lg
          (rail inset 12px + padding 16px, logo row 48px tall, rail 240px wide). */}
      <header data-app-chrome className={`flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6 ${configured ? "md:fixed md:bottom-7 md:left-[34px] md:z-30 md:p-0 lg:top-[30px] lg:bottom-auto lg:left-[192px]" : ""}`}>
        <Link href="/app/groups" aria-label="Ambag" className={`inline-flex min-h-14 items-center ${configured ? "md:hidden" : ""}`}>
          <Logo size={28} />
        </Link>
        <ThemeToggle />
      </header>
      {configured ? (
        <>
          {/* Clears the fixed rail: rail width + 8px gap (88+8 on md, 240+8 on lg). */}
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none px-4 pt-2 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 md:ml-24 md:pt-8 md:pb-12 lg:ml-62 lg:px-10">
            {/* One frame for every page, so titles never shift between pages. Form pages cap their own content with xl:max-w-2xl. */}
            <div className="mx-auto w-full max-w-2xl xl:max-w-5xl">
              <div data-app-chrome>
                <OfflineStatus />
                <OfflineQueuedRows />
              </div>
              {children}
            </div>
          </main>
        </>
      ) : (
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl outline-none flex-1 px-4 py-10">
          <EmptyState {...notConfigured} />
        </main>
      )}
    </div>
  );
}
