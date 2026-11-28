// Phylo service worker. Bump CACHE_VERSION on every deploy (A's deploy checklist).
const CACHE_VERSION = 'phylo-v2-1';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'animals.json', 'taxons.json', 'data/pool.json',
  'src/main.js',
  'src/engine/index.js', 'src/engine/rng.js', 'src/engine/taxonomy.js', 'src/engine/feedback.js', 'src/engine/candidates.js',
  'src/engine/search.js', 'src/engine/game.js', 'src/engine/daily.js', 'src/engine/data.js', 'src/engine/hints.js', 'src/engine/tree.js',
  'src/ui/index.js',
  'src/meta/index.js', 'src/meta/storage.js', 'src/meta/stats.js', 'src/meta/streak.js', 'src/meta/archive.js', 'src/meta/share.js',
  'src/meta/settings.js', 'src/meta/a11y.js', 'src/meta/export.js', 'src/meta/pwa.js',
  'src/styles/tokens.css', 'src/styles/base.css', 'src/styles/components.css', 'src/styles/themes.css',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
];
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const scheduleUrls = () => { const n = new Date(); return [0, 1].map((i) => `data/schedule/${monthKey(new Date(n.getFullYear(), n.getMonth() + i, 1))}.json`); };
const isData = (u) => /\.json$/.test(u.pathname) || u.pathname.endsWith('.webmanifest');
const isImg = (u) => u.pathname.includes('/img/');

// Tolerant precache: a missing optional file must not break install.
async function precache() {
  const cache = await caches.open(CACHE_VERSION);
  await Promise.all([...SHELL, ...scheduleUrls()].map(async (p) => {
    try { const r = await fetch(new Request(p, { cache: 'reload' })); if (r.ok) await cache.put(new URL(p, self.registration.scope).href, r); } catch { /* offline/missing */ }
  }));
}

self.addEventListener('install', (e) => { e.waitUntil(precache()); }); // no auto skipWaiting: the update toast asks
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('phylo-') && k !== CACHE_VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

async function cacheFirst(req) {
  const c = await caches.open(CACHE_VERSION); const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
}
async function staleWhileRevalidate(req) {
  const c = await caches.open(CACHE_VERSION); const hit = await c.match(req);
  const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request; const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return; // never touch third-party
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(new URL('index.html', self.registration.scope).href)).then((r) => r || caches.match(new URL('./', self.registration.scope).href)));
  } else if (isImg(u)) e.respondWith(cacheFirst(req));
  else e.respondWith(staleWhileRevalidate(req));   // data + code: SWR (offline-safe, refreshed in background)
});
