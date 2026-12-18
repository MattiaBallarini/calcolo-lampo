// Service worker: l'app funziona offline.
// Strategia: rete prima (così vedi sempre l'ultima versione), cache se sei offline.
// Quando aggiungi file nuovi all'app, aggiungili anche a SHELL e incrementa VERSION.
const VERSION = 'v4';
const CACHE = `calcolo-lampo-${VERSION}`;
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/util.js',
  'js/storage.js',
  'js/sfx.js',
  'js/confetti.js',
  'js/games/index.js',
  'js/games/percentuali.js',
  'js/games/memoria.js',
  'js/games/somme.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;

  e.respondWith(
    // no-cache: chiede sempre al server se c'è una versione nuova (niente attesa della cache HTTP)
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./'))),
  );
});
