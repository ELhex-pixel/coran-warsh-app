const CACHE_NAME = 'quran-program-v168';
const PAGES_CACHE = 'quran-mushaf-pages';
const ADHAN_CACHE = 'quran-adhan-audio-v2'; // v167 : purge l'ancien cache (reponses pleines servies aux Range iOS)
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
      .then((keys) => Promise.all(keys.filter((key) => (key.startsWith('quran-program-') && key !== CACHE_NAME) || (key.startsWith('quran-content-audio-') && key !== CONTENT_AUDIO_CACHE) || (key.startsWith('quran-adhan-audio') && key !== ADHAN_CACHE)).map((key) => caches.delete(key))))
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
      /* v167 : iOS Safari demande l'audio en Range (bytes=0-...) ; lui
         renvoyer la reponse PLEINE 200 du cache casse la lecture dans la
         PWA. On sert donc de vraies tranches 206 depuis le fichier complet
         en cache, comme pour l'audio de contenu. */
      const audioCache = await caches.open(ADHAN_CACHE);
      const saved = await audioCache.match(url.href, { ignoreVary: true });
      const range = event.request.headers.get('range');
      if (saved && range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        if (m) {
          const buf = await saved.arrayBuffer();
          const total = buf.byteLength;
          if (total > 10000) {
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
          } else {
            await audioCache.delete(url.href).catch(() => {});
          }
        }
      }
      if (saved && !range) return saved;
      try {
        const response = await fetch(event.request);
        if (response && response.status === 200 && !range) {
          try { await audioCache.put(url.href, response.clone()); } catch (e) {}
        }
        return response;
      } catch (error) {
        return saved || new Response('', { status: 504 });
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
  const cleanNotifText = (value) => String(value || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|dev|app|fr)(?:\/\S*)?/gi, '')
    .replace(/\s{2,}/g, ' ').trim();
  const title = cleanNotifText(data.title) || 'قرآني';
  const body = cleanNotifText(data.body) || 'لديك تذكير من قرآني';
  let url = self.registration.scope;
  try {
    const target = new URL(typeof data.url === 'string' && data.url ? data.url : './', self.registration.scope);
    if (target.origin === self.location.origin) url = target.href;
  } catch (e) {}
  /* v154 : notification PETITE compacte pour vrai téléphone : logo
     officiel 512 entier, grand et net à gauche, sans rognage. */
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
    icon: new URL('./icons/qurani-logo-512-v105.png', self.registration.scope).href,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    lang,
    data: { url, kind }
  };
  const tag = (typeof data.tag === 'string' && data.tag) ? data.tag
    : (typeof data.id === 'string' && data.id) ? data.id : '';
  if (tag) {
    opts.tag = tag;
    /* v159 : tag regroupé par prière ; seul l'adhan re-alerte
       (renotify) en remplaçant le rappel, doua/remplacement silencieux. */
    opts.renotify = true; /* v164 : chaque rappel/adhan/doua ré-alerte sur vrai téléphone */
  }
  /* v166 demande YASS : vibration ET son de notification sur TOUTES
     (rappel, adhan, doua, مراجعة, test), jamais silencieuses. */
  opts.vibrate = [200,100,200];
  opts.silent = false;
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
