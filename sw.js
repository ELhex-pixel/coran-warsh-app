const CACHE_NAME = 'quran-program-v91';
const PAGES_CACHE = 'quran-mushaf-pages';
const ADHAN_CACHE = 'quran-adhan-audio';
const CONTENT_AUDIO_CACHE = 'quran-content-audio-v2'; // v89 : purge le cache v1, qui pouvait contenir des plages partielles
const ICONS_CACHE = 'quran-islamicons-v1';
const WARSH_CACHE = 'quran-warsh-v1';
const HAFS_CACHE = 'quran-hafs-v1';
const ASBAHANI_CACHE = 'quran-asbahani-v2';
const SHATIBIYYA_CACHE = 'quran-shatibiyya-v1';
const RECITERS_CACHE = 'quran-reciters-v1';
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
const ICON_ASSETS = [
  './icons/islamicons.css',
  // BEGIN_ISLAMICONS
  './icons/islamicons/adhan.svg',
  './icons/islamicons/adhan-off.svg',
  './icons/islamicons/adhkar-drink.svg',
  './icons/islamicons/adhkar-drink-arc.svg',
  './icons/islamicons/adhkar-evening.svg',
  './icons/islamicons/adhkar-evening-arc.svg',
  './icons/islamicons/adhkar-food.svg',
  './icons/islamicons/adhkar-food-arc.svg',
  './icons/islamicons/adhkar-morning.svg',
  './icons/islamicons/adhkar-morning-arc.svg',
  './icons/islamicons/adhkar-prayer.svg',
  './icons/islamicons/adhkar-prayer-arc.svg',
  './icons/islamicons/adhkar-sleep.svg',
  './icons/islamicons/adhkar-sleep-arc.svg',
  './icons/islamicons/adhkar-travel.svg',
  './icons/islamicons/adhkar-travel-arc.svg',
  './icons/islamicons/adhkar-waking.svg',
  './icons/islamicons/adhkar-waking-arc.svg',
  './icons/islamicons/ahkam.svg',
  './icons/islamicons/al-aqsa-mosque.svg',
  './icons/islamicons/al-aqsa-mosque-dome.svg',
  './icons/islamicons/al-aqsa-mosque-filled.svg',
  './icons/islamicons/al-kahf.svg',
  './icons/islamicons/alcohol-bottle-off.svg',
  './icons/islamicons/alcohol-off.svg',
  './icons/islamicons/allah.svg',
  './icons/islamicons/aqidah.svg',
  './icons/islamicons/aqidah-heart.svg',
  './icons/islamicons/arafat.svg',
  './icons/islamicons/asbab-al-nuzul.svg',
  './icons/islamicons/asr.svg',
  './icons/islamicons/ayah.svg',
  './icons/islamicons/ayah-book.svg',
  './icons/islamicons/ayah-meaning.svg',
  './icons/islamicons/ayah-repeat.svg',
  './icons/islamicons/ayah-search.svg',
  './icons/islamicons/ayah-translation.svg',
  './icons/islamicons/ayyam-al-bid.svg',
  './icons/islamicons/ayyam-al-bid-calendar.svg',
  './icons/islamicons/biographies.svg',
  './icons/islamicons/biographies-wide.svg',
  './icons/islamicons/books.svg',
  './icons/islamicons/books-stack.svg',
  './icons/islamicons/camel.svg',
  './icons/islamicons/crescent.svg',
  './icons/islamicons/date-bunch.svg',
  './icons/islamicons/date-palm.svg',
  './icons/islamicons/dates.svg',
  './icons/islamicons/dhuhr.svg',
  './icons/islamicons/diacritics.svg',
  './icons/islamicons/diacritics-off.svg',
  './icons/islamicons/dictionary.svg',
  './icons/islamicons/dictionary-tabs.svg',
  './icons/islamicons/dome.svg',
  './icons/islamicons/dome-of-the-rock.svg',
  './icons/islamicons/drink-off.svg',
  './icons/islamicons/dua.svg',
  './icons/islamicons/dua-palms.svg',
  './icons/islamicons/dua-sitting.svg',
  './icons/islamicons/duha.svg',
  './icons/islamicons/eid-decorations.svg',
  './icons/islamicons/eidi.svg',
  './icons/islamicons/end-of-ayah.svg',
  './icons/islamicons/ewer.svg',
  './icons/islamicons/fajr.svg',
  './icons/islamicons/family.svg',
  './icons/islamicons/fatwa.svg',
  './icons/islamicons/fatwas.svg',
  './icons/islamicons/fidyah.svg',
  './icons/islamicons/fiqh.svg',
  './icons/islamicons/fiqh-book.svg',
  './icons/islamicons/first-third-of-the-night.svg',
  './icons/islamicons/five-pointed-star.svg',
  './icons/islamicons/font-decrease.svg',
  './icons/islamicons/font-decrease-arrow.svg',
  './icons/islamicons/font-increase.svg',
  './icons/islamicons/font-increase-arrow.svg',
  './icons/islamicons/font-size.svg',
  './icons/islamicons/font-size-arrows.svg',
  './icons/islamicons/food-off.svg',
  './icons/islamicons/funeral-prayer.svg',
  './icons/islamicons/genealogy.svg',
  './icons/islamicons/gharib.svg',
  './icons/islamicons/ghusl.svg',
  './icons/islamicons/grammar.svg',
  './icons/islamicons/grammar-sukun.svg',
  './icons/islamicons/hadith.svg',
  './icons/islamicons/hadith-book.svg',
  './icons/islamicons/hadith-books.svg',
  './icons/islamicons/hajj.svg',
  './icons/islamicons/halal.svg',
  './icons/islamicons/halal-scan.svg',
  './icons/islamicons/halaqah.svg',
  './icons/islamicons/halq.svg',
  './icons/islamicons/halq-filled.svg',
  './icons/islamicons/halq-razor.svg',
  './icons/islamicons/halq-wide.svg',
  './icons/islamicons/halq-wide-filled.svg',
  './icons/islamicons/hand-giving.svg',
  './icons/islamicons/handshake.svg',
  './icons/islamicons/haram.svg',
  './icons/islamicons/hashiya.svg',
  './icons/islamicons/hashiya-footnote.svg',
  './icons/islamicons/hifz.svg',
  './icons/islamicons/hifz-brain.svg',
  './icons/islamicons/hijab.svg',
  './icons/islamicons/hijri-calendar.svg',
  './icons/islamicons/iftar.svg',
  './icons/islamicons/ihram.svg',
  './icons/islamicons/ihram-filled.svg',
  './icons/islamicons/ihram-wide.svg',
  './icons/islamicons/ihram-wide-filled.svg',
  './icons/islamicons/inheritance.svg',
  './icons/islamicons/iqama.svg',
  './icons/islamicons/isha.svg',
  './icons/islamicons/islamic-history.svg',
  './icons/islamicons/islamic-history-outline.svg',
  './icons/islamicons/islamic-library.svg',
  './icons/islamicons/islamic-library-upright.svg',
  './icons/islamicons/isnad.svg',
  './icons/islamicons/itikaf.svg',
  './icons/islamicons/jamarat.svg',
  './icons/islamicons/jumaa.svg',
  './icons/islamicons/juz.svg',
  './icons/islamicons/juz-ayah.svg',
  './icons/islamicons/juz-ring.svg',
  './icons/islamicons/kaaba.svg',
  './icons/islamicons/khatm.svg',
  './icons/islamicons/khatm-ayah.svg',
  './icons/islamicons/khutbah.svg',
  './icons/islamicons/lailat-ul-qadr.svg',
  './icons/islamicons/lantern.svg',
  './icons/islamicons/last-ten-nights.svg',
  './icons/islamicons/last-third-of-the-night.svg',
  './icons/islamicons/lawh.svg',
  './icons/islamicons/listening.svg',
  './icons/islamicons/listening-ayah.svg',
  './icons/islamicons/maghrib.svg',
  './icons/islamicons/manuscript.svg',
  './icons/islamicons/manuscript-scroll.svg',
  './icons/islamicons/map-pin-kaaba.svg',
  './icons/islamicons/map-pin-mosque.svg',
  './icons/islamicons/masjid-al-haram.svg',
  './icons/islamicons/matn.svg',
  './icons/islamicons/midnight.svg',
  './icons/islamicons/mihrab.svg',
  './icons/islamicons/mina-tents.svg',
  './icons/islamicons/minaret.svg',
  './icons/islamicons/minbar.svg',
  './icons/islamicons/miswak.svg',
  './icons/islamicons/moon-sighting.svg',
  './icons/islamicons/moon-sighting-telescope.svg',
  './icons/islamicons/mosque.svg',
  './icons/islamicons/mosque-minaret-left.svg',
  './icons/islamicons/mosque-minaret-right.svg',
  './icons/islamicons/muhammad.svg',
  './icons/islamicons/mushbooh.svg',
  './icons/islamicons/narrator-evaluation.svg',
  './icons/islamicons/nikah.svg',
  './icons/islamicons/niqab.svg',
  './icons/islamicons/ornate-parenthesis-left.svg',
  './icons/islamicons/ornate-parenthesis-right.svg',
  './icons/islamicons/orphan-sponsorship.svg',
  './icons/islamicons/pig-off.svg',
  './icons/islamicons/pillars-of-iman.svg',
  './icons/islamicons/pillars-of-iman-gem.svg',
  './icons/islamicons/pillars-of-islam.svg',
  './icons/islamicons/place-of-sajdah.svg',
  './icons/islamicons/poetry.svg',
  './icons/islamicons/pork-off.svg',
  './icons/islamicons/prayer-beads.svg',
  './icons/islamicons/prayer-mat.svg',
  './icons/islamicons/prayer-mat-rolled.svg',
  './icons/islamicons/prayer-times.svg',
  './icons/islamicons/prayer-times-mihrab.svg',
  './icons/islamicons/prayer-tracker.svg',
  './icons/islamicons/prayer-tracker-check.svg',
  './icons/islamicons/prophets-mosque.svg',
  './icons/islamicons/prophets-mosque-filled.svg',
  './icons/islamicons/prophets-mosque-simple-filled.svg',
  './icons/islamicons/qada-fast.svg',
  './icons/islamicons/qada-prayer.svg',
  './icons/islamicons/qari.svg',
  './icons/islamicons/qari-wide.svg',
  './icons/islamicons/qibla-arrow.svg',
  './icons/islamicons/qibla-compass.svg',
  './icons/islamicons/qiyam.svg',
  './icons/islamicons/quran.svg',
  './icons/islamicons/quran-bookmark.svg',
  './icons/islamicons/quran-crescent.svg',
  './icons/islamicons/quran-open.svg',
  './icons/islamicons/quran-ornate.svg',
  './icons/islamicons/quran-ornate-simple.svg',
  './icons/islamicons/quran-search.svg',
  './icons/islamicons/quran-search-open.svg',
  './icons/islamicons/ramadan.svg',
  './icons/islamicons/ramadan-quran.svg',
  './icons/islamicons/rehal.svg',
  './icons/islamicons/riba.svg',
  './icons/islamicons/riba-off.svg',
  './icons/islamicons/rub-el-hizb.svg',
  './icons/islamicons/rub-el-hizb-star.svg',
  './icons/islamicons/ruku.svg',
  './icons/islamicons/ruqyah.svg',
  './icons/islamicons/ruqyah-book.svg',
  './icons/islamicons/sadaqah-box.svg',
  './icons/islamicons/sadaqah-box-note.svg',
  './icons/islamicons/sadaqah-jariyah.svg',
  './icons/islamicons/sadaqah-jariyah-sprout.svg',
  './icons/islamicons/sai.svg',
  './icons/islamicons/salawat.svg',
  './icons/islamicons/scholar.svg',
  './icons/islamicons/scholar-round.svg',
  './icons/islamicons/scholar-round-wide.svg',
  './icons/islamicons/scholar-wide.svg',
  './icons/islamicons/seerah.svg',
  './icons/islamicons/sharh.svg',
  './icons/islamicons/star-and-crescent.svg',
  './icons/islamicons/suhur.svg',
  './icons/islamicons/suhur-alarm.svg',
  './icons/islamicons/sujud.svg',
  './icons/islamicons/sujud-detailed.svg',
  './icons/islamicons/sunrise.svg',
  './icons/islamicons/surah.svg',
  './icons/islamicons/surah-book.svg',
  './icons/islamicons/surah-page.svg',
  './icons/islamicons/tafsir.svg',
  './icons/islamicons/tajweed.svg',
  './icons/islamicons/takbir.svg',
  './icons/islamicons/talbiyah.svg',
  './icons/islamicons/talbiyah-filled.svg',
  './icons/islamicons/talbiyah-wide.svg',
  './icons/islamicons/talbiyah-wide-filled.svg',
  './icons/islamicons/tarawih.svg',
  './icons/islamicons/tasbih-counter.svg',
  './icons/islamicons/tashahhud.svg',
  './icons/islamicons/taslim.svg',
  './icons/islamicons/tawaf.svg',
  './icons/islamicons/tawhid.svg',
  './icons/islamicons/tawhid-side.svg',
  './icons/islamicons/tayammum.svg',
  './icons/islamicons/tayammum-ground.svg',
  './icons/islamicons/tazkiyah.svg',
  './icons/islamicons/tazkiyah-of-the-heart.svg',
  './icons/islamicons/telescope.svg',
  './icons/islamicons/tilawa.svg',
  './icons/islamicons/udhiyah.svg',
  './icons/islamicons/umrah.svg',
  './icons/islamicons/user-beard.svg',
  './icons/islamicons/user-beard-filled.svg',
  './icons/islamicons/user-beard-wide.svg',
  './icons/islamicons/user-beard-wide-filled.svg',
  './icons/islamicons/user-hijab.svg',
  './icons/islamicons/usul.svg',
  './icons/islamicons/waqf.svg',
  './icons/islamicons/water-well.svg',
  './icons/islamicons/wird.svg',
  './icons/islamicons/wudu.svg',
  './icons/islamicons/wudu-hand.svg',
  './icons/islamicons/wudu-hand-tap.svg',
  './icons/islamicons/zakat.svg',
  './icons/islamicons/zakat-al-fitr.svg',
  './icons/islamicons/zakat-calculator.svg',
  './icons/islamicons/zamzam.svg',

  // END_ISLAMICONS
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
  './interaction-logic.js',
  './app-new.js',
  './prayer-methods-config.js',
  './vendor/adhan.umd.min.js',
  './vendor/country-coder.iife.min.js',
  './manifest.json',
  './content/data/content_v84.json',
  './content/data/audio-manifest-v1.json',
  './content/data/audio-report-v1.md',
  './icons/qurani-mushaf-180-v40.png',
  './icons/qurani-mushaf-192-v40.png',
  './icons/qurani-mushaf-512-v40.png'
];
const DEFAULT_ADHAN = './Adhan%20mp3/azan1.mp3';

