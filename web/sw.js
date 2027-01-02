// Önce ağ, olmazsa önbellek: güncellemeler hemen gelir, oyun çevrimdışı da açılır.
const CACHE = 'vetegg-28';
const FILES = ['./', 'index.html', 'oyun.html', 'site/site.css', 'site/site.js', 'manifest.webmanifest', 'css/font.css', 'css/style.css', 'js/app.js', 'js/arkadas.js', 'js/art.js', 'js/bahce.js', 'js/balkon.js', 'js/cat3d.js', 'js/engine.js', 'js/foto.js', 'js/klinik.js', 'js/kontrol.js', 'js/kurtarma.js', 'js/market.js', 'js/misafir.js', 'js/muayene.js', 'js/ota.js', 'js/operasyon.js', 'js/oyun.js', 'js/pwa.js', 'js/sesler.js', 'js/sound.js', 'js/stage3d.js', 'js/store.js', 'js/three.js',
  'fonts/baloo2-latin.woff2', 'fonts/baloo2-latin-ext.woff2', 'ses/ses-17284966.mp3', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png'];
const OURS = new Set(FILES.map(f => new URL(f, self.location).href));
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vetegg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  // Yalnızca oyun dosyaları; api, yönetim paneli ve gizlilik gibi sayfalar hiç önbelleğe alınmaz.
  if (e.request.method !== 'GET' || !OURS.has(u.href)) return;
  // no-cache: sunucu dosyaya uzun ömür verse de yenisi sorulur, değişmediyse yeniden inmez.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(u.href, copy))); }
    return r;
  }).catch(() => caches.match(u.href).then(r => r ?? Response.error())));
});
