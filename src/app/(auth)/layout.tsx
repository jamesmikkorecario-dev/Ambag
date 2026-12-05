import { BellRing, QrCode, Users } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/mascot";
import { AuthHeader } from "@/components/sections/site-header";
import { signIn } from "@/lib/app-content";
import { hero } from "@/lib/content";

// Sign-in is for people already using Ambag: keep it out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

const reasonIcons = [Users, QrCode, BellRing];

/** Desktop: brand panel left, form right, all inside the viewport. Phones: form first, panel below. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <AuthHeader />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-3 pb-6 sm:px-6 lg:min-h-0 lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-8 lg:py-6">
        <div className="mx-auto flex w-full max-w-md flex-col justify-center py-4 lg:py-0">{children}</div>
        <aside className="flex flex-col justify-center gap-5 rounded-[28px] border border-border bg-panel p-6 sm:p-8 lg:order-first lg:max-h-full lg:gap-6 lg:rounded-[32px] lg:p-10">
          <Mascot pose="wave" size={96} className="max-lg:hidden" />
          <p className="max-w-[16ch] text-3xl font-extrabold tracking-[-0.035em] text-balance lg:text-4xl">
            {hero.titleParts[0]}
            <span className="text-accent">{hero.titleParts[1]}</span>
            {hero.titleParts[2]}
          </p>
          <ul className="flex flex-col gap-3">
            {signIn.reasons.map((reason, i) => {
              const Icon = reasonIcons[i];
              return (
                <li key={reason} className="flex items-start gap-3 text-muted-foreground">
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
                  {reason}
                </li>
              );
            })}
          </ul>
        </aside>
      </main>
    </div>
  );
}
