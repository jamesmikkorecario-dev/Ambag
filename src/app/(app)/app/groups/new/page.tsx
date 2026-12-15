import type { Metadata } from "next";
import { GroupForm } from "@/components/app/group-form";
import { Card } from "@/components/ui/card";
import { groups as copy } from "@/lib/app-content";

export const metadata: Metadata = { title: `${copy.form.title} · Ambag` };

export default function NewGroupPage() {
  return (
    <div className="space-y-8 xl:max-w-2xl">
      <h1 className="text-2xl font-extrabold tracking-tight">{copy.form.title}</h1>
      <Card>
        <GroupForm />
      </Card>
    </div>
  );
}
