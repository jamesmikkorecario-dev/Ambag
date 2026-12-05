import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-provider";
import { legal } from "@/lib/content";

// Sign-in is for people already using Ambag: keep it out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6">
        <span className="inline-flex min-h-14 items-center">
          <Logo size={28} />
        </span>
        <div className="flex items-center gap-1">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 text-sm whitespace-nowrap font-semibold hover:text-accent">
            <ArrowLeft aria-hidden className="size-4" />
            {legal.back}
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">{children}</main>
    </div>
  );
}
