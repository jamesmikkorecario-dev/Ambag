import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Mascot } from "@/components/brand/mascot";
import { buttonClass } from "@/components/ui/button";
import { notFound as copy } from "@/lib/app-content";

export const metadata: Metadata = { title: "Not found · Ambag" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <Logo size={28} />
      <Mascot pose="sleepy" size={120} className="mt-6" />
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{copy.title}</h1>
      <p className="mb-4 text-muted-foreground">{copy.body}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={buttonClass("soft")}>
          {copy.home}
        </Link>
        <Link href="/app" className={buttonClass("primary")}>
          {copy.app}
        </Link>
      </div>
    </main>
  );
}
