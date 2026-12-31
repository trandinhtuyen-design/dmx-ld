// Service worker DMX L&D: mở nhanh, dùng được khi mất mạng, và TỰ CẬP NHẬT khi có bản mới.
// Giao diện luôn lấy bản mới nhất từ mạng (không dùng bộ nhớ đệm trình duyệt); chỉ khi mất mạng mới dùng bản đã lưu.
const CACHE = 'dmxld-v12';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // API (POST) luôn đi thẳng lên mạng
  const url = new URL(req.url);
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('version.json')) return;   // luôn hỏi mạng
    // Giao diện: luôn lấy bản mới trên mạng (no-store), mất mạng thì dùng bản đã lưu
    e.respondWith(fetch(req.url, {cache: 'no-store', credentials: 'same-origin'}).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
  } else {
    // Font chữ: dùng bản đã lưu, cập nhật ngầm
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
