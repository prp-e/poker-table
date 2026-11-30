const cacheName = 'poker-table-v1';
const shell = ['./', './index.html', './style.css', './game.mjs', './engine.mjs', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './cards/back.svg'];
const cards = [...'234567890JQKA'].flatMap(rank => [...'CDHS'].map(suit => `./cards/${rank}${suit}.svg`));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...shell, ...cards])));
});
self.addEventListener('activate', event => {
