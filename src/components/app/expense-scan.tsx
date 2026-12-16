"use client";

import { Camera, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { List, ListRow } from "@/components/ui/list";
import { scan as copy } from "@/lib/app-content-scan";
import { receiptPath, type ExpenseInput } from "@/lib/expense/build";
import { centavosToInput } from "@/lib/expense/form";
import { cleanImage } from "@/lib/image-clean";
import { formatCentavos } from "@/lib/money/format";
import { scanImage } from "@/lib/receipt-ocr";
import type { ParsedReceipt } from "@/lib/receipt/parse";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 20 * 1024 * 1024;

type Step =
  | { step: "idle" }
  | { step: "reading"; pct: number }
  | { step: "review"; receipt: ParsedReceipt; image: Blob; saving: boolean; error?: string }
  | { step: "failed"; message: string };

/** The receipt gives line totals; the form wants a unit price. Not divisible by the quantity → one line of qty 1, so the total stays exact. */
function unitPrice(i: { amount: number; qty: number }) {
  const qty = Math.min(999, Math.max(1, Math.round(i.qty)));
  return i.amount % qty === 0 ? { amount: centavosToInput(i.amount / qty), qty } : { amount: centavosToInput(i.amount), qty: 1 };
}

/** Receipt → the form's item-mode state. Every item starts shared by everyone; the user fixes it in the form. */
function toPatch(r: ParsedReceipt, memberIds: string[], path: string): Partial<ExpenseInput> {
  // Nothing readable: keep the photo, leave the form as the user has it.
  if (!r.items.length) return { receiptPath: path, title: "" };
  const extra = (c: number | null) => (c ? centavosToInput(c) : "");
  const computed = r.items.reduce((a, i) => a + i.amount, 0) + (r.serviceCharge ?? 0) + (r.tax ?? 0);
  return {
    mode: "item",
    items: r.items.map((i) => ({ label: i.label.slice(0, 200), ...unitPrice(i), members: memberIds })),
    service: extra(r.serviceCharge),
    tax: extra(r.tax),
    amount: centavosToInput(r.total ?? computed),
    title: r.merchant ?? "",
    receiptPath: path,
  };
}

/**
 * "Scan receipt": pick or shoot a photo, read it on the phone (see `@/lib/receipt-ocr`), review the lines,
 * then hand the form a patch. The photo is uploaded when the user accepts, so `receiptPath` is already in Storage.
 * Renders the page `heading` with the button as its header action; the review panel opens below.
 */
export function ExpenseScanButton({
  groupId,
  expenseId,
  members,
  disabled,
  onScanned,
  children,
}: {
  groupId: string;
  expenseId: string;
  members: readonly { id: string }[];
  disabled?: boolean;
  onScanned: (patch: Partial<ExpenseInput>) => void;
  children: ReactNode;
}) {
  const [state, setState] = useState<Step>({ step: "idle" });
  const [preview, setPreview] = useState<string>();
  const file = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const run = useRef<AbortController>(null);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);
  useEffect(() => () => run.current?.abort(), []);
  // Each step swaps the panel's content: move focus to its heading so keyboard and screen-reader users follow.
  useEffect(() => {
    if (state.step !== "idle") heading.current?.focus();
  }, [state.step]);

  const close = () => {
    run.current?.abort();
    setState({ step: "idle" });
    setPreview(undefined);
    requestAnimationFrame(() => button.current?.focus());
  };

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = ""; // so picking the same photo again still fires
    if (!picked) return;
    run.current?.abort();
    const ctrl = (run.current = new AbortController());
    setPreview(undefined);
    setState({ step: "reading", pct: 0 });
    // Re-encoding first drops EXIF (GPS) and proves the file really is a picture.
    const clean = picked.size > MAX_BYTES ? null : await cleanImage(picked).catch(() => null);
    if (ctrl.signal.aborted) return;
    if (!clean) {
      setState({ step: "failed", message: picked.size > MAX_BYTES ? copy.tooBig : copy.notImage });
      return;
    }
    setPreview(URL.createObjectURL(clean));
    try {
      const { receipt, image } = await scanImage(clean, (f) => !ctrl.signal.aborted && setState({ step: "reading", pct: Math.round(f * 100) }), ctrl.signal);
      if (ctrl.signal.aborted) return;
      // No lines and no total: probably not a receipt. Warn in the review step, but let the user keep the photo (crumpled or handwritten ones).
      setState(receipt.items.length || !receipt.total ? { step: "review", receipt, image, saving: false } : { step: "failed", message: copy.unreadableBody });
    } catch {
      if (!ctrl.signal.aborted) setState({ step: "failed", message: copy.unreadableBody });
    }
  }

  async function use(receipt: ParsedReceipt, image: Blob) {
    setState({ step: "review", receipt, image, saving: true });
    const path = receiptPath(groupId, expenseId);
    const { error } = await createClient().storage.from("receipts").upload(path, image, { contentType: "image/jpeg", upsert: true });
    if (error) {
      setState({ step: "review", receipt, image, saving: false, error: copy.uploadFailed });
      return;
    }
    onScanned(toPatch(receipt, members.map((m) => m.id), path));
    close();
  }

  const anotherPhoto = () => {
    setState({ step: "idle" });
    setPreview(undefined);
    file.current?.click();
  };

  return (
    <div className="flex flex-col gap-3">
      <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={onPick} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">{children}</div>
        <Button ref={button} variant="soft" size="sm" className="shrink-0" disabled={disabled || state.step !== "idle"} onClick={() => file.current?.click()}>
          <Camera aria-hidden />
          {copy.button}
        </Button>
      </div>
      {state.step === "idle" ? (
        disabled ? <p className="text-sm text-muted-foreground">{copy.offlineNote}</p> : null
      ) : (
        <section aria-labelledby="scan-title" className="neu-inset flex flex-col gap-4 rounded-2xl p-4">
          <h2 id="scan-title" ref={heading} tabIndex={-1} className="text-lg font-bold tracking-[-0.02em] outline-none">
            {state.step === "review" ? (state.receipt.items.length ? copy.reviewTitle : copy.notReceiptTitle) : state.step === "failed" ? copy.unreadableTitle : copy.panelTitle}
          </h2>
          {preview ? (
            // Local object URL: plain <img>, no optimisation.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={copy.previewAlt} className="max-h-48 w-auto max-w-full self-start rounded-xl border border-border object-contain" />
          ) : null}

          {state.step === "reading" ? (
            <>
              <div className="flex flex-col gap-2">
                <p role="status" aria-live="polite">
                  {copy.reading(state.pct)}
                </p>
                {/* Decorative: the status line above carries the value. No transition, so nothing moves for reduced-motion users. */}
                <div aria-hidden className="h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${state.pct / 100})` }} />
                </div>
                <p className="text-sm text-muted-foreground">{copy.readingHint}</p>
              </div>
              <Button variant="soft" className="self-start" onClick={close}>
                {copy.cancel}
              </Button>
            </>
          ) : null}

          {state.step === "failed" ? (
            <>
              <p role="alert">{state.message}</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button variant="soft" onClick={close}>
                  {copy.byHand}
                </Button>
                <Button onClick={anotherPhoto}>{copy.another}</Button>
              </div>
            </>
          ) : null}

          {state.step === "review" ? (
            <>
              {state.receipt.items.length ? (
                <>
                  <p className="text-sm text-muted-foreground">{copy.reviewHint}</p>
                  <List label={copy.itemsLegend}>
                    {state.receipt.items.map((it, i) => (
                      <ListRow key={i} title={it.qty > 1 ? `${it.label} ×${it.qty}` : it.label} trailing={formatCentavos(it.amount)} />
                    ))}
                    {(
                      [
                        [copy.service, state.receipt.serviceCharge],
                        [copy.tax, state.receipt.tax],
                        [copy.discount, state.receipt.discount],
                        [copy.total, state.receipt.total],
                      ] as const
                    ).map(([label, c]) => (c ? <ListRow key={label} title={label} trailing={formatCentavos(c)} /> : null))}
                  </List>
                </>
              ) : (
                <Note>{copy.notReceiptBody}</Note>
              )}
              {state.receipt.discount ? <Note>{copy.discountNote(state.receipt.discount)}</Note> : null}
              {state.receipt.warnings.map((w) => (
                <Note key={w}>{w}</Note>
              ))}
              {state.error ? (
                <p role="alert" className="text-danger">
                  {state.error}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button variant="soft" onClick={anotherPhoto} disabled={state.saving}>
                  {copy.another}
                </Button>
                <Button onClick={() => use(state.receipt, state.image)} disabled={state.saving}>
                  {state.saving ? copy.using : state.receipt.items.length ? copy.use : copy.keepPhoto}
                </Button>
              </div>
            </>
          ) : null}
        </section>
      )}
    </div>
  );
}

/** A heads-up that pairs an icon with text, so it never relies on colour alone. */
function Note({ children }: { children: string }) {
  return (
    <p className="flex items-start gap-2 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
      <span>{children}</span>
    </p>
  );
}
