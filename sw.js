/* オフラインでも開けるように、サイトのファイルをスマホに保存する
   ・はじめて開いたときに、全ページをまとめて保存
   ・そのあとは保存したものをすぐに出し、ネットにつながっていれば裏で新しくする
   ・入力した内容（localStorage）は、ここでは扱わない（どこにも送らない） */
const VERSION = 'v12-2026-12-26';
const CACHE = 'yameru-' + VERSION;
const FONT_CACHE = 'yameru-fonts';
const FILES = [
  './', 'index.html', 'sim.html', 'money.html', 'before.html', 'paths.html', 'jobs.html',
  'learn.html', 'training.html', 'voices.html', 'share.html', 'about.html', 'q.html', 'q-when.html', 'q-howmuch.html', 'q-savings.html', 'q-kokuho.html', 'q-juminzei.html', 'q-sick.html',
  'site.css', 'fit.js', 'calc.js', 'mine.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('yameru-') && k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* 文字の形（Googleのフォント）：一度読んだら保存して、オフラインでも同じ見た目に */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }
      catch (err) { return hit || Response.error(); }
    }));
    return;
  }

  /* ほかのサイト（ハローワークなど）はそのまま */
  if (url.origin !== location.origin) return;

  /* このサイトのファイル：保存したものをすぐ出し、裏で新しくする */
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error();
    return Response.error();
  }));
});
