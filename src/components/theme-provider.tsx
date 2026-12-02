"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextThemesProvider>
  );
}

const icon = "col-start-1 row-start-1 size-4 transition-[opacity,scale,filter] duration-200 ease-out";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label="Toggle dark theme"
      aria-pressed={mounted ? dark : false}
      className="neu-pressable grid size-11 shrink-0 place-items-center rounded-full"
    >
      {/* Both icons render on the server; CSS keyed on `.dark` cross-fades them (opacity + scale + blur, 200 ms), so there is no hydration mismatch. */}
      <Sun aria-hidden className={`${icon} dark:opacity-0 motion-safe:dark:scale-25 motion-safe:dark:blur-[4px]`} />
      <Moon aria-hidden className={`${icon} opacity-0 motion-safe:scale-25 motion-safe:blur-[4px] dark:opacity-100 motion-safe:dark:scale-100 motion-safe:dark:blur-[0px]`} />
    </button>
  );
}
