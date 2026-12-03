import { notFound } from "next/navigation";
import { buildExportCsv } from "@/lib/export/build";
import { slugify } from "@/lib/export/csv";
import { loadExport } from "@/lib/export/load";
import { requireUser } from "@/lib/supabase/server";

export async function GET(_req: Request, { params }: RouteContext<"/app/groups/[id]/export.csv">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const data = await loadExport(supabase, id);
  // RLS hides groups you're not in.
  if (!data) notFound();
  const day = new Date().toISOString().slice(0, 10);
  return new Response(buildExportCsv(data), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ambag-${slugify(data.group.name)}-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