self.addEventListener('install', (event) => {
  // Activer dès que l'installation aboutit : pas de version bloquée en attente
  self.skipWaiting();
  event.waitUntil(Promise.all([
    // Pré-cache tolérant : un fichier qui échoue ne bloque jamais la mise à jour
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(ASSETS.map((asset) => cache.add(asset).catch(() => {})));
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

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // v90 : seuls les hôtes CORS sont interceptés (cache hors-ligne + Range servi
  // depuis le cache). Les fichiers GitHub Releases (أذكار متواصلة، رقية) ne sont
  // PLUS interceptés : github.com répond 302 vers release-assets (octet-stream,
  // attachment, sans CORS), et renvoyer cette réponse opaque partielle (Range)
  // via respondWith cassait la lecture sur Chrome Android / WebView. Sans
  // interception, le navigateur gère redirection + Range nativement en streaming.
  // Conséquence assumée : ces gros fichiers ne sont plus disponibles hors-ligne.
  const isContentAudio = url.protocol.startsWith('http') && (
    url.hostname === 'www.hisnmuslim.com' ||
    url.hostname === 'server8.mp3quran.net' ||
    url.hostname === 'raw.githubusercontent.com' ||
    url.hostname === 'archive.org' || url.hostname.endsWith('.archive.org')
  ) && /\.(mp3|m4a)$/i.test(url.pathname);
  if (url.origin !== self.location.origin && !isContentAudio) return;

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
          finishCache(audioCache.put(new Request(url.href, { mode: 'cors' }), toCache).catch(() => {}));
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

  const isPage = event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.endsWith('/sw.js');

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
