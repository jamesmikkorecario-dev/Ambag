"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { leaveGroup, removeMember, setMemberRole } from "@/app/(app)/app/groups/actions";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/select";
import { members as copy } from "@/lib/app-content";
import { formatCentavos } from "@/lib/money/format";
import { GroupConfirmAction } from "./group-confirm-action";
import type { MemberRole } from "./group-rpc";
import { InvitePanel } from "./invite-panel";

const roleOptions = (Object.keys(copy.roles) as MemberRole[]).map((value) => ({ value, label: copy.roles[value] }));
const canInvite = (role: MemberRole) => role !== "member";

export function GroupMemberRow({
  groupId,
  member,
  isSelf,
  viewerRole,
  balance = 0,
}: {
  groupId: string;
  member: { id: string; display_name: string; role: MemberRole; user_id: string | null };
  isSelf: boolean;
  viewerRole: MemberRole;
  /** The viewer's own balance in centavos; only read for `isSelf`. */
  balance?: number;
}) {
  const guest = member.user_id === null;
  const [role, setRole] = useState(member.role);
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const editRole = viewerRole === "owner" && !guest;
  const claim = guest && canInvite(viewerRole);
  const remove = viewerRole === "owner" && !isSelf;

  const changeRole = (next: MemberRole) => {
    const prev = role;
    setRole(next);
    setError(undefined);
    start(async () => {
      const result = await setMemberRole(groupId, member.id, next);
      if (!result.ok) {
        setRole(prev);
        setError(result.error);
      }
    });
  };

  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <Avatar name={member.display_name} size="sm" />
        <span className="min-w-0 flex-1 basis-40">
          <span className="block break-words font-semibold">
            {member.display_name}
            {isSelf ? <span className="font-normal text-muted-foreground"> ({copy.you})</span> : null}
          </span>
          {editRole ? null : <span className="block text-sm text-muted-foreground">{guest ? copy.guest : copy.roles[role]}</span>}
        </span>
        {editRole ? (
          <Select label={copy.roleLabel(member.display_name)} hideLabel value={role} onChange={changeRole} options={roleOptions} className="w-32 sm:w-40" />
        ) : null}
        {isSelf && balance !== 0 ? (
          <p className="basis-full pl-10 text-sm text-muted-foreground">
            {balance < 0 ? copy.leaveBlockedOwe(formatCentavos(-balance)) : copy.leaveBlockedOwed(formatCentavos(balance))}{" "}
            <Link href={`/app/groups/${groupId}/settle`} className="font-semibold text-accent underline underline-offset-2">
              {copy.leaveBlockedLink}
            </Link>
          </p>
        ) : isSelf ? (
          <GroupConfirmAction
            label={copy.leave}
            ariaLabel={copy.leaveLabel}
            prompt={copy.leaveConfirm}
            confirmLabel={copy.leaveConfirmAction}
            action={() => leaveGroup(groupId)}
          />
        ) : null}
        {remove ? (
          <GroupConfirmAction
            label={copy.remove}
            ariaLabel={copy.removeLabel(member.display_name)}
            prompt={copy.removeConfirm(member.display_name)}
            confirmLabel={copy.removeConfirmAction}
            action={() => removeMember(groupId, member.id)}
          />
        ) : null}
      </div>
      {claim || error ? (
        <div className="mt-2 flex flex-col items-start gap-2 pl-12">
          {claim ? <InvitePanel groupId={groupId} memberId={member.id} size="sm" /> : null}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
