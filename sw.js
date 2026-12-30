// Складывает весь тренажёр на устройство и открывает его оттуда
const NAME = 'francais-c8417b9f50', FILES = ["golos/0-0.js", "golos/0-1.js", "golos/0-2.js", "golos/0-3.js", "golos/0-4.js", "golos/0-5.js", "golos/0-6.js", "golos/4-0.js", "golos/4-1.js", "golos/4-2.js", "golos/4-3.js", "golos/4-4.js", "golos/4-5.js", "golos/4-6.js", "index.html", "manifest.json", "proverka.js", "shrifty.css", "shrifty/caveat-latin-500-normal.woff2", "shrifty/golos-text-cyrillic-400-normal.woff2", "shrifty/golos-text-cyrillic-600-normal.woff2", "shrifty/golos-text-latin-400-normal.woff2", "shrifty/golos-text-latin-600-normal.woff2", "shrifty/literata-cyrillic-400-italic.woff2", "shrifty/literata-cyrillic-400-normal.woff2", "shrifty/literata-cyrillic-600-italic.woff2", "shrifty/literata-cyrillic-600-normal.woff2", "shrifty/literata-latin-400-italic.woff2", "shrifty/literata-latin-400-normal.woff2", "shrifty/literata-latin-600-italic.woff2", "shrifty/literata-latin-600-normal.woff2", "zagotovka.js", "znak-180.png", "znak-192.png", "znak-512.png"];
const clean = async r => new Response(await r.blob(), { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME); let i = 0;
  for (const f of FILES) {
    if (!await c.match(f)) { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, await clean(r)) }
    i++; for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage({ i, n: FILES.length });
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('francais-') && k !== NAME) await caches.delete(k); await self.clients.claim() })()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(NAME); return await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }) || fetch(e.request) })());
});
