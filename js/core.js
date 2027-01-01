/* ==========================================================================
   js/core.js — Noyau : constantes, pays/villes, contenu Dalail, bus audio central, mini-lecteur de contenu, البث المباشر, normalisation de state.nx.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';


const NX_KAABA = { lat: 21.422487, lon: 39.826206 };
const NX_ADHAN_COUNT = 15;
const QuranInteraction = window.QuranInteraction;
let nxQiblaHapticArmed = true;
let nxQiblaAligned = false;
let nxHeroQibla = false;
let nxHeroQiblaAligned = false;
let nxHeroQiblaArmed = true;
let nxHeroProgress = 0;
let nxHeroCompassPending = false;
let nxHeroHeadingLive = false;
function nxAdhanUrl(i){ return 'Adhan%20mp3/azan' + i + '.mp3'; }
const NX_PRAYERS = [
  { key: 'fajr',    name: 'الفجر',   icon: 'fajr' },
  { key: 'sunrise', name: 'الشروق', icon: 'sunrise' },
  { key: 'dhuhr',   name: 'الظهر',  icon: 'dhuhr' },
  { key: 'asr',     name: 'العصر',  icon: 'asr' },
  { key: 'maghrib', name: 'المغرب', icon: 'maghrib' },
  { key: 'isha',    name: 'العشاء', icon: 'isha' }
];

/* Table pays -> méthode et définitions : fichier de configuration unique */
const PRAYER_CONFIG = window.PRAYER_METHODS_CONFIG;
const NX_METHODS = PRAYER_CONFIG.METHODS;

/* Code pays ISO depuis les coordonnées GPS, hors ligne (@rapideditor/country-coder).
   v100 : chargé paresseusement (622 Ko) seulement quand GPS/mosquées en ont
   besoin, plus jamais au démarrage. Le code pays déjà stocké reste utilisé
   en attendant ; dès le chargement, on complète et on rafraîchit. */
let nxCountryCoderPromise = null;
function nxEnsureCountryCoder(){
  if(window.countryCoder) return Promise.resolve(window.countryCoder);
  if(nxCountryCoderPromise) return nxCountryCoderPromise;
  nxCountryCoderPromise = new Promise((resolve)=>{
    try{
      const sc = document.createElement('script');
      sc.src = 'vendor/country-coder.iife.min.js';
      sc.onload = ()=>{
        try{
          if(typeof state !== 'undefined' && state && state.nx && !state.nx.countryCode){
            const code = nxCountryCode(state.nx.lat, state.nx.lon);
            if(code){ state.nx.countryCode = code; state.nx.countryName = nxCountryName(code); if(typeof saveState==='function') saveState(); }
          }
          if(typeof nxRefresh === 'function') nxRefresh();
        }catch(e){}
        resolve(window.countryCoder || null);
      };
      sc.onerror = ()=>{ nxCountryCoderPromise = null; resolve(null); };
      document.head.appendChild(sc);
    }catch(e){ nxCountryCoderPromise = null; resolve(null); }
  });
  return nxCountryCoderPromise;
}
function nxCountryCode(lat, lon){
  if(!window.countryCoder){ nxEnsureCountryCoder(); return null; }
  if(!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  try{
    const code = window.countryCoder.iso1A2Code([lon, lat]);
    return typeof code === 'string' && code.length === 2 ? code.toUpperCase() : null;
  }catch(error){ return null; }
}
let nxCountryDisplayNames = null;
function nxCountryName(code){
  if(!code) return '';
  try{
    if(!nxCountryDisplayNames) nxCountryDisplayNames = new Intl.DisplayNames(['ar'], { type:'region' });
    const name = nxCountryDisplayNames.of(code);
    return name && name !== code ? name : code;
  }catch(error){ return code; }
}
/* Ville connue à proximité (affichée seulement si disponible) */
function nxNearestKnownCity(lat, lon, maxKm){
  let best = null, bestKm = maxKm || 30;
  for(const c of NX_CITIES){
    const dLat = (c.lat - lat) * NX_RAD, dLon = (c.lon - lon) * NX_RAD;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat*NX_RAD)*Math.cos(c.lat*NX_RAD)*Math.sin(dLon/2)**2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    if(km < bestKm){ bestKm = km; best = c; }
  }
  return best;
}
/* Origine du calcul : mosquée choisie si présente, sinon position de l'utilisateur.
   La Qibla reste toujours calculée depuis la position de l'utilisateur (nx.lat/nx.lon). */
function nxCalcCoords(nx){
  const m = nx.mosque;
  if(m && Number.isFinite(m.lat) && Number.isFinite(m.lon)){
    return { lat: m.lat, lon: m.lon, countryCode: nxCountryCode(m.lat, m.lon) };
  }
  return { lat: nx.lat, lon: nx.lon, countryCode: nx.countryCode || nxCountryCode(nx.lat, nx.lon) };
}
function nxEffectiveMethod(nx){
  if(nx.autoMethod !== false){
    return PRAYER_CONFIG.methodForCountry(nxCalcCoords(nx).countryCode);
  }
  return PRAYER_CONFIG.resolveMethod(nx.method);
}
function nxEsc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function nxMethodDef(nx){
  return NX_METHODS[nxEffectiveMethod(nx)] || NX_METHODS[PRAYER_CONFIG.DEFAULT_METHOD];
}
function nxDistanceMeters(lat1, lon1, lat2, lon2){
  const dLat = (lat2 - lat1) * NX_RAD, dLon = (lon2 - lon1) * NX_RAD;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*NX_RAD)*Math.cos(lat2*NX_RAD)*Math.sin(dLon/2)**2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

