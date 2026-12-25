const CACHE_NAME = 'quran-program-v18';
const PAGES_CACHE = 'quran-mushaf-pages';
const ADHAN_CACHE = 'quran-adhan-audio';
const ASSETS = [
  './',
  './index.html',
  './style-new.css',
  './interaction-logic.js',
  './app-new.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
const DEFAULT_ADHAN = './Adhan%20mp3/azan1.mp3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.all([
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)),
    caches.open(ADHAN_CACHE).then((cache) => cache.add(DEFAULT_ADHAN).catch(() => {}))
  ]));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('quran-program-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.status === 200) {
      try { await cache.put(request, response.clone()); } catch (e) {}
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isPage = event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.endsWith('/sw.js');

  if (isPage) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // Mushaf images & Adhan audio: persistent caches surviving app updates.
  const isMushafImage = /\/pages_(asbahani|tajwid|shatibiyya)\/\d{3}\.webp$/.test(url.pathname);
  const isAdhanAudio = /\/Adhan(%20| )mp3\/azan\d{1,2}\.mp3$/.test(url.pathname);

  event.respondWith((async () => {
    if (isAdhanAudio) {
      const audioCache = await caches.open(ADHAN_CACHE);
      const saved = await audioCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await audioCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
    const pageCache = await caches.open(PAGES_CACHE);
    if (isMushafImage) {
      const saved = await pageCache.match(event.request);
      if (saved) return saved;
    }
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response && response.status === 200) {
        try { await (isMushafImage ? pageCache : cache).put(event.request, response.clone()); } catch (e) {}
      }
      return response;
    } catch (error) {
      return cached || new Response('', { status: 504 });
    }
  })());
});
