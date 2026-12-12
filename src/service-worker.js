const release = self.adigunOfflineRelease;
const scope = new URL(self.registration.scope);
const cachePrefix = `adigunlightdesign:${scope.pathname}:`;
const cacheName = `${cachePrefix}${release.id}`;
const home = new URL("./", scope);
const index = new URL("index.html", scope);
const assets = new Set(release.files
  .filter(file => file !== "index.html")
  .map(file => new URL(file, scope).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([
    new Request(home.href, { cache: "reload" }),
    ...[...assets].map(url => new Request(url, { cache: "reload" })),
  ])).then(() => self.skipWaiting()));
});

// A running older Studio keeps its matching chunks until its tab closes or upgrades.
const currentClients = new Set();
async function pruneReleasedCaches() {
  const clients = await self.clients.matchAll({type:"window", includeUncontrolled:true});
  if (clients.some(client => !currentClients.has(client.id))) return;
  const names = await caches.keys();
  await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName).map(name => caches.delete(name)));
}
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("message", event => {
  if (event.data?.type !== "ALD_CLIENT_BUNDLE" || !event.source?.id || !assets.has(event.data.url) || !new URL(event.data.url).pathname.endsWith(".js")) return;
  currentClients.add(event.source.id);
  event.waitUntil(pruneReleasedCaches());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;

  const entryNavigation = request.mode === "navigate" &&
    (url.pathname === scope.pathname || url.pathname === index.pathname);
  const versionedAsset = url.pathname.startsWith(new URL("assets/", scope).pathname);
  if (!entryNavigation && !assets.has(url.href) && !versionedAsset) return;

  // Serve HTML and its matching asset set from the same installed release.
  const cachedUrl = entryNavigation ? home.href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const current = await cache.match(cachedUrl);
    if (current) return current;
    if (versionedAsset) {
      for (const name of await caches.keys()) {
        if (!name.startsWith(cachePrefix) || name === cacheName) continue;
        const previous = await (await caches.open(name)).match(cachedUrl);
        if (previous) return previous;
      }
    }
    return fetch(request);
  })());
});