/* مدن أساسية (إحداثيات معتمدة) + إمكانية تحديد الموقع تلقائياً */
const NX_CITIES = [
  { key:'alger',      name:'الجزائر',        lat:36.7538, lon:3.0588,  tz:1, tzName:'Africa/Algiers' },
  { key:'oran',       name:'وهران',          lat:35.6971, lon:-0.6308, tz:1, tzName:'Africa/Algiers' },
  { key:'constantine',name:'قسنطينة',        lat:36.3650, lon:6.6147,  tz:1, tzName:'Africa/Algiers' },
  { key:'setif',      name:'سطيف',           lat:36.1911, lon:5.4139,  tz:1, tzName:'Africa/Algiers' },
  { key:'blida',      name:'البليدة',        lat:36.4712, lon:2.8260,  tz:1, tzName:'Africa/Algiers' },
  { key:'annaba',     name:'عنابة',          lat:36.9000, lon:7.7667,  tz:1, tzName:'Africa/Algiers' },
  { key:'batna',      name:'باتنة',          lat:35.5550, lon:6.1741,  tz:1, tzName:'Africa/Algiers' },
  { key:'tlemcen',    name:'تلمسان',         lat:34.8811, lon:-1.3181, tz:1, tzName:'Africa/Algiers' },
  { key:'bejaia',     name:'بجاية',          lat:36.7511, lon:5.0654,  tz:1, tzName:'Africa/Algiers' },
  { key:'biskra',     name:'بسكرة',          lat:34.7948, lon:5.7281,  tz:1, tzName:'Africa/Algiers' },
  { key:'tizi',       name:'تيزي وزو',       lat:36.7150, lon:4.0456,  tz:1, tzName:'Africa/Algiers' },
  { key:'mostaganem', name:'مستغانم',        lat:35.9333, lon:0.0917,  tz:1, tzName:'Africa/Algiers' },
  { key:'skikda',     name:'سكيكدة',         lat:36.8769, lon:6.9067,  tz:1, tzName:'Africa/Algiers' },
  { key:'mascara',    name:'معسكر',          lat:35.3917, lon:0.1453,  tz:1, tzName:'Africa/Algiers' },
  { key:'ouargla',    name:'ورقلة',          lat:31.9500, lon:5.3333,  tz:1, tzName:'Africa/Algiers' },
  { key:'ghardaia',   name:'غرداية',         lat:32.4946, lon:3.6744,  tz:1, tzName:'Africa/Algiers' },
  { key:'eloued',     name:'الوادي',         lat:33.3719, lon:6.8519,  tz:1, tzName:'Africa/Algiers' },
  { key:'chlef',      name:'الشلف',          lat:36.1619, lon:1.3319,  tz:1, tzName:'Africa/Algiers' },
  { key:'djelfa',     name:'الجلفة',         lat:34.6694, lon:3.2592,  tz:1, tzName:'Africa/Algiers' },
  { key:'sidi',       name:'سيدي بلعباس',    lat:35.2667, lon:-0.6333, tz:1, tzName:'Africa/Algiers' },
  { key:'laghouat',   name:'الأغواط',        lat:33.7361, lon:2.9969,  tz:1, tzName:'Africa/Algiers' },
  { key:'tamanrasset',name:'تمنراست',        lat:22.7850, lon:5.5228,  tz:1, tzName:'Africa/Algiers' },
  { key:'casablanca', name:'الدار البيضاء',  lat:33.5731, lon:-7.5898, tz:1, tzName:'Africa/Casablanca' },
  { key:'rabat',      name:'الرباط',         lat:34.0209, lon:-6.8416, tz:1, tzName:'Africa/Casablanca' },
  { key:'marrakech',  name:'مراكش',          lat:31.6295, lon:-7.9811, tz:1, tzName:'Africa/Casablanca' },
  { key:'fez',        name:'فاس',            lat:34.0181, lon:-5.0078, tz:1, tzName:'Africa/Casablanca' },
  { key:'tangier',    name:'طنجة',           lat:35.7595, lon:-5.8340, tz:1, tzName:'Africa/Casablanca' },
  { key:'makkah',     name:'مكة المكرمة',    lat:21.4225, lon:39.8262, tz:3, tzName:'Asia/Riyadh' },
  { key:'medina',     name:'المدينة المنورة',lat:24.4672, lon:39.6111, tz:3, tzName:'Asia/Riyadh' },
  { key:'riyadh',     name:'الرياض',         lat:24.7136, lon:46.6753, tz:3, tzName:'Asia/Riyadh' },
  { key:'cairo',      name:'القاهرة',        lat:30.0444, lon:31.2357, tz:2, tzName:'Africa/Cairo' },
  { key:'paris',      name:'باريس',          lat:48.8566, lon:2.3522,  tz:1, tzName:'Europe/Paris' },
  { key:'marseille',  name:'مرسيليا',        lat:43.2965, lon:5.3698,  tz:1, tzName:'Europe/Paris' },
  { key:'lyon',       name:'ليون',           lat:45.7640, lon:4.8357,  tz:1, tzName:'Europe/Paris' },
  { key:'london',     name:'لندن',           lat:51.5074, lon:-0.1278, tz:0, tzName:'Europe/London' },
  { key:'montreal',   name:'مونتريال',       lat:45.5017, lon:-73.5673,tz:-5, tzName:'America/Toronto' }
];

