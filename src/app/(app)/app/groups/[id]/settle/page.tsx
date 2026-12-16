import type { SupabaseClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { GroupConfirmAction } from "@/components/app/group-confirm-action";
import { RealtimeRefresh } from "@/components/app/realtime-refresh";
import { SettleAction, StatusRegion } from "@/components/app/settle-action";
import { SettlePay } from "@/components/app/settle-pay";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { List } from "@/components/ui/list";
import { settle as copy } from "@/lib/app-content-settle";
import { formatCentavos } from "@/lib/money/format";
import { qrView } from "@/lib/qr-image";
import { formatReminderDate } from "@/lib/reminder";
import { loadPlans, loadRejected, type PendingSettlement, type PlanMember, type PlanTransfer } from "@/lib/settle/plan";
import { requireUser } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { forgiveDebt, recordPayment, resolvePayment } from "./actions";
import { BackLink } from "@/components/app/page-header";

const SIGNED_URL_SECONDS = 600;

export const metadata: Metadata = { title: `${copy.title} · Ambag` };

/** A planned transfer, with the pending settlement for the same pair when there is one. */
type Row = PlanTransfer & { pending?: PendingSettlement };

async function signedUrls(supabase: SupabaseClient<Database>, paths: string[]) {
  if (!paths.length) return new Map<string, string>();
  const { data } = await supabase.storage.from("receipts").createSignedUrls(paths, SIGNED_URL_SECONDS);
  return new Map((data ?? []).flatMap((u) => (u.path && u.signedUrl ? [[u.path, u.signedUrl] as const] : [])));
}

export default async function SettlePage({ params }: PageProps<"/app/groups/[id]/settle">) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const { supabase, user } = await requireUser();
  const [plan] = await loadPlans(supabase, user.id, [id]);
  // RLS hides groups you're not in.
  if (!plan?.me) notFound();
  const me = plan.me;

  const privileged = me.role === "owner" || me.role === "treasurer";
  const actsFor = (m: PlanMember) => m.userId === user.id || (m.userId === null && privileged);
  const name = (m: PlanMember) => (m.id === me.id ? copy.you : m.name);

  const rows: Row[] = plan.transfers.map((t) => ({ ...t, pending: plan.pending.find((p) => p.from.id === t.from.id && p.to.id === t.to.id) }));
  // A pending payment whose transfer is gone (balances moved) stays visible so it can still be resolved.
  for (const p of plan.pending) if (!rows.some((r) => r.pending === p)) rows.push({ from: p.from, to: p.to, amount: p.amount, pending: p });
  const incoming = plan.pending.filter((p) => actsFor(p.to));
  const rejected = await loadRejected(supabase, plan);
  const mine = rows.filter((r) => r.from.id === me.id);
  // A payment waiting on you is already under "Waiting for you"; don't list it a second time.
  const rest = rows.filter((r) => r.from.id !== me.id && !(r.pending && incoming.includes(r.pending)));
  const restSections = [
    { title: copy.toYouTitle, rows: rest.filter((r) => r.to.id === me.id) },
    { title: copy.restTitle, rows: rest.filter((r) => r.to.id !== me.id) },
  ].filter((s) => s.rows.length);

  const receiverIds = mine.map((r) => r.to.userId).filter((u): u is string => !!u);
  const profiles = receiverIds.length
    ? ((await supabase.from("profiles").select("user_id, gcash_number, maya_number, qr_payload").in("user_id", receiverIds)).data ?? [])
    : [];
  const [qrs, proofs] = await Promise.all([
    Promise.all(profiles.map((p) => qrView(p.qr_payload))),
    signedUrls(supabase, incoming.flatMap((p) => (p.proofPath ? [p.proofPath] : []))),
  ]);

  const balance = plan.balances[me.id] ?? 0;
  const headline = balance < 0 ? copy.position.owe(-balance) : balance > 0 ? copy.position.owed(balance) : copy.position.even;

  return (
    <div className="xl:max-w-2xl">
      <RealtimeRefresh groupId={id} />
      <BackLink href={`/app/groups/${id}`}>{copy.back}</BackLink>
      <h1 className="mt-1 mb-1 text-2xl font-extrabold tracking-tight">{copy.title}</h1>
      <p className="mb-4 text-sm text-muted-foreground">{plan.groupName}</p>

      <div className={`mb-8 rounded-[28px] p-5 sm:p-6 ${balance > 0 ? "bg-success-soft" : balance < 0 ? "bg-accent-soft" : "neu-raised"}`}>
        <p className={`text-3xl font-extrabold tracking-tight ${balance > 0 ? "text-success" : balance < 0 ? "text-accent" : ""}`}>{headline}</p>
      </div>

      <StatusRegion />

      {rejected.length ? (
        <section className="mb-8">
          <h2 className="mb-1 text-lg font-bold">{copy.rejectedTitle}</h2>
          <List label={copy.rejectedTitle}>
            {rejected.map((r) => (
              <li key={r.id} className="flex min-h-14 items-center gap-3 py-2">
                <Avatar name={r.to.name} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block font-semibold">{copy.rejectedRow(r.to.name, formatCentavos(r.amount), formatReminderDate(r.rejectedAt))}</span>
                  <span className="block text-sm text-muted-foreground">{copy.rejectedHint}</span>
                </span>
              </li>
            ))}
          </List>
        </section>
      ) : null}

      {incoming.length ? (
        <section className="mb-8">
          <h2 className="mb-1 text-lg font-bold">{copy.incomingTitle}</h2>
          <List label={copy.incomingTitle}>
            {incoming.map((p) => {
              const money = formatCentavos(p.amount);
              const proof = p.proofPath ? proofs.get(p.proofPath) : undefined;
              return (
                <li key={p.id} className="flex flex-col gap-3 py-3">
                  <div className="flex min-h-14 items-center gap-3">
                    <Avatar name={p.from.name} />
                    <span className="min-w-0 flex-1 break-words">
                      <span className="block font-semibold">{copy.incomingRow(name(p.from), money)}</span>
                      <span className="block text-sm text-muted-foreground">
                        {copy.incomingVia(copy.allMethods[p.method])}
                        {p.to.id === me.id ? "" : ` · ${copy.incomingFor(p.to.name)}`}
                      </span>
                    </span>
                    {proof ? (
                      <a href={proof} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg">
                        {/* Short-lived signed URL from Storage: plain <img>, no optimisation. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={proof} alt={copy.proofAlt(p.from.name)} width={56} height={56} className="size-14 rounded-lg border border-border object-cover" />
                      </a>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-start gap-3 sm:pl-14">
                    <SettleAction label={copy.confirm} ariaLabel={copy.confirmLabel(money, p.from.name)} success={copy.confirmDone(money, p.from.name)} action={resolvePayment.bind(null, { groupId: id, id: p.id, decision: "confirmed" })} />
                    <GroupConfirmAction
                      label={copy.reject}
                      prompt={copy.rejectPrompt(money, p.from.name)}
                      confirmLabel={copy.rejectYes}
                      success={copy.rejectDone(money, p.from.name)}
                      action={resolvePayment.bind(null, { groupId: id, id: p.id, decision: "rejected" })}
                    />
                  </div>
                </li>
              );
            })}
          </List>
        </section>
      ) : null}

      {mine.length ? (
        <section className="mb-8">
          <h2 className="mb-1 text-lg font-bold">{copy.yourTitle}</h2>
          <List label={copy.yourTitle}>
            {mine.map((r) => {
              const at = profiles.findIndex((p) => p.user_id === r.to.userId);
              const profile = profiles[at];
              return (
                <SettlePay
                  key={`${r.from.id}-${r.to.id}`}
                  groupId={id}
                  fromId={r.from.id}
                  toId={r.to.id}
                  toName={r.to.name}
                  toGuest={r.to.userId === null}
                  amount={r.amount}
                  gcash={profile?.gcash_number ?? null}
                  maya={profile?.maya_number ?? null}
                  qr={qrs[at] ?? null}
                  pendingId={r.pending?.id ?? null}
                />
              );
            })}
          </List>
        </section>
      ) : null}

      {restSections.map((s) => (
        <section key={s.title} className="mb-8">
          <h2 className="mb-1 text-lg font-bold">{s.title}</h2>
          <List label={s.title}>
            {s.rows.map((r) => {
              const money = formatCentavos(r.amount);
              // Owner/treasurer records cash a guest handed over; guests have no app to say "I paid" from.
              const canRecord = privileged && r.from.userId === null && !r.pending;
              // Creditor forgives; for a guest creditor the owner/treasurer does. A waiting payment is resolved first.
              const canForgive = actsFor(r.to) && !r.pending;
              return (
                <li key={`${r.from.id}-${r.to.id}`} className="flex flex-col gap-3 py-2">
                  <div className="flex min-h-14 items-center gap-3">
                    <span className="min-w-0 flex-1 break-words">
                      <span className="block font-semibold">{copy.restRow(name(r.from), name(r.to))}</span>
                      {r.pending ? <span className="block text-sm text-muted-foreground">{copy.restWaiting}</span> : null}
                    </span>
                    <span className="shrink-0 font-semibold">{money}</span>
                  </div>
                  {canRecord || canForgive ? (
                    <div className="flex flex-wrap items-start gap-3">
                      {canRecord ? (
                        <SettleAction
                          label={copy.recordCash}
                          ariaLabel={`${copy.recordCash}: ${copy.restRow(r.from.name, name(r.to))} ${money}`}
                          variant="soft"
                          prompt={copy.recordCashPrompt(money, r.from.name, name(r.to))}
                          confirmLabel={copy.recordCashYes}
                          success={copy.recordCashDone(money, r.from.name)}
                          action={recordPayment.bind(null, { groupId: id, fromMember: r.from.id, toMember: r.to.id, method: "cash" })}
                        />
                      ) : null}
                      {canForgive ? (
                        <GroupConfirmAction
                          neutral
                          label={copy.forgive}
                          ariaLabel={copy.forgiveLabel(r.from.name)}
                          prompt={r.to.id === me.id ? copy.forgivePrompt(r.from.name, money) : copy.forgivePromptFor(r.from.name, r.to.name, money)}
                          confirmLabel={copy.forgiveYes(money)}
                          success={copy.forgiveDone(money, r.from.name)}
                          action={forgiveDebt.bind(null, { groupId: id, debtorId: r.from.id, creditorId: r.to.id, amount: r.amount })}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </List>
        </section>
      ))}

      {!rows.length ? <EmptyState title={copy.emptyTitle} art={<Mascot pose="cheer" size={96} />} /> : null}
    </div>
  );
}
