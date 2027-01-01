const CACHE_NAME = 'quran-program-v152';
const PAGES_CACHE = 'quran-mushaf-pages';
const ADHAN_CACHE = 'quran-adhan-audio';
const CONTENT_AUDIO_CACHE = 'quran-content-audio-v2'; // v89 : purge le cache v1, qui pouvait contenir des plages partielles
const ICONS_CACHE = 'quran-islamicons-v1';
const WARSH_CACHE = 'quran-warsh-v1';
const HAFS_CACHE = 'quran-hafs-v1';
const ASBAHANI_CACHE = 'quran-asbahani-v2';
const SHATIBIYYA_CACHE = 'quran-shatibiyya-v1';
const RECITERS_CACHE = 'quran-reciters-v1';
const FONTS_CACHE = 'quran-fonts-v1';
const CONTENT_AUDIO_MAX_BYTES = 200 * 1024 * 1024; // v100 : plafond du cache audio (ruqya ~109 Mo incluse)
const CORE_ICONS = [
  './icons/islamicons/adhan.svg',
  './icons/islamicons/adhan-off.svg',
  './icons/islamicons/asr.svg',
  './icons/islamicons/ayah-search.svg',
  './icons/islamicons/ayah-translation.svg',
  './icons/islamicons/dhuhr.svg',
  './icons/islamicons/dua.svg',
  './icons/islamicons/dua-palms.svg',
  './icons/islamicons/fajr.svg',
  './icons/islamicons/fiqh-book.svg',
  './icons/islamicons/hifz.svg',
  './icons/islamicons/isha.svg',
  './icons/islamicons/islamic-library.svg',
  './icons/islamicons/jumaa.svg',
  './icons/islamicons/kaaba.svg',
  './icons/islamicons/khatm.svg',
  './icons/islamicons/maghrib.svg',
  './icons/islamicons/map-pin-kaaba.svg',
  './icons/islamicons/mosque.svg',
  './icons/islamicons/prayer-beads.svg',
  './icons/islamicons/prayer-mat.svg',
  './icons/islamicons/prayer-times.svg',
  './icons/islamicons/prayer-tracker.svg',
  './icons/islamicons/prayer-tracker-check.svg',
  './icons/islamicons/qibla-arrow.svg',
  './icons/islamicons/qibla-compass.svg',
  './icons/islamicons/quran.svg',
  './icons/islamicons/quran-open.svg',
  './icons/islamicons/rehal.svg',
  './icons/islamicons/ruqyah.svg',
  './icons/islamicons/scholar.svg',
  './icons/islamicons/sunrise.svg',
  './icons/islamicons/tawhid.svg',
  './icons/islamicons/tilawa.svg',
  './icons/islamicons/user-beard.svg',
  './icons/islamicons/wird.svg'
];
const RECITER_PHOTOS = [
  './reciters/abdelaziz-sheim.jpg',
  './reciters/abdelmoujib-benkirane.jpg',
  './reciters/abdulbasit-abdulsamad.jpg',
  './reciters/abdullah-juhani.jpg',
  './reciters/abdulrahman-sudais.jpg',
  './reciters/abubakr-shatri.jpg',
  './reciters/ahmad-ajmi.jpg',
  './reciters/ahmad-deeban.jpg',
  './reciters/ahmed-al-haddad.jpg',
  './reciters/ahmed-al-maasrawi.jpg',
  './reciters/ali-hudhaifi.jpg',
  './reciters/ali-jaber.jpg',
  './reciters/bandar-baleela.jpg',
  './reciters/fares-abbad.jpg',
  './reciters/hani-rifai.jpg',
  './reciters/hicham-lharraz.jpg',
  './reciters/ibrahim-dosari.jpg',
  './reciters/idrees-abkar.jpg',
  './reciters/khalid-jalil.jpg',
  './reciters/laayoun-kouchi.jpg',
  './reciters/maher-muaiqly.jpg',
  './reciters/mahmoud-banna.jpg',
  './reciters/mahmoud-husary.jpg',
  './reciters/mishary-alafasy.jpg',
  './reciters/mnswr-blhaj.jpg',
  './reciters/muhammad-abdulkareem.jpg',
  './reciters/muhammad-ayyub.jpg',
  './reciters/muhammad-iraoui.jpg',
  './reciters/muhammad-karim-saeed-rajeh.jpg',
  './reciters/muhammad-minshawi.jpg',
  './reciters/muhammad-saayed.jpg',
  './reciters/mustapha-gharbi.jpg',
  './reciters/nasser-qatami.jpg',
  './reciters/omar-kazabri.jpg',
  './reciters/rachid-belalia.jpg',
  './reciters/rachid-ifrad.jpg',
  './reciters/saad-ghamdi.jpg',
  './reciters/salah-budair.jpg',
  './reciters/salah-bukhatir.jpg',
  './reciters/saud-shuraim.jpg',
  './reciters/toufik-khouzai.jpg',
  './reciters/yassen-jazairi.jpg',
  './reciters/yasser-dosari.jpg',
  './reciters/younes-souilass.jpg'
];
const ASSETS = [
  './',
  './index.html',
  './style-new.css',
  './icons/islamicons.css',
  './interaction-logic.js',
  './js/i18n.js',
  './js/core.js',
  './js/prayer.js',
  './js/content.js',
  './js/game.js',
  './js/home.js',
  './js/reciters.js',
  './js/readers.js',
  './js/reader-image.js',
  './js/screens.js',
  './js/app-core.js',
  './prayer-methods-config.js',
  './vendor/adhan.umd.min.js',
  './vendor/country-coder.iife.min.js',
  './manifest.json',
  './content/data/content_v84.json',
  './content/data/audio-manifest-v1.json',
  './content/data/audio-report-v1.md',
  './icons/qurani-logo-180-v105.png',
  './icons/qurani-logo-192-v105.png',
  './icons/qurani-logo-512-v105.png',
];
const DEFAULT_ADHAN = './Adhan%20mp3/azan1.mp3';

