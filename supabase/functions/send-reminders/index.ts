// Cron-invoked (every 15 min, see the r2_reminders migration). Service role only.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));

/** Same list as the push_subscriptions_shape constraint: a stored endpoint is only ever fetched on a real push service. */
const PUSH_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
function isPushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.username && !u.password && (u.port === "" || u.port === "443") && PUSH_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const peso = (centavos: number) =>
  "₱" + (centavos / 100).toLocaleString("en-PH", { maximumFractionDigits: 2 });

Deno.serve(async (req) => {
  if (req.headers.get("Authorization") !== `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`) {
    return json({ error: "unauthorized" }, 401);
  }
  const { data: due, error } = await db.rpc("due_reminders");
  if (error) return json({ error: error.message }, 500);

  let sent = 0;
  for (const r of due) {
    const { data: subs } = await db.from("push_subscriptions").select("*").eq("user_id", r.user_id);
    const payload = JSON.stringify({
      title: `Paalala from ${r.creditor_name}`,
      body: `Hi ${r.debtor_name}! Paalala lang sa ${peso(r.amount)} for ${r.group_name}.`,
      url: `${env("APP_URL")}/app/groups/${r.group_id}/settle`,
    });
    let delivered = 0;
    for (const s of subs ?? []) {
      if (!isPushEndpoint(s.endpoint)) {
        console.error("push endpoint not on a known push service, skipped", s.id);
        continue;
      }
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        delivered++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
        else console.error("push failed", code);
      }
    }
    // No device reached: leave it due so it goes out once the debtor enables push.
    if (!delivered) continue;
    sent += delivered;
    await db.from("reminders").update({
      last_sent_at: new Date().toISOString(),
      next_at: new Date(Date.now() + r.every_days * 86_400_000).toISOString(),
    }).eq("id", r.id);
  }
  return json({ sent });
});
