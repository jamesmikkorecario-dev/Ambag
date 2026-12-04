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
export const metadata: Metadata = { robots: { index: false, follow: false } };
// Lets the tab bar pad for the home-indicator inset.
export const viewport: Viewport = { viewportFit: "cover" };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header data-app-chrome className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6">
        <Link href="/app/groups" aria-label="Ambag" className="inline-flex min-h-14 items-center">
          <Logo size={28} />
        </Link>
        <ThemeToggle />
      </header>
      {supabaseEnv() ? (
        <div className="flex flex-1 flex-col lg:flex-row">
          <AppNav />
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-2 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 lg:pb-10">
            <div data-app-chrome>
              <OfflineStatus />
              <OfflineQueuedRows />
            </div>
            {children}
          </main>
        </div>
      ) : (
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
          <EmptyState {...notConfigured} />
        </main>
      )}
    </div>
  );
}
