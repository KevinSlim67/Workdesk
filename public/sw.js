/* Workdesk service worker. It caches nothing but the "not running" page, so updates always come straight from the server
   (a normal refresh is enough after a change). When the server is down, an installed app shows that page instead of a browser error. */
const OFFLINE = '/offline.html';
const CACHE = 'workdesk-offline-v1';

self.addEventListener('install', e => {
   e.waitUntil(caches.open(CACHE).then(c => c.add(OFFLINE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
   e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
   if (e.request.mode !== 'navigate') return;
   e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
