// Ambag service worker: offline caching for the signed-in app, plus reminder pushes.
// Bump VERSION to drop every cache on the next activate.
const VERSION = "v3";
const SHELL = `ambag-shell-${VERSION}`; // precached: the offline page and icons
const PAGES = `ambag-pages-${VERSION}`; // pages and data you opened under /app, network-first
const STATIC = `ambag-static-${VERSION}`; // /_next/static/*, content-hashed so cache-first is safe
const KEEP = [SHELL, PAGES, STATIC];
const OFFLINE = "/app/offline";
const ICONS = ["/icon.svg", "/pwa-icon/192", "/pwa-icon/512"];
const PRECACHE = [OFFLINE, ...ICONS];
// shortcut: oldest-first trim by entry count, not size; fine for one phone's worth of groups.
const MAX_PAGES = 80;
const MAX_STATIC = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      // One miss (say, the offline page needs a session) must not block installing the worker.
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const res = await fetch(url);
            if (!res.ok || res.redirected) return;
            if (url === OFFLINE) await precacheAssets(await res.clone().text());
            await cache.put(url, res);
          } catch {}
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (!KEEP.includes(name)) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

// The offline page must hydrate with no network: keep the scripts and styles it references, not only the ones you happened to load.
async function precacheAssets(html) {
  const cache = await caches.open(STATIC);
  const urls = [...new Set(html.match(/\/_next\/static\/[^"'\s\\)]+\.(?:js|css)/g) || [])];
  await Promise.all(urls.map((u) => cache.add(u).catch(() => {})));
}

async function trim(cache, max) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

async function cacheFirst(event, name, max) {
  const cache = await caches.open(name);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  const res = await fetch(event.request);
  if (res.ok) event.waitUntil(cache.put(event.request, res.clone()).then(() => trim(cache, max)));
  return res;
}

// A CSV export is a whole group's data, so never keep it. Cache-Control can't be the rule: Next marks every
// dynamic page "private, no-store", which would switch offline pages off; sign-out clears this cache instead.
const cacheable = (res, path) => res.ok && !res.redirected && !path.endsWith("/export.csv");

// A document navigation can only render HTML: an RSC payload stored under the page URL shows Chrome's error page.
const isHtml = (res) => (res.headers.get("content-type") || "").startsWith("text/html");
const fits = (request, res) => request.mode !== "navigate" || isHtml(res);

const FRESH_MS = 5 * 60 * 1000;

// Client navigations only fetch RSC payloads, so no document would ever exist for a cold open. Keep one per page, refreshed at most every FRESH_MS.
async function saveDocument(cache, request) {
  const url = new URL(request.url);
  url.searchParams.delete("_rsc");
  const hit = await cache.match(url.href);
  if (hit && Date.now() - new Date(hit.headers.get("date") || 0) < FRESH_MS) return;
  try {
    const res = await fetch(url.href);
    if (cacheable(res, url.pathname) && isHtml(res)) {
      await cache.put(url.href, res);
      await trim(cache, MAX_PAGES);
    }
  } catch {}
}

// Network first so signed-in data is never older than it has to be; the cache only answers when the network can't.
async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    // Never keep a redirect (e.g. to sign-in) under the page's own URL.
    if (cacheable(res, new URL(request.url).pathname) && fits(request, res)) {
      event.waitUntil(cache.put(request, res.clone()).then(() => trim(cache, MAX_PAGES)));
      // A real navigation (not a prefetch) lands on this page: make sure its document is there for an offline cold open.
      if (request.headers.get("RSC") && !request.headers.get("Next-Router-Prefetch") && !request.headers.get("Next-Router-Segment-Prefetch")) event.waitUntil(saveDocument(cache, request));
    }
    return res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit && fits(request, hit)) return hit;
    if (request.mode !== "navigate") throw err; // Next falls back to a full page load, which lands here again
    const path = new URL(request.url).pathname;
    // /app only redirects to the groups list.
    return (path === "/app" && (await cache.match("/app/groups"))) || (await caches.match(OFFLINE)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // server actions and uploads always need the network
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase API and storage
  const path = url.pathname;

  if (path === "/sign-in") {
    // Signed out (or about to sign in as someone else): drop what the last user opened.
    event.waitUntil(caches.delete(PAGES));
  } else if (path.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(event, STATIC, MAX_STATIC));
  } else if (ICONS.includes(path)) {
    event.respondWith(caches.match(request, { cacheName: SHELL, ignoreSearch: true }).then((hit) => hit || fetch(request)));
  } else if (path === "/app" || path.startsWith("/app/")) {
    event.respondWith(networkFirst(event));
  }
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || "Ambag", {
      body: payload.body,
      icon: "/icon.svg",
      data: { url: (payload.data && payload.data.url) || payload.url || "/app/utang" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => "focus" in w);
      return open ? open.focus().then((w) => w.navigate(url)) : self.clients.openWindow(url);
    }),
  );
});
