// Offline cache for the app shell. Bump VERSION when files change.
const VERSION = 'whist-v229';
const FILES = ['./', 'index.html', 'style.css', 'effects.css', 'i18n-en.js', 'i18n.js', 'firebase-config.js', 'scoring.js', 'stats.js', 'avatars.js', 'effects.js', 'screens.js', 'app.js', 'summary.js', 'cloud.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Other hosts we may cache: fonts, the confetti library and the Firebase SDK files.
// Never the Firebase database/login traffic itself – that must always go live.
const CACHE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'www.gstatic.com'];

self.addEventListener('install', e => {
  // cache: 'reload' = skip the browser's HTTP cache, so a new version never caches old files
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Tapping a notification opens (or focuses) the app on that game.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || '#';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(x => x.url.includes(self.registration.scope));
    if (c) { c.navigate(self.registration.scope + hash).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + hash);
  }));
});
// Network first (so updates arrive), fall back to cache when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin && !CACHE_HOSTS.includes(url.hostname)) return; // e.g. Firestore, login
  e.respondWith(
    // own files: always ask the server if there is something newer (GitHub lets browsers keep files 10 min)
    fetch(url.origin === self.location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
