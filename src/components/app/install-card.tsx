"use client";

import { Share, SquarePlus, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { install as copy } from "@/lib/app-content";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Mode = "none" | "native" | "ios" | "ios-other";

const DISMISS_KEY = "ambag-install-dismissed";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
let deferred: InstallEvent | null = null;
let installed = false;

// The event can fire before React mounts, so the listener lives at module level and the component reads the stored event.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

const isInstalled = () => installed || matchMedia("(display-mode: standalone)").matches || !!(navigator as { standalone?: boolean }).standalone;

function getMode(): Mode {
  if (isInstalled()) return "none";
  if (deferred) return "native";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return "none";
  return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-other" : "ios";
}

const isDismissed = () => localStorage.getItem(DISMISS_KEY) === "1";

export function Steps() {
  const icons = [Share, SquarePlus];
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
      {copy.iosSteps.map((step, i) => {
        const Icon = icons[i];
        return (
          <li key={step} className="flex items-center gap-3">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-bold text-accent">
              {i + 1}
            </span>
            <Icon aria-hidden className="size-5 shrink-0 text-accent" />
            <span>{step}</span>
          </li>
        );
      })}
      </ol>
      <p className="text-muted-foreground">{copy.iosMissing}</p>
    </div>
  );
}

/** Live install state for other UI: installed (standalone) and how this browser can install ("none" = it cannot). */
export function useInstallState() {
  const mode = useSyncExternalStore(subscribe, getMode, () => "none" as Mode);
  const installed = useSyncExternalStore(subscribe, isInstalled, () => false);
  return { mode, installed };
}

/** Shows the browser's install prompt; the "appinstalled" event updates every subscriber. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  await event.prompt();
  if ((await event.userChoice).outcome === "accepted") {
    deferred = null;
    installed = true;
    notify();
  }
}

export function InstallCard({ variant }: { variant: "card" | "banner" }) {
  const banner = variant === "banner";
  const mode = useSyncExternalStore(subscribe, () => (banner && isDismissed() ? "none" : getMode()), () => "none" as Mode);
  const [open, setOpen] = useState(false);
  if (mode === "none") return null;

  const install = promptInstall;
  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    notify();
  };
  const native = mode === "native";
  const title = native ? copy.title : copy.iosTitle;
  const lede = native ? copy.lede : mode === "ios" ? copy.iosLede : copy.iosOther;
  const steps = mode === "ios" && <Steps />;

  if (banner) {
    return (
      <section aria-label={title} className="rounded-[20px] bg-accent-soft p-3 pl-4">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-sm font-medium">{mode === "ios" ? title : lede}</p>
          {native && (
            <Button size="sm" onClick={install}>
              {copy.action}
            </Button>
          )}
          {mode === "ios" && (
            <Button size="sm" variant="soft" aria-expanded={open} onClick={() => setOpen(!open)}>
              {copy.how}
            </Button>
          )}
          <IconButton label={copy.dismiss} onClick={dismiss}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {open && <div className="mt-3 pr-2 pb-1 text-sm">{steps}</div>}
      </section>
    );
  }

  return (
    <Card as="section" aria-labelledby="install-heading" className="space-y-4 p-5 sm:p-6">
      <div>
        <h2 id="install-heading" className="mb-2 text-lg font-bold">
          {title}
        </h2>
        <p className="max-w-[65ch] text-muted-foreground">{lede}</p>
      </div>
      {steps}
      {native && <Button onClick={install}>{copy.action}</Button>}
    </Card>
  );
}
