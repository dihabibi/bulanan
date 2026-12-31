// Supaya aplikasi tetap terbuka tanpa internet. Halaman utama selalu dicoba dari internet dulu, jadi versi baru langsung terpakai.
// Berkas lain namanya ikut berubah kalau isinya berubah (atau memang tetap), jadi cukup diunduh sekali.
var KAS = 'bulanan-1';
self.addEventListener('install', function (e) { e.waitUntil(caches.open(KAS).then(function (c) { return c.addAll(['./', 'manifest.json']); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return k.indexOf('bulanan-') === 0 && k !== KAS; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf(new URL('./', location).pathname) !== 0) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(function (x) { if (x.ok && !u.search) { var y = x.clone(); e.waitUntil(caches.open(KAS).then(function (c) { return c.put('./', y); })); } return x; }).catch(function () { return caches.match('./', { ignoreSearch: true }); })); return; }
  e.respondWith(caches.match(r).then(function (x) { return x || fetch(r).then(function (z) { if (z.ok && z.type === 'basic') { var y = z.clone(); e.waitUntil(caches.open(KAS).then(function (c) { return c.put(r, y); })); } return z; }); }));
});
