const CACHE = 'elcolab-v202612272024';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/style.css', './css/theme-v2.css', './css/showcase.css',
  './css/device-3d.css', './css/simulator.css',
  './js/app.js', './js/showcase.js', './js/settings.js', './js/ui.js',
  './js/perf.js', './js/device-3d.js', './js/spa.js', './js/simulator.js',
  './js/pwa.js',
  './data/devices.json', './data/settings.json',
  './data/safety.json', './data/quizzes.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES).catch(err => console.warn('SW: some files failed', err)))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached || caches.match('./index.html'));
      return cached || network;
    })
  );
});
