import { createServerClient } from "@supabase/ssr";
import { expect, test } from "@playwright/test";
import { exportCopy } from "../src/lib/app-content-export";

// Needs local Supabase (`npx supabase start`) with the R4 migration applied, and the app built with its env vars.
test.skip(process.env.SUPABASE_E2E !== "1", "set SUPABASE_E2E=1 with local Supabase running");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const copy = exportCopy.report;

test("CSV export and printable report", async ({ page }, info) => {
  const stamp = `${Date.now()}-${info.project.name}`;
  const jar = new Map<string, string>();
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
    },
  });
  const { error: authError } = await sb.auth.signUp({ email: `e2e-export-${stamp}@example.com`, password: "password123", options: { data: { full_name: "Ana" } } });
  expect(authError).toBeNull();
  await sb.auth.getSession();
  const baseURL = info.project.use.baseURL!;
  await page.context().addCookies([...jar].map(([name, value]) => ({ name, value, url: baseURL })));

  const { data: group, error } = await sb.from("groups").insert({ name: `Export Trip ${stamp}`, kind: "org" }).select("id").single();
  expect(error).toBeNull();
  const groupId = group!.id as string;
  const { data: me } = await sb.from("group_members").select("id").eq("group_id", groupId).single();
  for (const [title, total] of [["=Venue, deposit", 150000], ["Snacks", 25050]] as const) {
    const { error: e } = await sb.rpc("save_expense", {
      p: { group_id: groupId, title, total, split_mode: "equal", payers: [{ member_id: me!.id, amount: total }], shares: [{ member_id: me!.id, amount: total }] },
    });
    expect(e).toBeNull();
  }

  const res = await page.request.get(`/app/groups/${groupId}/export.csv`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/csv");
  expect(res.headers()["content-disposition"]).toMatch(/filename="ambag-export-trip-.*\.csv"/);
  const text = await res.text();
  expect(text.charCodeAt(0)).toBe(0xfeff);
  expect(text).toContain(exportCopy.csv.expenseHeader.join(","));
  expect(text).toContain(`"'=Venue, deposit"`);
  expect(text).toContain("Snacks");
  expect(text).toContain("1500.00");
  expect(text).toContain(exportCopy.csv.memberHeader.join(","));

  await page.goto(`/app/groups/${groupId}/report`);
  await expect(page.getByRole("heading", { level: 1, name: copy.title })).toBeVisible();
  await expect(page.getByText("₱1,750.50").first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "=Venue, deposit" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Snacks" })).toBeVisible();
  await expect(page.getByText(copy.signatures[0])).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: copy.print })).toBeHidden();
  // Main adds data-app-chrome to the app layout's nav, header and offline banner.
  test.fixme(!(await page.locator("[data-app-chrome]").count()), "layout has no data-app-chrome yet");
  await expect(page.getByRole("navigation", { name: /./ })).toBeHidden();
});
