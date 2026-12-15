/* Senny service worker (v57.34: daily notifications on the same worker)
   Lives next to index.html, so its scope is the site's own folder.
   All paths are relative so nothing depends on the domain or subpath.

   Two caches, on purpose:
   - VERSION  (dsp-v57-111) holds index.html and the small app files. It changes
     with every release, so a new version re-downloads only these.
   - LIB_CACHE (senny-lib-v1) holds pdf.js, tesseract.js, its worker, the wasm
     core and the English language data. Its name never changes with a release,
     so those 8 MB are downloaded once and then never again. A version bump
     leaves this cache completely alone.

   Strategy:
   - Page navigations: network-first, falling back to the cached index.html.
     Online students always get the newest version.
   - /lib/ files: cache-first. They are downloaded on the first visit and then
     served from the device, online or offline.
   - Google Sheet CSVs (docs.google.com gviz) and sheets.json: network-first.
   - Firebase/font CDNs: cache-first so the app boots fast.
   - Everything else on our origin: network-first, cache fallback.

   v57.34: this same worker receives the daily notification. The app hands it to
   firebase-messaging (getToken with this registration), and the push event below
   shows the line the GitHub Action wrote. No second service worker, so nothing
   fights over the scope.

   To release: change VERSION below. Nothing else needs touching. */
const VERSION = 'dsp-v57-111';
const LIB_CACHE = 'senny-lib-v1';

// v57.111: the app is three files now, so all three are precached here. A navigation still stores
// index.html as well, which keeps the offline fallback below working.
const SHELL = ['index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'sheets.json', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png'];
const LIB = [
  './lib/pdf.min.js',
  './lib/pdf.worker.min.js',
  './lib/tesseract.min.js',
  './lib/tesseract.worker.min.js',
  './lib/tesseract-core-simd.wasm.js',
  './lib/eng.traineddata.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const app = await caches.open(VERSION);
    await Promise.allSettled(SHELL.map((u) => app.add(u)));
    // heavy files: only fetch the ones this device does not already hold, so a
    // version bump never re-downloads them
    const lib = await caches.open(LIB_CACHE);
    for (const u of LIB) {
      const hit = await lib.match(u);
      if (!hit) { try { await lib.add(u); } catch (err) { /* retried on first use */ } }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== LIB_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req, cacheName) {
  return fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) {
      const copy = res.clone();
      caches.open(cacheName).then((c) => c.put(req, copy));
    }
    return res;
  }).catch(() => caches.match(req).then((m) => {
    if (m) return m;
    throw new Error('offline and not cached');
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // page navigations: fresh when online, cached shell when offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('index.html', copy));
        }
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  // v57.16: pdf.js, tesseract.js, the wasm core and the language data live in
  // their own cache that a release never clears
  if (url.origin === location.origin && url.pathname.indexOf('/lib/') >= 0) {
    e.respondWith(
      caches.open(LIB_CACHE).then((c) => c.match(req).then((m) => m || fetch(req).then((res) => {
        if (res && res.ok) c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  // the year's Google Sheet CSV + the sheets manifest: fresh data when online
  if (url.hostname === 'docs.google.com' || url.pathname.endsWith('sheets.json')) {
    e.respondWith(networkFirst(req, VERSION));
    return;
  }

  // versioned CDN files (firebase compat, fonts): cache-first
  if (url.hostname === 'www.gstatic.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then((m) => m || fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  // everything else on our origin: network-first, cache fallback
  if (url.origin === location.origin) {
    e.respondWith(networkFirst(req, VERSION));
  }
});

/* ---- v57.34: the daily notification ---- */
// The GitHub Action sends a data-only message: { title, body }. FCM wraps it in a
// push event whose data is JSON. Nothing personal is kept here: the text is shown
// once and dropped.
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (err) { p = {}; }
  const n = (p && p.notification) || {};
  const d = (p && p.data) || {};
  const title = n.title || d.title || 'سِنّي';
  const body = n.body || d.body || '';
  if (!body) return;
  e.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    dir: d.lang === 'en' ? 'ltr' : 'rtl',
    lang: d.lang === 'en' ? 'en' : 'ar',
    tag: 'senny-daily',
    renotify: false,
    data: { url: './' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./');
  })());
});
