"use client";

import { HandCoins, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTabMemory } from "@/components/app/tab-memory";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { appNav } from "@/lib/app-content";

const items = [
  { href: "/app/groups", label: appNav.groups, Icon: UsersRound },
  { href: "/app/utang", label: appNav.utang, Icon: HandCoins },
  { href: "/app/profile", label: appNav.profile, Icon: UserRound },
];

const roots = items.map((i) => i.href);

/** The nav links: tab row on phones, column from md. The layout wraps them in the bottom bar / rail. */
export function AppNav() {
  const pathname = usePathname();
  useTabMemory(roots);
  return (
    <nav data-app-chrome aria-label={appNav.label}>
      <ul className="flex gap-1 md:flex-col">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                data-app-tab={href}
                aria-current={active ? "page" : undefined}
                className={`neu-item flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold whitespace-nowrap md:min-h-16 lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-[15px] ${active ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                {active && <SlidingIndicator id="app-nav" className="rounded-2xl bg-accent-soft! shadow-none!" />}
                <Icon aria-hidden className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