self.addEventListener('install', (event) => {
  // v117 : activation IMMÉDIATE (skipWaiting + clients.claim à
  // l'activate, purge des anciens caches quran-program-*). Avant, la
  // nouvelle version attendait un clic sur « تحديث » : sur iPhone
  // standalone, l'ancien service worker servait l'ancien js/i18n.js en
  // cache-first pendant que index.html (network-first) était déjà le
  // nouveau — versions mélangées, correctifs annoncés jamais reçus
  // (bug langue YASS). L'app recharge une fois sur controllerchange
  // (app-core) : jamais de mélange durable, données locales intactes.
  self.skipWaiting();
  event.waitUntil(Promise.all([
    // Pré-cache tolérant : un fichier qui échoue ne bloque jamais la mise
    // à jour. cache:'reload' contourne le cache HTTP (GitHub Pages
    // max-age=600) pour ne jamais précacher un ancien fichier.
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(ASSETS.map(async (asset) => {
        try { await cache.add(new Request(asset, { cache: 'reload' })); }
        catch (e) { try { await cache.add(asset); } catch (_) {} }
      }));
    }),
    caches.open(ICONS_CACHE).then(async (cache) => {
      const missing = [];
      for (const icon of CORE_ICONS) {
        if (!(await cache.match(icon))) missing.push(icon);
      }
      await Promise.all(missing.map((icon) => cache.add(icon).catch(() => {})));
    }),
    caches.open(ADHAN_CACHE).then((cache) => cache.add(DEFAULT_ADHAN).catch(() => {})),
    caches.open(RECITERS_CACHE).then(async (cache) => {
      const missing = [];
      for (const photo of RECITER_PHOTOS) {
        if (!(await cache.match(photo))) missing.push(photo);
      }
      await Promise.all(missing.map((photo) => cache.add(photo).catch(() => {})));
    })
  ]));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => (key.startsWith('quran-program-') && key !== CACHE_NAME) || (key.startsWith('quran-content-audio-') && key !== CONTENT_AUDIO_CACHE)).map((key) => caches.delete(key))))
      .then(() => caches.open(PAGES_CACHE).then((cache) => cache.keys().then((reqs) => Promise.all(reqs.filter((r) => /\/pages_asbahani\/\d{3}\.webp$/.test(new URL(r.url).pathname)).map((r) => cache.delete(r))))).catch(() => {}))
      .then(() => caches.open(PAGES_CACHE).then((cache) => cache.keys().then((reqs) => Promise.all(reqs.filter((r) => /\/pages_shatibiyya\/\d{3}\.webp$/.test(new URL(r.url).pathname)).map((r) => cache.delete(r))))).catch(() => {}))
      .then(() => caches.open(PAGES_CACHE).then((cache) => cache.keys().then((reqs) => Promise.all(reqs.filter((r) => /\/pages_tajwid\/\d{3}\.webp$/.test(new URL(r.url).pathname)).map((r) => cache.delete(r))))).catch(() => {}))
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

