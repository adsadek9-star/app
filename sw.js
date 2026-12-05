/* Senny service worker (v57.16: heavy files kept out of the release cache)
   Lives next to index.html, so its scope is the site's own folder.
   All paths are relative so nothing depends on the domain or subpath.

   Two caches, on purpose:
   - VERSION  (dsp-v57-18) holds index.html and the small app files. It changes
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

   To release: change VERSION below. Nothing else needs touching. */
const VERSION = 'dsp-v57-23';
const LIB_CACHE = 'senny-lib-v1';

// index.html is not precached here on purpose: every navigation already stores it,
// and precaching it would download the same megabyte twice on a first visit
const SHELL = ['manifest.webmanifest', 'sheets.json', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png'];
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
