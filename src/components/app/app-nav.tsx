"use client";

import { HandCoins, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { appNav } from "@/lib/app-content";

const items = [
  { href: "/app/groups", label: appNav.groups, Icon: UsersRound },
  { href: "/app/utang", label: appNav.utang, Icon: HandCoins },
  { href: "/app/profile", label: appNav.profile, Icon: UserRound },
];

/** One nav, two layouts: bottom tab bar on phones, left rail on lg. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav
      data-app-chrome
      aria-label={appNav.label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:static lg:w-56 lg:shrink-0 lg:border-t-0 lg:p-4 lg:pb-4"
    >
      <ul className="flex lg:flex-col lg:gap-1">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`neu-item flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold whitespace-nowrap lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-[15px] ${active ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
              >
                {active && <SlidingIndicator id="app-nav" />}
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