/* v100 : plafond du cache audio. Avant chaque ajout, on évince les entrées
   les plus anciennes (ordre d'insertion Cache Storage) jusqu'à repasser sous
   le plafond, sans jamais toucher à la progression (localStorage). Les
   échecs sont journalisés, jamais silencieux, et ne cassent pas la lecture. */
async function trimContentAudioCache(cache, incomingBytes) {
  try {
    const reqs = await cache.keys();
    let total = 0;
    const sized = [];
    for (const req of reqs) {
      let size = 0;
      try {
        const res = await cache.match(req);
        const len = res ? Number(res.headers.get('content-length')) : 0;
        size = Number.isFinite(len) && len > 0 ? len : 0;
      } catch (e) {}
      sized.push({ req, size });
      total += size;
    }
    let i = 0;
    while (total + (incomingBytes || 0) > CONTENT_AUDIO_MAX_BYTES && i < sized.length) {
      await cache.delete(sized[i].req);
      total -= sized[i].size;
      i++;
    }
    if (i > 0) console.warn('[sw] cache audio : ' + i + ' entrée(s) ancienne(s) évincée(s) pour respecter le plafond');
  } catch (e) {
    console.warn('[sw] trim cache audio impossible', e);
  }
}
async function putContentAudio(cache, request, response) {
  const len = Number(response.headers.get('content-length'));
  await trimContentAudioCache(cache, Number.isFinite(len) ? len : 0);
  const retry = response.clone();
  try {
    await cache.put(request, response);
  } catch (e) {
    console.warn('[sw] cache audio plein, éviction puis nouvel essai', e);
    try {
      const reqs = await cache.keys();
      for (const req of reqs.slice(0, Math.ceil(reqs.length / 2))) await cache.delete(req);
      await cache.put(request, retry);
    } catch (e2) {
      console.warn('[sw] audio non mis en cache (lecture en streaming seulement)', e2);
    }
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // v92 : hôtes CORS interceptés (cache hors-ligne + Range servi depuis le
  // cache), plus les 3 fichiers de ruqya hébergés dans le dépôt (même origine,
  // audio/ruqya/*.mp3, servis en audio/mpeg par GitHub Pages : lisibles iOS).
  // Les GitHub Releases ne sont toujours pas interceptées (302 octet-stream
  // opaque, lecture cassée sur mobile) : plus aucun audio de l'app n'en vient.
  const isLocalRuqya = url.origin === self.location.origin &&
    /\/audio\/ruqya\/ruqyah-(ghamdi|qatami|dosari)\.mp3$/.test(url.pathname);
  const isContentAudio = isLocalRuqya || (url.protocol.startsWith('http') && (
    url.hostname === 'www.hisnmuslim.com' ||
    url.hostname === 'cdn.mp3quran.net' ||
    url.hostname === 'media.way2quran.com' ||
    url.hostname === 'raw.githubusercontent.com' ||
    url.hostname === 'archive.org' || url.hostname.endsWith('.archive.org')
  ) && /\.(mp3|m4a)$/i.test(url.pathname));
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !isContentAudio && !isFont) return;

  if (isFont) {
    event.respondWith((async () => {
      const fontCache = await caches.open(FONTS_CACHE);
      const saved = await fontCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && (response.status === 200 || response.type === 'opaque')) {
          try { await fontCache.put(event.request, response.clone()); } catch (e) { console.warn('[sw] police non mise en cache', e); }
        }
        return response;
      } catch (error) {
        return saved || new Response('', { status: 504 });
      }
    })());
    return;
  }

  if (isContentAudio) {
    // waitUntil enregistré de façon synchrone : le SW reste vivant jusqu'à la fin
    // de la mise en cache, même quand la lecture du média démarre immédiatement.
    let finishCache;
    const cacheGate = new Promise((resolve) => { finishCache = resolve; });
    event.waitUntil(cacheGate);
    event.respondWith((async () => {
      const audioCache = await caches.open(CONTENT_AUDIO_CACHE);
      const saved = await audioCache.match(url.href, { ignoreVary: true });
      const range = event.request.headers.get('range');
      if (saved && range && saved.type !== 'opaque') {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        if (m) {
          const buf = await saved.arrayBuffer();
          const total = buf.byteLength;
          const start = m[1] ? parseInt(m[1], 10) : Math.max(0, total - parseInt(m[2] || '0', 10));
          const end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
          if (start <= end && start < total) {
            return new Response(buf.slice(start, end + 1), {
              status: 206,
              statusText: 'Partial Content',
              headers: {
                'Content-Range': `bytes ${start}-${end}/${total}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': String(end - start + 1),
                'Content-Type': saved.headers.get('Content-Type') || 'audio/mpeg'
              }
            });
          }
        }
      }
      if (saved) { finishCache(); return saved; }
      try {
        const response = await fetch(event.request);
        // v89 : ne mettre en cache que le fichier COMPLET et lisible.
        // - Réponse opaque (releases GitHub) : impossible de vérifier qu'elle couvre
        //   tout le fichier (une plage Range partielle serait servie comme fichier
        //   entier et casserait la lecture) -> jamais mise en cache, streaming direct.
        // - 206 : seulement si Content-Range couvre tout le fichier (0..total-1),
        //   reconstruit en 200 avec Content-Length ; un chunk partiel n'est jamais caché.
        let toCache = null;
        if (response && response.type !== 'opaque' && response.status === 200 && !range) {
          toCache = response.clone();
        } else if (response && response.type !== 'opaque' && response.status === 206) {
          const cr = /^bytes 0-(\d+)\/(\d+)$/.exec((response.headers.get('content-range') || '').trim());
          if (cr && Number(cr[1]) === Number(cr[2]) - 1) {
            const clone = response.clone();
            toCache = new Response(clone.body, {
              status: 200,
              headers: {
                'Content-Type': clone.headers.get('Content-Type') || 'audio/mpeg',
                'Content-Length': cr[2],
                'Accept-Ranges': 'bytes'
              }
            });
          }
        }
        if (toCache) {
          finishCache(putContentAudio(audioCache, new Request(url.href, { mode: 'cors' }), toCache));
        } else finishCache();
        return response;

      } catch (error) {
        finishCache();
        return saved || new Response('', { status: 504 });
      }
    })());
    return;
  }

  // Le numéro de version doit toujours venir du réseau, jamais du cache
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  // v117 : tout le CODE en network-first (repli cache hors ligne) :
  // index, JS, CSS, JSON. Le cache-first sur js/css servait l'ancien
  // code sous l'ancien service worker malgré version.json à jour.
  const isPage = event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    /\.(?:html|js|css|json)$/.test(url.pathname);

  if (isPage) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // Mushaf images, icons & Adhan audio: persistent caches surviving app updates.
  const isMushafImage = /\/pages_(asbahani|shatibiyya|tajwid|tajwid_v2)\/\d{3}\.(webp|jpg)$/.test(url.pathname);
  const isAdhanAudio = /\/Adhan(%20| )mp3\/azan\d{1,2}\.mp3$/.test(url.pathname);
  const isIconAsset = /\/icons\/islamicons\/[a-z0-9-]+\.svg$/.test(url.pathname);
  const isWarshAsset = /\/warsh\/(data|font)\/[A-Za-z0-9._-]+$/.test(url.pathname);
  const isHafsAsset = /\/hafs\/(data|font)\/[A-Za-z0-9._-]+$/.test(url.pathname);
  const isAsbahaniAsset = /\/asbahani\/(data|font)\/[A-Za-z0-9._-]+$/.test(url.pathname);
  const isShatibiyyaAsset = /\/shatibiyya\/data\/[A-Za-z0-9._-]+$/.test(url.pathname);
  const isReciterPhoto = /\/reciters\/[a-z0-9-]+\.jpg$/.test(url.pathname);

  event.respondWith((async () => {
    if (isIconAsset) {
      const iconCache = await caches.open(ICONS_CACHE);
      const saved = await iconCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await iconCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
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
    if (isWarshAsset) {
      const warshCache = await caches.open(WARSH_CACHE);
      const saved = await warshCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await warshCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
    if (isHafsAsset) {
      const hafsCache = await caches.open(HAFS_CACHE);
      const saved = await hafsCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await hafsCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
    if (isAsbahaniAsset) {
      const asbCache = await caches.open(ASBAHANI_CACHE);
      const saved = await asbCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await asbCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
    if (isShatibiyyaAsset) {
      const shbCache = await caches.open(SHATIBIYYA_CACHE);
      const saved = await shbCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await shbCache.put(event.request, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return new Response('', { status: 504 });
      }
    }
    if (isReciterPhoto) {
      const recCache = await caches.open(RECITERS_CACHE);
      const saved = await recCache.match(event.request);
      if (saved) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200) {
          try { await recCache.put(event.request, response.clone()); } catch (e) {}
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

/* Web Push (iPhone PWA écran d'accueil) : le serveur séparé envoie le
   rappel pré-adhan / la doua à l'heure prévue, app fermée. userVisibleOnly
   oblige à TOUJOURS montrer une notification, même payload invalide ou
   vide : repli قرآني plutôt qu'un push silencieux (iOS révoquerait
   l'abonnement). Le tag = id jour+type+prière, identique au tag local
   app ouverte : pas de doublon si les deux arrivent. */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    try { data = { body: event.data ? event.data.text() : '' }; } catch (_) { data = {}; }
  }
  if (!data || typeof data !== 'object') data = {};
  const title = (typeof data.title === 'string' && data.title.trim()) ? data.title : 'قرآني';
  const body = (typeof data.body === 'string' && data.body.trim()) ? data.body : 'لديك تذكير من قرآني';
  let url = self.registration.scope;
  try {
    const target = new URL(typeof data.url === 'string' && data.url ? data.url : './', self.registration.scope);
    if (target.origin === self.location.origin) url = target.href;
  } catch (e) {}
  /* v152 : notification PETITE compacte, petit artwork bleu nuit/doré
     à côté, pas de grande image plein cadre. */
  const lang = ['ar','fr','en'].includes(data.lang) ? data.lang : 'ar';
  const kind = ['review','prayer','dua','wird','test'].includes(data.kind) ? data.kind
    : (String(data.tag || data.id || '').includes(':review:') ? 'review'
    : String(data.tag || data.id || '').includes(':dua:') ? 'dua' : 'prayer');
  const openTitle = {
    review: lang==='fr' ? 'Ouvrir la révision' : lang==='en' ? 'Open review' : 'افتح المراجعة',
    prayer: lang==='fr' ? 'Ouvrir la prière' : lang==='en' ? 'Open prayer' : 'افتح الصلاة',
    dua: lang==='fr' ? 'Ouvrir le doua' : lang==='en' ? 'Open dua' : 'افتح الدعاء',
    wird: lang==='fr' ? 'Ouvrir mon wird' : lang==='en' ? 'Open my wird' : 'افتح وردي',
    test: lang==='fr' ? 'Ouvrir قرآني' : lang==='en' ? "Open Qur'ani" : 'افتح قرآني'
  }[kind];
  const opts = {
    body,
    icon: 'data:image/png;base64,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',
    badge: './icons/qurani-logo-192-v105.png',
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    lang,
    vibrate: [70, 40, 70],
    timestamp: Date.now(),
    actions: [
      { action: 'open', title: openTitle },
      { action: 'later', title: lang==='fr' ? 'Plus tard' : lang==='en' ? 'Later' : 'لاحقاً' }
    ],
    data: { url, kind }
  };
  const tag = (typeof data.tag === 'string' && data.tag) ? data.tag
    : (typeof data.id === 'string' && data.id) ? data.id : '';
  if (tag) { opts.tag = tag; opts.renotify = false; }
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'later') return; /* لاحقاً : on ferme, rien d'autre */
  let url = self.registration.scope;
  try {
    const raw = event.notification.data && event.notification.data.url;
    const target = new URL(raw || './', self.registration.scope);
    if (target.origin === self.location.origin) url = target.href;
  } catch (e) {}
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        try {
          if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
            const kind = event.notification.data && event.notification.data.kind;
            if (kind && client.postMessage) client.postMessage({ type: 'qurani-open', kind });
            return client.focus();
          }
        } catch (e) {}
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return undefined;
    })
  );
});
