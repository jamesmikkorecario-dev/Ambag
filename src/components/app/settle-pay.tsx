"use client";

import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { recordPayment, withdrawPayment } from "@/app/(app)/app/groups/[id]/settle/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FieldMessages, inputClass, labelClass, useFieldIds } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { settle as copy } from "@/lib/app-content-settle";
import { formatCentavos } from "@/lib/money/format";
import { cleanImage } from "@/lib/image-clean";
import type { QrView } from "@/lib/qr-image";
import { createClient } from "@/lib/supabase/client";
import { GroupConfirmAction } from "./group-confirm-action";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

type Method = keyof typeof copy.methods;

function CopyButton({ value, what }: { value: string; what: string }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="soft"
        aria-label={copy.copyLabel(what)}
        onClick={() =>
          navigator.clipboard?.writeText(value).then(
            () => {
              setDone(true);
              setTimeout(() => setDone(false), 2000);
            },
            () => {},
          )
        }
      >
        {done ? copy.copied : copy.copy}
      </Button>
      <span role="status" className="sr-only">
        {done ? copy.copied : ""}
      </span>
    </>
  );
}

function CopyRow({ label, value, shown = value }: { label: string; value: string; shown?: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate font-semibold">{shown}</p>
      </div>
      <CopyButton value={value} what={label.toLowerCase()} />
    </div>
  );
}

/** "I paid" form: method, optional proof image (re-encoded as a fresh JPEG in the browser: no EXIF, nothing but pixels). Proof is uploaded first under the settlement's pre-generated id; the payer can't update the row afterwards (RLS), so the path goes in the insert. */
function PayForm({ groupId, fromId, toId, toName, toGuest, amount }: { groupId: string; fromId: string; toId: string; toName: string; toGuest: boolean; amount: number }) {
  const [method, setMethod] = useState<Method>("gcash");
  const [id] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string>();
  const [fileError, setFileError] = useState<string>();
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const proof = useFieldIds(copy.proofHint, fileError);
  const methods = Object.keys(copy.methods) as Method[];

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    const picked = file.current?.files?.[0];
    setFileError(undefined);
    start(async () => {
      const storage = createClient().storage.from("receipts");
      const proofPath = picked ? `${groupId}/settlements/${id}.jpg` : null;
      let proof: Blob | undefined;
      if (picked) {
        proof = await cleanImage(picked).catch(() => undefined);
        const bad = !proof ? copy.errors.proofInvalid : proof.size > MAX_PROOF_BYTES ? copy.errors.proofTooBig : undefined;
        if (bad) {
          setFileError(bad);
          file.current?.focus();
          return;
        }
      }
      try {
        if (proof && proofPath) {
          const { error: uploadError } = await storage.upload(proofPath, proof, { contentType: "image/jpeg", upsert: true });
          if (uploadError) throw uploadError;
        }
      } catch {
        setError(copy.errors.upload);
        return;
      }
      const result = await recordPayment({ groupId, id, fromMember: fromId, toMember: toId, method: toGuest ? "cash" : method, proofPath }).catch(
        () => ({ ok: false as const, error: copy.errors.generic }),
      );
      if (!result.ok) {
        setError(result.error);
        if (proofPath) await storage.remove([proofPath]);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {toGuest ? (
        <p className="text-sm text-muted-foreground">{copy.guestNote(toName)}</p>
      ) : (
        <Segmented legend={copy.methodLegend} options={methods.map((m) => copy.methods[m])} value={copy.methods[method]} onChange={(label) => setMethod(methods.find((m) => copy.methods[m] === label)!)} />
      )}
      <div>
        <label htmlFor={proof.id} className={labelClass}>
          {copy.proofLabel}
        </label>
        <input
          ref={file}
          id={proof.id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-invalid={fileError ? true : undefined}
          aria-describedby={proof.describedBy}
          // Native file inputs ignore flex centring; a single 3rem line box centres the button and the file name on every engine.
          className={`${inputClass} mt-2 h-12 py-0 text-sm leading-[3rem] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-transparent file:px-1 file:font-semibold file:text-accent`}
        />
        <FieldMessages errorId={proof.errorId} error={fileError} hintId={proof.hintId} hint={copy.proofHint} />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">{copy.paidNote(toName)}</p>
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? copy.sending : copy.paid(formatCentavos(amount))}
      </Button>
    </form>
  );
}

/** One of your payments: collapsed row, opens to the receiver's QR and numbers plus the "I paid" form. A pending payment shows its waiting state instead. */
export function SettlePay({
  groupId,
  fromId,
  toId,
  toName,
  toGuest,
  amount,
  gcash,
  maya,
  qr,
  pendingId,
}: {
  groupId: string;
  fromId: string;
  toId: string;
  toName: string;
  toGuest: boolean;
  amount: number;
  gcash: string | null;
  maya: string | null;
  qr: QrView | null;
  pendingId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const money = formatCentavos(amount);
  const head = (
    <>
      <Avatar name={toName} />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold">{copy.pay(toName)}</span>
        {pendingId ? <span className="block break-words text-sm text-muted-foreground">{copy.waitingFor(toName)}</span> : null}
      </span>
      <span className="shrink-0 font-semibold">{money}</span>
    </>
  );

  if (pendingId) {
    return (
      <li className="flex flex-col gap-3 py-2">
        <div className="flex min-h-14 items-center gap-3">{head}</div>
        <div className="pb-2 pl-14">
          <GroupConfirmAction
            label={copy.withdraw}
            prompt={copy.withdrawPrompt(money, toName)}
            confirmLabel={copy.withdrawYes}
            action={() => withdrawPayment({ groupId, id: pendingId })}
          />
        </div>
      </li>
    );
  }
  const hasDetails = Boolean(gcash || maya || qr);
  return (
    <li className="py-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center gap-3 rounded-lg text-left hover:text-accent"
      >
        {head}
        <ChevronDown aria-hidden className={`size-4 shrink-0 text-muted-foreground ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div id={panel} className="flex flex-col gap-4 pt-2 pb-3 sm:pl-14">
          {toGuest ? null : hasDetails ? (
            <div className="flex flex-col gap-3">
              {qr ? (
                <div className="flex flex-col items-center gap-2">
                  {/* Data URL drawn on the server: plain <img>, no optimisation. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qr.image} alt={copy.qrAlt(toName)} width={224} height={224} className="size-56 max-w-full rounded-2xl border border-border bg-white object-contain" />
                  {qr.name ? <p className="text-sm text-muted-foreground">{copy.qrName(qr.name)}</p> : null}
                </div>
              ) : null}
              {gcash ? <CopyRow label={copy.gcashNumber} value={gcash} /> : null}
              {maya ? <CopyRow label={copy.mayaNumber} value={maya} /> : null}
              <CopyRow label={copy.amountToSend} value={(amount / 100).toFixed(2)} shown={money} />
              <p className="text-sm text-muted-foreground">{copy.instruction}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{copy.noDetails(toName)}</p>
          )}
          <PayForm groupId={groupId} fromId={fromId} toId={toId} toName={toName} toGuest={toGuest} amount={amount} />
        </div>
      ) : null}
    </li>
  );
}
