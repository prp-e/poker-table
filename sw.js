const cacheName = 'poker-table-v3';
const shell = ['./', './index.html', './style.css', './game.mjs', './engine.mjs', './lesson.mjs', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './cards/back.svg'];
const cards = [...'234567890JQKA'].flatMap(rank => [...'CDHS'].map(suit => `./cards/${rank}${suit}.svg`));
self.addEventListener('install', event => {
  const assets = [...shell, ...cards].map(path => new Request(path, {cache: 'reload'}));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('poker-table-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const request = event.request.mode === 'navigate' ? new URL('./index.html', self.registration.scope) : event.request;
    return await cache.match(request) || fetch(event.request);
  }));
});
