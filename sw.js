// 인터넷이 끊겨도 화면은 열리도록 기본 파일만 저장해 둬요.
const CACHE = 'fam-v5';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'store.js', 'pets.js', 'track.js', 'icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 저장소·급식 요청은 그대로
  // 새 버전을 먼저 받고, 안 되면 저장해 둔 것
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(cc => cc.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
