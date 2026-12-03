"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const DEBOUNCE_MS = 400;

/** Renders nothing. Refreshes the server data when a group's expenses or settlements change. */
export function RealtimeRefresh({ groupId }: { groupId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => router.refresh(), DEBOUNCE_MS);
    };
    const channel = supabase.channel(`group:${groupId}`);
    for (const table of ["expenses", "settlements"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `group_id=eq.${groupId}` }, refresh);
    }
    channel.subscribe();
    return () => {
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [groupId, router]);
  return null;
}
