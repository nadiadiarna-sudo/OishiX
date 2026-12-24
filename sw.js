// Network first so updates reach users; cache is the offline fallback
const CACHE = "oshix-a36703a8";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("oshix-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const net = fetch(e.request).then(async (res) => {
    if (res.ok || res.type === "opaque") await (await caches.open(CACHE)).put(e.request, res.clone());
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(e.request, { ignoreSearch: true });
    if (!cached) return net;
    // weak signal at the track: give the network 3 seconds, then use the cached copy
    return Promise.race([net.catch(() => cached), new Promise((ok) => setTimeout(() => ok(cached), 3000))]);
  })());
});
