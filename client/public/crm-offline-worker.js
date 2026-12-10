importScripts("/admin-notifications-worker.js");
// Only the public offline reader code is cached. Authenticated pages and API responses stay on the network.
const cacheName = "new-dawn-offline-shell-__OFFLINE_VERSION__";
const page = "/crm-offline/reader.html";
const shell = [page, "/crm-offline/reader.js", "/crm-offline/reader.css"];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        shell.map(
          (url) => new Request(url, { credentials: "omit", cache: "reload" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              name.startsWith("new-dawn-offline-shell-") && name !== cacheName,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate" && /^\/crm(?:\/|$)/.test(url.pathname)) {
    event.respondWith(
      fetch(req).catch(
        async () =>
          (await (await caches.open(cacheName)).match(page)) ||
          Response.error(),
      ),
    );
  } else if (shell.includes(url.pathname)) {
    event.respondWith(
      (async () =>
        (await (await caches.open(cacheName)).match(url.pathname)) ||
        fetch(req))(),
    );
  }
});
