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
import { supabaseEnv } from "@/lib/supabase/client";

// Dynamic: every page reads the user's cookies. Without it a no-env build would prerender these routes.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, appleWebApp: { capable: true, title: "Ambag", statusBarStyle: "default" } };
// Lets the tab bar pad for the home-indicator inset.
export const viewport: Viewport = { viewportFit: "cover" };

export default function AppLayout({ children }: { children: ReactNode }) {
  const configured = supabaseEnv();
  return (
    <div className={`flex min-h-dvh flex-col ${configured ? "lg:flex-row lg:gap-2 lg:p-3" : ""}`}>
      {/* One theme toggle in the DOM (a second one broke hydration of the offline page). On lg the bar leaves the flow and the
          toggle floats beside the rail's logo: rail inset 12px + padding 16px, logo row 48px tall, rail 240px wide, toggle 44px. */}
      <header data-app-chrome className={`flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6 ${configured ? "lg:fixed lg:top-[30px] lg:left-[192px] lg:z-30 lg:p-0" : ""}`}>
        <Link href="/app/groups" aria-label="Ambag" className={`inline-flex min-h-14 items-center ${configured ? "lg:hidden" : ""}`}>
          <Logo size={28} />
        </Link>
        <ThemeToggle />
      </header>
      {configured ? (
        <>
          {/* Floating bottom tab bar on phones; on lg a separated rail (own `bg-panel` layer) with logo, nav and theme toggle. */}
          <div
            data-app-chrome
            className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 rounded-[24px] border border-border bg-panel p-1.5 shadow-[0_6px_20px_var(--shade)] sm:inset-x-6 lg:sticky lg:inset-x-auto lg:top-3 lg:bottom-auto lg:flex lg:h-[calc(100dvh-1.5rem)] lg:w-60 lg:shrink-0 lg:flex-col lg:rounded-[28px] lg:p-4 lg:shadow-none"
          >
            <Link href="/app/groups" aria-label="Ambag" className="mb-4 hidden min-h-12 items-center px-3 lg:inline-flex">
              <Logo size={32} />
            </Link>
            <AppNav />
          </div>
          <main className="min-w-0 flex-1 px-4 pt-2 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
            <div className="mx-auto w-full max-w-3xl">
              <div data-app-chrome>
                <OfflineStatus />
                <OfflineQueuedRows />
              </div>
              {children}
            </div>
          </main>
        </>
      ) : (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
          <EmptyState {...notConfigured} />
        </main>
      )}
    </div>
  );
}
