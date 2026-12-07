/* Offline cache for the app shell and the shared engines. Bump CACHE when files change. */
var CACHE = 'sec-app-v1';
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/i18n.js',
  './js/model.js',
  './js/assistant.js',
  './js/app.js',
  '../shared/icons.js',
  '../shared/content.js',
  '../shared/habits.js',
  '../shared/stretches.js',
  '../shared/figures.css',
  '../shared/pose.js',
  '../shared/posture.js',
  '../shared/deskcheck.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

// Same-origin files: network first, cache as offline fallback. Other origins
// (fonts, the pose model) are left to the browser.
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(event.request).then(function (hit) { return hit || caches.match('./index.html'); });
  }));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (list) {
    if (list.length) return list[0].focus();
    return self.clients.openWindow('./index.html#/coach');
  }));
});