/* ---------- v84 : contenu Dalail en JSON hors ligne (content/data/content_v84.json) ---------- */
const NX_CONTENT_URL = 'content/data/content_v84.json';
let NX_CONTENT = null;
let NX_CONTENT_PROMISE = null;
let NX_CONTENT_ERROR = false;
let NX_CONTENT_INDEX = {};
const NX_ADHKAR_CATS = ['morning','evening','general'];
function nxBuildContentIndex(){
  const idx = {};
  if(!NX_CONTENT || !NX_CONTENT.sections) return idx;
  for(const [view, sec] of Object.entries(NX_CONTENT.sections)){
    const list = view === 'adhkar' && sec.categories ? sec.categories.flatMap(c=>c.items) : (Array.isArray(sec) ? sec : []);
    for(const it of list){ if(it && it.id) idx[it.id] = it; }
  }
  return idx;
}
function nxLoadContent(){
  if(NX_CONTENT) return Promise.resolve(NX_CONTENT);
  if(NX_CONTENT_PROMISE) return NX_CONTENT_PROMISE;
  NX_CONTENT_ERROR = false;
  NX_CONTENT_PROMISE = fetch(NX_CONTENT_URL)
    .then(r=>{ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(data=>{ NX_CONTENT = data; NX_CONTENT_INDEX = nxBuildContentIndex(); NX_CONTENT_PROMISE = null; nxRenderContent(true); return data; })
    .catch(()=>{ NX_CONTENT_ERROR = true; NX_CONTENT_PROMISE = null; nxRenderContent(true); });
  return NX_CONTENT_PROMISE;
}
function nxContentRetry(){ nxRenderContent(true); nxLoadContent(); nxLoadAudioManifest(); }

/* ---------- v89 : audio adhkar / douas / roqya — filtres par shaykh, sans compteur de fichiers manquants ---------- */
const NX_AUDIO_URL = 'content/data/audio-manifest-v1.json';
let NX_AUDIO = null;
let NX_AUDIO_PROMISE = null;
let NX_AUDIO_ERROR = false;
let nxContentAudio = null;
let nxContentAudioKey = '';
let nxContentAudioUrl = '';
let nxContentAudioRetried = false;
const NX_AUDIO_ICON = '<svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const NX_AUDIO_STOP_ICON = '<svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
function nxLoadAudioManifest(){
  if(NX_AUDIO) return Promise.resolve(NX_AUDIO);
  if(NX_AUDIO_PROMISE) return NX_AUDIO_PROMISE;
  NX_AUDIO_ERROR = false;
  NX_AUDIO_PROMISE = fetch(NX_AUDIO_URL)
    .then(r=>{ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d=>{ NX_AUDIO = d; NX_AUDIO_PROMISE = null; nxRenderContent(true); return d; })
    .catch(()=>{ NX_AUDIO_ERROR = true; NX_AUDIO_PROMISE = null; nxRenderContent(true); });
  return NX_AUDIO_PROMISE;
}
function nxAudioLookup(key){
  if(!NX_AUDIO) return null;
  if(key.startsWith('item:')) return NX_AUDIO.items[key.slice(5)] || null;
  if(key.startsWith('continuous:')) return (NX_AUDIO.continuous || []).find(x=>x.id === key.slice(11)) || null;
  if(key.startsWith('ruqya:')) return (NX_AUDIO.ruqya || []).find(x=>x.file === key.slice(6)) || null;
  return null;
}

/* ---------- v100 : bus audio central — un seul lecteur à la fois ----------
   Chaque démarrage (contenu, récitateurs, mushaf Warsh/Hafs/image, jeu,
   adhan) stoppe proprement tous les autres lecteurs. */
function nxAudioBusStopAll(except){
  const stop = (name, fn)=>{ if(except !== name && typeof fn === 'function'){ try{ fn(); }catch(e){} } };
  stop('content', typeof nxStopContentAudio === 'function' ? nxStopContentAudio : null);
  stop('quran', (typeof nxQCur !== 'undefined' && nxQCur && typeof nxQuranStop === 'function') ? nxQuranStop : null);
  stop('warsh', (typeof nxWA !== 'undefined' && nxWA.loaded && typeof nxWarshAudioStop === 'function') ? nxWarshAudioStop : null);
  stop('hafs', (typeof nxHA !== 'undefined' && nxHA.loaded && typeof nxHafsAudioStop === 'function') ? nxHafsAudioStop : null);
  if(except !== 'asb' && typeof nxAsbStopOf === 'function' && typeof nxAsbStore !== 'undefined'){
    for(const k of Object.keys(nxAsbStore)){ try{ nxAsbStopOf(k); }catch(e){} }
    if(typeof nxAsbPaint === 'function'){ try{ nxAsbPaint(); }catch(e){} }
    if(typeof nxAsbPaintPlayer === 'function'){ try{ nxAsbPaintPlayer(); }catch(e){} }
  }
  stop('game', typeof nxGameStopAudio === 'function' ? nxGameStopAudio : null);
  stop('adhan', typeof nxStopAdhan === 'function' ? nxStopAdhan : null);
}


/* ---------- v102 : lecteur visible « en haut » (notification / écran verrouillé)
   Media Session centralisée pour TOUS les lecteurs (contenu, récitateurs,
   mushafs Warsh/Hafs/image, jeu, adhan) : métadonnées réelles, contrôles
   play/pause/stop/seek/précédent/suivant, état et position. Sur Android
   natif (Capacitor), le plugin QuranMedia affiche en plus une vraie
   notification média avec contrôles (service mediaPlayback) et renvoie les
   actions ici ; sur le web/iPhone, navigator.mediaSession suffit. */
const NX_MEDIA_ARTWORK = [
  { src: 'icons/qurani-logo-512-v105.png', sizes: '512x512', type: 'image/png' },
  { src: 'icons/qurani-logo-192-v105.png', sizes: '192x192', type: 'image/png' }
];
function nxMediaArtwork(){
  return NX_MEDIA_ARTWORK.map(a=>{
    try{ return { src: new URL(a.src, (typeof location !== 'undefined' ? location.href : '')).href, sizes: a.sizes, type: a.type }; }
    catch(e){ return a; }
  });
}
let nxMediaOwner = '';
let nxMediaHandlers = null;
let nxMediaAudio = null;
let nxMediaMeta = null;
let nxNativeMediaPluginCache = undefined;
let nxNativeMediaListenerBound = false;
let nxNativeMediaLastSent = 0;
function nxNativeMediaPlugin(){
  if(nxNativeMediaPluginCache !== undefined) return nxNativeMediaPluginCache;
  nxNativeMediaPluginCache = null;
  try{
    const C = window.Capacitor;
    if(C){
      const platform = typeof C.getPlatform === 'function' ? C.getPlatform() : C.platform;
      const isNative = platform === 'android' || platform === 'ios' || (typeof C.isNativePlatform === 'function' && C.isNativePlatform());
      if(isNative){
        if(C.Plugins && C.Plugins.QuranMedia) nxNativeMediaPluginCache = C.Plugins.QuranMedia;
        else if(typeof C.registerPlugin === 'function') nxNativeMediaPluginCache = C.registerPlugin('QuranMedia');
      }
    }
  }catch(e){ nxNativeMediaPluginCache = null; }
  if(nxNativeMediaPluginCache && !nxNativeMediaListenerBound && typeof nxNativeMediaPluginCache.addListener === 'function'){
    nxNativeMediaListenerBound = true;
    try{
      nxNativeMediaPluginCache.addListener('mediaAction', (ev)=>{
        const action = ev && ev.action;
        const h = nxMediaHandlers;
        if(!action || !h) return;
        try{
          if(action === 'play' && h.play) h.play();
          else if(action === 'pause' && h.pause) h.pause();
          else if(action === 'stop' && h.stop) h.stop();
          else if(action === 'next' && h.next) h.next();
          else if(action === 'prev' && h.prev) h.prev();
          else if(action === 'seekto' && h.seekto) h.seekto({ seekTime: Number(ev.seekTime) });
        }catch(e){}
      });
    }catch(e){}
  }
  return nxNativeMediaPluginCache;
}
function nxNativeMediaSync(force){
  const plugin = nxNativeMediaPlugin();
  if(!plugin || typeof plugin.update !== 'function') return;
  const now = Date.now();
  if(!force && now - nxNativeMediaLastSent < 4000) return;
  nxNativeMediaLastSent = now;
  const a = nxMediaAudio;
  const payload = {
    title: (nxMediaMeta && nxMediaMeta.title) || 'قرآني',
    artist: (nxMediaMeta && nxMediaMeta.artist) || 'قرآني',
    album: (nxMediaMeta && nxMediaMeta.album) || 'قرآني',
    playing: !!(a && !a.paused && !a.ended),
    duration: a && isFinite(a.duration) ? Math.round(a.duration * 1000) : 0,
    position: a && isFinite(a.currentTime) ? Math.round(a.currentTime * 1000) : 0,
    canNext: !!(nxMediaHandlers && nxMediaHandlers.next),
    canPrev: !!(nxMediaHandlers && nxMediaHandlers.prev)
  };
  try{ Promise.resolve(plugin.update(payload)).catch(()=>{}); }catch(e){}
}
function nxMediaSessionPosition(){
  const a = nxMediaAudio;
  if(!a || !('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
  try{
    if(isFinite(a.duration) && a.duration > 0){
      navigator.mediaSession.setPositionState({
        duration: a.duration,
        playbackRate: a.playbackRate || 1,
        position: Math.max(0, Math.min(a.duration, a.currentTime || 0))
      });
    }
  }catch(e){}
}
function nxMediaSessionSet(owner, meta, handlers, audio){
  nxMediaOwner = owner || '';
  /* v150 : notification lecteur Android — partout pareil, pour que
     قرآني soit visible et pas seulement le navigateur : titre =
     sourate/contenu, artiste = قرآني, album = قرآني, artwork logo.
     (Dans un onglet Chrome, Android affiche quand même « Chrome »
     comme application source ; installée/APK, il affiche قرآني.) */
  nxMediaMeta = { title: (meta && meta.title) || 'قرآني', artist: 'قرآني', album: 'قرآني' };
  nxMediaHandlers = handlers || {};
  nxMediaAudio = audio || null;
  const h = nxMediaHandlers;
  const a = nxMediaAudio;
  if(a && !a.__nxMediaBound){
    a.__nxMediaBound = true;
    a.addEventListener('play', ()=>{ if(nxMediaAudio === a) nxMediaSessionState(nxMediaOwner, true); });
    a.addEventListener('pause', ()=>{ if(nxMediaAudio === a) nxMediaSessionState(nxMediaOwner, false); });
    a.addEventListener('timeupdate', ()=>{ if(nxMediaAudio === a){ nxMediaSessionPosition(); nxNativeMediaSync(false); } });
    a.addEventListener('loadedmetadata', ()=>{ if(nxMediaAudio === a){ nxMediaSessionPosition(); nxNativeMediaSync(true); } });
    a.addEventListener('ratechange', ()=>{ if(nxMediaAudio === a) nxMediaSessionPosition(); });
  }
  if('mediaSession' in navigator){
    try{
      if(typeof MediaMetadata === 'function'){
        navigator.mediaSession.metadata = new MediaMetadata({
          title: nxMediaMeta.title || 'قرآني',
          artist: nxMediaMeta.artist || '',
          album: nxMediaMeta.album || 'قرآني',
          artwork: nxMediaArtwork()
        });
      }
      const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn || null); }catch(e){} };
      const seekBy = (delta)=>{ if(a && isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, (a.currentTime || 0) + delta)); };
      set('play', h.play || null);
      set('pause', h.pause || null);
      set('stop', h.stop || null);
      set('previoustrack', h.prev || null);
      set('nexttrack', h.next || null);
      set('seekbackward', h.seekbackward || (()=>seekBy(-10)));
      set('seekforward', h.seekforward || (()=>seekBy(10)));
      set('seekto', h.seekto || (ev=>{ if(a && ev && ev.seekTime != null && isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, ev.seekTime)); }));
      navigator.mediaSession.playbackState = a && !a.paused && !a.ended ? 'playing' : 'paused';
    }catch(e){}
  }
  nxMediaSessionPosition();
  nxNativeMediaSync(true);
}
function nxMediaSessionState(owner, playing){
  if(owner && nxMediaOwner && owner !== nxMediaOwner) return;
  if('mediaSession' in navigator){
    try{ navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }catch(e){}
  }
  nxMediaSessionPosition();
  nxNativeMediaSync(true);
}
function nxMediaSessionClear(owner){
  if(owner && nxMediaOwner && owner !== nxMediaOwner) return;
  nxMediaOwner = '';
  nxMediaHandlers = null;
  nxMediaAudio = null;
  nxMediaMeta = null;
  if('mediaSession' in navigator){
    try{
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      for(const k of ['play','pause','stop','previoustrack','nexttrack','seekbackward','seekforward','seekto']){
        try{ navigator.mediaSession.setActionHandler(k, null); }catch(e){}
      }
    }catch(e){}
  }
  const plugin = nxNativeMediaPlugin();
  if(plugin && typeof plugin.clear === 'function'){
    try{ Promise.resolve(plugin.clear()).catch(()=>{}); }catch(e){}
  }
}

