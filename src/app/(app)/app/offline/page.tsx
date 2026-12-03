import type { Metadata } from "next";
import { Mascot } from "@/components/brand/mascot";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { offline as copy } from "@/lib/app-content-offline";

export const metadata: Metadata = { title: `${copy.page.title} · Ambag` };

/** Shown by the service worker when a page you haven't opened before is asked for without a connection. */
export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center gap-4 pt-4">
      <EmptyState title={copy.page.title} body={copy.page.body} art={<Mascot pose="sleepy" size={96} />} className="w-full" />
      <ButtonLink href="/app/groups" variant="soft">
        {copy.page.groups}
      </ButtonLink>
    </div>
  );
}
