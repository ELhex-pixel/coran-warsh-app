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
  { src: 'data:image/png;base64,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', sizes: '256x256', type: 'image/png' },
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
