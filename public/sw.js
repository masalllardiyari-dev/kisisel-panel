// Uygulama kabuğunu saklar; veriler (/api) her zaman sunucudan gelir.
const CACHE = 'panel-v13';
const SHELL = ['/', '/style.css', '/theme.js', '/period.js', '/app.js', '/docs.js', '/when.js', '/search.js', '/report.js', '/manifest.webmanifest', '/icons/icon.svg',
  '/fonts/poppins-Regular.woff2', '/fonts/poppins-Medium.woff2', '/fonts/poppins-SemiBold.woff2'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((x) => x.put(e.request, c))); }
      return r;
    }).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())),
  );
});
// ---------- Bildirim ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* varsayılan metin */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Panelim', { body: d.body || 'Hatırlatmalarınız var.', icon: '/icons/192.png', badge: '/icons/192.png', tag: d.tag || 'gunluk', data: { url: d.url || '/' }, lang: 'tr' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const c = l[0];
    if (!c) return self.clients.openWindow(url);
    c.postMessage({ go: url });
    return c.focus();
  }));
});
