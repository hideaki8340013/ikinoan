// 息の庵 サービスワーカー(電波がなくても動くようにする仕組み)
// 更新するときは VERSION の番号を上げる
const VERSION = 'ikinoan-v59';
const GM_CACHE = 'ikinoan-gm'; // 誘導瞑想の声(名前が中身で決まるので、版が変わっても使い回す)
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png', './gestalt-q.mp3', './gestalt-q2.mp3', './gestalt-3zones.jpg', './voice-suu.mp3', './voice-hai.mp3', './voice-tome.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== GM_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // ページ本体:ネット優先、つながらないときは保存分
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // 誘導瞑想の声:保存分優先(専用の保存場所)
  if (url.origin === location.origin && /\/gm[^/]*\//.test(url.pathname)) {
    e.respondWith(caches.open(GM_CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  // 同じサイトのファイルとGoogleフォント:保存分優先
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
