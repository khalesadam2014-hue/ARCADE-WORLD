const CACHE = 'naw-v1';
const ASSETS = [
  './',
  './index.html',
  './css/themes.css',
  './css/style.css',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './js/main.js',
  './js/ui.js',
  './js/qr.js',
  './js/audio.js',
  './js/storage.js',
  './js/settings.js',
  './js/i18n.js',
  './js/home.js',
  './js/profile.js',
  './js/profile-view.js',
  './js/leaderboard.js',
  './js/duel.js',
  './js/games/index.js',
  './js/games/shell.js',
  './js/games/games-a.js',
  './js/games/games-b.js',
  './js/games/games-c.js',
  './js/games/games-d.js',
  './js/games/games-e.js',
  './js/games/games-f.js',
  './js/quiz/quiz.js',
  './js/quiz/cats.js',
  './js/quiz/data.js',
  './js/quiz/data-a.js',
  './js/quiz/data-b.js',
  './js/quiz/data-c.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && new URL(req.url).origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
