// Çevrimdışı açılış: uygulama dosyaları önce ağdan (güncel sürüm), ağ yoksa önbellekten.
// Firebase kütüphanesi sürüme bağlı olduğu için önbellekten. Veriler (Firestore) buradan geçmez.
const CACHE = 'erdem-v1';
const SHELL = ['./', './index.html', './config.js', './boot.js', './firebase-runtime.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
  } else if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => { const cp = n.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return n; })));
  }
});
