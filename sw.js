// Offline support for the clinic inventory app.
// Bump VERSION whenever index.html changes so phones and PCs pick up the update.
const VERSION = 'clinic-inv-v23';
const SHELL = ['./', './index.html', './smart-voice.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // cloud sync, AI, CDN: always live network
  if (url.pathname.includes('/pricing/')) return;          // pricing app lives in its own folder: never cache it as the inventory page
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    // network first so updates arrive; fall back to cache when offline
    // only the app page itself is saved as the offline copy (side pages like voice-test.html must not replace it)
    const isApp = /\/(index\.html)?$/.test(url.pathname);
    e.respondWith(fetch(req).then(r => { if (isApp && r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); } return r; })
      .catch(() => isApp ? caches.match('./index.html') : caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});

// tapping a notification brings the app to the front (or opens it)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.includes('/clinic-inventory/') && !c.url.includes('/pricing/') && 'focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
