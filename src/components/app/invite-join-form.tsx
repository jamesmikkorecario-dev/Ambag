"use client";

import Link from "next/link";
import { acceptInvite } from "@/app/(app)/app/join/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { join as copy } from "@/lib/app-content";
import { useAction } from "./group-use-action";

export function InviteJoinForm({ token }: { token: string }) {
  const { run, pending, result } = useAction(acceptInvite);
  return (
    <>
      {result && !result.ok ? (
        <p role="alert" className="mb-4 text-sm text-danger">
          {result.error}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-4">
        <Link href="/app/groups" className={buttonClass("soft")}>
          {copy.back}
        </Link>
        <Button disabled={pending} onClick={() => run(token)}>
          {pending ? copy.joining : copy.submit}
        </Button>
      </div>
    </>
  );
}
