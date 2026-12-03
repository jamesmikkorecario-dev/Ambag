import type { Metadata } from "next";
import { GroupForm } from "@/components/app/group-form";
import { groups as copy } from "@/lib/app-content";

export const metadata: Metadata = { title: `${copy.form.title} · Ambag` };

export default function NewGroupPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold tracking-[-0.02em]">{copy.form.title}</h1>
      <GroupForm />
    </>
  );
}
