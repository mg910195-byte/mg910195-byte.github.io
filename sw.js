const CACHE = "salaty-v38";
const FILES = ["./", "./index.html", "./app.js", "./data.js", "./manifest.json", "./privacy.html",
  "./icon-192.png", "./icon-512.png", "./maskable-512.png",
  "./quran-ui.js", "./features.js", "./chat.js", "./design.js", "./design-data.js", "./extras.js", "./img/logo-d.webp", "./img/logo-n.webp", "./img/scene-d.webp", "./img/scene-n.webp", "./img/share-tpl.webp", "./img/share-orn.png", "./img/share-ros.png", "./img/soc-fb.webp", "./img/soc-ig.webp", "./img/soc-tt.webp", "./img/doves-d0.webp", "./img/doves-d1.webp", "./img/doves-d2.webp", "./img/doves-n0.webp", "./img/doves-n1.webp", "./quran.js", "./reciters.js", "./AmiriQuran.ttf", "./style.css", "./Vazirmatn.woff2", "./hero-bg.webp", "./hero-bg-day.webp", "./img/hero-night.webp", "./img/quran-d.webp", "./img/quran-n.webp", "./img/compass-d.webp", "./img/compass-n.webp", "./img/lantern-d.webp", "./img/lantern-n.webp", "./img/moon-d.webp", "./img/moon-n.webp", "./img/tasbih-d.webp", "./img/tasbih-n.webp"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith("quran-audio")).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // التلاوات بتتحمل لوحدها
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow("./");
  }));
});
