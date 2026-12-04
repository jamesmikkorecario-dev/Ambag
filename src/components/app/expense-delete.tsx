"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteExpense } from "@/app/(app)/app/groups/[id]/expenses/actions";
import { Button } from "@/components/ui/button";
import { expense as copy, expenseErrors } from "@/lib/app-content-expense";

/** Destructive zone below a dashed divider: one button, then a confirm step that names the expense and its amount. */
export function ExpenseDelete({ groupId, expenseId, title, amount, backHref }: { groupId: string; expenseId: string; title: string; amount: string; backHref: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  function confirm() {
    setError(null);
    start(async () => {
      try {
        const r = await deleteExpense({ groupId, expenseId });
        if (r.ok) router.push(backHref);
        else setError(r.error);
      } catch {
        setError(expenseErrors.deleteFailed);
      }
    });
  }

  return (
    <section className="mt-10 border-t border-dashed border-border pt-6">
      {confirming ? (
        <div className="flex flex-col gap-4">
          <h2 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-[-0.02em]">
            {copy.deleteConfirm(amount)}
          </h2>
          <p className="text-muted-foreground">
            {copy.deleteWhich(title)} {copy.deleteBody}
          </p>
          {error ? (
            <p role="alert" className="text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <Button variant="soft" onClick={() => setConfirming(false)} disabled={pending}>
              {copy.deleteNo}
            </Button>
            <Button variant="danger" onClick={confirm} disabled={pending}>
              {pending ? copy.deleting : copy.deleteYes}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="soft"
          className="text-danger"
          onClick={() => {
            setConfirming(true);
            // The confirm step mounts on this render; focus its heading once it exists.
            requestAnimationFrame(() => heading.current?.focus());
          }}
        >
          {copy.deleteZone}
        </Button>
      )}
    </section>
  );
}
