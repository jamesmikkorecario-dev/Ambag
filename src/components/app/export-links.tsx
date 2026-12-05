import { Download, FileText } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { exportCopy } from "@/lib/app-content-export";

export function ExportLinks({ groupId }: { groupId: string }) {
  return (
    <>
      <ButtonLink variant="soft" size="sm" href={`/app/groups/${groupId}/export.csv`} download>
        <Download aria-hidden />
        {exportCopy.csvLink}
      </ButtonLink>
      <ButtonLink variant="soft" size="sm" href={`/app/groups/${groupId}/report`}>
        <FileText aria-hidden />
        {exportCopy.reportLink}
      </ButtonLink>
    </>
  );
}
