"use client";

import { Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { createInvite, resetInviteLink } from "@/app/(app)/app/groups/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { invite as copy } from "@/lib/app-content";
import { inviteLinks } from "@/lib/app-content-invite";
import { callAction } from "./group-use-action";

type Created = { url: string; qr: string; expires: string };

/**
 * Creates an invite (open link, or one that claims `memberId`'s guest spot) and shows link, copy button and QR.
 * `canReset` (owner/treasurer, open links only) adds "Reset invite link", which revokes every link of the group.
 */
export function InvitePanel({ groupId, memberId, size, canReset = false }: { groupId: string; memberId?: string; size?: "sm"; canReset?: boolean }) {
  const [pending, start] = useTransition();
  const [resetting, startReset] = useTransition();
  const [resetStep, setResetStep] = useState<"confirm" | "done">();
  const [created, setCreated] = useState<Created>();
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState<boolean>();

  const create = () =>
    start(async () => {
      const result = await callAction(createInvite(groupId, memberId));
      if (!result.ok) return setError(result.error);
      const url = `${location.origin}/app/join/${result.token}`;
      const { toDataURL } = await import("qrcode");
      const expires = new Date(result.expiresAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
      setError(undefined);
      setResetStep(undefined);
      setCopied(undefined);
      setCreated({ url, qr: await toDataURL(url, { margin: 2, width: 224 }), expires });
    });

  const reset = () =>
    startReset(async () => {
      const result = await callAction(resetInviteLink(groupId));
      if (!result.ok) return setError(result.error);
      setError(undefined);
      setCreated(undefined);
      setResetStep("done");
    });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(created!.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <Button variant="soft" size={size} disabled={pending} onClick={create} className="self-start">
        {pending ? copy.creating : memberId ? copy.claim : copy.create}
      </Button>
      {canReset && !memberId ? (
        resetStep === "confirm" ? (
          <div role="group" aria-label={inviteLinks.reset} className="flex flex-col gap-3">
            <p className="text-sm">{inviteLinks.resetPrompt}</p>
            <div className="flex items-center gap-3">
              <Button size="sm" variant="soft" autoFocus onClick={() => setResetStep(undefined)}>
                {inviteLinks.cancel}
              </Button>
              <Button size="sm" variant="danger" disabled={resetting} onClick={reset}>
                {resetting ? inviteLinks.resetting : inviteLinks.resetConfirm}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="soft" size={size} onClick={() => setResetStep("confirm")} className="self-start">
            {inviteLinks.reset}
          </Button>
        )
      ) : null}
      {resetStep === "done" ? (
        <p role="status" className="text-sm text-success">
          {inviteLinks.resetDone}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {created ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label={copy.linkLabel} readOnly value={created.url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1" />
            <Button onClick={copyLink} className="sm:shrink-0">
              <Copy aria-hidden />
              {copy.copy}
            </Button>
          </div>
          <p role="status" className={`text-sm ${copied === false ? "text-danger" : "text-success"}`}>
            {copied === undefined ? null : copied ? copy.copied : copy.copyFailed}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {/* Data URL from the qrcode lib: plain <img>, no optimisation needed. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={created.qr} alt={copy.qrAlt} width={160} height={160} className="size-40 rounded-2xl" />
            <p className="max-w-[28ch] text-sm text-muted-foreground">{memberId ? copy.expiresClaim(created.expires) : copy.expires(created.expires)}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
