// Service Worker – läuft im Hintergrund und macht die App offline-fähig.
//
// Idee: Beim ersten Öffnen werden alle App-Dateien in einen Cache gelegt.
// Danach kommt die App aus dem Cache – auch ohne Empfang – und wird im
// Hintergrund aktualisiert, wenn Internet da ist.
//
// WICHTIG: Bei jeder Änderung an App-Dateien VERSION erhöhen, damit
// iPhones die neue Version laden.

const VERSION = 'gym-v17';

// Die "App-Hülle": alles, was zum Starten nötig ist
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/config.js',
  './js/supabase.js',
  './js/ui.js',
  './js/data.js',
  './js/store.js',
  './js/sync.js',
  './js/progress.js',
  './js/sharing.js',
  './js/sortable.js',
  './js/views/login.js',
  './js/views/tabs.js',
  './js/views/plan.js',
  './js/views/training.js',
  './js/views/common.js',
  './js/views/overview.js',
  './js/views/widget.js',
  './js/views/share.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
];

// 1) Installieren: App-Hülle in den Cache legen
self.addEventListener('install', (event) => {
  event.waitUntil(
    // cache: 'reload' = am Browser-Zwischenspeicher vorbei direkt vom Server
    // holen, damit wirklich die neue Version im Cache landet.
    caches.open(VERSION).then((cache) =>
      cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
  self.skipWaiting(); // neue Version sofort aktivieren
});

// 2) Aktivieren: alte Cache-Versionen löschen
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 3) Jede Anfrage abfangen
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;            // Schreiben nie aus dem Cache
  const url = new URL(req.url);

  // Datenbank-Anfragen (Supabase) NICHT cachen – offline arbeitet die App
  // mit ihrem eigenen Speicher (js/store.js) und gleicht später ab (js/sync.js).
  if (url.hostname.endsWith('.supabase.co')) return;

  // Eigene Dateien + Bibliothek vom CDN:
  // "stale-while-revalidate" = sofort aus dem Cache antworten (schnell,
  // offline-fähig) und parallel die neueste Version für das nächste Mal holen.
  const sameOrigin = url.origin === self.location.origin;
  const isLibrary = url.hostname === 'cdn.jsdelivr.net';
  if (!sameOrigin && !isLibrary) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: sameOrigin });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);                  // offline → Cache
      return cached || network;
    })
  );
});
