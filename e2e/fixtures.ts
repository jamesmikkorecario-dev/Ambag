import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";

export { expect };

// Server-rendered HTML is interactive before React hydrates, but handlers are not attached yet: a click submits the
// form natively and a controlled input is reset by hydration. Chromium usually hydrates before the first action,
// WebKit and Firefox do not. React marks every DOM node it owns, so "hydrated" means all controls carry that mark.
const controls = "form, button, input:not([type=hidden]), textarea, select"; // hidden inputs are server-action markers React never owns
const allHydrated = (selector: string) =>
  [...document.querySelectorAll(selector)].every((el) => Object.keys(el).some((k) => k.startsWith("__reactFiber$")));

export const hydrated = (page: Page) => page.waitForFunction(allHydrated, controls, { timeout: 20_000 });

/** Page-level helpers for every page the context opens: `goto` and `reload` resolve once the page is hydrated. */
function waitForHydration(page: Page) {
  for (const method of ["goto", "reload"] as const) {
    const original = page[method].bind(page) as (...args: unknown[]) => Promise<unknown>;
    Object.assign(page, {
      [method]: async (...args: unknown[]) => {
        const response = await original(...args);
        await hydrated(page);
        return response;
      },
    });
  }
}

/**
 * Browser differences that are not app bugs (see docs/HOSTED.md for what real browsers support):
 * - Playwright WebKit has no Push API: `pushManager.getSubscription()` never settles and wedges the page, so the
 *   profile page would hang. Hiding `PushManager` shows the app's own "unsupported" note, like Safari without Web Push.
 * - Only Chromium knows the `clipboard-read`/`clipboard-write` permissions; elsewhere the clipboard is an in-memory stub.
 */
export async function prepare(context: BrowserContext) {
  const browserName = context.browser()?.browserType().name();
  if (browserName === "webkit") await context.addInitScript(() => Reflect.deleteProperty(window, "PushManager"));
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  else
    await context.addInitScript(() => {
      let text = "";
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (t: string) => void (text = t), readText: async () => text },
      });
    });
  context.on("page", waitForHydration);
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    await prepare(context);
    await provide(context);
  },
});
