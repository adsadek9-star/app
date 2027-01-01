/* Senny service worker (v57.34: daily notifications on the same worker)
   Lives next to index.html, so its scope is the site's own folder.
   All paths are relative so nothing depends on the domain or subpath.

   Two caches, on purpose:
   - VERSION  (dsp-v57-128) holds index.html and the small app files. It changes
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

   v57.127 — why an upload now takes over by itself. Three holes let a browser stay
   on an old build after new files were uploaded:
   1 a plain fetch() inside a worker is answered by the browser's HTTP cache. So the
     "network-first" paths below were not network-first at all: they served the copy
     Chrome already held and then stored that copy under the NEW cache name. The cache
     said v57.127 and the app.js inside it was the old one. Every shell fetch here now
     revalidates with {cache:'no-cache'} (the server answers 304 when the file did not
     change, so nothing extra is downloaded), and the install step uses {cache:'reload'}.
   2 nothing reloaded the page after a new worker took over, so the page kept running
     the app.js it had already loaded. The activate step below reloads open windows once.
   3 index.html now asks for app.js and styles.css with ?v=<version>, so a new release
     is a new URL and no HTTP cache entry can answer it with the old file.

   To release: change VERSION below, the ?v= on styles.css, app.js and ai.js in index.html,
   the ?v= on the game URL in app.js, and the same four ?v= in SHELL below. Nothing else. */
/* v59.23: the fonts live on our own origin now (see index.html), so the install step precaches
   fonts/fonts.css and its 13 woff2 files: a fresh install is offline-safe with no request to Google.
   The seven ?v= below had been left at 59.19 while index.html asked for 59.22, so the shell was
   precaching URLs the page never requested; both sides are 59.23 now. */
const VERSION = 'dsp-v59-24'; // v59.12: the shell precaches the URLs this release asks for
const LIB_CACHE = 'senny-lib-v1';

// v57.111: the app is three files now, so all three are precached here. A navigation still stores
// index.html as well, which keeps the offline fallback below working.
// v57.127: the two big files carry the release in their URL, exactly as index.html asks for them.
/* v59.8.3/v59.9: this list is now exactly what index.html asks for, at the version it asks for, plus
   the apple-touch-icon with its own ?v=2 and the game URL app.js opens. It used to hold 59.7.2
   while the page asked for 59.8.1, so a fresh install precached files the page never requested and
   opened offline unstyled. Bump these four ?v= with the release, in one pass. */
const SHELL = ['index.html', 'styles.css?v=59.24', 'app.js?v=59.24', 'ai.js?v=59.24', 'chat.js?v=59.24', 'motion.js?v=59.24', 'senny-avatar.js?v=59.24', 'gtag-init.js?v=59.24', 'shell.js?v=59.24', 'fonts/fonts.css?v=59.24', 'senny-game.html?v=59.14', 'fonts/amiri-400-arabic.woff2', 'fonts/amiri-400-latin-ext.woff2', 'fonts/amiri-400-latin.woff2', 'fonts/amiri-700-arabic.woff2', 'fonts/amiri-700-latin-ext.woff2', 'fonts/amiri-700-latin.woff2', 'fonts/cairo-400-900-arabic.woff2', 'fonts/cairo-400-900-latin-ext.woff2', 'fonts/cairo-400-900-latin.woff2', 'fonts/inter-400-800-latin-ext.woff2', 'fonts/inter-400-800-latin.woff2', 'fonts/manrope-800-latin-ext.woff2', 'fonts/manrope-800-latin.woff2', 'manifest.webmanifest', 'sheets.json', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png?v=2'];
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
    // v57.127: {cache:'reload'} takes the file from the network, not from the HTTP cache,
    // so a new version can never precache the previous release's app.js.
    await Promise.allSettled(SHELL.map(async (u) => {
      const res = await fetch(u, { cache: 'reload' });
      if (res && res.ok) await app.put(u, res);
    }));
    /* v59.8.3: the game opens as an iframe navigation, and a navigation is looked up by path only
       (the query is dropped) in the fetch handler below. Store the same file under the bare path as
       well, so a fresh install that opens the game offline gets the game, not index.html. */
    try {
      const game = await app.match('senny-game.html?v=59.14');
      if (game) await app.put('senny-game.html', game);
    } catch (err) { /* the game is still fetched on first open */ }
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
  e.waitUntil((async () => {
    const ks = await caches.keys();
    const stale = ks.filter((k) => k !== VERSION && k !== LIB_CACHE);
    await Promise.all(stale.map((k) => caches.delete(k)));
    await self.clients.claim();
    // v57.127: a window that is already open keeps running the app.js it loaded, even
    // though this worker now controls it. Reload it once so the new files actually run.
    // Only when this is an update (an older cache was just dropped), never on a first
    // visit, so it cannot turn into a reload loop.
    if (!stale.length) return;
    try {
      const wins = await self.clients.matchAll({ type: 'window' });
      if (!wins.length) return;
      await new Promise((r) => setTimeout(r, 1200));
      for (const c of wins) {
        try { const p = c.navigate(c.url); if (p && p.catch) p.catch(() => {}); } catch (err) { /* closed */ }
      }
    } catch (err) { /* ignore */ }
  })());
});

// v57.127: the page asks a freshly installed worker to take over immediately.
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d && (d.type === 'SKIP_WAITING' || d === 'skipWaiting')) self.skipWaiting();
});

function networkFirst(req, cacheName) {
  // v57.127: no-cache revalidates with the server instead of answering from the HTTP
  // cache. A 304 keeps it cheap; a changed file comes down and is stored.
  return fetch(req, { cache: 'no-cache' }).then((res) => {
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
    /* v59.4: each page keeps its own key. This branch used to store EVERY navigation under
       'index.html', so opening the game while online replaced the cached app shell with the game,
       and offline the game navigation fell back to the app. */
    const pageKey = (url.pathname.split('/').pop() || 'index.html');
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(pageKey, copy));
        }
        return res;
      }).catch(() => caches.match(pageKey).then((m) => m || caches.match('index.html')))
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
