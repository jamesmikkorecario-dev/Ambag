"use client";

import { useState, type ReactNode } from "react";
import { Tabs } from "@/components/ui/tabs";
import { org as copy } from "@/lib/app-content-org";

/** Budgets / Dues / Approvals. The panels are rendered on the server and passed in, in tab order. */
export function OrgTabs({ panels }: { panels: ReactNode[] }) {
  const [tab, setTab] = useState(0);
  return (
    <Tabs label={copy.tabsLabel} tabs={copy.tabs} value={tab} onChange={setTab} indicatorId="org-tabs">
      {panels[tab]}
    </Tabs>
  );
}
