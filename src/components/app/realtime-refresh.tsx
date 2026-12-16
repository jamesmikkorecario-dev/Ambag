"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const DEBOUNCE_MS = 400;
// Navigating between a group's pages unmounts one mount and mounts the next: keep the channel through that gap instead of leave + rejoin.
const GRACE_MS = 1500;

type Entry = { refs: number; router: AppRouterInstance; timer?: number; closing?: number; closed: boolean; channel: RealtimeChannel };
const channels = new Map<string, Entry>();

const refresh = (entry: Entry) => {
  window.clearTimeout(entry.timer);
  entry.timer = window.setTimeout(() => entry.router.refresh(), DEBOUNCE_MS);
};

function open(groupId: string, router: AppRouterInstance): Entry {
  const supabase = createClient();
  const entry: Entry = { refs: 0, router, closed: false, channel: supabase.channel(`group:${groupId}`) };
  for (const table of ["expenses", "settlements"]) {
    entry.channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `group_id=eq.${groupId}` }, () => refresh(entry));
  }
  // Without the user's JWT the channel joins as anon and RLS drops every change.
  void supabase.auth.getSession().then(({ data }) => {
    if (entry.closed) return;
    if (data.session) supabase.realtime.setAuth(data.session.access_token);
    entry.channel.subscribe();
  });
  return entry;
}

/** Renders nothing. Refreshes the server data when a group's expenses or settlements change; one channel per group however many pages mount it. */
export function RealtimeRefresh({ groupId }: { groupId: string }) {
  const router = useRouter();
  useEffect(() => {
    let entry = channels.get(groupId);
    if (!entry) channels.set(groupId, (entry = open(groupId, router)));
    const mine = entry;
    window.clearTimeout(mine.closing);
    mine.refs++;
    mine.router = router;
    // A phone that slept dropped its socket: catch up when it wakes.
    const onVisible = () => document.visibilityState === "visible" && refresh(mine);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      if (--mine.refs > 0) return;
      mine.closing = window.setTimeout(() => {
        mine.closed = true;
        window.clearTimeout(mine.timer);
        void createClient().removeChannel(mine.channel);
        channels.delete(groupId);
      }, GRACE_MS);
    };
  }, [groupId, router]);
  return null;
}