/* ---------- v93 : mini-lecteur audio de contenu (curseur + vitesse jusqu'à x2) ---------- */
const NX_AUDIO_RATES = [1, 1.25, 1.5, 1.75, 2];
let nxContentScrubbing = false;
let nxContentTitle = '';
let nxContentSub = '';
function nxAudioRate(){
  const r = (typeof state !== 'undefined' && state && state.nx) ? Number(state.nx.audioRate) : 1;
  return NX_AUDIO_RATES.includes(r) ? r : 1;
}
function nxAudioRateLabel(r){
  return (r === 1 ? '1' : String(r)) + '×';
}
function nxAudioApplyRate(el){
  if(!el) return;
  try{ el.preservesPitch = true; }catch(e){}
  try{ el.webkitPreservesPitch = true; }catch(e){}
  try{ el.playbackRate = nxAudioRate(); }catch(e){}
}
function nxAudioPaintRates(){
  const label = nxAudioRateLabel(nxAudioRate());
  for(const id of ['nxCpRate', 'nxQpRate', 'nxWarshApRate', 'nxHafsApRate']){
    const b = document.getElementById(id);
    if(b){ b.textContent = label; b.setAttribute('aria-label', 'سرعة التشغيل ' + label); }
  }
}
function nxAudioRateCycle(){
  const i = NX_AUDIO_RATES.indexOf(nxAudioRate());
  const next = NX_AUDIO_RATES[(i + 1) % NX_AUDIO_RATES.length];
  if(typeof state !== 'undefined' && state && state.nx){
    state.nx.audioRate = next;
    if(typeof saveState === 'function') saveState();
  }
  nxAudioApplyRate(nxContentAudio);
  if(typeof nxQAudio !== 'undefined') nxAudioApplyRate(nxQAudio);
  if(typeof nxWAudio !== 'undefined') nxAudioApplyRate(nxWAudio);
  if(typeof nxHAudio !== 'undefined') nxAudioApplyRate(nxHAudio);
  nxAudioPaintRates();
  return next;
}
function nxContentPlayerTitle(key, rec){
  if(key.startsWith('continuous:')) return {title: rec.title || 'الاستماع المتواصل', sub: 'أذكار الصباح والمساء'};
  if(key.startsWith('ruqya:')) return {title: 'الرقية الشرعية', sub: rec.shaykh || rec.title || ''};
  const id = key.slice(5);
  let title = '';
  try{
    const it = (typeof NX_CONTENT_INDEX !== 'undefined' && NX_CONTENT_INDEX) ? NX_CONTENT_INDEX[id] : null;
    if(it) title = it.title || '';
  }catch(e){}
  const voice = nxAudioVoiceName(rec);
  return {title: title || 'صوت النص', sub: voice || (rec.group || '')};
}
function nxContentPaintPlayer(){
  const box = document.getElementById('nxContentPlayer');
  if(!box) return;
  const on = !!nxContentAudioKey;
  box.classList.toggle('hidden', !on);
  document.body.classList.toggle('nx-cp-on', on);
  if(!on) return;
  const t = document.getElementById('nxCpTitle'); if(t) t.textContent = nxContentTitle || 'الصوت';
  const s = document.getElementById('nxCpSub'); if(s) s.textContent = nxContentSub || '';
  const playing = !!(nxContentAudio && !nxContentAudio.paused && !nxContentAudio.ended);
  const play = document.getElementById('nxCpPlay');
  if(play){
    play.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
    play.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل');
    play.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }
  nxAudioPaintRates();
  nxContentPaintProgress();
}
function nxContentPaintProgress(){
  const a = nxContentAudio;
  const d = a && isFinite(a.duration) && a.duration > 0 ? a.duration : 0;
  const cur = document.getElementById('nxCpCur');
  const dur = document.getElementById('nxCpDur');
  const seek = document.getElementById('nxCpSeek');
  if(dur) dur.textContent = d ? nxFmtTime(d) : '0:00';
  if(nxContentScrubbing) return; // ne pas écraser le curseur pendant le glissement
  const t = a ? a.currentTime : 0;
  if(cur) cur.textContent = nxFmtTime(t);
  if(seek) seek.value = d ? Math.round(t / d * 1000) : 0;
}
function nxContentSeekInput(value){
  // Pendant le glissement : afficher le temps visé, sans seeker à chaque pixel (iOS).
  const a = nxContentAudio;
  if(!a) return;
  const d = isFinite(a.duration) && a.duration > 0 ? a.duration : 0;
  nxContentScrubbing = true;
  const cur = document.getElementById('nxCpCur');
  if(cur) cur.textContent = nxFmtTime(d ? (Number(value) / 1000) * d : 0);
}
function nxContentSeek(value){
  const a = nxContentAudio;
  nxContentScrubbing = false;
  if(!a) return;
  const d = a.duration;
  if(!isFinite(d) || d <= 0){ nxContentPaintProgress(); return; }
  const v = Number(value);
  if(!isFinite(v)) return;
  try{ a.currentTime = Math.max(0, Math.min(d, (v / 1000) * d)); }catch(e){}
  nxContentPaintProgress();
}
function nxContentPlayPause(force){
  const a = nxContentAudio;
  if(!a || !nxContentAudioKey) return;
  const wantPlay = typeof force === 'boolean' ? force : (a.paused || a.ended);
  if(wantPlay){
    nxAudioBusStopAll('content');
    if(a.ended){ try{ a.currentTime = 0; }catch(e){} }
    nxAudioApplyRate(a);
    const p = a.play();
    if(p && typeof p.catch === 'function') p.catch(err=>{ if(err && err.name === 'AbortError') return; showToast('تعذّر تشغيل الصوت'); });
  } else {
    a.pause();
  }
  nxContentPaintPlayer();
  nxRefreshAudioButtons();
}
function nxStopContentAudio(){
  if(nxContentAudio){ try{ nxContentAudio.pause(); }catch(e){} }
  const prev = nxContentAudioKey;
  nxContentAudioKey = '';
  nxMediaSessionClear('content');
  nxContentScrubbing = false;
  nxContentPaintPlayer();
  if(prev) nxRefreshAudioButtons();
}
function nxRefreshAudioButtons(){
  document.querySelectorAll('[data-audio-key]').forEach(btn=>{
    const active = btn.getAttribute('data-audio-key') === nxContentAudioKey && !!(nxContentAudio && !nxContentAudio.paused && !nxContentAudio.ended);
    btn.classList.toggle('playing', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    const lbl = btn.querySelector('.nx-audio-lbl');
    if(lbl) lbl.textContent = active ? 'إيقاف' : 'استمع';
    const ic = btn.querySelector('.nx-audio-ic');
    if(ic) ic.innerHTML = active ? NX_AUDIO_STOP_ICON : NX_AUDIO_ICON;
  });
}
function nxPlayContentAudio(key){
  const rec = nxAudioLookup(key);
  if(!rec || !rec.url){ showToast('الصوت غير متوفر لهذا النص'); return; }
  if(nxContentAudioKey === key && nxContentAudio){
    nxContentPlayPause();
    return;
  }
  if(nxContentAudioKey !== key){
    nxAudioBusStopAll('content');
    nxStopContentAudio();
    const meta = nxContentPlayerTitle(key, rec);
    nxContentTitle = meta.title; nxContentSub = meta.sub;
    // v91 : élément Audio NEUF à chaque fichier (comme les autres lecteurs de
    // l'app). Réutiliser le même élément après une erreur laisse iOS Safari
    // dans un état d'erreur collant, et le retry asynchrone hors geste
    // utilisateur est rejeté par la politique autoplay iOS. preload='auto'
    // + load() explicite avant play() dans le geste du tap.
    nxContentAudio = new Audio();
    nxContentAudio.preload = 'auto';
    const audioEl = nxContentAudio;
    audioEl.addEventListener('ended', ()=>{ if(nxContentAudio === audioEl) nxStopContentAudio(); });
    audioEl.addEventListener('timeupdate', ()=>{ if(nxContentAudio === audioEl) nxContentPaintProgress(); });
    audioEl.addEventListener('loadedmetadata', ()=>{ if(nxContentAudio === audioEl){ nxAudioApplyRate(audioEl); nxContentPaintProgress(); } });
    audioEl.addEventListener('durationchange', ()=>{ if(nxContentAudio === audioEl) nxContentPaintProgress(); });
    audioEl.addEventListener('play', ()=>{ if(nxContentAudio === audioEl){ nxAudioApplyRate(audioEl); nxContentPaintPlayer(); nxRefreshAudioButtons(); } });
    audioEl.addEventListener('pause', ()=>{ if(nxContentAudio === audioEl){ nxContentPaintPlayer(); nxRefreshAudioButtons(); } });
    audioEl.addEventListener('waiting', ()=>{ if(nxContentAudio === audioEl){ const b = document.getElementById('nxContentPlayer'); if(b) b.classList.add('loading'); } });
    audioEl.addEventListener('playing', ()=>{ if(nxContentAudio === audioEl){ const b = document.getElementById('nxContentPlayer'); if(b) b.classList.remove('loading'); nxContentPaintPlayer(); } });
    audioEl.addEventListener('error', ()=>{
      if(nxContentAudio !== audioEl) return;
      // Repli : réessayer une seule fois. Si la demande CORS échoue (hôte sans
      // en-têtes CORS), repasser en lecture simple ; pour les fichiers en
      // streaming direct, relancer simplement la demande.
      if(!nxContentAudioRetried && nxContentAudioUrl){
        nxContentAudioRetried = true;
        audioEl.removeAttribute('crossorigin');
        audioEl.src = nxContentAudioUrl;
        audioEl.load();
        const rp = audioEl.play();
        if(rp && typeof rp.catch === 'function') rp.catch(()=>{});
        return;
      }
      nxStopContentAudio();
      showToast('تعذّر تحميل ملف الصوت — تحقق من الاتصال أو من حفظه مسبقاً');
    });
    // الملفات التي تسمح CORS تُطلب بوضع cors ليُحفظ نصّها كاملاً وتُخدم أجزاء Range دون اتصال؛
    // ملفات الرقية المحلية (v92، نفس الأصل) تُشغَّل دون cors ويحفظها Service Worker للعمل دون اتصال.
    if(/^https:\/\/(www\.hisnmuslim\.com|server8\.mp3quran\.net|raw\.githubusercontent\.com|archive\.org|[^/]+\.archive\.org)\//.test(rec.url)) nxContentAudio.crossOrigin = 'anonymous';
    else nxContentAudio.removeAttribute('crossorigin');
    nxContentAudioUrl = rec.url;
    nxContentAudioRetried = false;
    nxContentAudio.src = rec.url; // يُطلب عند الضغط فقط؛ ملفات CORS والرقية المحلية تُحفظ في Service Worker للعمل دون اتصال (v92)
    nxAudioApplyRate(nxContentAudio);
    nxContentAudio.load();
    nxContentAudioKey = key;
    nxMediaSessionSet('content',
      { title: nxContentTitle || 'الصوت', artist: nxContentSub || '', album: 'قرآني' },
      { play: ()=>nxContentPlayPause(true), pause: ()=>nxContentPlayPause(false), stop: ()=>nxStopContentAudio() },
      nxContentAudio);
  }
  const p = nxContentAudio.play();
  if(p && typeof p.catch === 'function') p.catch(err=>{ if(err && err.name === 'AbortError') return; showToast('تعذّر تشغيل الصوت'); });
  nxContentPaintPlayer();
  nxRefreshAudioButtons();
}
function nxAudioButton(id, view){
  if(!NX_AUDIO) return '';
  const key = 'item:' + id;
  const rec = NX_AUDIO.items[id];
  if(!rec) return ''; // v89 : aucun badge sur les cartes sans audio
  const active = nxContentAudioKey === key && !!(nxContentAudio && !nxContentAudio.paused && !nxContentAudio.ended);
  return `<button type="button" class="nx-audio-btn${active ? ' playing' : ''}" data-audio-key="${key}" aria-pressed="${active ? 'true' : 'false'}" onclick="nxPlayContentAudio('${key}')"><span class="nx-audio-ic">${active ? NX_AUDIO_STOP_ICON : NX_AUDIO_ICON}</span><span class="nx-audio-lbl">${active ? 'إيقاف' : 'استمع'}</span></button>`;
}
function nxAudioStatus(view){
  // v89 : plus de compteur de fichiers audio manquants dans l'interface ;
  // seul un échec de chargement du manifeste est signalé, avec réessai.
  if(!NX_AUDIO && NX_AUDIO_ERROR) return '<div class="nx-audio-status"><span>تعذّر تحميل فهرس الصوت</span><button type="button" onclick="nxLoadAudioManifest()">إعادة المحاولة</button></div>';
  return '';
}
function nxAudioVoiceName(rec){
  const m = /\((.+)\)/.exec((rec && rec.sourceLabel) || '');
  return m ? m[1] : ((rec && rec.sourceLabel) || '');
}
function nxAudioContinuousHtml(cat){
  if(!NX_AUDIO || !NX_AUDIO.continuous || !NX_AUDIO.continuous.length) return '';
  // v89 : أذكار الصباح n'affiche que l'audio du matin, أذكار المساء que celui du soir ;
  // أذكار عامة n'affiche aucun des deux (ils ne correspondent pas à cette catégorie).
  const id = cat === 'morning' ? 'adhkar-sabah' : cat === 'evening' ? 'adhkar-masaa' : null;
  if(!id) return '';
  const c = NX_AUDIO.continuous.find(x=>x.id === id);
  if(!c) return '';
  const key = 'continuous:' + c.id;
  const active = nxContentAudioKey === key && !!(nxContentAudio && !nxContentAudio.paused && !nxContentAudio.ended);
  return `<div class="nx-audio-block">
    <div class="nx-audio-block-head"><h3>الاستماع المتواصل</h3><a class="nx-dua-source" href="${NX_AUDIO.sources.continuous}" target="_blank" rel="noopener noreferrer">المصدر</a></div>
    <p class="nx-audio-hint">${cat === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'} كاملة بصوت فارس عباد — يُحمّل الملف عند الطلب ويُحفظ للعمل دون اتصال.</p>
    <div class="nx-audio-playlist">
      <button type="button" class="nx-audio-row${active ? ' playing' : ''}" data-audio-key="${key}" aria-pressed="${active ? 'true' : 'false'}" onclick="nxPlayContentAudio('${key}')">
        <span class="nx-audio-ic">${active ? NX_AUDIO_STOP_ICON : NX_AUDIO_ICON}</span>
        <span class="nx-audio-row-copy"><strong>${c.title}</strong><small>${(c.size / 1048576).toFixed(1)} ميغابايت</small></span>
        <span class="nx-audio-lbl">${active ? 'إيقاف' : 'استمع'}</span>
      </button>
    </div>
  </div>`;
}
function nxRuqyaShaykh(file){
  if(!NX_AUDIO || !(NX_AUDIO.ruqya || []).some(r=>r.file === file)) return;
  nxStopContentAudio();
  state.nx.ruqyaShaykh = file; saveState();
  nxRenderContent(true);
}
function nxAudioRuqyaHtml(){
  if(!NX_AUDIO || !NX_AUDIO.ruqya || !NX_AUDIO.ruqya.length) return '';
  // v89 : uniquement les shaykhs de ruqya, en filtre (chips) — pas en liste ;
  // seule la récitation du shaykh choisi est affichée, avec son bouton lecture.
  const list = NX_AUDIO.ruqya.filter(r=>r.shaykh);
  if(!list.length) return '';
  const sel = list.find(r=>r.file === state.nx.ruqyaShaykh) || list[0];
  const key = 'ruqya:' + sel.file;
  const active = nxContentAudioKey === key && !!(nxContentAudio && !nxContentAudio.paused && !nxContentAudio.ended);
  const chipLabel = r => r.title.replace(/^الشيخ\s+/, '').replace(/\s+1442$/, '');
  return `<div class="nx-audio-block">
    <div class="nx-audio-block-head"><h3>شيوخ الرقية (${n(list.length)})</h3><a class="nx-dua-source" href="${NX_AUDIO.sources.ruqya}" target="_blank" rel="noopener noreferrer">المصدر</a></div>
    <p class="nx-audio-hint">اختر شيخاً للاستماع إلى رقيته كاملة. الملفات كبيرة، تُحمّل عند الطلب وتُحفظ للعمل دون اتصال.</p>
    <div class="nx-audio-filter" role="tablist" aria-label="شيوخ الرقية">${list.map(r=>`<button type="button" role="tab" aria-selected="${r.file === sel.file}" class="nx-chip ${r.file === sel.file ? 'active' : ''}" onclick="nxRuqyaShaykh('${r.file}')">${chipLabel(r)}</button>`).join('')}</div>
    <div class="nx-audio-playlist">
      <button type="button" class="nx-audio-row${active ? ' playing' : ''}" data-audio-key="${key}" aria-pressed="${active ? 'true' : 'false'}" onclick="nxPlayContentAudio('${key}')">
        <span class="nx-audio-ic">${active ? NX_AUDIO_STOP_ICON : NX_AUDIO_ICON}</span>
        <span class="nx-audio-row-copy"><strong>${sel.title}</strong><small>${(sel.size / 1048576).toFixed(1)} ميغابايت</small></span>
        <span class="nx-audio-lbl">${active ? 'إيقاف' : 'استمع'}</span>
      </button>
    </div>
  </div>`;
}
function nxDuaVoice(voice){
  nxStopContentAudio();
  state.nx.duaVoice = voice; saveState();
  nxRenderContent(true);
}
function nxAudioDuaHtml(){
  if(!NX_AUDIO || !NX_CONTENT) return '';
  // v89 : filtre par shaykh/voix pour les douas — seules les voix dont un fichier
  // correspond au texte d'une doua affichée sont proposées (reliées au contenu).
  const items = (NX_CONTENT.sections && NX_CONTENT.sections.dua) || [];
  const voices = [];
  for(const it of items){
    const rec = NX_AUDIO.items[it.id];
    if(rec){ const v = nxAudioVoiceName(rec); if(v && !voices.includes(v)) voices.push(v); }
  }
  if(!voices.length) return '';
  const sel = voices.includes(state.nx.duaVoice) ? state.nx.duaVoice : 'all';
  return `<div class="nx-audio-block">
    <div class="nx-audio-block-head"><h3>صوت الأدعية</h3></div>
    <p class="nx-audio-hint">اختر الشيخ لعرض الأدعية المسجّلة بصوته فقط، أو «الكل» لعرض جميع النصوص.</p>
    <div class="nx-audio-filter" role="tablist" aria-label="شيوخ الأدعية">
      <button type="button" role="tab" aria-selected="${sel === 'all'}" class="nx-chip ${sel === 'all' ? 'active' : ''}" onclick="nxDuaVoice('all')">الكل</button>
      ${voices.map(v=>`<button type="button" role="tab" aria-selected="${v === sel}" class="nx-chip ${v === sel ? 'active' : ''}" onclick="nxDuaVoice('${v}')">${v}</button>`).join('')}
    </div>
  </div>`;
}
function nxAdhkarCat(key){
  if(!NX_ADHKAR_CATS.includes(key)) return;
  nxStopContentAudio();
  state.nx.adhkarCat = key; saveState();
  nxRenderContent(true);
}
function nxViewData(view){
  if(!NX_CONTENT || !NX_CONTENT.sections) return null;
  if(view === 'adhkar'){
    const sec = NX_CONTENT.sections.adhkar;
    const cat = sec && sec.categories ? sec.categories.find(c=>c.key === state.nx.adhkarCat) : null;
    return cat ? cat.items : [];
  }
  const sec = NX_CONTENT.sections[view];
  return Array.isArray(sec) ? sec : null;
}
function nxBidiRange(s){
  return String(s).replace(/([0-9٠-٩]+(?:[-–—][0-9٠-٩]+)+)/g, '\u202D$1\u202C');
}
function nxSafeHttpsUrl(u){
  const v = String(u || '').trim();
  return /^https:\/\/[^\s"'<>]+$/.test(v) ? v : '';
}
function nxContentSrc(it){
  if(!it.book) return '';
  const arDig = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const parts = [it.book];
  if(it.author) parts.push(it.author + (it.death ? ' (' + it.death + ')' : ''));
  if(it.volume) parts.push('ج ' + arDig(it.volume));
  if(it.page) parts.push('ص ' + arDig(it.page));
  return nxBidiRange(parts.join(' — '));
}
function nxContentNotesBox(view){
  const boxes = [
    { key:'unknownJudgment', title:'نصوص لم يُذكر حكمها في الصفحة', hint:'لم يُنص على حكم الحديث في الصفحة المصدر، فهي مذكورة للتنبيه دون الجزم بصحتها.' },
    { key:'excludedWeak', title:'نصوص ضعيفة مستبعدة', hint:'نصوص نصّ المصدر على ضعفها، فلم تُدرج في القائمة أعلاه.' }
  ];
  let html = '';
  for(const b of boxes){
    const rows = (NX_CONTENT[b.key] || []).filter(x=>x.section === view);
    if(!rows.length) continue;
    html += `<div class="nx-unknown-box"><div class="nx-unknown-head"><span class="nx-unknown-icon"><span class="ic ic-hadith-book" aria-hidden="true"></span></span><div><h3>${b.title} (${n(rows.length)})</h3><p>${b.hint}</p></div></div>` +
      rows.map(x=>`<div class="nx-unknown-item">
        <p class="nx-unknown-text">${nxEsc(x.text)}</p>
        ${x.extra ? `<p class="nx-unknown-extra">${nxEsc(x.extra)}</p>` : ''}
        ${x.note ? `<p class="nx-unknown-note">${nxEsc(x.note)}</p>` : ''}
        <p class="nx-unknown-ref">${nxEsc(nxBidiRange(x.ref))}</p>
        <div class="nx-dua-meta">${nxSafeHttpsUrl(x.sourceUrl) ? `<a class="nx-dua-source" href="${nxEsc(nxSafeHttpsUrl(x.sourceUrl))}" target="_blank" rel="noopener noreferrer"><span class="ic ic-hadith-book" aria-hidden="true"></span>المصدر</a>` : ''}${nxSafeHttpsUrl(x.quranUrl) ? `<a class="nx-dua-source" href="${nxEsc(nxSafeHttpsUrl(x.quranUrl))}" target="_blank" rel="noopener noreferrer"><span class="ic ic-quran-ornate" aria-hidden="true"></span>المصحف</a>` : ''}</div>
        <p class="nx-unknown-why">${nxEsc(x.reason || '')}</p>
      </div>`).join('') + `</div>`;
  }
  return html;
}
const NX_TASBIH_PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الحَمْدُ لِلَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'
];
/* بطاقات البث : مكة المكرمة والمدينة المنورة، بروابط البث المباشر على يوتيوب
   والمصدر الرسمي. لا يوجد بث مدمج في التطبيق (يعمل دون إنترنت). */
const NX_LIVE = [
  {
    key:'makkah', name:'مكة المكرمة', place:'المسجد الحرام',
    source:'قناة القرآن الكريم الرسمية @SaudiQuranTv — هيئة الإذاعة والتلفزيون السعودية',
    url:'https://www.alharamain.gov.sa/', icon:'kaaba',
    channelId:'UCos52azQNBgW63_9uDJoPDA',
    video:'https://www.youtube.com/@SaudiQuranTv/live',
    videoLabel:'قناة القرآن الكريم — Makkah Live'
  },
  {
    key:'medina', name:'المدينة المنورة', place:'المسجد النبوي',
    source:'قناة السنة النبوية الرسمية @SaudiSunnahTv — هيئة الإذاعة والتلفزيون السعودية',
    url:'https://www.alharamain.gov.sa/', icon:'mosque',
    channelId:'UCROKYPep-UuODNwyipe6JMw',
    video:'https://www.youtube.com/@SaudiSunnahTv/live',
    videoLabel:'قناة السنة النبوية — Madinah Live'
  }
];
const NX_NO_LIVE_MSG = '🔴 مباشر الآن — على مدار الساعة ٢٤/٢٤';
function nxLiveCardsHtml(){
  return NX_LIVE.map(l=>`<div class="nx-live-card" data-live="${l.key}">
    <div class="nx-live-card-top">
      <span class="nx-live-icon" aria-hidden="true"><span class="ic ic-${l.icon}"></span></span>
      <span><strong>${l.name}</strong><small>${l.place}</small></span>
    </div>
    <span class="nx-live-status" data-live-status="${l.key}">${NX_NO_LIVE_MSG}</span>
    <small>${l.source}</small>
    <div class="nx-live-player" data-live-player="${l.key}" hidden></div>
    <div class="nx-live-actions">
      <button type="button" class="nx-live-link primary" data-live-play="${l.key}" data-channel="${l.channelId}">▶ تشغيل البث هنا</button>
      <a class="nx-live-link" href="${l.video}" target="_blank" rel="noopener noreferrer" aria-label="${l.videoLabel}">فتح في يوتيوب <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></a>
      <a class="nx-live-link" href="${l.url}" target="_blank" rel="noopener noreferrer">المصدر الرسمي</a>
    </div>
  </div>`).join('');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-live-play]'); if(!b) return;
  const box=document.querySelector(`[data-live-player="${b.dataset.livePlay}"]`); if(!box) return;
  if(box.hidden){
    box.innerHTML=`<iframe src="https://www.youtube.com/embed/live_stream?channel=${b.dataset.channel}&autoplay=1&rel=0" title="البث المباشر" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    box.hidden=false; b.textContent='⏸ إيقاف البث';
  }else{ box.innerHTML=''; box.hidden=true; b.textContent='▶ تشغيل البث هنا'; }
});
function nxRenderLiveStatus(){
  const homeChannels = document.getElementById('homeChannels');
  if(homeChannels && !homeChannels.innerHTML && typeof nxOwnChannelsHtml === 'function') homeChannels.innerHTML = nxOwnChannelsHtml();
  const offline = navigator.onLine === false;
  document.querySelectorAll('[data-live-status]').forEach(el=>{
    el.textContent = offline ? 'أنت دون إنترنت — لا يوجد بث مباشر' : NX_NO_LIVE_MSG;
    el.classList.toggle('offline', offline);
  });
  const msg = offline
    ? 'لا يتوفر بث مباشر دون اتصال بالإنترنت؛ بقية ميزات التطبيق تعمل محلياً.'
    : 'البث المباشر الرسمي من مكة المكرمة والمدينة المنورة على مدار الساعة، عبر قناتي هيئة الإذاعة والتلفزيون السعودية على يوتيوب. يحتاج البث إلى إنترنت، وبقية التطبيق يعمل دون إنترنت.';
  ['nxLiveNote','nxLiveNoteContent'].forEach(id=>{
    const note = document.getElementById(id);
    if(note) note.textContent = msg;
  });
}

/* قنواتنا — منصات صاحب التطبيق: يوتيوب، تيك توك، إنستغرام */
const NX_OWN_CHANNELS = {
  youtube:'https://www.youtube.com/@quran.abdelhafid',
  tiktok:'https://www.tiktok.com/@quran.abdelhafid',
  instagram:'https://www.instagram.com/quran.abdelhafid/'
};
const NX_CHANNEL_ICONS = {
  youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 12s0-3.85-.46-5.58a2.9 2.9 0 0 0-2.05-2.05C18.6 4 12 4 12 4s-6.6 0-8.49.37A2.9 2.9 0 0 0 1.46 6.42C1 8.15 1 12 1 12s0 3.85.46 5.58a2.9 2.9 0 0 0 2.05 2.05C5.4 20 12 20 12 20s6.6 0 8.49-.37a2.9 2.9 0 0 0 2.05-2.05C23 15.85 23 12 23 12ZM9.75 15.5v-7L15.5 12l-5.75 3.5Z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3-.05.58-.05.85 0V9.4a6.33 6.33 0 0 0-1-.05A6.34 6.34 0 1 0 15.82 15.67V8.75a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.18Z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.73 1.69 4.88 4.88.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.18-1.63 4.73-4.88 4.88-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.73-1.7-4.88-4.88C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85C2.42 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0Zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84Zm0 10.15A4 4 0 1 1 16 12a4 4 0 0 1-4 3.99Zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0Z"/></svg>'
};
function nxOwnChannelsHtml(){
  const channels = [
    { key:'youtube', label:'يوتيوب' },
    { key:'tiktok', label:'تيك توك' },
    { key:'instagram', label:'إنستغرام' }
  ].filter(c => /^https:\/\//.test(NX_OWN_CHANNELS[c.key] || ''));
  if(!channels.length) return '';
  return `<div class="nx-channels-foot">
    <span class="nx-channels-foot-label"><strong>قنواتنا</strong><small dir="ltr">@quran.abdelhafid</small></span>
    <span class="nx-channels-foot-icons">${channels.map(c=>`<a class="nx-channel-ic ${c.key}" href="${NX_OWN_CHANNELS[c.key]}" target="_blank" rel="noopener noreferrer" aria-label="${c.label} — Quran // عبد الحفيظ">${NX_CHANNEL_ICONS[c.key]}</a>`).join('')}</span>
  </div>`;
}

/* ---------- Normalisation de state.nx (sans toucher aux champs existants) ---------- */
function nxDefault(){
  const prayerPreferences = QuranInteraction.normalizePrayerPreferences({}, true);
  return {
    cityKey:'alger', cityName:'الجزائر', lat:36.7538, lon:3.0588, tz:1, tzName:'Africa/Algiers', elevation:null, gps:false,
    autoMethod:true, countryCode:null, countryName:'', lastPosition:null,
    method:'UOIF', asr:'standard', adjust:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},
    iqama:{fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0}, mosque:null, jumuah:{first:'',second:'',edited:false}, jumuahMawaqit:null,
    alerts:{fajr:true,sunrise:false,dhuhr:true,asr:true,maghrib:true,isha:true},
    modes:prayerPreferences.modes, adhans:prayerPreferences.adhans,
    adhan:1, fired:{}, favs:[], avatar:'', tasbihCount:0, tasbihPhrase:0, contentView:'adhkar', adhkarCat:'morning', adhkarCounts:{}, menuFilter:'all', heading:null, ruqyaShaykh:'', duaVoice:'all', audioRate:1,
    qiblaVibrate:false, game:null
  };
}
function nxNum(v, fallback, min, max){
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : fallback;
}
function nxTodayKey(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function nxAdhkarCountKey(id){ return nxTodayKey() + ':' + id; }
function nxAdhkarCount(id){
  const counts = (typeof state !== 'undefined' && state && state.nx && state.nx.adhkarCounts) || {};
  return Math.max(0, Math.floor(Number(counts[nxAdhkarCountKey(id)]) || 0));
}
function nxAdhkarSetCount(id, value){
  if(!state.nx.adhkarCounts || typeof state.nx.adhkarCounts !== 'object') state.nx.adhkarCounts = {};
  const todayKey = nxTodayKey();
  for(const k of Object.keys(state.nx.adhkarCounts)){
    if(!k.startsWith(todayKey + ':')) delete state.nx.adhkarCounts[k];
  }
  state.nx.adhkarCounts[nxAdhkarCountKey(id)] = Math.max(0, Math.floor(Number(value) || 0));
}
function nxNormalizeState(st){
  if(!st || typeof st !== 'object') return;
  const d = nxDefault();
  const hasSavedNx = !!(st.nx && typeof st.nx === 'object');
  const nx = hasSavedNx ? st.nx : {};
  const out = Object.assign({}, d, nx);
  out.lat = nxNum(nx.lat, d.lat, -90, 90);
  out.lon = nxNum(nx.lon, d.lon, -180, 180);
  out.tz  = nxNum(nx.tz, d.tz, -12, 14);
  out.tzName = (typeof nx.tzName === 'string' && /^[A-Za-z_+-]+\/[A-Za-z_+-]+(\/[A-Za-z_+-]+)?$/.test(nx.tzName)) ? nx.tzName : (nx.gps ? '' : d.tzName);
  out.elevation = (nx.elevation === null || nx.elevation === undefined || !Number.isFinite(Number(nx.elevation))) ? null : nxNum(nx.elevation,0,-500,9000);
  out.method = PRAYER_CONFIG.resolveMethod(nx.method);
  out.autoMethod = nx.autoMethod !== false;
  out.asr = nx.asr === 'hanafi' ? 'hanafi' : 'standard';
  out.adjust = Object.assign({}, d.adjust);
  for(const k of Object.keys(d.adjust)) out.adjust[k] = Math.round(nxNum(nx.adjust && nx.adjust[k], 0, -60, 60));
  out.iqama = Object.assign({}, d.iqama);
  for(const k of Object.keys(d.iqama)) out.iqama[k] = Math.round(nxNum(nx.iqama && nx.iqama[k], 0, 0, 60));
  const mq = nx.mosque;
  out.mosque = (mq && typeof mq === 'object' && typeof mq.name === 'string' && mq.name.trim()
    && Number.isFinite(Number(mq.lat)) && Number.isFinite(Number(mq.lon)))
    ? { name: mq.name.trim().slice(0,80), lat: nxNum(mq.lat, 0, -90, 90), lon: nxNum(mq.lon, 0, -180, 180) }
    : null;
  const jm = (nx.jumuah && typeof nx.jumuah === 'object') ? nx.jumuah : {};
  const validTime = v => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)) ? v : '';
  out.jumuah = { first: validTime(jm.first), second: validTime(jm.second), edited: jm.edited === true };
  const mw = (nx.jumuahMawaqit && typeof nx.jumuahMawaqit === 'object') ? nx.jumuahMawaqit : null;
  out.jumuahMawaqit = (mw && typeof mw.mosqueName === 'string' && mw.mosqueName.trim()
    && Number.isFinite(Number(mw.lat)) && Number.isFinite(Number(mw.lon)) && Number.isFinite(Number(mw.at)))
    ? { mosqueName: mw.mosqueName.trim().slice(0,80), lat: nxNum(mw.lat,0,-90,90), lon: nxNum(mw.lon,0,-180,180),
        first: validTime(mw.first), second: validTime(mw.second), at: Number(mw.at) }
    : null;
  out.alerts = Object.assign({}, d.alerts);
  const prayerPreferences = QuranInteraction.normalizePrayerPreferences(nx, !hasSavedNx);
  out.modes = prayerPreferences.modes;
  for(const p of NX_PRAYERS){
    out.alerts[p.key] = hasSavedNx ? !!(nx.alerts && nx.alerts[p.key]) : !!d.alerts[p.key];
  }
  out.adhans = prayerPreferences.adhans;
  out.qiblaVibrate = nx.qiblaVibrate === true;
  out.game = nxGameNormalize(nx.game);
  out.gps = !!nx.gps;
  out.countryCode = typeof nx.countryCode === 'string' && /^[A-Z]{2}$/.test(nx.countryCode.toUpperCase()) ? nx.countryCode.toUpperCase() : null;
  out.countryName = typeof nx.countryName === 'string' ? nx.countryName.slice(0,60) : '';
  const lp = nx.lastPosition;
  out.lastPosition = (lp && Number.isFinite(Number(lp.lat)) && Number.isFinite(Number(lp.lon)))
    ? {
        lat: nxNum(lp.lat, out.lat, -90, 90), lon: nxNum(lp.lon, out.lon, -180, 180),
        altitude: (lp.altitude === null || lp.altitude === undefined) ? null : nxNum(lp.altitude, 0, -500, 9000),
        accuracy: Number.isFinite(Number(lp.accuracy)) ? Math.max(0, Number(lp.accuracy)) : null,
        countryCode: typeof lp.countryCode === 'string' && /^[A-Z]{2}$/.test(lp.countryCode.toUpperCase()) ? lp.countryCode.toUpperCase() : null,
        countryName: typeof lp.countryName === 'string' ? lp.countryName.slice(0,60) : '',
        cityName: typeof lp.cityName === 'string' ? lp.cityName.slice(0,60) : '',
        at: Number.isFinite(Number(lp.at)) ? Number(lp.at) : null
      }
    : null;
  if(!out.countryCode && out.lastPosition && out.lastPosition.countryCode) out.countryCode = out.lastPosition.countryCode;
  if(!out.countryName && out.countryCode) out.countryName = nxCountryName(out.countryCode);
  if(!out.countryCode){
    out.countryCode = nxCountryCode(out.lat, out.lon);
    if(out.countryCode) out.countryName = nxCountryName(out.countryCode);
  }
  out.favs = Array.isArray(nx.favs) ? nx.favs.filter(x=>typeof x==='string').slice(0,200) : [];
  out.avatar = typeof nx.avatar === 'string' && nx.avatar.startsWith('data:image/') ? nx.avatar.slice(0,250000) : '';
  out.tasbihCount = Math.floor(nxNum(nx.tasbihCount,0,0,1000000));
  out.tasbihPhrase = Math.floor(nxNum(nx.tasbihPhrase,0,0,NX_TASBIH_PHRASES.length-1));
  out.contentView = ['adhkar','dua','ruqya','friday','revelation','benefits','tasbih','live','library'].includes(nx.contentView) ? nx.contentView : 'adhkar';
  out.adhkarCat = NX_ADHKAR_CATS.includes(nx.adhkarCat) ? nx.adhkarCat : 'morning';
  // v100 : compteurs d'adhkar datés (clé jour:id), remise à zéro naturelle
  // chaque jour. Les anciennes clés sans date sont rattachées à aujourd'hui
  // (les compteurs du jour en cours sont conservés), les autres jours purgés.
  out.adhkarCounts = {};
  if(nx.adhkarCounts && typeof nx.adhkarCounts === 'object'){
    const todayKey = nxTodayKey();
    for(const [k,v] of Object.entries(nx.adhkarCounts)){
      if(!Number.isFinite(Number(v)) || Number(v) < 0) continue;
      const dated = /^(\d{4}-\d{2}-\d{2}):([a-z]+-\d+)$/.exec(k);
      const legacy = /^[a-z]+-\d+$/.test(k);
      if(dated && dated[1] === todayKey) out.adhkarCounts[k] = Math.floor(Math.min(1000, Number(v)));
      else if(legacy) out.adhkarCounts[todayKey + ':' + k] = Math.floor(Math.min(1000, Number(v)));
    }
  }
  out.menuFilter = ['all','quran','worship','media'].includes(nx.menuFilter) ? nx.menuFilter : 'all';
  out.ruqyaShaykh = typeof nx.ruqyaShaykh === 'string' ? nx.ruqyaShaykh.slice(0,80) : '';
  out.duaVoice = typeof nx.duaVoice === 'string' && nx.duaVoice.trim() ? nx.duaVoice.slice(0,80) : 'all';
  out.audioRate = [1, 1.25, 1.5, 1.75, 2].includes(Number(nx.audioRate)) ? Number(nx.audioRate) : 1;
  out.heading = (nx.heading === null || !Number.isFinite(Number(nx.heading))) ? null : nxNum(nx.heading,0,0,360);
  out.cityName = typeof nx.cityName === 'string' && nx.cityName.trim() ? nx.cityName.slice(0,60) : d.cityName;
  out.cityKey = typeof nx.cityKey === 'string' ? nx.cityKey.slice(0,40) : d.cityKey;
  out.adhan = Math.max(0, Math.min(NX_ADHAN_COUNT, Math.floor(nxNum(nx.adhan, 1, 0, NX_ADHAN_COUNT))));
  // v126 : interrupteurs منبّه/دعاء allumés par défaut, comme les
  // vraies apps (fenêtre native au premier appui). Un choix explicite
  // éteint (false enregistré) est toujours respecté.
  const nt = (nx.notifs && typeof nx.notifs === 'object') ? nx.notifs : {};
  // v113 : دعاء بعد كل صلاة (10-15 min), plus d'heure réglable ;
  // ancien duaTime ignoré, état activé conservé.
  out.notifs = {
    preAdhan: nt.preAdhan !== false,
    dua: nt.dua !== false,
    review: nt.review !== false
  };
  const today = new Date();
  const keepDay = today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  out.fired = {};
  if(nx.fired && typeof nx.fired === 'object'){
    for(const [k,v] of Object.entries(nx.fired)){
      if(v && typeof k === 'string' && k.startsWith(keepDay + ':')) out.fired[k] = true;
    }
  }
  st.nx = out;
}
