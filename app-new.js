/* ==========================================================================
   app-new.js — Nouvel accueil, المواقيت, القبلة, المحتوى, القائمة
   Chargé AVANT le script historique : réutilise state / saveState / n / showToast
   Aucune donnée existante n'est modifiée ; tout est stocké sous state.nx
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
function nxContentPlayPause(){
  const a = nxContentAudio;
  if(!a || !nxContentAudioKey) return;
  if(a.paused || a.ended){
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
  const active = nxContentAudioKey === key;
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
  const active = nxContentAudioKey === key;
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
  const active = nxContentAudioKey === key;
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
    source:'قناة القرآن الكريم — بث مكة المباشر',
    url:'https://www.alharamain.gov.sa/', icon:'kaaba',
    video:'https://www.youtube.com/watch?v=IsJTAdC3-Jw',
    videoLabel:'قناة القرآن الكريم — Makkah Live'
  },
  {
    key:'medina', name:'المدينة المنورة', place:'المسجد النبوي',
    source:'قناة السنة النبوية — بث المدينة المباشر',
    url:'https://www.alharamain.gov.sa/', icon:'mosque',
    video:'https://www.youtube.com/watch?v=N49rpEA5DiQ',
    videoLabel:'قناة السنة النبوية — Madinah Live'
  }
];
const NX_NO_LIVE_MSG = 'بث مباشر عبر يوتيوب (رابط خارجي)';
function nxLiveCardsHtml(){
  return NX_LIVE.map(l=>`<div class="nx-live-card" data-live="${l.key}">
    <div class="nx-live-card-top">
      <span class="nx-live-icon" aria-hidden="true"><span class="ic ic-${l.icon}"></span></span>
      <span><strong>${l.name}</strong><small>${l.place}</small></span>
    </div>
    <span class="nx-live-status" data-live-status="${l.key}">${NX_NO_LIVE_MSG}</span>
    <small>${l.source}</small>
    <div class="nx-live-actions">
      <a class="nx-live-link primary" href="${l.video}" target="_blank" rel="noopener noreferrer" aria-label="${l.videoLabel}">مشاهدة البث المباشر <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></a>
      <a class="nx-live-link" href="${l.url}" target="_blank" rel="noopener noreferrer">المصدر الرسمي</a>
    </div>
  </div>`).join('');
}
function nxRenderLiveStatus(){
  const offline = navigator.onLine === false;
  document.querySelectorAll('[data-live-status]').forEach(el=>{
    el.textContent = offline ? 'أنت دون إنترنت — لا يوجد بث مباشر' : NX_NO_LIVE_MSG;
    el.classList.toggle('offline', offline);
  });
  const msg = offline
    ? 'لا يتوفر بث مباشر دون اتصال بالإنترنت؛ بقية ميزات التطبيق تعمل محلياً.'
    : 'لا يوجد بث مباشر مدمج في التطبيق؛ تُفتح المصادر الرسمية عند توفرها، ويعمل التطبيق بالكامل دون إنترنت.';
  ['nxLiveNote','nxLiveNoteContent'].forEach(id=>{
    const note = document.getElementById(id);
    if(note) note.textContent = msg;
  });
}

/* قناتنا — روابط قناتي صاحب التطبيق (دون معاملات التتبع) */
const NX_OWN_CHANNELS = {
  tiktok:'https://www.tiktok.com/@quran.abdelhafid',
  youtube:'https://www.youtube.com/channel/UCDqijfXNTBlQmB-wLOoExAg'
};
function nxOwnChannelsHtml(){
  const channels = [
    { key:'tiktok', label:'تيك توك' },
    { key:'youtube', label:'يوتيوب' }
  ].filter(c => /^https:\/\//.test(NX_OWN_CHANNELS[c.key] || ''));
  if(!channels.length) return '';
  return `<div class="nx-live-card" style="margin-top:12px">
    <div class="nx-live-card-top"><span class="nx-live-icon" aria-hidden="true">${NX_LIVE_ICON}</span><span><strong>قناتنا</strong><small>تابعنا على منصاتنا</small></span></div>
    <div class="nx-live-actions">${channels.map(c=>`<a class="nx-live-link primary" href="${NX_OWN_CHANNELS[c.key]}" target="_blank" rel="noopener noreferrer">${c.label}</a>`).join('')}</div>
  </div>`;
}

/* ---------- Normalisation de state.nx (sans toucher aux champs existants) ---------- */
function nxDefault(){
  const prayerPreferences = QuranInteraction.normalizePrayerPreferences({}, true);
  return {
    cityKey:'alger', cityName:'الجزائر', lat:36.7538, lon:3.0588, tz:1, tzName:'Africa/Algiers', elevation:null, gps:false,
    autoMethod:true, countryCode:null, countryName:'', lastPosition:null,
    method:'UOIF', asr:'standard', adjust:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},
    iqama:{fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0}, mosque:null,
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

/* ---------- Calcul astronomique local (horaires de prière) ---------- */
const NX_RAD = Math.PI / 180;
const NX_DEG = 180 / Math.PI;
function nxJulian(date){
  const y0 = date.getFullYear(), m0 = date.getMonth() + 1, d0 = date.getDate();
  const y = m0 <= 2 ? y0 - 1 : y0;
  const m = m0 <= 2 ? m0 + 12 : m0;
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d0 + B - 1524.5 + ((date.getHours() - date.getTimezoneOffset() / 60) / 24);
}
/* Calcul avec la bibliothèque `adhan` : fuseau et heure d'été du téléphone
   (les Date retournées sont lues en heure locale), hautes latitudes et cercle
   polaire gérés par la bibliothèque, corrections minutes par prière incluses. */
/* Fuseau d'affichage : ville manuelle dans un autre fuseau -> horaires dans le
   fuseau de cette ville (tzName IANA, DST géré par Intl). Position GPS de
   l'appareil et mosquée proche -> fuseau de l'appareil. */
function nxTargetTimeZone(nx){
  if(!nx || nx.mosque) return null;
  if(!nx.gps && typeof nx.tzName === 'string' && nx.tzName) return nx.tzName;
  return null;
}
function nxDatePartsInTz(date, tz){
  try{
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(date);
    const get = t => Number((parts.find(x=>x.type===t) || {}).value);
    return { y:get('year'), m:get('month'), d:get('day'), h:get('hour') % 24, min:get('minute') };
  }catch(e){ return null; }
}
function nxCalcPrayers(date, nx, opts){
  const method = nxEffectiveMethod(nx);
  const origin = nxCalcCoords(nx);
  const params = PRAYER_CONFIG.createParams(method, {
    lat: origin.lat, lon: origin.lon, asr: nx.asr, adjust: nx.adjust
  });
  const tz = nxTargetTimeZone(nx);
  // Date calendaire du calcul : dans le fuseau cible (sauf opts.calendarDate,
  // utilisé par le planning natif qui passe déjà des jours calendaires).
  let y = date.getFullYear(), m = date.getMonth() + 1, dd = date.getDate();
  if(tz && !(opts && opts.calendarDate)){
    const parts = nxDatePartsInTz(date, tz);
    if(parts){ y = parts.y; m = parts.m; dd = parts.d; }
  }
  // Midi local fixe : évite toute dérive des horaires au fil de la journée
  const noon = new Date(y, m - 1, dd, 12, 0, 0);
  const times = new adhan.PrayerTimes(new adhan.Coordinates(origin.lat, origin.lon), noon, params);
  const out = {};
  for(const p of NX_PRAYERS){
    const d = times[p.key];
    if(!(d instanceof Date) || isNaN(d.getTime())){
      out[p.key] = { h:null, m:null, day:0, str:'--:--', ts:null };
      continue;
    }
    let h = d.getHours(), min = d.getMinutes(), day;
    if(tz){
      const parts = nxDatePartsInTz(d, tz);
      if(parts){
        h = parts.h; min = parts.min;
        day = Math.round((Date.UTC(parts.y, parts.m - 1, parts.d) - Date.UTC(y, m - 1, dd)) / 86400000);
      } else {
        day = d.getDate() !== noon.getDate() ? (d.getTime() > noon.getTime() ? 1 : -1) : 0;
      }
    } else {
      day = d.getDate() !== noon.getDate() ? (d.getTime() > noon.getTime() ? 1 : -1) : 0;
    }
    out[p.key] = { h, m:min, day, str: String(h).padStart(2,'0') + ':' + String(min).padStart(2,'0'), ts:d.getTime() };
  }
  return out;
}
function nxNextPrayer(prayers, now){
  const sec = nxNextPrayerSec(prayers, now);
  return { key:sec.key, name:sec.name, time:sec.time, diff:Math.ceil(sec.diffSec / 60), tomorrow:sec.tomorrow };
}
function nxNextPrayerSec(prayers, now){
  const nowMs = now.getTime();
  for(const p of NX_PRAYERS){
    const t = prayers[p.key];
    if(Number.isFinite(t.ts)){
      if(t.ts > nowMs) return { key:p.key, name:p.name, time:t, diffSec:Math.floor((t.ts - nowMs) / 1000), tomorrow:false };
      continue;
    }
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const tSec = t.h * 3600 + t.m * 60 + (t.day || 0) * 86400;
    if(tSec > nowSec) return { key:p.key, name:p.name, time:t, diffSec:tSec - nowSec, tomorrow:false };
  }
  const first = prayers.fajr;
  if(Number.isFinite(first.ts)){
    return { key:'fajr', name:'الفجر', time:first, diffSec:Math.max(0, Math.floor((first.ts + 86400000 - nowMs) / 1000)), tomorrow:true };
  }
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const tSec = first.h * 3600 + first.m * 60;
  return { key:'fajr', name:'الفجر', time:first, diffSec:(86400 - nowSec) + tSec, tomorrow:true };
}
function nxRemainText(next){
  const total = Math.max(0, Math.floor(next.diffSec));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  let txt;
  if(h > 0) txt = `تبقى ${n(h)} ساعة${m > 0 ? ` و ${n(m)} دقيقة` : ''}`;
  else if(m > 0) txt = `تبقى ${n(m)} دقيقة${s > 0 ? ` و ${n(s)} ثانية` : ''}`;
  else txt = s > 0 ? `تبقى ${n(s)} ثانية` : 'حان وقت الصلاة';
  return (next.tomorrow ? 'غداً، ' : '') + txt;
}

/* ---------- Qibla : angle, distance, altitude ---------- */
function nxQiblaBearing(lat, lon){
  const dLon = (NX_KAABA.lon - lon) * NX_RAD;
  const p1 = lat * NX_RAD, p2 = NX_KAABA.lat * NX_RAD;
  const y = Math.sin(dLon) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * NX_DEG) + 360) % 360;
}
function nxDistanceKm(lat, lon){
  const dLat = (NX_KAABA.lat - lat) * NX_RAD, dLon = (NX_KAABA.lon - lon) * NX_RAD;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat*NX_RAD)*Math.cos(NX_KAABA.lat*NX_RAD)*Math.sin(dLon/2)**2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}
function nxTurnInstruction(bearing, heading){
  if(heading === null || heading === undefined) return 'اتجاه القبلة من الشمال';
  const rel = ((bearing - heading) % 360 + 360) % 360;
  if(rel <= 15 || rel >= 345) return 'القبلة أمامك مباشرة';
  if(rel < 180) return rel <= 75 ? 'انعطف يميناً' : 'انعطف يميناً بزاوية واسعة';
  return rel >= 285 ? 'انعطف يساراً' : 'انعطف يساراً بزاوية واسعة';
}

/* ---------- Hijri approximatif (التقويم الهجري المدني الجدولي) ---------- */
function nxHijriString(date){
  // التقويم الهجري الجدولي المدني (تقريبي، قد يختلف يوماً عن الرؤية المحلية)
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jdNoon = Math.floor(nxJulian(midnight)) + 0.5;
  let rem = Math.floor(jdNoon - 1948439.5);
  if(rem < 0) return '—';
  const cycles = Math.floor(rem / 10631);
  rem -= cycles * 10631;
  let yInCycle = 0;
  while(yInCycle < 30){
    const len = ((yInCycle * 11 + 14) % 30 < 11) ? 355 : 354;
    if(rem < len) break;
    rem -= len; yInCycle++;
  }
  const hy = cycles * 30 + yInCycle + 1;
  const months = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
  let month = 0;
  while(month < 12){
    const len = (month % 2 === 0) ? 30 : 29;
    if(rem < len) break;
    rem -= len; month++;
  }
  return `${n(rem + 1)} ${months[Math.min(11, month)]} ${n(hy)} هـ`;
}
function nxGregString(date){
  const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليوز','غشت','شتنبر','أكتوبر','نونبر','دجنبر'];
  return `${n(date.getDate())} ${months[date.getMonth()]} ${n(date.getFullYear())}`;
}

/* ---------- Navigation unifiée ---------- */
function nxGo(section, opts){
  opts = opts || {};
  if(section === 'content' && opts.view){ state.nx.contentView = opts.view; saveState(); }
  if(section === 'prayers' && opts.focus === 'qibla'){
    showTab('prayers');
    return;
  }
  showTab(section);
}
/* Onglet وردي (v57) : ouvre le mushaf dans la version choisie ou l'écran اختبار sans perdre l'onglet وردي */
function nxOpenMushaf(kind){
  if(kind && MUSHAFS[kind] && state.settings.mushaf !== kind){
    state.settings.mushaf = kind;
    saveState();
    syncMushafUI();
  }
  nxGo('mushaf');
}
function nxOpenQuiz(){
  showTab('quiz');
  nxSetActiveTab('ward');
}
function nxSetActiveTab(tabKey){
  document.querySelectorAll('.tab').forEach(t=>{
    const active = t.dataset.tab === tabKey;
    t.classList.toggle('active', active);
    if(active) t.setAttribute('aria-current','page'); else t.removeAttribute('aria-current');
  });
}
function nxTabForSection(id){
  if(id === 'homeNew') return 'home';
  if(id === 'home' || id === 'mushaf' || id === 'warshHome' || id === 'hafsHome' || id === 'journey') return 'ward';
  if(id === 'content') return 'content';
  if(id === 'menu' || id === 'settings' || id === 'quiz') return 'menu';
  if(id === 'prayers') return null;
  return 'home';
}

/* Libellé du lieu : ville si disponible, pays et méthode utilisée */
function nxPlaceLabel(nx){
  const mosque = nx.mosque && nx.mosque.name ? nx.mosque.name : '';
  const code = mosque ? nxCountryCode(nx.mosque.lat, nx.mosque.lon) : (nx.countryCode || nxCountryCode(nx.lat, nx.lon));
  const country = nxCountryName(code) || nx.countryName || '';
  const city = nx.cityName && nx.cityName !== 'موقعي الحالي' ? nx.cityName : '';
  const main = mosque || city || country || 'موقعي الحالي';
  const sub = [country, mosque ? 'المواقيت حسب المسجد' : (nx.gps ? 'موقع تلقائي (GPS)' : 'اختيار يدوي'), nxMethodDef(nx).label].filter(Boolean).join(' • ');
  return { main, sub, country, code, mosque };
}

/* ---------- Accueil : moment de la journée, dégradé et arc (style Nusuk) ---------- */
const NX_HERO_PERIODS = {
  fajr:    { mood: 'خير ما بدأت به ذكر الله 🌅',         start: ['#243066','#463E92','#2A2F5A','#7361CC'], end: ['#141B44','#2B2868','#1B2044','#47409A'], gx: 54, gy: 32 },
  sunrise: { mood: 'صباح النور... لا تنسَ أذكارك ☀️',   start: ['#57AFC6','#8ED9DE','#5DBACA','#FFF3C8'], end: ['#3E93AE','#62BFCB','#459FB4','#F3DFA9'], gx: 50, gy: 84 },
  dhuhr:   { mood: 'قف وأرح نفسك بالصلاة ☀️',           start: ['#35B3B0','#63D2BE','#40BCB4','#FFF4C6'], end: ['#1F8A93','#2BA7A3','#268892','#EFD28B'], gx: 50, gy: 88 },
  asr:     { mood: 'مالت الشمس 🌤️، فقم إلى الصلاة',     start: ['#8E9BB0','#E27A4E','#8A8298','#FFC46C'], end: ['#5B6683','#A14A3F','#54516B','#E6994E'], gx: 53, gy: 46 },
  maghrib: { mood: 'لحظة الغروب... أذكار المساء 🌇',     start: ['#A65452','#E0824E','#5C4B7E','#FFB268'], end: ['#5D3A61','#9F5150','#38325F','#D7875A'], gx: 50, gy: 76 },
  isha:    { mood: 'سكينة تختتم بها يومك 🤲',           start: ['#202A4D','#3C376F','#4F5A7B','#9071D0'], end: ['#0F142B','#1D1C42','#2C314A','#594890'], gx: 56, gy: 30 }
};
function nxHeroMood(key){
  return (NX_HERO_PERIODS[key] || NX_HERO_PERIODS.isha).mood;
}
function nxHexRgb(hex){
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function nxMixHex(a, b, t){
  const ca = nxHexRgb(a), cb = nxHexRgb(b);
  return '#' + ca.map((v, i)=>Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
}
/* Période courante (dernière prière commencée) et fraction écoulée jusqu'à la suivante */
function nxHeroPeriod(prayers, now){
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const mins = NX_PRAYERS.map(p=>{
    const t = prayers[p.key];
    // Instant absolu converti en minutes du jour local : juste même si les
    // horaires sont affichés dans le fuseau d'une ville manuelle éloignée.
    if(Number.isFinite(t.ts)){
      const d = new Date(t.ts);
      return d.getHours() * 60 + d.getMinutes() + (d.getDate() !== now.getDate() ? (t.ts > now.getTime() ? 1440 : -1440) : 0);
    }
    return t.h * 60 + t.m + t.day * 1440;
  });
  const keys = ['isha', ...NX_PRAYERS.map(p=>p.key), 'fajr'];
  const timeline = [mins[5] - 1440, ...mins, mins[0] + 1440];
  for(let i=0;i<timeline.length-1;i++){
    if(nowMin >= timeline[i] && nowMin < timeline[i+1]){
      return { period: keys[i], progress: Math.max(0, Math.min(1, (nowMin - timeline[i]) / Math.max(1, timeline[i+1] - timeline[i]))) };
    }
  }
  return { period: 'isha', progress: 0 };
}
/* Dégradé du moment : part de la couleur de début et s'assombrit vers la fin de l'intervalle */
function nxHeroPalette(period, progress){
  const def = NX_HERO_PERIODS[period] || NX_HERO_PERIODS.isha;
  const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  return {
    c1: nxMixHex(def.start[0], def.end[0], t),
    c2: nxMixHex(def.start[1], def.end[1], t),
    c3: nxMixHex(def.start[2], def.end[2], t),
    glow: nxMixHex(def.start[3], def.end[3], t),
    gx: def.gx, gy: def.gy,
    mood: def.mood
  };
}
function nxHeroGradientCss(pal){
  return `radial-gradient(ellipse 80% 66% at ${pal.gx}% ${pal.gy}%, ${pal.glow}E6 0%, ${pal.glow}00 68%), linear-gradient(172deg, ${pal.c1} 0%, ${pal.c2} 46%, ${pal.c3} 100%)`;
}
/* Arc du dôme : 0 % au bout droit, 50 % au sommet (Kaaba), 100 % au bout gauche */
function nxHeroArcPoint(progress){
  const p = Math.max(0, Math.min(1, progress));
  const a = 8 + 164 * p;
  const rad = a * Math.PI / 180;
  return { x: 175 + 136 * Math.cos(rad), y: 282 - 177 * Math.sin(rad), a };
}
function nxHeroDotPlace(progress){
  const pt = nxHeroArcPoint(progress);
  const dot = document.getElementById('nxHeroDot');
  if(dot){
    dot.style.left = (pt.x / 350 * 100).toFixed(3) + '%';
    dot.style.top = (pt.y / 350 * 100).toFixed(3) + '%';
  }
  return pt;
}
function nxPaintHeroArc(progress){
  const p = Math.max(0, Math.min(1, progress));
  nxHeroProgress = p;
  const cf = document.getElementById('nxCompactFill');
  if(cf) cf.style.width = (p * 100).toFixed(1) + '%';
  if(nxHeroQibla) return;
  const pt = nxHeroDotPlace(p);
  const fill = document.getElementById('nxHeroFill');
  if(fill){
    fill.setAttribute('d', Math.abs(pt.a - 90) < 1 ? '' : `M175 105 A136 177 0 0 ${pt.a < 90 ? 1 : 0} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`);
  }
}
let nxHeroThemePeriod = '';
function nxApplyHeroTheme(period, pal){
  const cur = document.getElementById('nxHeroBgCur');
  const prev = document.getElementById('nxHeroBgPrev');
  const bg = nxHeroGradientCss(pal);
  if(cur && cur.dataset.bg !== bg){
    const old = cur.dataset.bg;
    if(prev && old && period !== nxHeroThemePeriod){
      prev.style.transition = 'none';
      prev.style.background = old;
      prev.style.opacity = '1';
      void prev.offsetWidth;
      prev.style.transition = 'opacity 1.3s ease';
      prev.style.opacity = '0';
    }
    cur.dataset.bg = bg;
    cur.style.background = bg;
  }
  nxHeroThemePeriod = period;
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta && meta.getAttribute('content') !== pal.c1) meta.setAttribute('content', pal.c1);
}
function nxUpdateHero(prayers, now){
  const next = nxNextPrayerSec(prayers, now);
  const moment = nxHeroPeriod(prayers, now);
  const pal = nxHeroPalette(moment.period, moment.progress);
  const remain = nxRemainText(next);
  const nameEl = document.getElementById('nxHomeNextName');
  if(nameEl && nameEl.textContent !== next.name) nameEl.textContent = next.name;
  const t12 = nxTime12(next.time.str);
  const timeEl = document.getElementById('nxHomeNextTime');
  if(timeEl && timeEl.textContent !== t12) timeEl.textContent = t12;
  const remainEl = document.getElementById('nxHomeNextRemain');
  if(remainEl && remainEl.textContent !== remain) remainEl.textContent = remain;
  const moodEl = document.getElementById('nxHomeMood');
  const mood = nxHeroMood(next.key);
  if(moodEl && moodEl.textContent !== mood) moodEl.textContent = mood;
  nxPaintHeroArc(moment.progress);
  nxApplyHeroTheme(moment.period, pal);
  const compactNext = document.getElementById('nxCompactNext');
  if(compactNext){
    if(compactNext.textContent !== next.name) compactNext.textContent = next.name;
    const ct = document.getElementById('nxCompactTime');
    if(ct && ct.textContent !== t12) ct.textContent = t12;
    const cr = document.getElementById('nxCompactRemain');
    if(cr && cr.textContent !== remain) cr.textContent = remain;
  }
}
let nxLastPrayers = null;
function nxHeroTick(){
  if(document.hidden || !nxLastPrayers) return;
  const now = new Date();
  const dayKey = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  if(dayKey !== nxLastCalcDay){ nxRefresh(); return; }
  const next = nxNextPrayerSec(nxLastPrayers, now);
  const nameEl = document.getElementById('nxHomeNextName');
  if(nameEl && nameEl.textContent !== next.name){ nxRefresh(); return; }
  nxUpdateHero(nxLastPrayers, now);
}
/* ---------- v58 : Qibla automatique sur l'arc de l'accueil (boussole démarrée seule, phrase de la prière toujours affichée) ---------- */
function nxHeroQiblaPaint(){
  const bearing = nxQiblaBearing(state.nx.lat, state.nx.lon);
  const heading = (nxHeroHeadingLive && Number.isFinite(state.nx.heading)) ? state.nx.heading : null;
  if(heading === null){
    if(nxHeroQibla) nxHeroQiblaShow(false);
    return;
  }
  const arc = QuranInteraction.qiblaArcProgress(heading, bearing);
  const transition = QuranInteraction.updateHeroQiblaHysteresis(nxHeroQiblaArmed, arc.difference);
  nxHeroQiblaAligned = transition.aligned;
  nxHeroQiblaArmed = transition.armed;
  if(transition.shouldVibrate && typeof navigator.vibrate === 'function') navigator.vibrate(80);
  nxHeroDotPlace(nxHeroQiblaAligned ? 0.5 : arc.progress);
  const hero = document.getElementById('nxHero');
  if(hero) hero.classList.toggle('qibla-aligned', nxHeroQiblaAligned);
}
function nxHeroQiblaShow(on){
  nxHeroQibla = !!on;
  nxHeroQiblaAligned = false;
  nxHeroQiblaArmed = true;
  const hero = document.getElementById('nxHero');
  if(hero){
    hero.classList.toggle('qibla', nxHeroQibla);
    hero.classList.remove('qibla-aligned');
  }
  if(nxHeroQibla) nxHeroQiblaPaint();
  else if(nxLastPrayers) nxUpdateHero(nxLastPrayers, new Date());
  else nxPaintHeroArc(nxHeroProgress);
}
function nxHeroCompassLive(){
  if(!nxHeroHeadingLive) nxHeroHeadingLive = true;
  if(!nxHeroQibla) nxHeroQiblaShow(true);
  else nxHeroQiblaPaint();
}
let nxHeroQiblaBind = false;
function nxHeroAutoQibla(){
  if(nxCompassHandler || !nxCompassSupported()) return;
  if(!nxCompassNeedsPermission()){ nxCompassStart(true); return; }
  const ask = ()=>{
    if(nxCompassHandler || nxHeroCompassPending) return;
    nxHeroCompassPending = true;
    DeviceOrientationEvent.requestPermission().then(res=>{
      nxHeroCompassPending = false;
      if(res === 'granted') nxCompassStart(true);
    }).catch(()=>{ nxHeroCompassPending = false; });
  };
  if(!nxHeroQiblaBind){
    nxHeroQiblaBind = true;
    document.addEventListener('pointerdown', ask, { capture:true, once:true });
    document.addEventListener('touchend', ask, { capture:true, once:true });
  }
  ask();
}
/* En-tête fixe : réduit au défilement sur l'accueil, replié en haut sur les autres pages et déployé au glissement */
let nxHeaderSec = '';
let nxHeaderMode = '';
let nxHeaderManual = 0; // pages secondaires : 0 = replié, 1 = déployé
let nxHeaderExpandedH = 0;
let nxHeaderCompactH = 0;
let nxHeaderTween = 0;
let nxHeaderCollapseCur = 0;
let nxHdrDrag = null;
let nxHeaderDragEndAt = 0;

function nxHeaderApplyCollapse(p){
  const header = document.getElementById('nxAppHeader');
  if(!header) return;
  p = Math.max(0, Math.min(1, p));
  nxHeaderCollapseCur = p;
  header.style.setProperty('--nx-collapse', p.toFixed(3));
  header.classList.toggle('compact', p > 0.92);
  if(nxHeaderMode === 'page'){
    const spacer = document.getElementById('nxHeaderSpacer');
    if(spacer && nxHeaderCompactH) spacer.style.height = nxHeaderCompactH + 'px';
    const bar = document.getElementById('nxCompactBar');
    if(bar) bar.setAttribute('aria-hidden', p > 0.5 ? 'false' : 'true');
  }
}
function nxHeaderTweenCancel(){
  if(nxHeaderTween){ cancelAnimationFrame(nxHeaderTween); nxHeaderTween = 0; }
}
function nxHeaderReduceMotion(){
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function nxHeaderSetManual(m, animate){
  m = Math.max(0, Math.min(1, m));
  nxHeaderManual = m;
  nxHeaderTweenCancel();
  const to = 1 - m;
  if(animate === false || nxHeaderReduceMotion() || Math.abs(to - nxHeaderCollapseCur) < 0.001){
    nxHeaderApplyCollapse(to);
    return;
  }
  const from = nxHeaderCollapseCur, t0 = performance.now(), dur = 280;
  const step = (t)=>{
    const k = Math.min(1, (t - t0) / dur);
    const ease = 1 - Math.pow(1 - k, 3);
    nxHeaderApplyCollapse(from + (to - from) * ease);
    nxHeaderTween = k < 1 ? requestAnimationFrame(step) : 0;
  };
  nxHeaderTween = requestAnimationFrame(step);
}
/* Réduction douce de l'en-tête fixe au défilement de l'accueil, sans décaler le contenu */
function nxHeaderScrollNow(){
  const header = document.getElementById('nxAppHeader');
  if(!header) return;
  const sec = document.querySelector('.section.active');
  const secId = sec ? sec.id : '';
  const mode = secId === 'homeNew' ? 'home' : 'page';
  if(secId !== nxHeaderSec || mode !== nxHeaderMode){
    const routeChanged = mode !== nxHeaderMode;
    nxHeaderSec = secId;
    nxHeaderMode = mode;
    header.dataset.nxRoute = mode;
    nxHeaderManual = 0;
    nxHdrDrag = null;
    nxHeaderTweenCancel();
    const bar = document.getElementById('nxCompactBar');
    if(bar) bar.setAttribute('aria-hidden', mode === 'page' ? 'false' : 'true');
    if(mode === 'page') nxHeaderApplyCollapse(1);
    if(routeChanged) nxSyncHeaderSpacer();
  }
  if(nxHeaderMode === 'page'){
    // Pages secondaires : l'état ne dépend que du geste manuel, jamais du défilement de la page
    if(!nxHeaderTween && !nxHdrDrag) nxHeaderApplyCollapse(1 - nxHeaderManual);
    return;
  }
  const p = Math.max(0, Math.min(1, (window.scrollY || 0) / 150));
  nxHeaderCollapseCur = p;
  header.style.setProperty('--nx-collapse', p.toFixed(3));
  header.classList.toggle('compact', p > 0.92);
  const spacer = document.getElementById('nxHeaderSpacer');
  if(spacer){
    const h = header.getBoundingClientRect().height;
    if(h > 0) spacer.style.height = Math.round(h + Math.min(window.scrollY || 0, 150)) + 'px';
  }
}
let nxHeaderRaf = 0;
function nxHeaderScroll(){
  if(nxHeaderRaf) return;
  nxHeaderRaf = requestAnimationFrame(()=>{
    nxHeaderRaf = 0;
    if(nxHeaderMode === 'page' && nxHeaderManual > 0 && !nxHdrDrag && !nxHeaderTween){
      // défiler la page referme l'en-tête déployé ; il ne s'ouvre jamais au défilement
      nxHeaderSetManual(0, true);
      return;
    }
    nxHeaderScrollNow();
  });
}
/* Hauteur de l'en-tête déployé → espace réservé constant (évite tout saut au scroll) */
let nxLastHeaderH = 0;
function nxSyncHeaderSpacer(){
  const header = document.getElementById('nxAppHeader');
  const spacer = document.getElementById('nxHeaderSpacer');
  if(!header || !spacer) return;
  const prev = header.style.getPropertyValue('--nx-collapse');
  const wasCompact = header.classList.contains('compact');
  header.style.setProperty('--nx-collapse','0');
  header.classList.remove('compact');
  const h = Math.ceil(header.getBoundingClientRect().height);
  header.style.setProperty('--nx-collapse','1');
  header.classList.add('compact');
  const hMin = Math.ceil(header.getBoundingClientRect().height);
  if(h > 0){
    nxHeaderExpandedH = h;
    if(h !== nxLastHeaderH){ nxLastHeaderH = h; if(nxHeaderMode !== 'page') spacer.style.height = h + 'px'; }
  }
  if(hMin > 0) nxHeaderCompactH = hMin;
  header.style.setProperty('--nx-collapse', prev || '0');
  header.classList.toggle('compact', wasCompact);
  if(nxHeaderMode === 'page' && hMin > 0) spacer.style.height = hMin + 'px';
}
/* Pages secondaires : glissement vertical sur la zone de l'en-tête uniquement */
function nxHeaderExpandSpan(){
  return Math.max(140, (nxHeaderExpandedH || 360) - (nxHeaderCompactH || 88));
}
function nxHeaderDragStart(e){
  if(nxHeaderMode !== 'page') return;
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  nxHeaderTweenCancel();
  nxHeaderManual = 1 - nxHeaderCollapseCur;
  nxHdrDrag = { id:e.pointerId, y0:e.clientY, lastY:e.clientY, from:nxHeaderManual, moved:false, t0:performance.now() };
}
function nxHeaderDragMove(e){
  const d = nxHdrDrag;
  if(!d || e.pointerId !== d.id) return;
  d.lastY = e.clientY;
  const dy = e.clientY - d.y0;
  if(!d.moved){
    if(Math.abs(dy) < 6) return;
    d.moved = true;
    const header = document.getElementById('nxAppHeader');
    if(header){
      header.classList.add('nx-dragging');
      try{ header.setPointerCapture(e.pointerId); }catch(err){}
    }
  }
  e.preventDefault();
  nxHeaderSetManual(d.from + dy / nxHeaderExpandSpan(), false);
}
function nxHeaderDragEnd(e){
  const d = nxHdrDrag;
  if(!d || e.pointerId !== d.id) return;
  nxHdrDrag = null;
  const header = document.getElementById('nxAppHeader');
  if(header) header.classList.remove('nx-dragging');
  if(!d.moved) return;
  nxHeaderDragEndAt = performance.now();
  const dy = d.lastY - d.y0;
  const v = dy / Math.max(1, performance.now() - d.t0);
  const target = Math.abs(v) > 0.35 ? (v > 0 ? 1 : 0) : (nxHeaderManual >= 0.5 ? 1 : 0);
  nxHeaderSetManual(target, true);
}
function nxHeaderRouteBind(){
  const header = document.getElementById('nxAppHeader');
  if(!header || header.dataset.nxBound) return;
  header.dataset.nxBound = '1';
  header.addEventListener('pointerdown', nxHeaderDragStart);
  header.addEventListener('pointermove', nxHeaderDragMove);
  header.addEventListener('pointerup', nxHeaderDragEnd);
  header.addEventListener('pointercancel', nxHeaderDragEnd);
  header.addEventListener('click', (e)=>{
    if(nxHeaderMode === 'page' && nxHeaderDragEndAt && performance.now() - nxHeaderDragEndAt < 400){
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}
/* Cadran de la Qibla : anneau gradué, points cardinaux arabes (ش ق ج غ) qui tournent avec le cadran */
function nxCompassRoseSvg(){
  return `<svg viewBox="0 0 320 320" aria-hidden="true">
    <circle class="nx-rose-rim" cx="160" cy="160" r="152" fill="none"/>
    <circle class="nx-rose-inner" cx="160" cy="160" r="146" fill="none"/>
  </svg>`;
}
function nxBuildCompassRose(){
  const rose = document.getElementById('nxCompassRose');
  if(!rose || rose.dataset.ready) return;
  rose.dataset.ready = '1';
  rose.innerHTML = nxCompassRoseSvg();
}

/* ---------- Mise à jour de l'accueil ---------- */
let nxLastCalcDay = '';
let nxPrayerListSig = '';
let nxLastHeadDate = '';
function nxUpdateCompassUI(bearing){
  const nx = state.nx;
  const b = Number.isFinite(bearing) ? bearing : nxQiblaBearing(nx.lat, nx.lon);
  const angleEl = document.getElementById('nxQiblaAngle');
  if(angleEl){
    const txt = n(Math.round(b)) + '°';
    if(angleEl.textContent !== txt) angleEl.textContent = txt;
    angleEl.classList.toggle('aligned', nxQiblaAligned);
  }
  const homeNeedle = document.getElementById('nxHomeNeedle');
  if(homeNeedle) homeNeedle.style.transform = `rotate(${b.toFixed(1)}deg)`;
  const needle = document.getElementById('nxCompassNeedle');
  const compassWrap = document.getElementById('nxCompassWrap');
  const rose = document.getElementById('nxCompassRose');
  const found = !!nxQiblaAligned && nx.heading !== null;
  const prayersSec = document.getElementById('prayers');
  const prayersActive = !!(prayersSec && prayersSec.classList.contains('active'));
  if(prayersSec) prayersSec.classList.toggle('found', found && prayersActive);
  document.body.classList.toggle('nx-qibla-found', found && prayersActive);
  if(compassWrap) compassWrap.classList.toggle('aligned', found);
  if(rose) rose.style.transform = '';
  if(needle){
    const rot = nx.heading === null ? b : b - nx.heading;
    needle.style.transform = `rotate(${rot.toFixed(1)}deg)`;
  }
  const turnEl = document.getElementById('nxCompassTurn');
  if(turnEl){
    const ttxt = nxTurnInstruction(b, nx.heading);
    if(turnEl.textContent !== ttxt) turnEl.textContent = ttxt;
  }
}
function nxRefresh(){
  if(document.hidden) return;
  if(!state.nx) nxNormalizeState(state);
  const nx = state.nx;
  const now = new Date();
  const dayKey = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  if(nxLastCalcDay && nxLastCalcDay !== dayKey) nx.fired = {};
  nxLastCalcDay = dayKey;
  const prayers = nxCalcPrayers(now, nx);
  nxLastPrayers = prayers;
  const target = document.getElementById('nxHomeNextName');
  if(!target) return; // écran non chargé

  const cityTxt = nxPlaceLabel(nx).main;
  const cityEl = document.getElementById('nxHomeCity');
  if(cityEl && cityEl.textContent !== cityTxt) cityEl.textContent = cityTxt;
  nxUpdateHero(prayers, now);
  nxHeaderScrollNow();
  const bearing = nxQiblaBearing(nx.lat, nx.lon);
  const head = document.getElementById('nxHeadDate');
  const headDate = nxGregString(now) + ' • ' + nxHijriString(now);
  if(head && headDate !== nxLastHeadDate){ head.textContent = headDate; nxLastHeadDate = headDate; }

  nxRenderPrayers(prayers, now, bearing);
  nxUpdateAdhanLabel();
  nxBuildCompassRose();
  nxSyncNativeSchedule(false);
  const contentActive = document.getElementById('content')?.classList.contains('active');
  if(contentActive || nxRenderedView === null){
    nxRenderLiveStatus();
    nxRenderContent();
  }
  nxRenderAvatar();
}
function nxRenderAvatar(){
  ['nxProfileBtn','nxCompactProfileBtn'].forEach(id=>{
    const btn = document.getElementById(id);
    if(!btn) return;
    const existing = btn.querySelector('img');
    if(state.nx.avatar){
      if(!existing){ const img=document.createElement('img'); img.alt='الصورة الشخصية'; img.decoding='async'; btn.innerHTML=''; btn.appendChild(img); }
      const img = btn.querySelector('img');
      if(img.src !== state.nx.avatar) img.src = state.nx.avatar;
    } else if(existing){
      btn.innerHTML = '<span class="ic ic-user-beard" aria-hidden="true"></span>';
    }
  });
}

/* ---------- Écran الصلاة ---------- */
function nxTime12(str){
  const m = /^(\d{1,2}):(\d{2})/.exec(str || '');
  if(!m) return str || '';
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'ص' : 'م'}`;
}
/* Ligne de transparence GPS — feuille إعدادات المواقيت uniquement (écran الصلاة épuré depuis v95) */
function nxGpsStatusText(nx, now){
  const lp = nx.lastPosition;
  if(nx.mosque) return 'المواقيت حسب المسجد المختار، والقبلة من موقعك';
  if(nx.gps && lp && lp.at){
    const acc = Number.isFinite(lp.accuracy) ? 'دقة GPS: ±' + n(Math.round(lp.accuracy)) + ' م' : 'موقع GPS';
    const when = new Date(lp.at);
    const hh = String(when.getHours()).padStart(2,'0'), mm = String(when.getMinutes()).padStart(2,'0');
    const ageH = ((now || new Date()).getTime() - lp.at) / 3600000;
    let txt = acc + ' • حُدّد في ' + n(hh + ':' + mm);
    if(Number.isFinite(lp.accuracy) && lp.accuracy > 100) txt += ' • دقة ضعيفة، حدّث الموقع في مكان مفتوح';
    else if(ageH > 24) txt += ' • موقع قديم، يُفضّل تحديثه';
    return txt;
  }
  if(!nx.gps && nx.tzName) return 'اختيار يدوي • الأوقات بتوقيت ' + nx.tzName;
  return 'اختيار يدوي';
}
function nxRenderPrayers(prayers, now, bearing){
  const nx = state.nx;
  const next = nxNextPrayer(prayers, now);
  const place = nxPlaceLabel(nx);
  const cityEl = document.getElementById('nxCityName');
  if(cityEl) cityEl.textContent = place.main;
  nxUpdateCompassUI(bearing);
  const dateGregEl = document.getElementById('nxPrayerDateGreg');
  if(dateGregEl) dateGregEl.textContent = nxGregString(now);
  const dateHijriEl = document.getElementById('nxPrayerDateHijri');
  if(dateHijriEl) dateHijriEl.textContent = nxHijriString(now).replace(/\s*هـ\s*$/, '');
  const distEl = document.getElementById('nxQiblaDist');
  if(distEl) distEl.textContent = n(nxDistanceKm(nx.lat, nx.lon)) + ' كم';
  const altEl = document.getElementById('nxQiblaAlt');
  if(altEl) altEl.textContent = nx.elevation === null ? 'غير متاح' : n(Math.round(nx.elevation)) + ' م';

  const list = document.getElementById('nxPrayerList');
  if(!list) return;
  const sig = next.key + '|' + NX_PRAYERS.map(p=>`${p.key}:${prayers[p.key].str}:${nx.alerts[p.key]?1:0}:${nx.modes[p.key]||'silent'}:${nxPrayerAdhan(p.key)}:${nx.iqama[p.key]||0}`).join(',');
  if(sig === nxPrayerListSig && list.children.length) return;
  nxPrayerListSig = sig;
  list.innerHTML = NX_PRAYERS.map(p=>{
    const t = prayers[p.key];
    const isNext = next.key === p.key;
    const on = !!nx.alerts[p.key];
    const mode = nx.modes[p.key] || 'silent';
    const modeChoice = NX_MODES.find(m=>m.key===mode) || NX_MODES[2];
    const modeLabel = modeChoice.key === 'audio' ? `صوت واهتزاز، ${nxAdhanName(nxPrayerAdhan(p.key))}` : modeChoice.key === 'vibrate' ? 'اهتزاز فقط' : 'صامت';
    const iq = nx.iqama[p.key] || 0;
    return `<button type="button" class="nx-prayer-row ${isNext?'next':''}" data-prayer="${p.key}" data-mode="${modeChoice.key}${on?'':'-off'}" onclick="nxOpenPrayerAlerts('${p.key}')" aria-label="${p.name} ${n(t.str)}${iq > 0 ? '، الإقامة بعد ' + n(iq) + ' دقيقة' : ''} — ${on ? modeLabel : 'التنبيه متوقف'}">
      <span class="nx-prayer-row-name">${p.name}</span>
      <span class="nx-mode-indicator ${modeChoice.key}${on?'':' off'}" title="${on ? modeLabel : 'التنبيه متوقف'}" aria-hidden="true">${nxModeIcon(modeChoice)}</span>
      <span class="nx-prayer-row-time">${nxTime12(t.str)}${iq > 0 ? `<small class="nx-iqama">+${n(iq)}</small>` : ''}</span>
    </button>`;
  }).join('');
}
function nxToggleAlert(key){
  state.nx.alerts[key] = !state.nx.alerts[key];
  if(state.nx.alerts[key]){
    const plugin = nxNativePlugin();
    if(plugin) Promise.resolve(plugin.requestNotificationPermission()).catch(()=>{});
    else nxRequestNotifications();
  }
  saveState();
  nxRefresh();
  if(typeof nxSheetDetailKey !== 'undefined' && nxSheetDetailKey && document.getElementById('nxSheet').classList.contains('show')){
    nxOpenPrayerAlerts(nxSheetDetailKey);
  }
  showToast(state.nx.alerts[key] ? `تم تفعيل تنبيه ${NX_PRAYERS.find(p=>p.key===key).name}` : 'تم إيقاف التنبيه');
}
/* ---------- الموقع التلقائي، الدولة، الطريقة، تصحيح الدقائق ---------- */
const NX_LOCATION_MOVE_METERS = 1000; // إعادة الحساب عند تحرّك واضح ≥ 1 كم أو تغيّر الدولة
let nxLocationWatchId = null;

function nxDeviceTimeZone(){
  try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){ return ''; }
}
function nxApplyPosition(lat, lon, altitude, accuracy, fromGps, opts){
  const nx = state.nx;
  const o = opts || {};
  const code = nxCountryCode(lat, lon);
  const country = nxCountryName(code);
  const near = nxNearestKnownCity(lat, lon, 30);
  const oldMethod = nxEffectiveMethod(nx);
  const alt = Number.isFinite(altitude) ? altitude : null;
  const cityName = fromGps
    ? (o.cityName || (near ? near.name : 'موقعي الحالي'))
    : (nx.cityName || country || 'موقعي الحالي');
  Object.assign(nx, {
    lat, lon, elevation: alt,
    countryCode: code, countryName: country,
    cityKey: fromGps ? 'gps' : (near ? near.key : nx.cityKey),
    cityName,
    gps: !!fromGps
  });
  if(fromGps){
    // Position de l'appareil : fuseau de l'appareil (DST automatique).
    nx.tz = -new Date().getTimezoneOffset() / 60;
    nx.tzName = nxDeviceTimeZone();
    nx.lastPosition = {
      lat, lon, altitude: alt,
      accuracy: Number.isFinite(accuracy) ? Math.max(0, accuracy) : null,
      countryCode: code, countryName: country,
      cityName,
      at: o.at || Date.now()
    };
  }
  // Ville manuelle : on garde son fuseau (tz/tzName posés par nxChooseCity)
  // et on ne détruit pas la dernière position GPS connue.
  saveState(); nxRefresh();
  return { methodChanged: nxEffectiveMethod(nx) !== oldMethod, code, country };
}
/* ---------- v94 : détection GPS haute précision, multi-lectures ----------
   watchPosition enableHighAccuracy, maximumAge:0 (jamais de cache navigateur),
   on garde la lecture la plus précise, arrêt dès ±25 m (ou ±50 m après 6 s),
   sinon meilleure lecture après 15 s. Le watch est toujours arrêté ensuite. */
const NX_GPS_TARGET_ACCURACY = 25;
const NX_GPS_EARLY_ACCURACY = 50;
const NX_GPS_EARLY_MS = 6000;
const NX_GPS_MAX_MS = 15000;
let nxPreciseLocatePromise = null;
function nxPreciseLocate(opts){
  const o = opts || {};
  if(nxPreciseLocatePromise) return nxPreciseLocatePromise;
  const maxMs = Number.isFinite(o.maxMs) ? o.maxMs : NX_GPS_MAX_MS;
  nxPreciseLocatePromise = new Promise(resolve=>{
    if(!('geolocation' in navigator)){
      nxPreciseLocatePromise = null;
      resolve({ ok:false, error:{ code:0 } });
      return;
    }
    let best = null, lastError = null, done = false, watchId = null;
    const started = Date.now();
    const finish = result=>{
      if(done) return;
      done = true;
      clearTimeout(timer);
      if(watchId !== null){ try{ navigator.geolocation.clearWatch(watchId); }catch(e){} }
      nxPreciseLocatePromise = null;
      resolve(result);
    };
    const timer = setTimeout(()=>{
      if(best) finish({ ok:true, reading:best, timedOut:true });
      else finish({ ok:false, error:lastError || { code:3 } });
    }, maxMs);
    try{
      watchId = navigator.geolocation.watchPosition(pos=>{
        const c = pos.coords || {};
        const reading = {
          lat:c.latitude, lon:c.longitude,
          altitude:Number.isFinite(c.altitude) ? c.altitude : null,
          accuracy:Number.isFinite(c.accuracy) ? c.accuracy : Infinity,
          at:pos.timestamp || Date.now()
        };
        if(!Number.isFinite(reading.lat) || !Number.isFinite(reading.lon)) return;
        if(!best || reading.accuracy < best.accuracy) best = reading;
        if(typeof o.onProgress === 'function'){ try{ o.onProgress(best, reading); }catch(e){} }
        const elapsed = Date.now() - started;
        if(best.accuracy <= NX_GPS_TARGET_ACCURACY || (elapsed >= NX_GPS_EARLY_MS && best.accuracy <= NX_GPS_EARLY_ACCURACY)){
          finish({ ok:true, reading:best });
        }
      }, err=>{
        lastError = err;
        if(err && err.code === 1) finish(best ? { ok:true, reading:best } : { ok:false, error:err });
      }, { enableHighAccuracy:true, maximumAge:0, timeout:maxMs });
    }catch(e){
      finish({ ok:false, error:{ code:2 } });
    }
  });
  return nxPreciseLocatePromise;
}
/* Reverse geocoding ponctuel (détection explicite uniquement) : Nominatim /
   OpenStreetMap, sans clé, résultat mis en cache avec la position. La position
   n'est envoyée nulle part d'autre, et jamais sans demande de l'utilisateur. */
function nxParseReverseGeocode(data){
  const a = (data && data.address) || {};
  const city = a.city || a.town || a.village || a.municipality || a.county || '';
  const area = a.suburb || a.neighbourhood || a.city_district || '';
  const clean = v => (typeof v === 'string' ? v.trim().slice(0,60) : '');
  const c = clean(city), ar = clean(area);
  if(ar && c && ar !== c) return ar + '، ' + c;
  return c || ar || '';
}
async function nxReverseGeocode(lat, lon){
  try{
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(()=>{ try{ ctrl.abort(); }catch(e){} }, 6000) : null;
    const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=ar&lat='
      + encodeURIComponent(Number(lat).toFixed(5)) + '&lon=' + encodeURIComponent(Number(lon).toFixed(5));
    const res = await fetch(url, ctrl ? { signal:ctrl.signal } : {});
    if(timer) clearTimeout(timer);
    if(!res.ok) return '';
    return nxParseReverseGeocode(await res.json());
  }catch(e){ return ''; }
}
function nxStartLocationWatch(){
  if(!('geolocation' in navigator) || nxLocationWatchId !== null) return;
  nxLocationWatchId = navigator.geolocation.watchPosition(pos=>{
    const { latitude, longitude, altitude, accuracy } = pos.coords;
    const nx = state.nx;
    if(Number.isFinite(accuracy) && accuracy > 1000) return; // lecture trop floue : on garde la position précise
    const moved = nxDistanceMeters(nx.lat, nx.lon, latitude, longitude) >= NX_LOCATION_MOVE_METERS;
    const countryChanged = nxCountryCode(latitude, longitude) !== nx.countryCode;
    if(moved || countryChanged || !nx.lastPosition){
      const res = nxApplyPosition(latitude, longitude, altitude, accuracy, true);
      if(res.methodChanged) showToast('الطريقة: ' + nxMethodDef(nx).label);
    }
  }, ()=>{ /* يُحتفظ بالموقع الأخير للعمل بدون إنترنت */ },
  { enableHighAccuracy:false, maximumAge:60000, timeout:20000 });
}
function nxMaybeStartLocationWatch(){
  if(state.nx.autoMethod === false) return;
  if(state.nx.gps){ nxStartLocationWatch(); return; }
  if(navigator.permissions && typeof navigator.permissions.query === 'function'){
    navigator.permissions.query({name:'geolocation'}).then(r=>{
      if(r.state === 'granted') nxStartLocationWatch();
    }).catch(()=>{});
  }
}
/* Détection automatique prudente : jamais de demande de permission à
   l'ouverture (bouton « تحديث الموقع بدقة (GPS) » dans la feuille إعدادات المواقيت pour ça). Si la permission est déjà
   accordée et la position stockée vieille (> 6 h) ou floue (> 100 m),
   redétection précise silencieuse ; sinon on garde la position connue. */
let nxGeoAutoAsked = false;
function nxAutoLocate(){
  if(!('geolocation' in navigator) || state.nx.autoMethod === false) return;
  if(nxGeoAutoAsked) return;
  nxGeoAutoAsked = true;
  const silent = ()=>{ nxLocateSilent(); };
  if(navigator.permissions && typeof navigator.permissions.query === 'function'){
    navigator.permissions.query({name:'geolocation'}).then(res=>{
      if(res.state === 'granted') silent();
      // 'prompt' / 'denied' : on ne force rien, le bouton تحديث الموقع بدقة (GPS) est dans la feuille des réglages
    }).catch(()=>{ if(state.nx.gps) silent(); });
  } else if(state.nx.gps) silent();
}
function nxLocateSilent(){
  if(state.nx.autoMethod === false) return;
  const lp = state.nx.lastPosition;
  if(state.nx.gps && lp && lp.at && (Date.now() - lp.at) < 6 * 3600 * 1000
     && (!Number.isFinite(lp.accuracy) || lp.accuracy <= 100)){
    nxStartLocationWatch();
    return;
  }
  nxPreciseLocate({ maxMs:10000 }).then(res=>{
    if(res.ok){
      const r = res.reading;
      nxApplyPosition(r.lat, r.lon, r.altitude, r.accuracy, true, { at:r.at });
      nxStartLocationWatch();
    }
    // refus ou indisponible : on garde la dernière position / ville, affichée comme telle
  });
}
function nxEnterPrayers(){
  if(!state.nx) return;
  nxEnsureNativePermissions();
  nxAutoLocate();
  nxAutoCompass();
  nxSyncNativeSchedule(true);
}
function nxOpenCity(){
  const cities = NX_CITIES.map(c=>`<button type="button" class="nx-list-btn ${state.nx.cityKey===c.key?'active':''}" onclick="nxChooseCity('${c.key}')"><span>${c.name}</span><span class="nx-muted">${n(c.lat.toFixed(2))}°, ${n(c.lon.toFixed(2))}°</span></button>`).join('');
  nxShowSheet('اختيار المدينة', `
    <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:14px" onclick="nxDetectLocation()">
      <span class="ic ic-map-pin-kaaba ic-sm" aria-hidden="true"></span>
      تحديث الموقع بدقة (GPS)
    </button>
    <div class="nx-field"><label>أو ابحث عن مدينة</label><input type="text" id="nxCitySearch" placeholder="اكتب اسم المدينة..." oninput="nxFilterCities()" /></div>
    <div id="nxCityList">${cities}</div>
    <p class="nx-source-box">تُحدَّد الدولة والطريقة تلقائياً من الإحداثيات بدون إنترنت بواسطة @rapideditor/country-coder. عند رفض الموقع يمكنك اختيار مدينة يدوياً.</p>
  `, nxOpenSettings);
}
function nxFilterCities(){
  const q = (document.getElementById('nxCitySearch')?.value || '').trim();
  document.querySelectorAll('#nxCityList .nx-list-btn').forEach(b=>{
    b.classList.toggle('nx-hidden', q && !b.textContent.includes(q));
  });
}
function nxChooseCity(key){
  const c = NX_CITIES.find(x=>x.key===key);
  if(!c) return;
  Object.assign(state.nx, { cityKey:c.key, cityName:c.name, gps:false, tz:c.tz, tzName:c.tzName || '' });
  const res = nxApplyPosition(c.lat, c.lon, null, null, false);
  nxCloseSheet();
  showToast('تم ضبط المدينة: ' + c.name + ' • ' + (res.country || nxMethodDef(state.nx).label));
}
function nxGpsErrorHtml(err){
  const code = err && err.code;
  const lp = state.nx.lastPosition;
  let head, help;
  if(code === 1){
    head = 'تم رفض إذن الموقع';
    help = 'للسماح: إعدادات iPhone ← الخصوصية والأمن ← خدمات الموقع ← Safari (أو التطبيق) ← «أثناء الاستخدام»، وفعّل «الموقع الدقيق». ثم عد واضغط «تحديث الموقع».';
  } else if(code === 3){
    head = 'انتهت مهلة تحديد الموقع';
    help = 'جرّب في مكان مفتوح بعيداً عن المباني العالية، وتأكد من تفعيل خدمات الموقع، ثم أعد المحاولة.';
  } else {
    head = 'تعذّر تحديد الموقع حالياً';
    help = 'تأكد من تفعيل خدمات الموقع ومن وجود إشارة، وجرّب في مكان مفتوح ثم أعد المحاولة.';
  }
  let fallback = '';
  if(lp && lp.at){
    const when = new Date(lp.at);
    fallback = '<br><br>آخر موقع معروف: ' + nxEsc(lp.cityName || 'موقعي الحالي')
      + ' — حُدّد في ' + n(nxGregString(when)) + ' ' + n(String(when.getHours()).padStart(2,'0') + ':' + String(when.getMinutes()).padStart(2,'0'))
      + (Number.isFinite(lp.accuracy) ? ' (دقة ±' + n(Math.round(lp.accuracy)) + ' م)' : '')
      + '. المواقيت الحالية محسوبة على هذا الموقع.';
  } else {
    fallback = '<br><br>المواقيت الحالية محسوبة على المدينة المختارة يدوياً: ' + nxEsc(state.nx.cityName || '') + '.';
  }
  return '<div class="nx-source-box" role="alert"><strong>' + head + '</strong><br>' + help + fallback + '</div>'
    + '<button type="button" class="nx-btn-green" style="width:100%;margin-top:12px" onclick="nxDetectLocation()">إعادة المحاولة</button>'
    + '<button type="button" class="nx-btn-ghost" style="width:100%;margin-top:8px" onclick="nxOpenCity()">اختيار مدينة يدوياً</button>';
}
async function nxDetectLocation(){
  if(!('geolocation' in navigator)){
    nxShowSheet('تحديد الموقع بدقة', nxGpsErrorHtml({ code:0 }), nxOpenSettings);
    return;
  }
  nxShowSheet('تحديد الموقع بدقة', `
    <div class="nx-source-box" id="nxGpsStatus" role="status" aria-live="polite">جارٍ تحديد الموقع بدقة…</div>
    <p class="nx-muted" style="margin-top:10px;line-height:1.9">نأخذ عدة قراءات GPS ونحتفظ بالأدقّ. ابقَ في مكان مفتوح إن أمكن، فقد يستغرق ذلك بضع ثوانٍ.</p>
  `, nxOpenSettings);
  const res = await nxPreciseLocate({ onProgress:(best)=>{
    const el = document.getElementById('nxGpsStatus');
    if(el && best) el.textContent = 'جارٍ تحديد الموقع بدقة… الدقة الحالية: ±' + n(Math.round(best.accuracy)) + ' م';
  }});
  if(!res.ok){
    nxShowSheet('تحديد الموقع بدقة', nxGpsErrorHtml(res.error), nxOpenSettings);
    return;
  }
  const r = res.reading;
  const applied = nxApplyPosition(r.lat, r.lon, r.altitude, r.accuracy, true, { at:r.at });
  nxStartLocationWatch();
  const statusEl = document.getElementById('nxGpsStatus');
  if(statusEl) statusEl.textContent = 'تم تحديد الموقع بدقة ±' + n(Math.round(r.accuracy)) + ' م، جارٍ التعرف على المدينة…';
  const place = await nxReverseGeocode(r.lat, r.lon);
  if(place){
    state.nx.cityName = place;
    if(state.nx.lastPosition) state.nx.lastPosition.cityName = place;
    saveState(); nxRefresh();
  }
  const nx = state.nx;
  const when = new Date(r.at);
  const weak = r.accuracy > 100;
  nxShowSheet('تم تحديد الموقع', `
    <div class="nx-source-box" role="status">
      <strong>${nxEsc(nx.cityName)}</strong>${applied.country ? ' — ' + nxEsc(applied.country) : ''}<br>
      دقة GPS: ±${n(Math.round(r.accuracy))} م • حُدّد في ${n(String(when.getHours()).padStart(2,'0') + ':' + String(when.getMinutes()).padStart(2,'0'))}<br>
      <span class="nx-muted" dir="ltr" style="unicode-bidi:isolate">${n(r.lat.toFixed(4))}, ${n(r.lon.toFixed(4))}</span>
      • الطريقة: ${nxEsc(nxMethodDef(nx).label)}
      ${weak ? '<br><strong>الدقة ضعيفة</strong> — المواقيت تقريبية. اخرج إلى مكان مفتوح واضغط «تحديث الموقع» من جديد لدقة أفضل.' : ''}
    </div>
    <button type="button" class="nx-btn-green" style="width:100%;margin-top:12px" onclick="nxCloseSheet()">تم</button>
    <p class="nx-source-box">يُحفظ موقعك على جهازك فقط. عند الضغط على «تحديث الموقع» فقط تُرسل الإحداثيات مرة واحدة إلى OpenStreetMap (Nominatim) لمعرفة اسم المدينة، ولا تُرسل إلى أي جهة أخرى.</p>
  `, nxOpenSettings);
  showToast('تم تحديد الموقع ✓ ±' + n(Math.round(r.accuracy)) + ' م • ' + nxMethodDef(nx).label);
}
function nxSetAsr(mode){
  state.nx.asr = mode === 'hanafi' ? 'hanafi' : 'standard';
  saveState(); nxRefresh(); nxOpenSettings();
  showToast(state.nx.asr === 'hanafi' ? 'العصر: المذهب الحنفي' : 'العصر: الجمهور (الشافعي)');
}
function nxSetAutoMethod(enabled){
  state.nx.autoMethod = !!enabled;
  saveState(); nxRefresh(); nxOpenSettings();
  showToast(enabled ? 'الطريقة تلقائية حسب الدولة' : 'الطريقة يدوية');
}
function nxOpenMethod(){ nxOpenSettings(); }
function nxChooseMethod(key){
  if(!NX_METHODS[key]) return;
  state.nx.autoMethod = false;
  state.nx.method = PRAYER_CONFIG.resolveMethod(key);
  saveState(); nxRefresh(); nxOpenSettings();
  showToast('الطريقة: ' + NX_METHODS[state.nx.method].label);
}
function nxAdjustPrayer(key, delta){
  if(!Object.prototype.hasOwnProperty.call(state.nx.adjust, key)) return;
  state.nx.adjust[key] = Math.max(-60, Math.min(60, (state.nx.adjust[key] || 0) + delta));
  saveState(); nxRefresh(); nxOpenSettings();
}
function nxResetAdjustments(){
  for(const p of NX_PRAYERS) state.nx.adjust[p.key] = 0;
  saveState(); nxRefresh(); nxOpenSettings();
  showToast('تمت إعادة التصحيح إلى الصفر');
}
function nxAdjustIqama(key, delta){
  if(!Object.prototype.hasOwnProperty.call(state.nx.iqama, key)) return;
  state.nx.iqama[key] = Math.max(0, Math.min(60, (state.nx.iqama[key] || 0) + delta));
  saveState(); nxRefresh(); nxOpenSettings();
}
function nxResetIqama(){
  for(const k of Object.keys(state.nx.iqama)) state.nx.iqama[k] = 0;
  saveState(); nxRefresh(); nxOpenSettings();
  showToast('تمت إعادة الإقامة إلى الصفر');
}

/* ---------- المساجد القريبة (OpenStreetMap / Overpass) والمواقيت حسب المسجد المختار ---------- */
const NX_OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];
function nxOverpassQuery(lat, lon, radius){
  return `[out:json][timeout:20];(nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${Number(lat).toFixed(5)},${Number(lon).toFixed(5)}););out center 80;`;
}
function nxMosqueName(tags){
  const t = tags || {};
  const pick = k => (typeof t[k] === 'string' ? t[k].trim() : '');
  return pick('name') || pick('name:ar') || pick('name:fr') || pick('name:en') || pick('name:tr');
}
function nxParseMosques(payload, centerLat, centerLon){
  const els = payload && Array.isArray(payload.elements) ? payload.elements : [];
  const seen = new Map();
  for(const el of els){
    const tags = el && el.tags ? el.tags : {};
    const name = nxMosqueName(tags);
    if(!name) continue;
    const lat = Number.isFinite(el.lat) ? el.lat : (el.center && Number.isFinite(el.center.lat) ? el.center.lat : null);
    const lon = Number.isFinite(el.lon) ? el.lon : (el.center && Number.isFinite(el.center.lon) ? el.center.lon : null);
    if(lat === null || lon === null) continue;
    const key = name.toLowerCase().replace(/[\s\-–—'’.,()]+/g,' ').trim();
    const ar = typeof tags['name:ar'] === 'string' && tags['name:ar'].trim() && tags['name:ar'].trim() !== name ? tags['name:ar'].trim().slice(0,80) : '';
    const item = { name: name.slice(0,80), arName: ar, lat, lon, dist: Math.round(nxDistanceMeters(centerLat, centerLon, lat, lon)) };
    const prev = seen.get(key);
    if(!prev || item.dist < prev.dist) seen.set(key, item);
  }
  return [...seen.values()].sort((a,b)=>a.dist-b.dist).slice(0, 40);
}
async function nxFetchOverpass(lat, lon, radius){
  const query = nxOverpassQuery(lat, lon, radius);
  let lastErr = null;
  for(const base of NX_OVERPASS_URLS){
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(()=>{ try{ ctrl.abort(); }catch(e){} }, 20000) : null;
    try{
      const res = await fetch(base + '?data=' + encodeURIComponent(query), ctrl ? { signal: ctrl.signal } : {});
      if(timer) clearTimeout(timer);
      if(!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    }catch(error){
      if(timer) clearTimeout(timer);
      lastErr = error;
    }
  }
  throw lastErr || new Error('overpass');
}
const nxMosqueState = { status:'idle', items:[], center:null, at:0 };
function nxCurrentPositionQuick(timeout){
  return nxPreciseLocate({ maxMs: timeout || 8000 }).then(res=>
    res.ok ? { lat:res.reading.lat, lon:res.reading.lon } : null);
}
function nxMosqueFallbackCenter(){
  const nx = state.nx;
  const lp = nx.lastPosition;
  if(lp && Number.isFinite(lp.lat) && Number.isFinite(lp.lon) && lp.at && (Date.now() - lp.at) < 60 * 24 * 3600 * 1000){
    return { lat: lp.lat, lon: lp.lon, gps: true };
  }
  return { lat: nx.lat, lon: nx.lon, gps: !!nx.gps };
}
function nxMosqueDistText(m){
  return m < 1000 ? n(m) + ' م' : n((m / 1000).toFixed(1)) + ' كم';
}
function nxRenderMosqueList(){
  const list = document.getElementById('nxMosqueList');
  if(!list) return;
  const st = nxMosqueState;
  if(st.status === 'loading'){
    list.innerHTML = `<p class="nx-muted" style="padding:12px 2px">جاري جلب المساجد القريبة...</p>`;
    return;
  }
  if(st.status === 'error'){
    list.innerHTML = `<div class="nx-source-box" style="margin-bottom:10px">تعذر جلب المساجد القريبة. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.</div>
      <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:10px" onclick="nxLoadNearbyMosques(true)">إعادة المحاولة</button>`;
    return;
  }
  if(!st.items.length){
    list.innerHTML = `<p class="nx-muted" style="padding:12px 2px">لم يتم العثور على مساجد مسماة قريبة من موقعك.</p>`;
    return;
  }
  const cur = state.nx.mosque;
  list.innerHTML = st.items.map((m, i)=>{
    const active = cur && Math.abs(cur.lat - m.lat) < 0.0006 && Math.abs(cur.lon - m.lon) < 0.0006;
    return `<button type="button" class="nx-list-btn ${active?'active':''}" onclick="nxChooseMosque(${i})">
      <span class="nx-mosque-item"><strong>${nxEsc(m.name)}</strong>${m.arName ? `<small>${nxEsc(m.arName)}</small>` : ''}</span>
      <span class="nx-muted nx-mosque-dist">${nxMosqueDistText(m.dist)}</span>
    </button>`;
  }).join('');
  const q = (document.getElementById('nxMosqueSearch')?.value || '').trim();
  if(q) nxFilterMosques();
}
function nxFilterMosques(){
  const q = (document.getElementById('nxMosqueSearch')?.value || '').trim().toLowerCase();
  document.querySelectorAll('#nxMosqueList .nx-list-btn').forEach(b=>{
    b.classList.toggle('nx-hidden', !!q && !b.textContent.toLowerCase().includes(q));
  });
}
async function nxLoadNearbyMosques(force){
  const st = nxMosqueState;
  if(st.status === 'loading') return;
  let center = (!force && st.center) ? st.center : null;
  st.status = 'loading'; st.items = []; st.center = center;
  nxRenderMosqueList();
  if(!center){
    const pos = await nxCurrentPositionQuick(7000);
    center = pos ? { lat: pos.lat, lon: pos.lon, gps: true } : nxMosqueFallbackCenter();
    st.center = center;
  }
  try{
    let payload = await nxFetchOverpass(center.lat, center.lon, 6000);
    let items = nxParseMosques(payload, center.lat, center.lon);
    if(items.length < 3){
      try{
        const wide = await nxFetchOverpass(center.lat, center.lon, 25000);
        const more = nxParseMosques(wide, center.lat, center.lon);
        if(more.length > items.length) items = more;
      }catch(error){ /* on garde le résultat du premier rayon */ }
    }
    st.items = items; st.status = 'ready'; st.at = Date.now();
  }catch(error){ st.status = 'error'; }
  nxRenderMosqueList();
}
function nxOpenMosques(){
  const nx = state.nx;
  const cur = nx.mosque;
  const curHtml = cur
    ? `<strong>المسجد المختار:</strong> ${nxEsc(cur.name)}<br><span class="nx-muted">المواقيت تُحسب على إحداثيات هذا المسجد، والقبلة من مكانك أنت.</span>
       <button type="button" class="nx-btn-ghost" style="width:100%;margin-top:8px" onclick="nxClearMosque()">إلغاء اختيار المسجد (المواقيت حسب موقعي)</button>`
    : `<span class="nx-muted">لم تختر مسجداً؛ المواقيت تُحسب حسب موقعك الحالي. اختر مسجداً أدناه لتُحسب المواقيت على إحداثياته.</span>`;
  const html = `
    <div class="nx-source-box" style="margin-bottom:12px" id="nxMosqueCurrent">${curHtml}</div>
    <div class="nx-field" style="margin-bottom:10px"><label>المساجد القريبة من موقعك</label>
      <input type="text" id="nxMosqueSearch" placeholder="ابحث باسم المسجد..." oninput="nxFilterMosques()" />
    </div>
    <button type="button" class="nx-btn-ghost" style="width:100%;margin-bottom:10px" onclick="nxLoadNearbyMosques(true)">تحديث القائمة حسب موقعي الآن</button>
    <div id="nxMosqueList"></div>
    <p class="nx-source-box">المساجد من OpenStreetMap (© OpenStreetMap contributors). بعد الاختيار تُحسب المواقيت محلياً بدون إنترنت على إحداثيات المسجد، والطريقة حسب دولة المسجد تلقائياً.</p>`;
  nxShowSheet('المسجد والمواقيت', html, nxOpenPrayerMenu);
  if(nxMosqueState.status === 'ready' && nxMosqueState.center && (Date.now() - nxMosqueState.at) < 5 * 60000){
    nxRenderMosqueList();
  } else {
    nxLoadNearbyMosques(true);
  }
}
function nxChooseMosque(i){
  const m = nxMosqueState.items && nxMosqueState.items[i];
  if(!m) return;
  state.nx.mosque = { name: m.name.slice(0,80), lat: m.lat, lon: m.lon };
  saveState(); nxRefresh(); nxSyncNativeSchedule(true);
  nxOpenMosques();
  showToast('تم اختيار المسجد: ' + m.name + ' • ' + nxMethodDef(state.nx).label);
}
function nxClearMosque(){
  if(!state.nx.mosque) return;
  state.nx.mosque = null;
  saveState(); nxRefresh(); nxSyncNativeSchedule(true);
  nxOpenMosques();
  showToast('تم إلغاء اختيار المسجد — المواقيت حسب موقعك');
}
function nxOpenSettings(){
  const nx = state.nx;
  const place = nxPlaceLabel(nx);
  const m = nxMethodDef(nx);
  const auto = nx.autoMethod !== false;
  const prayers = nxCalcPrayers(new Date(), nx);
  const methods = Object.entries(NX_METHODS).map(([k,v])=>
    `<button type="button" class="nx-list-btn ${nx.method===k?'active':''}" onclick="nxChooseMethod('${k}')"><span>${v.label}</span><span class="nx-muted">${v.angles ? v.angles[0]+'° / '+v.angles[1]+'°' : ''}</span></button>`
  ).join('');
  const adjustRows = NX_PRAYERS.map(p=>{
    const a = nx.adjust[p.key] || 0;
    return `<div class="nx-adjust-row">
      <span class="nx-adjust-name"><span class="ic ic-${p.icon} ic-sm" aria-hidden="true"></span>${p.name} <span class="nx-muted">${n(prayers[p.key].str)}</span></span>
      <span class="nx-adjust-controls">
        <button type="button" onclick="nxAdjustPrayer('${p.key}',-1)" aria-label="إنقاص دقيقة">−</button>
        <strong>${a > 0 ? '+' + n(a) : n(a)}</strong>
        <button type="button" onclick="nxAdjustPrayer('${p.key}',1)" aria-label="زيادة دقيقة">+</button>
      </span>
    </div>`;
  }).join('');
  const iqamaRows = NX_PRAYERS.filter(p=>p.key !== 'sunrise').map(p=>{
    const v = nx.iqama[p.key] || 0;
    return `<div class="nx-adjust-row">
      <span class="nx-adjust-name"><span class="ic ic-${p.icon} ic-sm" aria-hidden="true"></span>${p.name} <span class="nx-muted">${n(prayers[p.key].str)}</span></span>
      <span class="nx-adjust-controls">
        <button type="button" onclick="nxAdjustIqama('${p.key}',-1)" aria-label="إنقاص دقيقة للإقامة">−</button>
        <strong dir="ltr" style="unicode-bidi:isolate">${v > 0 ? '+' + n(v) : n(v)}</strong>
        <button type="button" onclick="nxAdjustIqama('${p.key}',1)" aria-label="زيادة دقيقة للإقامة">+</button>
      </span>
    </div>`;
  }).join('');
  nxShowSheet('إعدادات المواقيت', `
    <div class="nx-source-box" style="margin-bottom:12px">
      <strong>الموقع:</strong> ${place.main}${place.country && place.main !== place.country ? ' — ' + place.country : ''}${place.code ? ' (' + place.code + ')' : ''}<br>
      <span class="nx-muted">${nxGpsStatusText(nx, new Date())}</span><br>
      <strong>الطريقة المستخدمة:</strong> ${m.label}<br>
      <span class="nx-muted">${m.source}</span>
    </div>
    <div class="nx-mode-row two" style="margin-bottom:12px">
      <button type="button" class="nx-list-btn ${auto?'active':''}" onclick="nxSetAutoMethod(true)">تلقائي حسب الموقع</button>
      <button type="button" class="nx-list-btn ${!auto?'active':''}" onclick="nxSetAutoMethod(false)">اختيار يدوي</button>
    </div>
    <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:8px" onclick="nxDetectLocation()">
      <span class="ic ic-map-pin-kaaba ic-sm" aria-hidden="true"></span>
      تحديث الموقع بدقة (GPS)
    </button>
    <button type="button" class="nx-btn-ghost" style="width:100%;margin-bottom:8px" onclick="nxOpenMosques()">اختيار المسجد (المساجد القريبة منك)</button>
    <button type="button" class="nx-btn-ghost" style="width:100%;margin-bottom:14px" onclick="nxOpenCity()">اختيار مدينة (عند رفض الموقع)</button>
    ${auto ? '' : `<div class="nx-field" style="margin-bottom:14px"><label>طريقة الحساب</label>${methods}</div>`}
    <div class="nx-field" style="margin-bottom:14px"><label>وقت العصر (المذهب)</label>
      <div class="nx-mode-row two">
        <button type="button" class="nx-list-btn ${nx.asr!=='hanafi'?'active':''}" onclick="nxSetAsr('standard')" aria-pressed="${nx.asr!=='hanafi'}">الجمهور (الشافعي)</button>
        <button type="button" class="nx-list-btn ${nx.asr==='hanafi'?'active':''}" onclick="nxSetAsr('hanafi')" aria-pressed="${nx.asr==='hanafi'}">الحنفي</button>
      </div>
    </div>
    <div class="nx-field" style="margin-bottom:10px"><label>الإقامة: دقائق بعد الأذان لكل صلاة</label>${iqamaRows}
      <button type="button" class="nx-btn-ghost" style="width:100%;margin-top:8px" onclick="nxResetIqama()">إعادة الإقامة إلى الصفر</button>
    </div>
    <div class="nx-field" style="margin-bottom:10px"><label>تصحيح الدقائق لكل صلاة</label>${adjustRows}
      <button type="button" class="nx-btn-ghost" style="width:100%;margin-top:8px" onclick="nxResetAdjustments()">إعادة التصحيح إلى الصفر</button>
    </div>
    <p class="nx-source-box">تُحسب المواقيت محلياً بدون إنترنت بمكتبة adhan، والدولة من الإحداثيات بمكتبة @rapideditor/country-coder. موقع GPS يُقاس بعدة قراءات عالية الدقة وتُعرض دقته بالمتر؛ الأوقات حسب توقيت الجهاز (ومدينة يدوية في بلد آخر تُعرض بتوقيتها). يُحفظ الموقع على جهازك فقط، ولا يُرسل إلا مرة واحدة إلى OpenStreetMap عند ضغط «تحديث الموقع» لمعرفة اسم المدينة.</p>
  `);
}
let nxCompassRaf = 0;
let nxCompassHandler = null;
let nxCompassPermPending = false;
let nxCompassTapBound = false;
function nxCompassSupported(){ return typeof DeviceOrientationEvent !== 'undefined'; }
function nxCompassNeedsPermission(){ return nxCompassSupported() && typeof DeviceOrientationEvent.requestPermission === 'function'; }
function nxUpdateCompassVisibility(){
  const active = !!nxCompassHandler;
  const btn = document.getElementById('nxCompassEnableBtn');
  if(btn) btn.classList.toggle('hidden', active);
  const wrap = document.getElementById('nxCompassWrap');
  if(wrap) wrap.classList.toggle('no-compass', !active);
}
function nxCompassStart(silent){
  if(nxCompassHandler) return true;
  if(!nxCompassSupported()){ if(!silent) showToast('هذا الجهاز لا يدعم مستشعر الاتجاه'); return false; }
  const handler = (e)=>{
    const heading = QuranInteraction.compassHeadingFromEvent(e);
    if(heading !== null){
      state.nx.heading = heading;
      const bearing = nxQiblaBearing(state.nx.lat, state.nx.lon);
      const difference = QuranInteraction.angularDifference(heading, bearing);
      const transition = QuranInteraction.updateAlignmentHysteresis(nxQiblaHapticArmed, difference);
      nxQiblaAligned = transition.aligned;
      nxQiblaHapticArmed = transition.armed;
      if(transition.shouldVibrate && state.nx.qiblaVibrate && typeof navigator.vibrate === 'function'){
        if(navigator.vibrate(80) === false) showToast('تعذر الاهتزاز على هذا الجهاز');
      }
      if(!nxCompassRaf){
        nxCompassRaf = requestAnimationFrame(()=>{
          nxCompassRaf = 0;
          nxUpdateCompassUI(nxQiblaBearing(state.nx.lat, state.nx.lon));
          nxHeroCompassLive();
        });
      }
    }
  };
  window.addEventListener('deviceorientationabsolute', handler, true);
  window.addEventListener('deviceorientation', handler, true);
  nxCompassHandler = handler;
  nxUpdateCompassVisibility();
  if(!silent) showToast('تم تفعيل بوصلة الجهاز ✓');
  return true;
}
function nxEnableCompass(){
  if(nxCompassHandler || nxCompassPermPending) return;
  if(nxCompassNeedsPermission()){
    nxCompassPermPending = true;
    DeviceOrientationEvent.requestPermission().then(res=>{
      nxCompassPermPending = false;
      if(res === 'granted'){
        nxCompassStart(false);
      } else {
        showToast('يرجى السماح بالوصول إلى الاتجاه');
        nxUpdateCompassVisibility();
      }
    }).catch(()=>{
      nxCompassPermPending = false;
      showToast('تعذر تفعيل البوصلة');
    });
    return;
  }
  nxCompassStart(false);
}
/* Activation automatique à l'entrée sur l'écran الصلاة (iOS : 1er toucher) */
function nxAutoCompass(){
  if(nxCompassHandler || !nxCompassSupported()) return;
  if(!nxCompassNeedsPermission()){ nxCompassStart(true); return; }
  nxUpdateCompassVisibility();
  if(!nxCompassTapBound){
    nxCompassTapBound = true;
    const sec = document.getElementById('prayers');
    if(sec) sec.addEventListener('pointerdown', ()=>{ if(!nxCompassHandler) nxEnableCompass(); }, { capture:true, once:true });
  }
}
function nxSetQiblaVibrate(enabled){
  if(enabled && typeof navigator.vibrate !== 'function'){
    state.nx.qiblaVibrate = false;
    nxQiblaHapticArmed = true;
    saveState();
    nxRefresh();
    showToast('الاهتزاز غير مدعوم في هذا المتصفح؛ لا يدعمه iPhone داخل تطبيق الويب');
    return;
  }
  state.nx.qiblaVibrate = !!enabled;
  nxQiblaHapticArmed = true;
  saveState();
  showToast(enabled ? 'تم تفعيل الاهتزاز عند القبلة' : 'تم إيقاف الاهتزاز عند القبلة');
}
function nxTestQiblaVibration(){
  if(typeof navigator.vibrate !== 'function'){
    showToast('الاهتزاز غير مدعوم في هذا المتصفح؛ لا يدعمه iPhone داخل تطبيق الويب');
    return;
  }
  showToast(navigator.vibrate(120) === false ? 'تعذر تشغيل الاهتزاز على هذا الجهاز' : 'تم اختبار الاهتزاز ✓');
}

/* ---------- Panneaux / modales ---------- */
let nxSheetBackFn = null;
let nxSheetDetailKey = null;
function nxShowSheet(title, html, backFn){
  nxSheetDetailKey = null;
  document.getElementById('nxSheetTitle').textContent = title;
  document.getElementById('nxSheetBody').innerHTML = html;
  const back = document.getElementById('nxSheetBack');
  nxSheetBackFn = typeof backFn === 'function' ? backFn : null;
  if(back) back.classList.toggle('hidden', !nxSheetBackFn);
  document.getElementById('nxSheet').classList.add('show');
}
function nxSheetBack(){
  const fn = nxSheetBackFn;
  if(fn) fn();
}
function nxCloseSheet(){
  document.getElementById('nxSheet').classList.remove('show');
  nxSheetBackFn = null;
  nxSheetDetailKey = null;
  const back = document.getElementById('nxSheetBack');
  if(back) back.classList.add('hidden');
  nxStopAdhan();
}
document.addEventListener('keydown', e=>{ if(e.key === 'Escape') nxCloseSheet(); });
document.getElementById('nxSheet').addEventListener('click', e=>{ if(e.target.id === 'nxSheet') nxCloseSheet(); });

/* ---------- Profil / avatar / infos ---------- */
function nxOpenProfile(){
  nxShowSheet('الملف الشخصي', `
    <div style="text-align:center;margin-bottom:16px">
      <div style="width:74px;height:74px;margin:0 auto;border-radius:50%;background:var(--ngreen-soft);color:var(--ngreen);display:grid;place-items:center;overflow:hidden">
        ${state.nx.avatar ? `<img src="${state.nx.avatar}" alt="الصورة الشخصية" style="width:100%;height:100%;object-fit:cover">` : '<span class="ic ic-user-beard ic-lg" aria-hidden="true"></span>'}
      </div>
    </div>
    <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:8px" onclick="document.getElementById('nxAvatarFile').click()">اختيار صورة من الجهاز</button>
    ${state.nx.avatar ? '<button type="button" class="nx-btn-ghost" style="width:100%" onclick="nxRemoveAvatar()">حذف الصورة</button>' : ''}
    <p class="nx-source-box">تُحفظ الصورة على هذا الجهاز فقط ولا تُرسل إلى أي خادم.</p>
  `);
}
function nxAvatarPicked(ev){
  const file = ev.target.files && ev.target.files[0];
  if(!file) return;
  if(file.size > 1500000){ showToast('الصورة كبيرة جداً (الحد 1.5 ميغابايت)'); ev.target.value=''; return; }
  const reader = new FileReader();
  reader.onload = ()=>{
    const img = new Image();
    img.onload = ()=>{
      const c = document.createElement('canvas');
      const s = Math.min(img.width, img.height);
      c.width = c.height = 160;
      c.getContext('2d').drawImage(img, (img.width-s)/2, (img.height-s)/2, s, s, 0, 0, 160, 160);
      state.nx.avatar = c.toDataURL('image/jpeg', .78);
      saveState(); nxCloseSheet(); nxRenderAvatar();
      showToast('تم حفظ الصورة ✓');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  ev.target.value = '';
}
function nxRemoveAvatar(){ state.nx.avatar=''; saveState(); nxCloseSheet(); nxRenderAvatar(); showToast('تم حذف الصورة'); }
const NX_INFO = {
  lang: { title:'اللغة', body:'واجهة التطبيق باللغة العربية (RTL). نصوص القرآن والأذكار والأدعية محفوظة بلغتها الأصلية مع ذكر المصدر.' },
  help: { title:'المساعدة', body:'من الرئيسية يمكنك الوصول إلى المواقيت والقبلة والمصحف والأذكار. من تبويب «وردي» تتابع خطة الحفظ والمراجعة. من «القائمة» تجد الإعدادات والنسخ الاحتياطي والمساعدة.\n\nلضبط المواقيت: اضغط على اسم المدينة في شاشة الصلاة لاختيار مدينة أو تفعيل GPS، واضغط على اسم الطريقة لتغيير مرجع الحساب.' },
  terms: { title:'الشروط', body:'التطبيق للاستخدام الشخصي في متابعة تلاوة القرآن الكريم وحفظه والعبادات. المراجع القرآنية والحديثية مذكورة بجانب كل نص. لا يقدّم التطبيق فتوى أو حكماً شرعياً.' },
  privacy: { title:'سياسة الخصوصية', body:'بيانات التقدم والمدينة والإعدادات والصورة الشخصية تُخزّن محلياً على جهازك (localStorage) فقط. لا يُرسل أي بيانات شخصية إلى خوادم خارجية. يُستخدم الموقع الجغرافي فقط عند موافقتك لحساب المواقيت والقبلة، ويُحفظ على جهازك فقط؛ وعند ضغط «تحديث الموقع» فقط تُرسل الإحداثيات مرة واحدة إلى OpenStreetMap (Nominatim) لمعرفة اسم المدينة.' }
};
function nxOpenInfo(key){
  const info = NX_INFO[key];
  if(!info) return;
  nxShowSheet(info.title, `<p style="white-space:pre-line;font-size:14px;line-height:1.9;color:#44544D">${info.body}</p>`);
}
function nxLogout(){
  nxShowSheet('تسجيل الخروج', `
    <p style="font-size:14px;line-height:1.9;color:#44544D">لا يتطلب التطبيق حساباً أو تسجيل دخول. «تسجيل الخروج» يمسح الصورة الشخصية والموقع المحفوظ من هذا الجهاز فقط، ويُبقي تقدمك في حفظ القرآن.</p>
    <button type="button" class="nx-btn-green" style="width:100%" onclick="nxClearProfile()">مسح الملف الشخصي والموقع</button>
  `);
}
function nxClearProfile(){
  state.nx.avatar=''; state.nx.gps=false; state.nx.cityKey='alger'; state.nx.cityName='الجزائر';
  state.nx.lat=36.7538; state.nx.lon=3.0588; state.nx.tz=1; state.nx.tzName='Africa/Algiers'; state.nx.elevation=null; state.nx.lastPosition=null;
  saveState(); nxCloseSheet(); nxRefresh(); showToast('تم مسح بيانات الملف الشخصي');
}

/* ---------- المحتوى : الأذكار، الأدعية، الرقية، الجمعة، السبحة، البث، المكتبة ---------- */
const NX_CONTENT_VIEWS = [
  { key:'adhkar', label:'الأذكار', icon:'dua-palms' },
  { key:'dua', label:'الأدعية', icon:'dua' }, { key:'ruqya', label:'الرقية', icon:'ruqyah' },
  { key:'friday', label:'الجمعة', icon:'jumaa' }, { key:'revelation', label:'أسباب النزول', icon:'asbab-al-nuzul' },
  { key:'benefits', label:'فوائد قرآنية', icon:'quran-ornate' },
  { key:'tasbih', label:'السبحة', icon:'prayer-beads' }, { key:'live', label:'البث المباشر', icon:'' },
  { key:'library', label:'المكتبة', icon:'islamic-library' }
];
const NX_LIVE_ICON = '<svg class="nx-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12.8 8.8a4.5 4.5 0 0 1 0 6.4"/><path d="M16 6.2a8.2 8.2 0 0 1 0 11.6"/><path d="M6 8.8a4.5 4.5 0 0 0 0 6.4" opacity=".55"/></svg>';
function nxContentHead(view){
  const v = NX_CONTENT_VIEWS.find(x=>x.key===view);
  const icon = v && v.icon ? `<span class="ic ic-${v.icon}" aria-hidden="true"></span>` : NX_LIVE_ICON;
  return `<div class="nx-content-head"><span class="nx-content-head-icon">${icon}</span><h2>${v?v.label:''}</h2></div>`;
}
let nxRenderedView = null;
function nxRenderContent(force){
  const chips = document.getElementById('nxContentChips');
  const body = document.getElementById('nxContentBody');
  if(!chips || !body) return;
  const view = state.nx.contentView;
  if(!force && nxRenderedView === view) return;
  nxRenderedView = view;
  chips.innerHTML = NX_CONTENT_VIEWS.map(v=>`<button type="button" class="nx-chip ${v.key===view?'active':''}" onclick="nxContentView('${v.key}')">${v.label}</button>`).join('');
  if(view === 'tasbih'){ nxRenderTasbih(body); return; }
  if(['adhkar','dua','ruqya','friday','revelation','benefits'].includes(view)){
    if(!NX_CONTENT){
      if(!NX_CONTENT_ERROR) nxLoadContent();
      if(!NX_AUDIO && !NX_AUDIO_ERROR) nxLoadAudioManifest();
      body.innerHTML = nxContentHead(view) + (NX_CONTENT_ERROR
        ? `<div class="nx-content-load"><p>تعذّر تحميل المحتوى.</p><button type="button" class="nx-btn-ghost" onclick="nxContentRetry()">إعادة المحاولة</button></div>`
        : `<div class="nx-content-load"><p>جارٍ تحميل المحتوى…</p></div>`);
      return;
    }
    if(!NX_AUDIO && !NX_AUDIO_ERROR) nxLoadAudioManifest();
    let items = nxViewData(view) || [];
    if(view === 'dua' && NX_AUDIO && state.nx.duaVoice && state.nx.duaVoice !== 'all'){
      items = items.filter(it=>{ const rec = NX_AUDIO.items[it.id]; return rec && nxAudioVoiceName(rec) === state.nx.duaVoice; });
    }
    const sourceNote = view==='revelation'
      ? 'الآيات من المصحف الشريف، وأسباب النزول منقولة حرفياً من كتب التفسير أو الحديث، وكل نص مرفق بمصدره ورابط التحقق.'
      : 'جميع النصوص منقولة من القرآن الكريم أو كتب السنة حرفياً عبر دلائل، ومع كل نص حكمه ومصدره وجزؤه وصفحته. لا يوجد نص مؤلَّف أو مجهول المصدر.';
    const cats = view === 'adhkar' && NX_CONTENT.sections && NX_CONTENT.sections.adhkar ? NX_CONTENT.sections.adhkar.categories : null;
    const activeCat = cats ? (cats.find(c=>c.key===state.nx.adhkarCat) || cats[0]) : null;
    const catBar = cats
      ? `<div class="nx-adhkar-cats" role="tablist">${cats.map(c=>`<button type="button" role="tab" aria-selected="${c.key===state.nx.adhkarCat}" class="nx-chip ${c.key===state.nx.adhkarCat?'active':''}" onclick="nxAdhkarCat('${c.key}')">${c.label}<small>${n(c.items.length)}</small></button>`).join('')}</div>`
      : '';
    const audioControls = view === 'adhkar' ? nxAudioContinuousHtml(activeCat && activeCat.key)
      : view === 'ruqya' ? nxAudioRuqyaHtml()
      : view === 'dua' ? nxAudioDuaHtml() : '';
    body.innerHTML = nxContentHead(view) + catBar + nxAudioStatus(view) + audioControls
      + `<div class="nx-content-search"><span class="ic ic-ayah-search" aria-hidden="true"></span><input type="text" id="nxContentSearch" placeholder="ابحث في النصوص..." oninput="nxFilterContent()" /></div>
      <div id="nxContentItems">${items.map(it=>nxTextCard(it, it.id, activeCat && it.cat === activeCat.label, view)).join('')}</div>
      ${nxContentNotesBox(view)}
      <p class="nx-source-box">${sourceNote}</p>`;
    return;
  }
  if(view === 'live'){
    body.innerHTML = nxContentHead(view) + `<p class="nx-muted" style="margin:0 0 12px">مكة المكرمة والمدينة المنورة — مصادر رسمية (تتطلب اتصالاً بالإنترنت):</p>` +
      `<div class="nx-live-grid">${nxLiveCardsHtml()}</div>` +
      nxOwnChannelsHtml() +
      `<p class="nx-source-box">التطبيق لا يستضيف بثاً مباشراً ولا يضمن استمرار الروابط الخارجية؛ تُفتح المصادر الرسمية في المتصفح.</p>`;
    nxRenderLiveStatus();
    return;
  }
  body.innerHTML = nxContentHead(view) + `
    <div class="nx-menu-intro">
      <div><h2>مكتبتك وأدواتك</h2><p>كل ما تحتاجه للقراءة والمتابعة في مكان واحد.</p></div>
      <span class="nx-menu-intro-icon"><span class="ic ic-islamic-library" aria-hidden="true"></span></span>
    </div>
    <div class="nx-menu-grid">
      <button type="button" class="nx-menu-card tall" onclick="nxGo('mushaf')">
        <span class="nx-menu-icon"><span class="ic ic-rehal ic-lg" aria-hidden="true"></span></span>
        <div><h3>المصحف الشريف</h3><p>ثلاث نسخ برواية ورش، 604 صفحة، متاح دون إنترنت.</p></div>
        <span class="nx-menu-foot">متابعة القراءة <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxWarshOpen()">
        <span class="nx-menu-icon"><span class="ic ic-quran-ornate" aria-hidden="true"></span></span>
        <div><h3>المصحف النصي (ورش)</h3><p>اقرأ السور بخط مجمع الملك فهد — 114 سورة، 6214 آية.</p></div>
        <span class="nx-menu-foot">فتح المصحف <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxGo('warshHome')">
        <span class="nx-menu-icon"><span class="ic ic-qari" aria-hidden="true"></span></span>
        <div><h3>ورش عن نافع</h3><p>المصحف النصي وتلاوات الشيوخ برواية ورش — 17 قارئاً.</p></div>
        <span class="nx-menu-foot">فتح القسم <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxHafsOpen()">
        <span class="nx-menu-icon"><span class="ic ic-quran-ornate" aria-hidden="true"></span></span>
        <div><h3>المصحف النصي (حفص)</h3><p>اقرأ السور بخط مجمع الملك فهد — 114 سورة، 6236 آية.</p></div>
        <span class="nx-menu-foot">فتح المصحف <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxGo('hafsHome')">
        <span class="nx-menu-icon"><span class="ic ic-qari" aria-hidden="true"></span></span>
        <div><h3>حفص عن عاصم</h3><p>المصحف النصي وتلاوات الشيوخ برواية حفص — 24 قارئاً.</p></div>
        <span class="nx-menu-foot">فتح القسم <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxGo('settings')">
        <span class="nx-menu-icon"><span class="ic ic-wird" aria-hidden="true"></span></span>
        <div><h3>الحفظ والمراجعة</h3><p>اضبط أهداف وردك اليومي.</p></div>
        <span class="nx-menu-foot">إعداد الخطة <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="showTab('quiz')">
        <span class="nx-menu-icon"><span class="ic ic-hifz" aria-hidden="true"></span></span>
        <div><h3>اختبار الحفظ</h3><p>اختبر معلوماتك بأسئلة من القرآن والحديث.</p></div>
        <span class="nx-menu-foot">ابدأ الاختبار <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card wide" onclick="nxGo('settings')">
        <span class="nx-menu-icon"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3m0 12v3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M3 12h3m12 0h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/><circle cx="12" cy="12" r="4"/></svg></span>
        <div class="nx-menu-copy"><h3>النسخ الاحتياطي والإعدادات</h3><p>إدارة التفضيلات وحفظ نسخة من بياناتك.</p></div>
        <svg class="nx-icon nx-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
      </button>
    </div>
    <p class="nx-source-box">المكتبة تجمع أدوات المتابعة الموجودة في التطبيق دون إضافة أي محتوى غير موثّق.</p>`;
}
function nxTextCard(it, id, hideCat, view){
  const fav = state.nx.favs.includes(id);
  const rep = it.rep > 1 ? it.rep : 0;
  const count = rep ? Math.min(rep, nxAdhkarCount(id)) : 0;
  const done = rep && count >= rep;
  const tz = it.tz && it.tz.length ? it.tz.join('؛ ') : '';
  const extraLabel = it.cat === 'أسباب النزول' ? 'سبب النزول' : 'شرح';
  const hasFold = !!(it.hukmSrc || tz || it.tzEd || it.tzNote);
  const search = [it.title, it.text, it.extra, it.note, it.ref, it.cat, it.book, it.author, it.hukm].filter(Boolean).join(' ');
  return `<div class="nx-dua-card${done ? ' done' : ''}" data-id="${id}" data-search="${nxEsc(search)}">
    ${it.cat && !hideCat ? `<span class="nx-dua-cat">${nxEsc(it.cat)}</span>` : ''}
    ${it.title ? `<h3 class="nx-dua-title">${nxEsc(it.title)}</h3>` : ''}
    <p class="nx-dua-text">${nxEsc(it.text)}</p>
    ${it.note ? `<p class="nx-dua-note">${nxEsc(it.note)}</p>` : ''}
    ${it.extra ? `<div class="nx-dua-extra"><span class="nx-dua-extra-label">${nxEsc(extraLabel)}</span><p>${nxEsc(it.extra)}</p></div>` : ''}
    ${it.hukm ? `<div class="nx-dua-hukm"><span class="nx-dua-hukm-lbl">الحكم</span><span class="nx-dua-hukm-val">${nxEsc(it.hukm)}</span></div>` : ''}
    <div class="nx-dua-meta">
      <span class="nx-dua-ref">${nxEsc(nxBidiRange(it.ref))}</span>
      ${nxSafeHttpsUrl(it.sourceUrl) ? `<a class="nx-dua-source" href="${nxEsc(nxSafeHttpsUrl(it.sourceUrl))}" target="_blank" rel="noopener noreferrer"><span class="ic ic-hadith-book" aria-hidden="true"></span>المصدر</a>` : ''}
      ${nxSafeHttpsUrl(it.quranUrl) ? `<a class="nx-dua-source" href="${nxEsc(nxSafeHttpsUrl(it.quranUrl))}" target="_blank" rel="noopener noreferrer"><span class="ic ic-quran-ornate" aria-hidden="true"></span>المصحف</a>` : ''}
    </div>
    <p class="nx-dua-src">${nxEsc(nxContentSrc(it))}</p>
    ${hasFold ? `<details class="nx-dua-fold"><summary>تفاصيل التوثيق والحكم</summary>
      ${it.hukmSrc ? `<p><b>الحكم:</b> ${nxEsc(it.hukmSrc)}</p>` : ''}
      ${tz ? `<p><b>التخريج:</b> ${nxEsc(tz)}</p>` : ''}
      ${it.tzEd ? `<p><b>في حاشية الطبعة:</b> ${nxEsc(it.tzEd)}</p>` : ''}
      ${it.tzNote ? `<p><b>ملاحظة:</b> ${nxEsc(it.tzNote)}</p>` : ''}
    </details>` : ''}
    <div class="nx-dua-actions">
      ${rep ? `<button type="button" class="nx-adhkar-count ${done?'done':''}" onclick="nxAdhkarTap('${id}')"><svg class="nx-icon" viewBox="0 0 24 24"><path d="M5 12.5a7 7 0 1 0 2.2-5.1"/><path d="M5 4v4h4"/></svg><span>${done ? 'تمّ ✓' : n(count) + ' / ' + n(rep)}</span></button>` : ''}
      ${rep ? `<button type="button" class="nx-adhkar-reset ${count ? '' : 'nx-hidden'}" onclick="nxAdhkarReset('${id}')"><span>تصفير</span></button>` : ''}
      <button type="button" class="${fav?'fav':''}" onclick="nxToggleFav('${id}')"><svg class="nx-icon" viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg><span>${fav?'في المفضلة':'حفظ'}</span></button>
      <button type="button" onclick="nxCopyText('${id}')"><svg class="nx-icon" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>نسخ</span></button>
      ${nxAudioButton(id, view)}
    </div>
  </div>`;
}
function nxCurrentItem(id){
  return NX_CONTENT_INDEX[id] || null;
}
function nxContentView(view){
  if(!NX_CONTENT_VIEWS.some(v=>v.key===view)) return;
  // v93 : le mini-lecteur reste visible et la lecture continue quand on change de vue
  state.nx.contentView = view;
  saveState(); nxRenderContent(true);
}
function nxFilterContent(){
  const bare = s => s.replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g,'');
  const q = bare((document.getElementById('nxContentSearch')?.value || '').trim());
  document.querySelectorAll('#nxContentItems .nx-dua-card').forEach(c=>{
    c.classList.toggle('nx-hidden', q && !bare(c.dataset.search).includes(q));
  });
}
function nxToggleFav(id){
  const i = state.nx.favs.indexOf(id);
  if(i >= 0) state.nx.favs.splice(i,1); else state.nx.favs.push(id);
  saveState(); nxRenderContent(true);
  showToast(i >= 0 ? 'تمت الإزالة من المفضلة' : 'تم الحفظ في المفضلة');
}
function nxCopyText(id){
  const it = nxCurrentItem(id);
  if(!it) return;
  const lines = it.title ? [it.title, it.text] : [it.text];
  if(it.extra) lines.push(it.extra);
  if(it.note) lines.push(it.note);
  if(it.hukm) lines.push('الحكم: ' + it.hukm);
  const src = nxContentSrc(it);
  lines.push('(' + [it.ref, src].filter(Boolean).join(' • ') + ')');
  const text = lines.join('\n');
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(()=>showToast('تم النسخ ✓')).catch(()=>nxFallbackCopy(text));
  else nxFallbackCopy(text);
}
function nxAdhkarTap(id){
  const it = nxCurrentItem(id);
  if(!it || !(it.rep > 1)) return;
  const cur = Math.min(it.rep, nxAdhkarCount(id));
  const next = cur >= it.rep ? 0 : cur + 1;
  nxAdhkarSetCount(id, next);
  saveState();
  nxUpdateCount(id, next);
  if(typeof navigator.vibrate === 'function') navigator.vibrate(next >= it.rep ? [18,40,18] : 12);
  if(next >= it.rep) showToast('تمّ ✓ ' + (it.repLabel || (n(it.rep) + ' مرات')));
}
function nxAdhkarReset(id){
  const it = nxCurrentItem(id);
  if(!it) return;
  nxAdhkarSetCount(id, 0); saveState(); nxUpdateCount(id, 0);
}
function nxUpdateCount(id, val){
  const it = nxCurrentItem(id);
  if(!it || !(it.rep > 1)) return;
  const card = document.querySelector('#nxContentItems .nx-dua-card[data-id="' + id + '"]');
  if(!card) return;
  const done = val >= it.rep;
  card.classList.toggle('done', done);
  const btn = card.querySelector('.nx-adhkar-count');
  if(btn){ btn.classList.toggle('done', done); const lbl = btn.querySelector('span'); if(lbl) lbl.textContent = done ? 'تمّ ✓' : n(val) + ' / ' + n(it.rep); }
  const reset = card.querySelector('.nx-adhkar-reset');
  if(reset) reset.classList.toggle('nx-hidden', !val);
}
function nxFallbackCopy(text){
  const ta = document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); showToast('تم النسخ ✓'); }catch(e){ showToast('تعذر النسخ'); }
  ta.remove();
}
function nxRenderTasbih(body){
  const phrase = NX_TASBIH_PHRASES[state.nx.tasbihPhrase] || NX_TASBIH_PHRASES[0];
  body.innerHTML = nxContentHead('tasbih') + `
    <div class="nx-tasbih-counter">
      <div class="nx-tasbih-icon"><span class="ic ic-prayer-beads ic-lg" aria-hidden="true"></span></div>
      <div class="nx-tasbih-num" id="nxTasbihNum">${n(state.nx.tasbihCount)}</div>
      <p class="nx-tasbih-label">${phrase}</p>
      <button type="button" class="nx-tasbih-btn" onclick="nxTasbihTap()">اضغط للتسبيح</button>
    </div>
    <div class="nx-card"><div class="nx-field" style="margin:0"><label>اختر الذكر</label>
      <select onchange="nxTasbihPhrase(this.value)">${NX_TASBIH_PHRASES.map((p,i)=>`<option value="${i}" ${i===state.nx.tasbihPhrase?'selected':''}>${p}</option>`).join('')}</select>
    </div>
    <button type="button" class="nx-btn-ghost" style="width:100%;margin-top:12px" onclick="nxTasbihReset()">تصفير العدّاد</button></div>
    <p class="nx-source-box">الأذكار مأخوذة من الأحاديث الصحيحة؛ العدّاد للاستعانة على الذكر ولا يُغني عن النية والخشوع.</p>`;
}
function nxTasbihTap(){
  state.nx.tasbihCount++;
  saveState();
  const el = document.getElementById('nxTasbihNum'); if(el) el.textContent = n(state.nx.tasbihCount);
  if(typeof navigator.vibrate === 'function') navigator.vibrate(12);
}
function nxTasbihPhrase(i){ state.nx.tasbihPhrase = Math.max(0, Math.min(NX_TASBIH_PHRASES.length-1, parseInt(i,10)||0)); saveState(); nxRenderTasbih(document.getElementById('nxContentBody')); }
function nxTasbihReset(){ state.nx.tasbihCount=0; saveState(); nxRenderTasbih(document.getElementById('nxContentBody')); showToast('تم تصفير العدّاد'); }

/* ---------- القائمة : filtres ---------- */
function nxMenuFilter(cat){
  state.nx.menuFilter = cat;
  saveState();
  document.querySelectorAll('#nxMenuChips .nx-chip').forEach(c=>c.classList.toggle('active', c.dataset.filter===cat));
  document.querySelectorAll('#nxMenuGrid .nx-menu-card').forEach(c=>c.classList.toggle('nx-hidden', cat!=='all' && c.dataset.cat!==cat));
}

/* ---------- الأذان : 15 مقطعاً + اختيار صوت / اهتزاز / صامت لكل صلاة ---------- */
let nxAdhanAudio = null;
let nxAudioCtx = null;
let nxAudioUnlocked = false;
function nxUnlockAudio(){
  if(nxAudioUnlocked) return;
  nxAudioUnlocked = true;
  try{
    const AC = window.AudioContext || window.webkitAudioContext;
    if(AC){
      nxAudioCtx = nxAudioCtx || new AC();
      if(nxAudioCtx.state === 'suspended') nxAudioCtx.resume().catch(()=>{});
    }
    const a = new Audio();
    a.muted = true;
    a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=';
    const p = a.play();
    if(p && typeof p.then === 'function') p.then(()=>{ try{ a.pause(); }catch(e){} }).catch(()=>{});
  }catch(e){}
}
const NX_MODES = [
  { key:'audio',   label:'صوت واهتزاز', icon:'adhan' },
  { key:'vibrate', label:'اهتزاز فقط', icon:'' },
  { key:'silent',  label:'صامت',       icon:'adhan-off' }
];
function nxModeLabel(mode){ const m = NX_MODES.find(x=>x.key===mode); return m ? m.label : 'صوت واهتزاز'; }
function nxModeIcon(m){
  if(m.icon) return `<span class="ic ic-${m.icon} ic-sm"></span>`;
  return '<svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="5" width="8" height="14" rx="2"/><path d="M4 9v6M20 9v6"/></svg>';
}
function nxPrayerAdhan(key){
  const v = state.nx.adhans && state.nx.adhans[key];
  return (v === undefined || v === null) ? state.nx.adhan : v;
}
function nxAdhanName(idx){ return idx > 0 ? `الأذان ${n(idx)}` : 'بدون صوت'; }
function nxWarmAdhan(i){
  if(i > 0 && 'caches' in window){
    const url = nxAdhanUrl(i);
    fetch(url).then(r=>{ if(r.ok) return caches.open('quran-adhan-audio').then(c=>c.put(url, r.clone())); }).catch(()=>{});
  }
}
function nxStopAdhan(){
  if(nxAdhanAudio){ try{ nxAdhanAudio.pause(); nxAdhanAudio.currentTime = 0; }catch(e){} }
}
function nxPlayAdhan(num, mode){
  const m = mode || 'audio';
  if(m === 'audio') nxAudioBusStopAll('adhan');
  nxStopAdhan();
  if(m === 'silent') return;
  if(m === 'audio'){
    const idx = (num === undefined) ? state.nx.adhan : num;
    if(idx > 0){
      try{
        nxAdhanAudio = new Audio(nxAdhanUrl(idx));
        nxAdhanAudio.preload = 'auto';
        try{ if(nxAudioCtx && nxAudioCtx.state === 'suspended') nxAudioCtx.resume().catch(()=>{}); }catch(e){}
        const p = nxAdhanAudio.play();
        if(p && typeof p.catch === 'function') p.catch(()=>showToast('تعذر تشغيل الأذان. تحقق من إعدادات الصوت أو اتصالك بالإنترنت.'));
      }catch(error){
        console.error('تعذر تشغيل الأذان:',error);
        showToast('تعذر تشغيل الأذان في هذا المتصفح.');
      }
    }
  }
  if(navigator.vibrate) navigator.vibrate([300,150,300]);
}
function nxPreviewAdhan(i){
  if(i < 1 || i > NX_ADHAN_COUNT) return;
  nxWarmAdhan(i);
  nxPlayAdhan(i, 'audio');
  showToast(`الأذان ${n(i)}`);
}
function nxUpdateAdhanLabel(){
  const el = document.getElementById('nxAdhanLabel');
  if(el) el.textContent = nxAdhanName(state.nx.adhan);
}
function nxAdhanRows(cur, clickAttr){
  let rows = `<button type="button" class="nx-list-btn ${cur===0?'active':''}" onclick="${clickAttr(0)}"><span>بدون صوت</span><span class="nx-muted">${cur===0?'مختار':''}</span></button>`;
  for(let i=1;i<=NX_ADHAN_COUNT;i++){
    rows += `<div class="nx-adhan-row ${cur===i?'active':''}">
      <button type="button" class="nx-list-btn ${cur===i?'active':''}" onclick="${clickAttr(i)}" style="flex:1;border:0;background:transparent"><span>الأذان ${n(i)}</span><span class="nx-muted">${cur===i?'مختار':'اختيار'}</span></button>
      <button type="button" class="nx-adhan-play" onclick="nxPreviewAdhan(${i})" aria-label="استماع الأذان ${n(i)}"><span class="ic ic-adhan ic-sm" aria-hidden="true"></span></button>
    </div>`;
  }
  return rows;
}
/* الأذان الافتراضي لجميع الصلوات التي لم تُخصَّص */
function nxOpenAdhan(){
  const rows = nxAdhanRows(state.nx.adhan, i => `nxChooseAdhan(${i})`)
    + `<p class="nx-source-box">هذا هو الأذان الافتراضي. لتخصيص صوت أو اهتزاز أو صمت لكل صلاة على حدة، افتح « تنبيهات كل صلاة ».</p>`;
  nxShowSheet('الأذان الافتراضي', rows);
}
function nxChooseAdhan(i){
  state.nx.adhan = Math.max(0, Math.min(NX_ADHAN_COUNT, parseInt(i,10)||0));
  saveState(); nxUpdateAdhanLabel(); nxCloseSheet(); nxWarmAdhan(state.nx.adhan);
  showToast(state.nx.adhan > 0 ? `الأذان الافتراضي: ${nxAdhanName(state.nx.adhan)} ✓` : 'تم إيقاف صوت الأذان الافتراضي');
}

/* ---------- v49 : pont natif Capacitor (planification de l'adhan en arrière-plan) ---------- */
let nxNativeLastSig = '';
function nxNativePlugin(){
  try{
    const C = window.Capacitor;
    if(!C) return null;
    const platform = typeof C.getPlatform === 'function' ? C.getPlatform() : C.platform;
    const isNative = platform === 'android' || platform === 'ios' || (typeof C.isNativePlatform === 'function' && C.isNativePlatform());
    if(!isNative) return null;
    if(C.Plugins && C.Plugins.AdhanScheduler) return C.Plugins.AdhanScheduler;
    if(typeof C.registerPlugin === 'function') return C.registerPlugin('AdhanScheduler');
  }catch(e){}
  return null;
}
function nxBuildNativeSchedule(now, days){
  const nx = state.nx;
  return QuranInteraction.buildAdhanSchedule({
    now: now || new Date(),
    days: days || 8,
    prayers: NX_PRAYERS,
    calcDay: (day)=> nxCalcPrayers(day, nx, { calendarDate:true }),
    enabled: (key)=> !!nx.alerts[key],
    mode: (key)=> nx.modes[key] || 'silent',
    track: (key)=> nxPrayerAdhan(key)
  });
}
function nxSyncNativeSchedule(force){
  const plugin = nxNativePlugin();
  if(!plugin || !state.nx) return;
  try{
    const items = nxBuildNativeSchedule(new Date(), 8);
    const sig = JSON.stringify(items);
    if(!force && sig === nxNativeLastSig) return;
    nxNativeLastSig = sig;
    Promise.resolve(plugin.schedule({ items })).catch(()=>{});
  }catch(e){}
}
function nxEnsureNativePermissions(){
  const plugin = nxNativePlugin();
  if(!plugin) return;
  Promise.resolve(plugin.ensurePermissions()).catch(()=>{});
}
function nxRequestNativePermissions(){
  const plugin = nxNativePlugin();
  if(!plugin) return;
  Promise.resolve(plugin.requestPermissions()).then(()=>{
    showToast('تم تحديث أذونات الأذان ✓');
    nxSyncNativeSchedule(true);
  }).catch(()=>{});
}
function nxTestNativeAdhan(){
  const plugin = nxNativePlugin();
  if(!plugin) return;
  Promise.resolve(plugin.testAdhan({})).catch(()=>{});
  nxCloseSheet();
  showToast('سيُشغَّل الأذان التجريبي');
}
function nxOpenNativeAlerts(){
  const plugin = nxNativePlugin();
  if(!plugin){ showToast('هذه الميزة متاحة في تطبيق أندرويد'); return; }
  Promise.resolve(plugin.getStatus()).then(st=>{
    const s = st || {};
    const mark = (v)=> v ? '<span class="nx-muted">مفعّل ✓</span>' : '<span class="nx-muted">غير مفعّل</span>';
    const html = `
      <div class="nx-source-box" style="margin-bottom:12px;line-height:2">
        <div><strong>الإشعارات:</strong> ${mark(s.notifications === 'granted')}</div>
        <div><strong>المنبّه الدقيق (Alarme exacte):</strong> ${mark(!!s.exactAlarm)}</div>
        <div><strong>شاشة كاملة عند الأذان:</strong> ${mark(!!s.fullScreen)}</div>
        <div><strong>عدم تقييد البطارية:</strong> ${mark(!!s.batteryUnrestricted)}</div>
      </div>
      <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:8px" onclick="nxRequestNativePermissions()">منح الأذونات المطلوبة</button>
      <button type="button" class="nx-btn-ghost" style="width:100%;margin-bottom:12px" onclick="nxTestNativeAdhan()">تجربة الأذان الآن</button>
      <p class="nx-source-box">ليعمل الأذان والتطبيق مغلق، يحتاج أندرويد إلى إذن الإشعارات والمنبّه الدقيق والشاشة الكاملة. يُجدوَل الأذان 8 أيام قادمة محلياً، ويُعاد ضبطه تلقائياً عند فتح التطبيق أو تغيير المدينة أو الطريقة أو إعدادات الصلوات.</p>`;
    nxShowSheet('الأذان والتطبيق مغلق', html, nxOpenPrayerMenu);
  }).catch(()=>{ showToast('تعذر قراءة حالة الأذونات'); });
}
function nxOpenPrayerMenu(){
  const native = !!nxNativePlugin();
  const arrow = '<svg class="nx-icon nx-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
  const row = (fn, label)=>`<button type="button" class="nx-list-btn" onclick="${fn}"><span>${label}</span>${arrow}</button>`;
  const mosqueLabel = state.nx.mosque ? state.nx.mosque.name : 'اختيار مسجد قريب';
  const html = `
    <div class="nx-field" style="margin-bottom:12px">
      ${row('nxOpenMosques()', `المسجد والمواقيت — ${nxEsc(mosqueLabel)}`)}
      ${row('nxOpenSettings()', 'الموقع والطريقة وإقامة الصلاة وتصحيح الدقائق')}
      ${row('nxOpenCity()', 'تغيير المدينة')}
      ${row('nxOpenAdhan()', `الأذان الافتراضي — ${nxAdhanName(state.nx.adhan)}`)}
      ${row('nxOpenPrayerAlerts()', 'تنبيهات كل صلاة (صوت / اهتزاز / صامت)')}
      ${native ? row('nxOpenNativeAlerts()', 'الأذان والتطبيق مغلق (أذونات النظام)') : ''}
    </div>
    <p class="nx-source-box">${native ? 'يعمل الأذان في الخلفية عبر خدمة أصلية في تطبيق أندرويد: صوت كامل، اهتزاز، إشعار وشاشة كاملة.' : 'في المتصفح يعمل الأذان والتطبيق مفتوح فقط. لتشغيله والتطبيق مغلق استعمل تطبيق أندرويد.'}</p>`;
  nxShowSheet('إعدادات الصلاة والقبلة', html, null);
}

/* إعدادات كل صلاة على حدة : تفعيل + صوت/اهتزاز/صامت + اختيار المقطع */
function nxOpenPrayerAlerts(focusKey){
  const detailKey = (focusKey && NX_PRAYERS.some(p=>p.key===focusKey)) ? focusKey : null;
  if(detailKey){
    const p = NX_PRAYERS.find(x=>x.key===detailKey);
    const nx = state.nx;
    const mode = nx.modes[p.key] || 'silent';
    const track = nxPrayerAdhan(p.key);
    const inherited = nx.adhans[p.key] === undefined;
    const modesHtml = NX_MODES.map(m=>`<button type="button" class="nx-mode-btn ${mode===m.key?'active':''}" onclick="nxSetPrayerMode('${p.key}','${m.key}')">${nxModeIcon(m)}<span>${m.label}</span></button>`).join('');
    let tracks = `<button type="button" class="nx-list-btn ${inherited?'active':''}" onclick="nxSetPrayerAdhan('${p.key}','default')"><span>الافتراضي (${nxAdhanName(nx.adhan)})</span><span class="nx-muted">${inherited?'مختار':''}</span></button>`;
    tracks += nxAdhanRows(inherited ? -1 : track, i => `nxSetPrayerAdhan('${p.key}',${i})`);
    const trackPicker = mode === 'audio' ? `<div class="nx-field"><label>مقطع الأذان لهذه الصلاة</label>${tracks}</div>` : '';
    const html = `
      <div class="nx-alert-card" style="margin-bottom:14px">
        <div class="nx-alert-card-head">
          <strong>${p.name}</strong>
          <button type="button" class="nx-bell-toggle ${nx.alerts[p.key]?'on':''}" onclick="nxToggleAlert('${p.key}')" aria-label="تفعيل تنبيه ${p.name}" aria-pressed="${!!nx.alerts[p.key]}"><span class="ic ic-${nx.alerts[p.key]?'adhan':'adhan-off'}" aria-hidden="true"></span></button>
        </div>
        <p class="nx-muted" style="margin:4px 0 0;font-size:12.5px">${nx.alerts[p.key]?'التنبيه مفعّل':'التنبيه متوقف — لا صوت ولا اهتزاز'}</p>
        <div class="nx-field" style="margin:12px 0 4px"><label>طريقة التنبيه</label><div class="nx-mode-row">${modesHtml}</div></div>
      </div>
      ${trackPicker}
      <button type="button" class="nx-btn-ghost" style="width:100%;margin-bottom:10px" onclick="nxApplyPrayerToAll('${p.key}')">تطبيق إعدادات ${p.name} على جميع الصلوات</button>
      <p class="nx-source-box">« صوت واهتزاز » يشغّل المقطع المختار مع اهتزاز، « اهتزاز فقط » يكتفي بالاهتزاز، و« صامت » يكتفي بإشعار مرئي بلا صوت ولا اهتزاز.</p>`;
    nxShowSheet(`إعدادات ${p.name}`, html, nxOpenPrayerAlerts);
    nxSheetDetailKey = p.key;
    return;
  }
  const nx = state.nx;
  const prayers = nxCalcPrayers(new Date(), nx);
  const cards = NX_PRAYERS.map(p=>{
    const on = !!nx.alerts[p.key];
    const mode = nx.modes[p.key] || 'silent';
    const track = nxPrayerAdhan(p.key);
    const modeSummary = mode === 'audio' ? `${nxModeLabel(mode)} • ${nxAdhanName(track)}` : nxModeLabel(mode);
    return `<div class="nx-alert-card">
      <div class="nx-alert-card-head">
        <strong>${p.name}</strong><span class="nx-muted">${n(prayers[p.key].str)}</span>
        <button type="button" class="nx-bell-toggle ${on?'on':''}" onclick="nxToggleAlert('${p.key}')" aria-label="تفعيل تنبيه ${p.name}" aria-pressed="${on}"><span class="ic ic-${on?'adhan':'adhan-off'}" aria-hidden="true"></span></button>
      </div>
      <div class="nx-alert-line">
        <span>${on ? modeSummary : 'التنبيه متوقف'}</span>
        <button type="button" onclick="nxOpenPrayerAlerts('${p.key}')">تخصيص ←</button>
      </div>
    </div>`;
  }).join('');
  nxShowSheet('تنبيهات كل صلاة', cards + `<p class="nx-source-box">اختر لكل صلاة: صوت الأذان المناسب، أو اهتزاز فقط، أو صامت مع إشعار مرئي. تُحفظ اختياراتك على جهازك.</p>`, null);
}
function nxSetPrayerMode(key, mode){
  if(!['audio','vibrate','silent'].includes(mode)) return;
  state.nx.modes[key] = mode;
  saveState();
  nxRefresh();
  nxOpenPrayerAlerts(key);
  showToast(`${NX_PRAYERS.find(p=>p.key===key).name}: ${nxModeLabel(mode)}`);
}
function nxSetPrayerAdhan(key, val){
  if(val === 'default'){
    delete state.nx.adhans[key];
    nxWarmAdhan(state.nx.adhan);
    showToast('تم استخدام الأذان الافتراضي');
  } else {
    const num = Math.max(0, Math.min(NX_ADHAN_COUNT, parseInt(val,10)||0));
    state.nx.adhans[key] = num;
    nxWarmAdhan(num);
    showToast(num > 0 ? `تم اختيار ${nxAdhanName(num)} ✓` : 'بدون صوت لهذه الصلاة');
  }
  saveState();
  nxRefresh();
  nxOpenPrayerAlerts(key);
}
function nxApplyPrayerToAll(key){
  const mode = state.nx.modes[key] || 'silent';
  const track = nxPrayerAdhan(key);
  state.nx.adhan = track;
  state.nx.adhans = {};
  for(const p of NX_PRAYERS) state.nx.modes[p.key] = mode;
  saveState();
  nxUpdateAdhanLabel();
  nxWarmAdhan(track);
  nxRefresh();
  nxOpenPrayerAlerts();
  showToast('تم تطبيق الإعداد على جميع الصلوات ✓');
}
function nxCheckPrayerAlerts(){
  if(!state.nx) return;
  const nx = state.nx;
  const now = new Date();
  const today = todayStr();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prayers = nxCalcPrayers(now, nx);
  for(const p of NX_PRAYERS){
    if(!nx.alerts[p.key]) continue;
    const t = prayers[p.key];
    const due = Number.isFinite(t.ts)
      ? (now.getTime() >= t.ts && now.getTime() <= t.ts + 2 * 60000)
      : (nowMin >= t.h * 60 + t.m + (t.day || 0) * 1440 && nowMin <= t.h * 60 + t.m + (t.day || 0) * 1440 + 2);
    const key = today + ':' + p.key;
    if(nx.fired[key] || !due) continue;
    nx.fired[key] = true;
    if(Object.keys(nx.fired).length > 40) nx.fired = { [key]: true };
    saveState();
    const msg = `حان وقت صلاة ${p.name} — ${nxPlaceLabel(nx).main}`;
    // En natif Android, le service d'arrière-plan gère seul l'adhan, la vibration et l'écran complet.
    if(nxNativePlugin()){
      nxSyncNativeSchedule(true);
      continue;
    }
    if('Notification' in window && Notification.permission === 'granted'){
      try{ navigator.serviceWorker.ready.then(reg=>reg.showNotification('مواقيت الصلاة', { body:msg, icon:'icons/qurani-mushaf-192-v40.png', badge:'icons/qurani-mushaf-192-v40.png', dir:'rtl', lang:'ar' })).catch(()=>new Notification('مواقيت الصلاة',{body:msg})); }
      catch(e){ try{ new Notification('مواقيت الصلاة',{body:msg}); }catch(_){} }
    }
    const mode = nx.modes[p.key] || 'silent';
    nxPlayAdhan(nxPrayerAdhan(p.key), mode);
    showToast(msg);
  }
}
function nxRequestNotifications(){
  if(!('Notification' in window) || Notification.permission === 'granted') return;
  Notification.requestPermission().catch(()=>{});
}

/* ---------- Initialisation ---------- */

/* ---------- v96/v97 : رحلة الأجزاء — Voyage des 30 juz, le jeu du désert ----------
   v96 : récompense la progression RÉELLE du suivi existant (state.pages : t تلاوة / h حفظ /
   n مراجعة قريبة / f مراجعة بعيدة, par page 1..604). Un juz est « terminé » quand toutes
   ses pages sont marquées حفظ. Étoiles : 1 = تلاوة complète, 2 = حفظ complet,
   3 = حفظ + مراجعة قريبة وبعيدة complètes. Série de jours : state.activityDays existant.
   v97 : vrai jeu (choix de YASS : carte du désert avec oasis, petit voyageur, mini-défi
   à chaque page, points de lumière نور et coffres, chaque juz divisé en pages).
   TOUT se passe DANS le jeu : la page du mushaf s'affiche dans la leçon (texte Warsh
   réel depuis warsh/data/warshData_v10.json, champ page de chaque آية), aucune
   redirection vers les écrans mushaf existants. Points : leçon validée +10 نور
   (une seule fois par page), mini-défi réussi du premier coup +5, حفظ confirmé
   explicitement par l'utilisateur +5, quête du jour +15 (une fois par jour),
   coffre de fin de juz +30 (grandes étapes 5/10/15/20/25 : +50, الختمة : +100),
   chaque coffre ouvert une seule fois. Aucun point rétroactif fabriqué : les
   étapes affichent la progression existante, les نور ne comptent que les actions
   de jeu (les coffres des juz déjà حفظ complets restent ouvrables). */
const NX_JOURNEY_BADGES = [5, 10, 15, 20, 25, 30];
function nxJourneyStreak(activityDays, todayKey){
  const days = activityDays || {};
  const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let d = new Date(todayKey + 'T00:00:00');
  if(isNaN(d.getTime())) d = new Date();
  let key = keyOf(d);
  if(!days[key]){ d.setDate(d.getDate() - 1); key = keyOf(d); }
  let count = 0;
  while(days[key]){ count++; d.setDate(d.getDate() - 1); key = keyOf(d); }
  return count;
}
function nxJourneyData(getPageFn, pagesForJuzFn, names, streak){
  const steps = [];
  let doneCount = 0, starsTotal = 0, current = 0;
  for(let j = 1; j <= 30; j++){
    const r = pagesForJuzFn(j);
    const total = r.end - r.start + 1;
    let t = 0, h = 0, near = 0, far = 0;
    for(let p = r.start; p <= r.end; p++){
      const s = getPageFn(p) || {};
      if(s.t) t++; if(s.h) h++; if(s.n) near++; if(s.f) far++;
    }
    const done = h === total;
    const stars = done ? ((near === total && far === total) ? 3 : 2) : (t === total ? 1 : 0);
    if(done) doneCount++;
    else if(!current) current = j;
    starsTotal += stars;
    steps.push({
      juz: j, name: (names && names[j - 1]) || '', start: r.start, end: r.end, total,
      t, h, near, far, done, stars,
      pct: total ? Math.round(h / total * 100) : 0,
      started: (t + h + near + far) > 0,
      badge: NX_JOURNEY_BADGES.includes(j)
    });
  }
  steps.forEach(s => { s.status = s.done ? 'done' : (s.juz === current ? 'current' : 'todo'); });
  const badges = NX_JOURNEY_BADGES.map(j => ({ juz: j, unlocked: doneCount >= j, khatma: j === 30 }));
  return { steps, doneCount, starsTotal, current, badges, streak: streak || 0 };
}
function nxJourneyStarsHtml(stars){
  let out = '';
  for(let i = 1; i <= 3; i++) out += '<span class="nx-journey-star' + (i <= stars ? ' on' : '') + '" aria-hidden="true">★</span>';
  return '<span class="nx-journey-stars" role="img" aria-label="' + n(stars) + ' من 3 نجوم">' + out + '</span>';
}

/* ---------- v97/v98/v99 : état du jeu (state.nx.game, local uniquement) ---------- */
/* v99 : collection de badges de pages. Conditions honnêtes : pages = leçons
   validées dans le jeu (donePages), hifz/juz/série dérivés de la progression
   réelle existante, défis premier coup et quêtes comptés à partir de la v99
   (aucun historique fabriqué). */
const NX_GAME_BADGES = [
  { id: 'page1',   icon: '🌱', name: 'أول خطوة',        desc: 'أكمل أول صفحة في اللعبة',            metric: 'pages',    goal: 1 },
  { id: 'page5',   icon: '🏮', name: 'نور البداية',     desc: 'أكمل ٥ صفحات في اللعبة',             metric: 'pages',    goal: 5 },
  { id: 'page10',  icon: '🌴', name: 'واحة القارئ',     desc: 'أكمل ١٠ صفحات في اللعبة',            metric: 'pages',    goal: 10 },
  { id: 'page25',  icon: '🐪', name: 'رحّالة الصفحات',  desc: 'أكمل ٢٥ صفحة في اللعبة',             metric: 'pages',    goal: 25 },
  { id: 'page50',  icon: '⭐', name: 'نجم الصفحات',     desc: 'أكمل ٥٠ صفحة في اللعبة',             metric: 'pages',    goal: 50 },
  { id: 'page100', icon: '🌙', name: 'رفيق الليل',      desc: 'أكمل ١٠٠ صفحة في اللعبة',            metric: 'pages',    goal: 100 },
  { id: 'page604', icon: '👑', name: 'ختمة الصفحات',    desc: 'أكمل صفحات المصحف كلها في اللعبة',    metric: 'pages',    goal: 604 },
  { id: 'hifz1',   icon: '🧠', name: 'أول حفظ',         desc: 'احفظ أول صفحة',                      metric: 'hifz',     goal: 1 },
  { id: 'hifz10',  icon: '📿', name: 'حافظ مجتهد',      desc: 'احفظ ١٠ صفحات',                      metric: 'hifz',     goal: 10 },
  { id: 'hifz30',  icon: '💎', name: 'جوهرة الحفظ',     desc: 'احفظ ٣٠ صفحة',                       metric: 'hifz',     goal: 30 },
  { id: 'try1',    icon: '🎯', name: 'عين صقر',         desc: 'أجب عن تحدي من أول محاولة',           metric: 'firstTry', goal: 1 },
  { id: 'try5',    icon: '🏹', name: 'رامي التحدي',     desc: '٥ تحديات من أول محاولة',              metric: 'firstTry', goal: 5 },
  { id: 'try25',   icon: '🔥', name: 'بطل التحدي',      desc: '٢٥ تحدياً من أول محاولة',             metric: 'firstTry', goal: 25 },
  { id: 'streak3', icon: '🔥', name: 'ثلاثة أيام',      desc: 'واظب ٣ أيام متتالية',                 metric: 'streak',   goal: 3 },
  { id: 'streak7', icon: '🌅', name: 'أسبوع النور',     desc: 'واظب ٧ أيام متتالية',                 metric: 'streak',   goal: 7 },
  { id: 'streak30',icon: '🗓️', name: 'شهر الهمة',       desc: 'واظب ٣٠ يوماً متتالية',               metric: 'streak',   goal: 30 },
  { id: 'quest1',  icon: '🎯', name: 'صياد المهام',     desc: 'أكمل مهمة اليوم مرة',                 metric: 'quests',   goal: 1 },
  { id: 'quest7',  icon: '🏅', name: 'المواظب',         desc: 'أكمل مهمة اليوم ٧ مرات',              metric: 'quests',   goal: 7 },
  { id: 'juz5',    icon: '🕌', name: 'خمسة أجزاء',      desc: 'احفظ ٥ أجزاء كاملة',                  metric: 'juz',      goal: 5 },
  { id: 'juz30',   icon: '🏆', name: 'الختمة',          desc: 'احفظ الأجزاء الثلاثين كلها',          metric: 'juz',      goal: 30 }
];
function nxGameDefault(){
  return { noor: 0, donePages: {}, chests: {}, questDay: '', questDone: false, muted: false, fontSize: 26, repeat: 3, rate: 1,
    badgesSeen: {}, badgesUnlocked: {}, badgesInit: false, firstTryCount: 0, questCount: 0, lastPraise: -1,
    quizDay: '', quizDone: false, quizCount: 0, quizStreak: 0, quizLastDay: '' };
}
/* v98 : réglages hifd du mushaf du jeu — répétitions (0 = ∞) et vitesse d'écoute */
function nxGameNormalizeRepeat(v){
  const x = Math.floor(Number(v));
  return [3, 5, 10, 0].includes(x) ? x : 3;
}
function nxGameNormalizeRate(v){
  const x = Number(v);
  return [0.75, 1, 1.25].includes(x) ? x : 1;
}
function nxGameRateNext(rate){
  const rates = [0.75, 1, 1.25];
  const i = rates.indexOf(nxGameNormalizeRate(rate));
  return rates[(i + 1) % rates.length];
}
/* Compteur de répétition : left = lectures restantes (0 = ∞, jamais épuisé).
   Une lecture vient de se terminer -> faut-il rejouer, et que reste-t-il ? */
function nxGameRepeatStep(left){
  if(left === 0) return { left: 0, again: true };
  const rest = Math.max(0, Math.floor(Number(left) || 0) - 1);
  return { left: rest, again: rest > 0 };
}
/* Segment audio d'une āyah dans le timing réel mp3quran (jamais deviné).
   Retourne {start, end} en secondes, ou null si le timing ne couvre pas l'āyah. */
function nxGameAyaSegment(timing, ayaNo){
  if(!Array.isArray(timing) || !timing.length) return null;
  const i = timing.findIndex(x => Number(x.a) === Number(ayaNo));
  if(i < 0) return null;
  const start = Number(timing[i].s);
  let end = Number(timing[i].e);
  if(!(end > start) && timing[i + 1]) end = Number(timing[i + 1].s);
  if(!isFinite(start) || !(end > start)) return null;
  return { start, end };
}
function nxGameClampSel(i, len){
  const n = Math.max(0, Math.floor(Number(len) || 0));
  if(!n) return 0;
  return Math.max(0, Math.min(n - 1, Math.floor(Number(i) || 0)));
}
function nxGameNormalize(g){
  const out = nxGameDefault();
  if(!g || typeof g !== 'object') return out;
  out.noor = Math.max(0, Math.floor(Number(g.noor) || 0));
  if(g.donePages && typeof g.donePages === 'object'){
    for(const k of Object.keys(g.donePages)){
      const p = parseInt(k, 10);
      if(p >= 1 && p <= 604 && g.donePages[k]) out.donePages[p] = 1;
    }
  }
  if(g.chests && typeof g.chests === 'object'){
    for(const k of Object.keys(g.chests)){
      const j = parseInt(k, 10);
      if(j >= 1 && j <= 30 && g.chests[k]) out.chests[j] = 1;
    }
  }
  out.questDay = typeof g.questDay === 'string' ? g.questDay.slice(0, 10) : '';
  out.questDone = g.questDone === true;
  out.muted = g.muted === true;
  out.fontSize = Math.max(20, Math.min(36, Math.floor(Number(g.fontSize) || 26)));
  out.repeat = nxGameNormalizeRepeat(g.repeat);
  out.rate = nxGameNormalizeRate(g.rate);
  // v99 : badges + compteurs (sauvegardes v97/v98 : valeurs par défaut douces)
  if(g.badgesSeen && typeof g.badgesSeen === 'object'){
    const valid = new Set(NX_GAME_BADGES.map(b => b.id));
    for(const k of Object.keys(g.badgesSeen)){
      if(valid.has(k) && g.badgesSeen[k]) out.badgesSeen[k] = 1;
    }
  }
  // v100 : badges débloqués pour toujours (jamais re-verrouillés)
  if(g.badgesUnlocked && typeof g.badgesUnlocked === 'object'){
    const valid = new Set(NX_GAME_BADGES.map(b => b.id));
    for(const k of Object.keys(g.badgesUnlocked)){
      if(valid.has(k) && g.badgesUnlocked[k]) out.badgesUnlocked[k] = 1;
    }
  }
  // migration douce : un badge déjà vu (v99) était forcément débloqué
  for(const k of Object.keys(out.badgesSeen)) out.badgesUnlocked[k] = 1;
  out.badgesInit = g.badgesInit === true;
  out.quizDay = typeof g.quizDay === 'string' ? g.quizDay.slice(0, 10) : '';
  out.quizDone = g.quizDone === true;
  out.quizCount = Math.max(0, Math.min(100000, Math.floor(Number(g.quizCount) || 0)));
  out.quizStreak = Math.max(0, Math.min(100000, Math.floor(Number(g.quizStreak) || 0)));
  out.quizLastDay = typeof g.quizLastDay === 'string' ? g.quizLastDay.slice(0, 10) : '';
  out.firstTryCount = Math.max(0, Math.min(100000, Math.floor(Number(g.firstTryCount) || 0)));
  out.questCount = Math.max(0, Math.min(100000, Math.floor(Number(g.questCount) || 0)));
  const lp = Math.floor(Number(g.lastPraise));
  out.lastPraise = isFinite(lp) ? Math.max(-1, Math.min(999, lp)) : -1;
  return out;
}
function nxGameState(){
  if(!state.nx.game || typeof state.nx.game !== 'object') state.nx.game = nxGameNormalize(state.nx.game);
  return state.nx.game;
}
/* Étoiles d'une page, même esprit que le juz : 1 تلاوة, 2 حفظ, 3 حفظ+مراجعة */
function nxGamePageStars(s){
  s = s || {};
  if(s.h && s.n && s.f) return 3;
  if(s.h) return 2;
  if(s.t) return 1;
  return 0;
}
/* Découpage d'un juz en pages-étapes. Une page est « franchie » pour le jeu si elle
   est حفظ ou si sa leçon a déjà été validée ; la page en cours est la première non
   franchie. Aucun blocage : toutes les pages restent touchables. */
function nxGameJuzPages(getPageFn, range, donePages){
  const pages = [];
  let current = 0, cleared = 0;
  for(let p = range.start; p <= range.end; p++){
    const s = getPageFn(p) || {};
    const lessonDone = !!(donePages && donePages[p]);
    const isCleared = !!s.h || lessonDone;
    if(isCleared) cleared++;
    else if(!current) current = p;
    pages.push({ page: p, stars: nxGamePageStars(s), h: !!s.h, t: !!s.t, lessonDone, cleared: isCleared, status: 'todo' });
  }
  pages.forEach(pg => { pg.status = pg.cleared ? 'done' : (pg.page === current ? 'current' : 'todo'); });
  return { pages, current, cleared, total: pages.length };
}
/* Mini-défi « أكمل الآية » : un mot masqué dans un verset RÉEL de la page
   (texte Warsh des données internes, jamais retapé), 3 distracteurs tirés des
   autres versets de la même page. Déterministe par graine (page + jour). */
function nxGameWords(text){
  return String(text || '').replace(/\s*[٠-٩0-9]+\s*$/, '').trim().split(/\s+/).filter(Boolean);
}
function nxGameNormWord(w){
  return String(w || '').replace(/[ً-ٰٟۖ-ۭۡۜ]/g, '');
}
function nxGameHash(seed){
  let h = 2166136261;
  const s = String(seed);
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function nxGameChallenge(ayat, seed){
  const list = (ayat || []).filter(v => nxGameWords(v && v.aya_text).length >= 4);
  if(!list.length) return null;
  const h = nxGameHash(seed);
  const v = list[h % list.length];
  const words = nxGameWords(v.aya_text);
  let cand = [];
  for(let i = 1; i < words.length - 1; i++) if(nxGameNormWord(words[i]).length >= 3) cand.push(i);
  if(!cand.length) cand = words.map((_, i) => i).filter(i => nxGameNormWord(words[i]).length >= 2);
  if(!cand.length) return null;
  const wi = cand[Math.floor(h / 8) % cand.length];
  const answer = words[wi];
  const answerNorm = nxGameNormWord(answer);
  const pool = [];
  const seen = new Set([answerNorm]);
  for(const a of (ayat || [])){
    for(const w of nxGameWords(a && a.aya_text)){
      const nw = nxGameNormWord(w);
      if(nw.length >= 3 && !seen.has(nw)){ seen.add(nw); pool.push(w); }
    }
  }
  if(pool.length < 3) return null;
  const distractors = [];
  let idx = Math.floor(h / 32) % pool.length;
  while(distractors.length < 3){
    distractors.push(pool[idx % pool.length]);
    idx += 7;
  }
  const choices = [answer].concat(distractors);
  // mélange déterministe (Fisher-Yates graine)
  let x = h || 1;
  const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return x / 4294967296; };
  for(let i = choices.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1));
    const tmp = choices[i]; choices[i] = choices[j]; choices[j] = tmp;
  }
  const masked = words.map((w, i) => i === wi ? '……' : w).join(' ');
  return {
    sura_no: Number(v.sura_no), sura_name: String(v.sura_name_ar || '').trim(),
    aya_no: Number(v.aya_no), masked, answer, choices,
    correctIndex: choices.indexOf(answer)
  };
}
/* Validation d'une leçon : points une seule fois par page, quête du jour une fois
   par jour (même en rejouant une page, pour l'habitude quotidienne). */
function nxGameAward(game, page, todayKey, opts){
  opts = opts || {};
  let gained = 0, first = false, quest = false;
  if(!game.donePages[page]){
    game.donePages[page] = 1;
    first = true;
    gained += 10;
    if(opts.firstTry){ gained += 5; game.firstTryCount = (game.firstTryCount || 0) + 1; }
    if(opts.hifz) gained += 5;
  }
  if(game.questDay !== todayKey){ game.questDay = todayKey; game.questDone = false; }
  if(!game.questDone){ game.questDone = true; quest = true; gained += 15; game.questCount = (game.questCount || 0) + 1; }
  game.noor += gained;
  return { gained, first, quest };
}
function nxGameChestValue(juz){ return juz === 30 ? 100 : (juz % 5 === 0 ? 50 : 30); }
function nxGameClaimChest(game, juz, juzDone){
  if(!juzDone || game.chests[juz]) return 0;
  game.chests[juz] = 1;
  const v = nxGameChestValue(juz);
  game.noor += v;
  return v;
}
function nxGameQuestDone(game, todayKey){
  return game.questDay === todayKey && game.questDone === true;
}

/* ---------- v99 : badges de pages + félicitations ----------
   Statistiques honnêtes : pages validées dans le jeu, pages حفظ réelles du
   suivi, juz حفظ complets, série existante, compteurs v99 (défis/quêtes). */
function nxGameBadgeStats(game, getPageFn, juzDone, streak){
  let hifz = 0;
  if(getPageFn){
    for(let p = 1; p <= 604; p++){ if((getPageFn(p) || {}).h) hifz++; }
  }
  return {
    pages: Object.keys((game && game.donePages) || {}).length,
    hifz,
    firstTry: (game && game.firstTryCount) || 0,
    quests: (game && game.questCount) || 0,
    streak: streak || 0,
    juz: juzDone || 0
  };
}
function nxGameBadgesEval(stats, game){
  stats = stats || {};
  return NX_GAME_BADGES.map(b => {
    const value = Math.max(0, Math.floor(Number(stats[b.metric]) || 0));
    // v100 : un badge débloqué le reste pour toujours, même si la série casse
    // ou si une page حفظ est décochée ensuite.
    const persisted = !!(game && ((game.badgesUnlocked && game.badgesUnlocked[b.id]) || (game.badgesSeen && game.badgesSeen[b.id])));
    const unlocked = value >= b.goal || persisted;
    return { id: b.id, icon: b.icon, name: b.name, desc: b.desc, metric: b.metric, goal: b.goal,
      value, unlocked,
      remaining: unlocked ? 0 : Math.max(0, b.goal - value),
      pct: unlocked ? 100 : Math.min(100, Math.round(value / b.goal * 100)) };
  });
}
/* Enregistre les badges actuellement mérités comme débloqués définitifs.
   Retourne true si l'état a changé (à sauvegarder). */
function nxGameBadgesSync(game, stats){
  if(!game) return false;
  if(!game.badgesUnlocked || typeof game.badgesUnlocked !== 'object') game.badgesUnlocked = {};
  let changed = false;
  nxGameBadgesEval(stats).forEach(b => {
    if(b.unlocked && !game.badgesUnlocked[b.id]){ game.badgesUnlocked[b.id] = 1; changed = true; }
  });
  return changed;
}
/* Première ouverture v99 : les badges déjà mérités par la progression réelle
   sont marqués vus SILENCIEUSEMENT (pas de spam d'animations). */
function nxGameBadgesInitSilent(game, stats){
  if(game.badgesInit) return false;
  game.badgesInit = true;
  if(!game.badgesSeen || typeof game.badgesSeen !== 'object') game.badgesSeen = {};
  nxGameBadgesSync(game, stats);
  nxGameBadgesEval(stats, game).forEach(b => { if(b.unlocked) game.badgesSeen[b.id] = 1; });
  return true;
}
/* Badges nouvellement franchis (à célébrer) : débloqués et pas encore vus.
   Les marque vus au passage. Avant l'init silencieuse, ne célèbre rien. */
function nxGameBadgesCollect(game, stats){
  if(!game.badgesInit){ nxGameBadgesInitSilent(game, stats); return []; }
  if(!game.badgesSeen || typeof game.badgesSeen !== 'object') game.badgesSeen = {};
  nxGameBadgesSync(game, stats);
  const fresh = nxGameBadgesEval(stats, game).filter(b => b.unlocked && !game.badgesSeen[b.id]);
  fresh.forEach(b => { game.badgesSeen[b.id] = 1; game.badgesUnlocked[b.id] = 1; });
  return fresh;
}
/* Prochain badge le plus proche : plus fort pourcentage, puis plus petit reste. */
function nxGameNextBadge(evalList){
  const locked = (evalList || []).filter(b => !b.unlocked);
  if(!locked.length) return null;
  return locked.slice().sort((a, b) => (b.pct - a.pct) || (a.remaining - b.remaining))[0];
}

/* ---------- v100 : défi quiz du jour dans le jeu ----------
   Une question « حديث » par jour, tirée de la banque GENERAL_QUIZ déjà
   vérifiée de l'app (84 questions sourcées Dalail, dont 24 hadith avec
   passage, explication et source affichées). Aucun texte ni degré inventé :
   la source de la banque est montrée telle quelle. Rotation déterministe
   par jour, sans répétition avant épuisement du set hadith. +10 نور une
   seule fois par jour (bonne réponse), série de jours de quiz. */
function nxGameQuizPool(){
  const bank = (typeof GENERAL_QUIZ !== 'undefined' && Array.isArray(GENERAL_QUIZ)) ? GENERAL_QUIZ : [];
  return bank.filter(q => q && q.topic === 'hadith' && q.q && Array.isArray(q.options) && q.options.length >= 2 && q.answer && q.source);
}
function nxGameQuizIndex(dayKey, poolLength){
  const len = Math.max(0, Math.floor(Number(poolLength) || 0));
  if(!len) return -1;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
  const dayNum = m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : 0;
  return ((dayNum % len) + len) % len;
}
function nxGameQuizOfDay(dayKey){
  const pool = nxGameQuizPool();
  const ix = nxGameQuizIndex(dayKey, pool.length);
  return ix >= 0 ? pool[ix] : null;
}
function nxGameQuizDone(game, todayKey){
  return !!game && game.quizDay === todayKey && game.quizDone === true;
}
/* Réponse au quiz du jour : +10 نور une seule fois par jour si correct,
   série incrémentée si hier (ou premier jour), sinon repart à 1. */
function nxGameQuizAnswer(game, todayKey, correct){
  if(!game || nxGameQuizDone(game, todayKey)) return { gained: 0, already: true, streak: (game && game.quizStreak) || 0 };
  game.quizDay = todayKey;
  game.quizDone = true;
  game.quizCount = (game.quizCount || 0) + 1;
  const yesterday = addDaysStr(todayKey, -1);
  game.quizStreak = (game.quizLastDay === yesterday) ? (game.quizStreak || 0) + 1 : 1;
  game.quizLastDay = todayKey;
  const gained = correct ? 10 : 0;
  game.noor += gained;
  return { gained, already: false, streak: game.quizStreak };
}
let nxGameQuizPicked = null;
function nxGameOpenQuizDay(){
  nxGameStopAudio();
  nxGameQuizPicked = null;
  nxJourneyView = { mode: 'quizday', juz: 0, page: 0 };
  nxGameRenderQuizDay();
}
function nxGameQuizDayCardHtml(){
  const g = nxGameState();
  const done = nxGameQuizDone(g, todayStr());
  return '<button type="button" class="nx-game-day-card" onclick="nxGameOpenQuizDay()" aria-label="تحدي حديث اليوم">' +
    '<span class="nx-game-day-icon" aria-hidden="true">❓</span>' +
    '<span class="nx-game-day-copy"><b>تحدي حديث اليوم</b><small>' +
    (done ? 'أنجزتَ تحدي اليوم ✓ — سلسلة ' + n(g.quizStreak) + ' يوم 🔥' : 'سؤال حديث واحد كل يوم · +10 نور ✨') +
    '</small></span><span class="nx-game-day-go" aria-hidden="true">›</span></button>';
}
function nxGameRenderQuizDay(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'quizday', juz: 0, page: 0 };
  const g = nxGameState();
  const today = todayStr();
  const q = nxGameQuizOfDay(today);
  const done = nxGameQuizDone(g, today);
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">❓ تحدي حديث اليوم</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '</div>';
  if(!q){
    box.innerHTML = head + '<p class="nx-game-next-badge">لا سؤال متاحاً اليوم.</p>';
    return;
  }
  const picked = nxGameQuizPicked;
  const answered = done || picked !== null;
  const passage = q.passage ? '<p class="nx-game-quiz-passage">قال رسول الله ﷺ: «' + nxEsc(q.passage) + '»</p>' : '';
  const choices = q.options.map((opt, i) => {
    let cls = 'nx-game-quiz-choice';
    if(answered && opt === q.answer) cls += ' is-right';
    else if(answered && picked === i) cls += ' is-wrong';
    return '<button type="button" class="' + cls + '" ' + (answered ? 'disabled' : 'onclick="nxGameQuizPick(' + i + ')"') +
      ' aria-label="اختيار: ' + nxEsc(opt) + '">' + nxEsc(opt) + (answered && opt === q.answer ? ' ✓' : '') + '</button>';
  }).join('');
  let feedback = '';
  if(answered){
    const wasRight = picked !== null ? q.options[picked] === q.answer : null;
    feedback =
      '<div class="nx-game-quiz-feedback">' +
        '<p class="nx-game-quiz-verdict">' + (wasRight === null ? '✅ أنجزتَ تحدي اليوم' : (wasRight ? '🎉 أحسنت يا بطل! +10 نور ✨' : '🌱 لا بأس، تعلّمتَ اليوم شيئاً جديداً')) + '</p>' +
        (q.explanation ? '<p class="nx-game-quiz-explain">' + nxEsc(q.explanation) + '</p>' : '') +
        '<p class="nx-game-quiz-source">📚 المصدر: ' + nxEsc(q.source) +
          (nxSafeHttpsUrl(q.sourceUrl) ? ' · <a href="' + nxEsc(nxSafeHttpsUrl(q.sourceUrl)) + '" target="_blank" rel="noopener noreferrer">رابط المصدر</a>' : '') + '</p>' +
        '<p class="nx-game-quiz-streak">🔥 سلسلة التحدي: ' + n(g.quizStreak) + ' يوم · أجبتَ عن ' + n(g.quizCount) + ' تحدياً</p>' +
        '<button type="button" class="nx-game-quiz-back" onclick="nxGameBackToMap()">عودة إلى الرحلة 🏜️</button>' +
      '</div>';
  }
  box.innerHTML = head +
    '<div class="nx-game-quiz-card">' + nxGameTravelerSvg('nx-game-traveler is-quiz') +
      passage +
      '<p class="nx-game-quiz-q">' + nxEsc(q.q) + '</p>' +
      '<div class="nx-game-quiz-choices">' + choices + '</div>' +
      feedback +
    '</div>';
}
function nxGameQuizPick(i){
  const g = nxGameState();
  const today = todayStr();
  if(nxGameQuizDone(g, today) || nxGameQuizPicked !== null) return;
  const q = nxGameQuizOfDay(today);
  if(!q || !q.options[i]) return;
  nxGameQuizPicked = i;
  const correct = q.options[i] === q.answer;
  const res = nxGameQuizAnswer(g, today, correct);
  if(typeof markActivity === 'function') markActivity();
  saveState();
  nxGameSound(correct ? 'win' : 'tap');
  nxGameVibrate(correct ? [25, 50, 25] : 30);
  if(res.gained) showToast('أحسنت! +' + n(res.gained) + ' نور ✨');
  nxGameRenderQuizDay();
}

/* ---------- v100 : statistiques visuelles (données réelles uniquement) ----------
   Heatmap d'activité depuis activityDays, pages حفظ par semaine depuis les
   dates de page (champ d) quand elles existent, meilleure série, totaux.
   Rien n'est fabriqué : une série sans dates reste vide et le dit. */
function nxStatsBestStreak(activityDays){
  const days = Object.keys(activityDays || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  let best = 0, run = 0, prev = null;
  for(const day of days){
    run = (prev && addDaysStr(prev, 1) === day) ? run + 1 : 1;
    if(run > best) best = run;
    prev = day;
  }
  return best;
}
function nxStatsHeatmap(activityDays, todayKey, weeks){
  const totalWeeks = Math.max(1, Math.min(53, Math.floor(Number(weeks) || 26)));
  const cells = [];
  const end = new Date(todayKey + 'T00:00:00');
  const dow = (end.getDay() + 6) % 7; // lundi = 0
  const start = new Date(end); start.setDate(end.getDate() - dow - (totalWeeks - 1) * 7);
  for(let i = 0; i < totalWeeks * 7; i++){
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    cells.push({ day: key, active: !!(activityDays && activityDays[key]), future: key > todayKey });
  }
  return cells;
}
function nxStatsHifzByWeek(pages, todayKey, weeks){
  const totalWeeks = Math.max(1, Math.min(26, Math.floor(Number(weeks) || 12)));
  const buckets = new Array(totalWeeks).fill(0);
  let dated = 0;
  const end = new Date(todayKey + 'T00:00:00');
  for(const v of Object.values(pages || {})){
    if(!v || !v.h || !/^\d{4}-\d{2}-\d{2}$/.test(String(v.d || ''))) continue;
    dated++;
    const diffDays = Math.floor((end - new Date(v.d + 'T00:00:00')) / 86400000);
    const ix = totalWeeks - 1 - Math.floor(diffDays / 7);
    if(ix >= 0 && ix < totalWeeks) buckets[ix]++;
  }
  return { buckets, dated };
}
function nxGameOpenStats(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'stats', juz: 0, page: 0 };
  nxGameRenderStats();
}
function nxGameRenderStats(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'stats', juz: 0, page: 0 };
  const g = nxGameState();
  const today = todayStr();
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  let read = 0, hifz = 0, review = 0;
  for(let p = 1; p <= 604; p++){
    const s = getPage(p) || {};
    if(s.t) read++;
    if(s.h) hifz++;
    if(s.n && s.f) review++;
  }
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  const badgesGot = nxGameBadgesEval(stats, g).filter(b => b.unlocked).length;
  const best = nxStatsBestStreak(state.activityDays);
  const activeDays = Object.keys(state.activityDays || {}).length;
  const heat = nxStatsHeatmap(state.activityDays, today, 26);
  const heatHtml = '<div class="nx-stats-heat" role="img" aria-label="خريطة نشاط آخر ستة أشهر: ' + n(activeDays) + ' يوم نشاط">' +
    heat.map(c => '<i class="' + (c.future ? 'is-future' : (c.active ? 'is-on' : '')) + '" title="' + c.day + '"></i>').join('') + '</div>';
  const wk = nxStatsHifzByWeek(state.pages, today, 12);
  const maxWk = Math.max(1, ...wk.buckets);
  const barsHtml = wk.dated
    ? '<div class="nx-stats-bars" role="img" aria-label="صفحات الحفظ في آخر اثني عشر أسبوعاً">' +
        wk.buckets.map(v => '<span class="nx-stats-bar"><i style="height:' + Math.round(v / maxWk * 100) + '%"></i><small>' + n(v) + '</small></span>').join('') +
      '</div><p class="nx-stats-note">كل عمود أسبوع، والأخير هو الأسبوع الحالي.</p>'
    : '<p class="nx-stats-note">ستظهر هنا صفحات حفظك أسبوعاً بعد أسبوع كلما سجّلتَ حفظاً جديداً.</p>';
  box.innerHTML =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">📊 إحصائياتي</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '</div>' +
    '<div class="nx-stats-grid">' +
      '<div class="nx-stats-card"><b>' + n(read) + '<small>/604</small></b><span>صفحة تلاوة</span></div>' +
      '<div class="nx-stats-card"><b>' + n(hifz) + '<small>/604</small></b><span>صفحة حفظ 🧠</span></div>' +
      '<div class="nx-stats-card"><b>' + n(review) + '</b><span>صفحة مراجعة كاملة</span></div>' +
      '<div class="nx-stats-card"><b>' + n(data.doneCount) + '<small>/30</small></b><span>جزءاً محفوظاً</span></div>' +
      '<div class="nx-stats-card"><b>🔥 ' + n(data.streak) + '</b><span>سلسلة حالية (يوم)</span></div>' +
      '<div class="nx-stats-card"><b>🏆 ' + n(best) + '</b><span>أفضل سلسلة (يوم)</span></div>' +
      '<div class="nx-stats-card"><b>🏅 ' + n(badgesGot) + '<small>/' + n(NX_GAME_BADGES.length) + '</small></b><span>شارة</span></div>' +
      '<div class="nx-stats-card"><b>❓ ' + n(g.quizCount) + '</b><span>تحدي حديث أُنجز</span></div>' +
    '</div>' +
    '<div class="nx-stats-section"><h3>🌴 نشاطي في آخر ستة أشهر</h3>' + heatHtml +
      '<p class="nx-stats-note">' + n(activeDays) + ' يوم نشاط مسجّل — كل مربع مضيء يوم واظبتَ فيه.</p></div>' +
    '<div class="nx-stats-section"><h3>🧠 حفظي أسبوعاً بعد أسبوع</h3>' + barsHtml + '</div>';
}

/* ---------- v100 : gestionnaire hors-ligne léger ----------
   Liste les caches par catégorie avec tailles approximatives, suppression
   par catégorie avec confirmation. Ne touche JAMAIS à la progression
   (localStorage), seulement aux fichiers mis en cache. */
const NX_OFFLINE_CATS = [
  { key: 'audio', icon: '🎧', label: 'الصوتيات المحفوظة', hint: 'أذكار ورقية وأدعية استمعتَ إليها', caches: ['quran-content-audio-v2', 'quran-adhan-audio'] },
  { key: 'pages', icon: '📖', label: 'صفحات المصحف', hint: 'صور الصفحات المحمّلة للتصفح دون اتصال', caches: ['quran-mushaf-pages'] },
  { key: 'texts', icon: '📚', label: 'نصوص المصاحف وخطوطها', hint: 'بيانات ورش وحفص والأصبهاني والشاطبية', caches: ['quran-warsh-v1', 'quran-hafs-v1', 'quran-asbahani-v2', 'quran-shatibiyya-v1'] },
  { key: 'app', icon: '📱', label: 'ملفات التطبيق', hint: 'واجهة التطبيق والأيقونات وصور الشيوخ', caches: [], prefix: ['quran-program-', 'quran-islamicons-', 'quran-reciters-'] }
];
function nxOfflineCatForCache(name){
  for(const cat of NX_OFFLINE_CATS){
    if(cat.caches.includes(name)) return cat.key;
    if(cat.prefix && cat.prefix.some(p => name.startsWith(p))) return cat.key;
  }
  return 'app';
}
function nxFmtBytes(bytes){
  const b = Math.max(0, Number(bytes) || 0);
  if(b < 1024) return n(Math.round(b)) + ' بايت';
  if(b < 1024 * 1024) return n(Math.round(b / 1024)) + ' كيلوبايت';
  return n(Math.round(b / (1024 * 1024) * 10) / 10) + ' ميغابايت';
}
async function nxOfflineSizes(){
  const sizes = {};
  for(const cat of NX_OFFLINE_CATS) sizes[cat.key] = { bytes: 0, files: 0, names: [] };
  if(!('caches' in window)) return sizes;
  const names = await caches.keys();
  for(const name of names){
    const cat = sizes[nxOfflineCatForCache(name)];
    cat.names.push(name);
    try{
      const cache = await caches.open(name);
      const reqs = await cache.keys();
      cat.files += reqs.length;
      for(const req of reqs){
        try{
          const res = await cache.match(req);
          if(res){
            const len = Number(res.headers.get('content-length'));
            if(Number.isFinite(len) && len > 0) cat.bytes += len;
            else { const buf = await res.clone().arrayBuffer(); cat.bytes += buf.byteLength; }
          }
        }catch(e){}
      }
    }catch(e){}
  }
  return sizes;
}
async function nxRenderOfflineManager(){
  const box = document.getElementById('nxOfflineManager');
  if(!box) return;
  if(!('caches' in window)){
    box.innerHTML = '<p class="muted">المتصفح لا يدعم التخزين دون إنترنت هنا.</p>';
    return;
  }
  box.innerHTML = '<p class="muted">جاري الحساب…</p>';
  try{
    const sizes = await nxOfflineSizes();
    let total = 0;
    for(const cat of NX_OFFLINE_CATS) total += sizes[cat.key].bytes;
    let estimate = '';
    try{
      if(navigator.storage && navigator.storage.estimate){
        const est = await navigator.storage.estimate();
        if(est && Number.isFinite(est.usage)) estimate = '<p class="muted">المساحة المستعملة تقريباً: <b>' + nxFmtBytes(est.usage) + '</b></p>';
      }
    }catch(e){}
    box.innerHTML = estimate +
      NX_OFFLINE_CATS.map(cat => {
        const s = sizes[cat.key];
        return '<div class="nx-offline-row">' +
          '<span class="nx-offline-icon" aria-hidden="true">' + cat.icon + '</span>' +
          '<span class="nx-offline-copy"><b>' + cat.label + '</b><small>' + cat.hint + '</small>' +
          '<small class="nx-offline-size">' + (s.files ? nxFmtBytes(s.bytes) + ' · ' + n(s.files) + ' ملفاً' : 'لا شيء محفوظ بعد') + '</small></span>' +
          (s.files ? '<button type="button" class="nx-offline-del" onclick="nxOfflineDelete(\'' + cat.key + '\')" aria-label="حذف ' + cat.label + '">حذف</button>' : '') +
        '</div>';
      }).join('') +
      '<p class="muted">المجموع التقريبي: <b>' + nxFmtBytes(total) + '</b> — تقدّمك وبياناتك لا تُمسّ أبداً.</p>';
  }catch(e){
    box.innerHTML = '<p class="muted">تعذّر حساب المساحة الآن.</p>';
  }
}
async function nxOfflineDelete(key){
  const cat = NX_OFFLINE_CATS.find(c => c.key === key);
  if(!cat || !('caches' in window)) return;
  if(!confirm('حذف «' + cat.label + '» من هذا الجهاز؟\nلن يتأثر تقدّمك، وسيُعاد تحميل ما تحتاجه عند الاتصال.')) return;
  try{
    const names = await caches.keys();
    for(const name of names){
      if(nxOfflineCatForCache(name) === key) await caches.delete(name);
    }
    showToast('تم الحذف ✓');
  }catch(e){
    showToast('تعذّر الحذف الآن');
  }
  nxRenderOfflineManager();
}

/* Félicitations variées, adaptées au contexte, jamais deux fois la même de
   suite (lastIx mémorisé dans l'état du jeu). */
const NX_GAME_PRAISES = {
  chest: [
    { title: '🎁 أكملتَ جزءاً كاملاً!', sub: 'صندوق النور ينتظرك في صفحات الجزء، ما شاء الله!' },
    { title: '🏆 إنجاز عظيم يا بطل!', sub: 'جزء كامل تم — واصل الرحلة نحو الواحة 🌴' }
  ],
  firstPage: [
    { title: '🌱 أول صفحة… أول خطوة!', sub: 'بدأت الرحلة، وكل صفحة بعدها نور على نور ✨' },
    { title: '🏮 أضأتَ أول فانوس!', sub: 'بارك الله فيك، واصل صفحة بعد صفحة' }
  ],
  hifzTry: [
    { title: '💎 حفظ وتحدي من أول مرة!', sub: 'ما شاء الله، همة عالية وذاكرة قوية 🧠' },
    { title: '⭐ نجمة الحفظ تلمع!', sub: 'حفظتَ وأجبتَ من أول محاولة، أحسنت!' }
  ],
  hifz: [
    { title: '🧠 صفحة جديدة في صدرك!', sub: 'بارك الله فيك، الحفظ كنز لا يضيع' },
    { title: '📿 أحسنت يا حافظ!', sub: 'كل صفحة تحفظها تقرّبك من الختمة 🌴' }
  ],
  quest: [
    { title: '🎯 مهمة اليوم تمت!', sub: 'أحسنت يا بطل، عادة يومية تصنع الختمة 🔥' },
    { title: '🌅 نور اليوم اكتمل!', sub: 'صفحة اليوم في جيبك، بارك الله فيك' }
  ],
  firstTry: [
    { title: '🎯 عين صقر!', sub: 'أجبتَ من أول محاولة، ما شاء الله!' },
    { title: '🏹 إصابة من أول مرة!', sub: 'تركيز عالٍ، واصل يا بطل 💪' }
  ],
  review: [
    { title: '🌴 مراجعة موفقة!', sub: 'المراجعة تثبّت الحفظ، بارك الله فيك' },
    { title: '🏮 نورك يزداد ثباتاً!', sub: 'كل مراجعة خطوة نحو الإتقان ✨' }
  ],
  generic: [
    { title: '🎉 أحسنت يا بطل!', sub: 'خطوة نور جديدة في رحلتك ✨' },
    { title: '🌟 بارك الله فيك!', sub: 'واصل، أنت تقترب من الواحة 🌴' },
    { title: '🏮 ما شاء الله، همة عالية!', sub: 'صفحة أخرى أضاءت طريقك' },
    { title: '🐪 الرحلة تتقدم!', sub: 'كل صفحة تقرّبك من الختمة، أحسنت' },
    { title: '✨ نور على نور!', sub: 'استمر، فالقليل الدائم خير من الكثير المنقطع' },
    { title: '🌙 أحسنت، يا رفيق القرآن!', sub: 'صفحة تمت، والواحة أقرب مما تظن 🌴' }
  ]
};
function nxGamePraise(opts, lastIx){
  opts = opts || {};
  const cat = opts.chestHint ? 'chest'
    : opts.firstPage ? 'firstPage'
    : (opts.hifz && opts.firstTry) ? 'hifzTry'
    : opts.hifz ? 'hifz'
    : opts.quest ? 'quest'
    : opts.firstTry ? 'firstTry'
    : opts.review ? 'review'
    : 'generic';
  const list = NX_GAME_PRAISES[cat];
  const cats = Object.keys(NX_GAME_PRAISES);
  let pick = nxGameHash(String(opts.seed || cat)) % list.length;
  let ix = cats.indexOf(cat) * 10 + pick;
  if(ix === lastIx && list.length > 1){
    pick = (pick + 1) % list.length;
    ix = cats.indexOf(cat) * 10 + pick;
  }
  return { title: list[pick].title, sub: list[pick].sub, ix, cat };
}

/* ---------- v97 : décor désert/oasis + voyageur (SVG original, sans visage) ---------- */
function nxGameTravelerSvg(cls){
  return '<svg class="' + (cls || 'nx-game-traveler') + '" viewBox="0 0 64 64" aria-hidden="true">' +
    '<ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(90,60,20,.25)"/>' +
    '<path d="M32 14c7 0 11 6 12 14l3 26c0 2-2 3-4 3H21c-2 0-4-1-4-3l3-26c1-8 5-14 12-14z" fill="#2E6E5E"/>' +
    '<path d="M32 14c7 0 11 6 12 14l1 8H19l1-8c1-8 5-14 12-14z" fill="#35806C"/>' +
    '<circle cx="32" cy="12" r="8" fill="#F3E3C2"/>' +
    '<path d="M24 12a8 8 0 0 1 16 0l1 4H23z" fill="#E8A93D"/>' +
    '<rect x="44" y="26" width="3" height="26" rx="1.5" fill="#8A5A2B" transform="rotate(8 45 39)"/>' +
    '<g class="nx-game-lantern"><rect x="13" y="34" width="9" height="12" rx="2" fill="#F7C948"/><rect x="15.5" y="37" width="4" height="6" rx="1" fill="#FFF3C4"/><path d="M15 34c0-3 5-3 5 0" fill="none" stroke="#8A5A2B" stroke-width="1.6"/></g>' +
  '</svg>';
}
function nxGameDesertSvg(){
  return '<svg class="nx-game-desert" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
    '<circle cx="332" cy="34" r="20" fill="#F7C948" opacity=".9"/>' +
    '<circle cx="332" cy="34" r="30" fill="#F7C948" opacity=".18"/>' +
    '<path d="M0 96 Q90 58 190 88 T400 80 V150 H0 Z" fill="#EFD9A7"/>' +
    '<path d="M0 118 Q120 84 240 110 T400 104 V150 H0 Z" fill="#E3C078"/>' +
    '<path d="M0 140 Q140 112 280 132 T400 128 V150 H0 Z" fill="#D9AC55"/>' +
    '<g stroke="#2E6E5E" stroke-width="4" fill="none" stroke-linecap="round">' +
      '<path d="M52 118 q3-26 -4-40"/><path d="M48 78 q-16-12-28-8"/><path d="M48 78 q-4-18 6-26"/><path d="M48 78 q14-14 26-10"/><path d="M48 78 q16-4 24 6"/>' +
      '<path d="M348 122 q3-24 -3-36"/><path d="M345 86 q-14-11-25-7"/><path d="M345 86 q-3-16 6-23"/><path d="M345 86 q13-12 23-9"/>' +
    '</g>' +
    '<ellipse cx="86" cy="128" rx="34" ry="7" fill="#7FC8BC" opacity=".85"/>' +
    '<ellipse cx="86" cy="126" rx="24" ry="4.5" fill="#A8DDD2"/>' +
  '</svg>';
}
function nxGamePalmHtml(side){
  return '<span class="nx-game-palm ' + side + '" aria-hidden="true"><svg viewBox="0 0 60 80">' +
    '<path d="M30 78 q3-34 -3-52" stroke="#8A5A2B" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<g stroke="#2E7D5B" stroke-width="4.5" fill="none" stroke-linecap="round">' +
    '<path d="M27 26 q-18-14-27-8"/><path d="M27 26 q-5-20 5-27"/><path d="M27 26 q15-16 27-11"/><path d="M27 26 q18-4 26 8"/><path d="M27 26 q-14 2-20 12"/></g>' +
    '<circle cx="24" cy="30" r="3.4" fill="#D48F2A"/><circle cx="31" cy="32" r="3.4" fill="#D48F2A"/></svg></span>';
}

/* ---------- v97 : vues du jeu (carte / pages du juz / leçon) ---------- */
let nxJourneyView = { mode: 'map', juz: 0, page: 0 };
let nxGameLesson = null;      // { page, juz, step, ayat, challenge, tries, firstTry, sel, hide, revealed, timings }
let nxGameAyat = null;
let nxGameAyatP = null;
let nxGameAudio = null;
let nxGamePlay = null;        // v98 : { mode:'sura'|'aya'|'page', segs:[{sura,start,end}], segIx, left, timer }
function nxGameLoadAyat(){
  if(nxGameAyat) return Promise.resolve(nxGameAyat);
  if(!nxGameAyatP){
    nxGameAyatP = fetch(NX_WARSH_DATA_URL)
      .then(res => { if(!res.ok) throw new Error('warsh ' + res.status); return res.json(); })
      .then(data => { if(!Array.isArray(data)) throw new Error('warsh data'); nxGameAyat = data; return data; })
      .catch(err => { nxGameAyatP = null; throw err; });
  }
  return nxGameAyatP;
}
function nxGameSound(kind){
  try{
    const g = nxGameState();
    if(g.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    const ctx = nxGameSound.ctx || (nxGameSound.ctx = new AC());
    if(ctx.state === 'suspended') ctx.resume();
    const notes = kind === 'win' ? [659.25, 783.99, 1046.5] : (kind === 'chest' ? [523.25, 659.25, 783.99, 1046.5] : [440]);
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.11;
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
      o.connect(gn); gn.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.4);
    });
  }catch(e){}
}
function nxGameVibrate(ms){
  try{ if(navigator.vibrate) navigator.vibrate(ms || 30); }catch(e){}
}
function nxGameHudHtml(data){
  const g = nxGameState();
  const quest = nxGameQuestDone(g, todayStr());
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  const got = nxGameBadgesEval(stats, g).filter(b => b.unlocked).length;
  return '<div class="nx-game-hud">' +
    '<span class="nx-game-chip is-noor" aria-label="نقاط النور">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '<span class="nx-game-chip is-streak" aria-label="أيام المواظبة">🔥 <b>' + n(data.streak) + '</b> يوم</span>' +
    '<span class="nx-game-chip is-quest' + (quest ? ' done' : '') + '" aria-label="مهمة اليوم">' + (quest ? '✅ مهمة اليوم تمت' : '🎯 أكمل صفحة اليوم <b>+15</b>') + '</span>' +
    '<button type="button" class="nx-game-chip nx-game-badges-btn" onclick="nxGameOpenBadges()" aria-label="افتح معرض الشارات">🏅 شاراتي <b>' + n(got) + '/' + n(NX_GAME_BADGES.length) + '</b></button>' +
    '<button type="button" class="nx-game-mute" onclick="nxGameToggleMute()" aria-label="' + (g.muted ? 'تشغيل أصوات اللعبة' : 'كتم أصوات اللعبة') + '">' + (g.muted ? '🔇' : '🔊') + '</button>' +
  '</div>';
}
function nxGameToggleMute(){
  const g = nxGameState();
  g.muted = !g.muted;
  saveState();
  nxRenderJourney();
}
function nxGameStepFont(d){
  const g = nxGameState();
  g.fontSize = Math.max(20, Math.min(36, (g.fontSize || 26) + d));
  saveState();
  if(nxJourneyView.mode === 'lesson') nxGameRenderLesson();
}
function nxRenderJourney(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  if(nxJourneyView.mode === 'badges') return nxGameRenderBadges();
  if(nxJourneyView.mode === 'quizday') return nxGameRenderQuizDay();
  if(nxJourneyView.mode === 'stats') return nxGameRenderStats();
  if(nxJourneyView.mode === 'juz') return nxGameRenderJuz(nxJourneyView.juz);
  if(nxJourneyView.mode === 'lesson' && nxGameLesson) return nxGameRenderLesson();
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const g = nxGameState();
  // v99 : première ouverture, badges déjà mérités marqués vus en silence
  // v100 : les badges mérités sont enregistrés débloqués pour toujours
  const badgeStats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  if(nxGameBadgesInitSilent(g, badgeStats) || nxGameBadgesSync(g, badgeStats)) saveState();
  const hero =
    '<div class="nx-game-hero">' + nxGameDesertSvg() +
      '<div class="nx-game-hero-copy">' +
        '<div class="nx-game-hero-title">🏜️ رحلة الأجزاء</div>' +
        '<div class="nx-game-hero-sub">' + (data.current
          ? 'أنت في الجزء ' + n(data.current) + ' — أكمل صفحة اليوم وواصل السفر 🌴'
          : 'ختمة كاملة، ما شاء الله! 🏆') + '</div>' +
      '</div>' + nxGameTravelerSvg('nx-game-traveler is-hero') +
    '</div>' + nxGameHudHtml(data);
  const summary =
    '<div class="nx-journey-summary">' +
      '<div class="nx-journey-stat"><b>' + n(data.doneCount) + '<small>/30</small></b><span>جزءاً محفوظاً</span></div>' +
      '<div class="nx-journey-stat"><b>' + n(data.starsTotal) + '<small>/90</small></b><span>نجمة</span></div>' +
      '<div class="nx-journey-stat"><b>' + n(g.noor) + '</b><span>نقطة نور ✨</span></div>' +
    '</div>' +
    '<div class="nx-journey-badges" aria-label="الأوسمة">' + data.badges.map(b =>
      '<span class="nx-journey-badge' + (b.unlocked ? ' on' : '') + '" aria-label="وسام ' + (b.khatma ? 'الختمة' : 'الجزء ' + n(b.juz)) + (b.unlocked ? ' — مفتوح' : ' — لم يُفتح بعد') + '">' +
      '<span aria-hidden="true">' + (b.khatma ? '🏆' : '🏅') + '</span><small>' + (b.khatma ? 'الختمة' : n(b.juz)) + '</small></span>'
    ).join('') + '</div>';
  const path = '<div class="nx-journey-path nx-game-map">' + data.steps.map((s, i) => {
    const side = i % 2 === 0 ? 'side-a' : 'side-b';
    const statusText = s.done ? 'تم الحفظ ✓' : (s.status === 'current' ? 'أنت هنا — ' + n(s.pct) + '٪' : (s.started ? n(s.pct) + '٪' : 'قادم'));
    const nodeInner = s.done ? '✓' : n(s.juz);
    const ring = s.status === 'current' ? ' style="background:conic-gradient(#D48F2A ' + s.pct + '%, var(--nx-journey-track) 0)"' : '';
    const chestReady = s.done && !g.chests[s.juz];
    return '<div class="nx-game-map-row">' +
      (s.badge ? nxGamePalmHtml(side === 'side-a' ? 'is-end' : 'is-start') : '') +
      '<button type="button" class="nx-journey-step ' + side + ' is-' + s.status + (s.badge ? ' is-badge' : '') + '" style="animation-delay:' + Math.min(i * 35, 700) + 'ms" onclick="nxJourneyOpen(' + s.juz + ')" aria-label="الجزء ' + n(s.juz) + ' ' + s.name + ' — ' + statusText + '، افتح صفحات الجزء">' +
      '<span class="nx-journey-node-wrap">' +
        (s.status === 'current' ? nxGameTravelerSvg('nx-game-traveler is-node') : '') +
        '<span class="nx-journey-node"' + ring + '><span class="nx-journey-node-core">' + nodeInner + '</span></span>' +
        (chestReady ? '<span class="nx-journey-node-badge nx-game-chest-pulse" aria-hidden="true">🎁</span>'
          : (s.badge ? '<span class="nx-journey-node-badge" aria-hidden="true">' + (s.juz === 30 ? '🏆' : '🏅') + '</span>' : '')) +
      '</span>' +
      '<span class="nx-journey-card">' +
        '<span class="nx-journey-card-title">الجزء ' + n(s.juz) + ' <small>' + s.name + '</small></span>' +
        nxJourneyStarsHtml(s.stars) +
        '<span class="nx-journey-card-sub">' + statusText + ' · صفحة ' + n(s.start) + '–' + n(s.end) + (chestReady ? ' · 🎁 صندوق ينتظرك' : '') + '</span>' +
      '</span></button></div>';
  }).join('') + '</div>';
  const dayCards = '<div class="nx-game-day-cards">' + nxGameQuizDayCardHtml() +
    '<button type="button" class="nx-game-day-card" onclick="nxGameOpenStats()" aria-label="افتح إحصائياتي">' +
    '<span class="nx-game-day-icon" aria-hidden="true">📊</span>' +
    '<span class="nx-game-day-copy"><b>إحصائياتي</b><small>نشاطك وحفظك وسلاسلك في لمحة 🌴</small></span>' +
    '<span class="nx-game-day-go" aria-hidden="true">›</span></button></div>';
  box.innerHTML = hero + summary + dayCards + path;
  const cur = box.querySelector('.nx-journey-step.is-current');
  if(cur && typeof cur.scrollIntoView === 'function'){
    setTimeout(() => { try{ cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }catch(e){} }, 350);
  }
}
function nxOpenJourney(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'map', juz: 0, page: 0 };
  showTab('journey');
}
/* Toucher un juz ouvre SES PAGES dans le jeu (jamais le mushaf existant). */
function nxJourneyOpen(juz){
  nxGameStopAudio();
  nxJourneyView = { mode: 'juz', juz: Math.max(1, Math.min(30, parseInt(juz, 10) || 1)), page: 0 };
  nxGameRenderJuz(nxJourneyView.juz);
}
function nxGameBackToMap(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'map', juz: 0, page: 0 };
  nxRenderJourney();
}
/* ---------- v99 : galerie « 🏅 شاراتي » ---------- */
function nxGameOpenBadges(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'badges', juz: 0, page: 0 };
  nxGameRenderBadges();
}
function nxGameNextBadgeHtml(next){
  if(!next) return '<p class="nx-game-next-badge">👑 جمعتَ الشارات كلها، ما شاء الله!</p>';
  return '<p class="nx-game-next-badge">🏅 الشارة التالية: <b>' + next.icon + ' ' + nxEsc(next.name) + '</b>' +
    ' — تبقّى <b>' + n(next.remaining) + '</b> (' + n(next.value) + '/' + n(next.goal) + ')</p>' +
    '<div class="nx-game-progress nx-game-next-progress" role="progressbar" aria-valuenow="' + n(next.pct) +
    '" aria-valuemin="0" aria-valuemax="100" aria-label="التقدم نحو الشارة التالية"><i style="width:' + n(next.pct) + '%"></i></div>';
}
function nxGameRenderBadges(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'badges', juz: 0, page: 0 };
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const g = nxGameState();
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  if(nxGameBadgesInitSilent(g, stats) || nxGameBadgesSync(g, stats)) saveState();
  const list = nxGameBadgesEval(stats, g);
  const got = list.filter(b => b.unlocked).length;
  const next = nxGameNextBadge(list);
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">🏅 شاراتي</div>' +
      '<span class="nx-game-chip is-noor"><b>' + n(got) + '/' + n(list.length) + '</b> شارة</span>' +
    '</div>' +
    '<div class="nx-game-badges-hero">' + nxGameTravelerSvg('nx-game-traveler is-badges') +
      '<p class="nx-game-badges-hero-txt">' + (got
        ? 'جمعتَ <b>' + n(got) + '</b> شارة في رحلتك، واصل يا بطل 🌴'
        : 'أكمل أول صفحة لتربح أول شارة 🌱') + '</p>' +
    '</div>' +
    nxGameNextBadgeHtml(next);
  const grid = '<div class="nx-game-badges-grid">' + list.map((b, i) =>
    '<div class="nx-game-badge-card' + (b.unlocked ? ' is-on' : ' is-locked') + '" style="animation-delay:' + Math.min(i * 45, 800) + 'ms"' +
      ' role="img" aria-label="شارة ' + nxEsc(b.name) + ' — ' + (b.unlocked ? 'مفتوحة' : 'مقفلة') + '، ' + nxEsc(b.desc) + '">' +
      '<span class="nx-game-badge-icon" aria-hidden="true">' + b.icon + (b.unlocked ? '' : '<i class="nx-game-badge-lock">🔒</i>') + '</span>' +
      '<span class="nx-game-badge-name">' + nxEsc(b.name) + '</span>' +
      '<span class="nx-game-badge-desc">' + nxEsc(b.desc) + '</span>' +
      '<span class="nx-game-badge-bar" aria-hidden="true"><i style="width:' + n(b.pct) + '%"></i></span>' +
      '<span class="nx-game-badge-count">' + (b.unlocked ? 'تمت ✓' : n(b.value) + '/' + n(b.goal)) + '</span>' +
    '</div>'
  ).join('') + '</div>';
  box.innerHTML = head + grid;
  const sec = document.getElementById('journey');
  if(sec && typeof sec.scrollIntoView === 'function'){
    try{ sec.scrollIntoView({ block: 'start' }); }catch(e){}
  }
}
function nxGameRenderJuz(juz){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'juz', juz, page: 0 };
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const step = data.steps[juz - 1];
  const g = nxGameState();
  const jp = nxGameJuzPages(getPage, { start: step.start, end: step.end }, g.donePages);
  const chestReady = step.done && !g.chests[juz];
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">الجزء ' + n(juz) + ' <small>' + step.name + '</small></div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b></span>' +
    '</div>' +
    '<div class="nx-game-progress" role="progressbar" aria-valuenow="' + n(jp.cleared) + '" aria-valuemin="0" aria-valuemax="' + n(jp.total) + '" aria-label="صفحات الجزء المنجزة">' +
      '<i style="width:' + Math.round(jp.cleared / jp.total * 100) + '%"></i>' +
    '</div>' +
    '<p class="nx-game-juz-sub">' + n(jp.cleared) + ' من ' + n(jp.total) + ' صفحة · ' +
      (jp.current ? 'صفحتك التالية: ' + n(jp.current) + ' 🏮' : 'الجزء مكتمل، أحسنت! 🌴') + '</p>' +
    (chestReady
      ? '<button type="button" class="nx-game-chest-btn" onclick="nxGameOpenChest(' + juz + ')" aria-label="افتح صندوق الجزء ' + n(juz) + '">🎁 افتح صندوق الجزء <b>+' + n(nxGameChestValue(juz)) + ' نور</b></button>'
      : (step.done ? '<p class="nx-game-chest-done">🎁 صندوق هذا الجزء فُتح — +' + n(nxGameChestValue(juz)) + ' نور</p>' : ''));
  const path = '<div class="nx-journey-path nx-game-pages">' + jp.pages.map((pg, i) => {
    const side = i % 2 === 0 ? 'side-a' : 'side-b';
    const label = pg.status === 'done' ? 'تمت ✓' : (pg.status === 'current' ? 'ابدأ هنا 🏮' : 'قادمة');
    return '<div class="nx-game-map-row">' +
      '<button type="button" class="nx-journey-step nx-game-page-step ' + side + ' is-' + pg.status + '" style="animation-delay:' + Math.min(i * 30, 600) + 'ms" onclick="nxGameOpenPage(' + pg.page + ')" aria-label="صفحة ' + n(pg.page) + ' — ' + label + '، ابدأ الدرس">' +
      '<span class="nx-journey-node-wrap">' +
        (pg.status === 'current' ? nxGameTravelerSvg('nx-game-traveler is-node') : '') +
        '<span class="nx-journey-node"><span class="nx-journey-node-core">' + (pg.status === 'done' ? '✓' : n(pg.page)) + '</span></span>' +
      '</span>' +
      '<span class="nx-journey-card">' +
        '<span class="nx-journey-card-title">صفحة ' + n(pg.page) + '</span>' +
        nxJourneyStarsHtml(pg.stars) +
        '<span class="nx-journey-card-sub">' + label + '</span>' +
      '</span></button></div>';
  }).join('') + '</div>';
  box.innerHTML = head + path;
  const cur = box.querySelector('.nx-game-page-step.is-current');
  if(cur && typeof cur.scrollIntoView === 'function'){
    setTimeout(() => { try{ cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }catch(e){} }, 300);
  }
}
function nxGameOpenChest(juz){
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const step = data.steps[juz - 1];
  const g = nxGameState();
  const gained = nxGameClaimChest(g, juz, !!(step && step.done));
  if(gained > 0){
    saveState();
    nxGameSound('chest');
    nxGameVibrate([40, 60, 40]);
    showToast('🎁 صندوق الجزء ' + n(juz) + ' — +' + n(gained) + ' نقطة نور ✨');
  }
  nxGameRenderJuz(juz);
}
/* ---------- Leçon de page, entièrement dans le jeu ---------- */
function nxGameOpenPage(page){
  const p = Math.max(1, Math.min(604, parseInt(page, 10) || 1));
  nxGameStopAudio();
  nxGameLesson = { page: p, juz: juzForPage(p), step: 'read', ayat: null, challenge: null, tries: 0, firstTry: false, error: false, sel: 0, hide: 'off', revealed: {}, timings: {} };
  nxJourneyView = { mode: 'lesson', juz: nxGameLesson.juz, page: p };
  nxGameRenderLesson();
  nxGameLoadAyat().then(all => {
    if(!nxGameLesson || nxGameLesson.page !== p) return;
    nxGameLesson.ayat = all.filter(v => {
      const parts = String(v.page).split('-').map(x => parseInt(x, 10));
      return p >= parts[0] && p <= (parts[1] || parts[0]);
    });
    nxGameLesson.challenge = nxGameChallenge(nxGameLesson.ayat, p + ':' + todayStr());
    nxGameRenderLesson();
  }).catch(() => {
    if(!nxGameLesson || nxGameLesson.page !== p) return;
    nxGameLesson.error = true;
    nxGameRenderLesson();
  });
}
/* ---------- v98 : écoute du mushaf du jeu — suivi coloré + répétition hifd ----------
   Même read que v97 (premier NX_WARSH_AUDIO_READS, القارئ ياسين id 14) et timing
   RÉEL mp3quran via nxWarshTiming/nxWarshTimingScale/nxWarshTimingAyah.
   Aucun timing deviné : si l'API ne répond pas pour une sourate, on dégrade
   proprement (sélection manuelle au toucher, répétition de la sourate entière). */
function nxGameRead(){
  return (typeof NX_WARSH_AUDIO_READS !== 'undefined' && NX_WARSH_AUDIO_READS[0]) || null;
}
function nxGameStopAudio(){
  if(nxGamePlay && nxGamePlay.timer){ clearTimeout(nxGamePlay.timer); }
  nxGamePlay = null;
  if(nxGameAudio){ try{ nxGameAudio.pause(); }catch(e){} }
  nxGamePaintPlay();
}
function nxGameLoadTiming(sura){
  const L = nxGameLesson;
  const read = nxGameRead();
  if(!L || !read || typeof nxWarshTiming !== 'function') return Promise.resolve([]);
  const key = String(Number(sura));
  if(L.timings[key]) return Promise.resolve(L.timings[key]);
  return nxWarshTiming(read.id, Number(sura)).then(list => {
    const scaled = (typeof nxWarshTimingScale === 'function') ? nxWarshTimingScale(read, list || []) : (list || []);
    if(nxGameLesson === L) L.timings[key] = scaled;
    return scaled;
  }).catch(() => []);
}
function nxGameEnsureAudio(sura){
  const read = nxGameRead();
  if(!read) return null;
  const src = read.server + String(sura).padStart(3, '0') + '.mp3';
  if(!nxGameAudio){
    nxGameAudio = new Audio();
    nxGameAudio.preload = 'auto';
    nxGameAudio.addEventListener('timeupdate', nxGameAudioTick);
    nxGameAudio.addEventListener('ended', nxGameAudioEnded);
    nxGameAudio.addEventListener('error', () => {
      if(nxGamePlay){ nxGameStopAudio(); showToast('تعذّر تشغيل الصوت — تحقق من الاتصال'); }
    });
  }
  if(nxGameAudio.dataset.sura !== String(sura)){
    nxGameAudio.dataset.sura = String(sura);
    nxGameAudio.src = src;
    nxGameAudio.load();
  }
  nxGameAudio.playbackRate = nxGameNormalizeRate(nxGameState().rate);
  return nxGameAudio;
}
function nxGamePlaySeg(){
  const P = nxGamePlay;
  if(!P || !P.segs.length) return;
  const seg = P.segs[P.segIx % P.segs.length];
  const a = nxGameEnsureAudio(seg.sura);
  if(!a){ nxGameStopAudio(); return; }
  const startAt = Math.max(0, Number(seg.start) || 0);
  const go = () => {
    try{ a.currentTime = startAt; }catch(e){}
    a.playbackRate = nxGameNormalizeRate(nxGameState().rate);
    a.play().catch(() => { showToast('تعذّر تشغيل الصوت — تحقق من الاتصال'); nxGameStopAudio(); });
    nxGamePaintPlay();
  };
  if(a.readyState >= 1) go();
  else a.addEventListener('loadedmetadata', go, { once: true });
  nxGamePaintPlay();
}
/* Une lecture du segment (ou de la file de segments) vient de se terminer. */
function nxGameSegDone(){
  const P = nxGamePlay;
  if(!P) return;
  if(P.segIx < P.segs.length - 1){ P.segIx++; nxGamePlaySeg(); return; }
  if(P.mode === 'sura'){ nxGameStopAudio(); return; }
  const step = nxGameRepeatStep(P.left);
  P.left = step.left;
  if(!step.again){
    nxGameStopAudio();
    nxGameSound('win');
    showToast('تم التكرار، أحسنت 🌟');
    return;
  }
  P.segIx = 0;
  nxGamePaintPlay();
  // petite pause entre répétitions, pour répéter à voix haute
  if(nxGameAudio){ try{ nxGameAudio.pause(); }catch(e){} }
  P.timer = setTimeout(() => { if(nxGamePlay === P){ P.timer = null; nxGamePlaySeg(); } }, 700);
}
function nxGameAudioEnded(){
  if(nxGamePlay) nxGameSegDone();
}
function nxGameAudioTick(){
  const P = nxGamePlay, L = nxGameLesson, a = nxGameAudio;
  if(!P || !L || !a || a.paused) return;
  const seg = P.segs[P.segIx % P.segs.length];
  if(seg && seg.end != null && a.currentTime >= seg.end - 0.05){ nxGameSegDone(); return; }
  // suivi coloré : l'āyah en cours selon le timing réel
  const timing = L.timings[String(seg.sura)];
  if(timing && timing.length && typeof nxWarshTimingAyah === 'function'){
    const ayaNo = nxWarshTimingAyah(timing, a.currentTime);
    if(ayaNo){
      const ix = (L.ayat || []).findIndex(v => Number(v.sura_no) === Number(seg.sura) && Number(v.aya_no) === ayaNo);
      if(ix >= 0 && ix !== L.sel){
        L.sel = ix;
        nxGamePaintSel(true);
      }
    }
  }
}
function nxGameStartPlay(mode, segs){
  if(!segs || !segs.length) return;
  nxAudioBusStopAll('game');
  if(nxGamePlay && nxGamePlay.timer) clearTimeout(nxGamePlay.timer);
  const g = nxGameState();
  nxGamePlay = { mode, segs, segIx: 0, left: mode === 'sura' ? 1 : nxGameNormalizeRepeat(g.repeat), timer: null };
  nxGamePlaySeg();
}
function nxGameSelAya(){
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return null;
  return L.ayat[nxGameClampSel(L.sel, L.ayat.length)];
}
/* Écoute de la sourate à partir de l'āyah sélectionnée (suivi coloré ensuite). */
function nxGameListen(){
  if(nxGamePlay){ nxGameStopAudio(); return; }
  const v = nxGameSelAya();
  if(!v) return;
  const sura = Number(v.sura_no);
  nxGameLoadTiming(sura).then(timing => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    const seg = nxGameAyaSegment(timing, v.aya_no);
    nxGameStartPlay('sura', [{ sura, start: seg ? seg.start : 0, end: null }]);
  });
}
/* 🔁 تكرار الآية : boucle le segment de l'āyah sélectionnée (×3/×5/×10/∞). */
function nxGameRepeatAya(){
  if(nxGamePlay && nxGamePlay.mode === 'aya'){ nxGameStopAudio(); return; }
  const v = nxGameSelAya();
  if(!v) return;
  const sura = Number(v.sura_no);
  nxGameLoadTiming(sura).then(timing => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    const seg = nxGameAyaSegment(timing, v.aya_no);
    if(!seg) showToast('توقيت الآيات غير متاح — سيُكرَّر صوت السورة كاملاً');
    nxGameStartPlay('aya', [{ sura, start: seg ? seg.start : 0, end: seg ? seg.end : null }]);
  });
}
/* تكرار الصفحة : boucle de la première à la dernière āyah de la page
   (file de segments si la page couvre deux sourates). */
function nxGameRepeatPage(){
  if(nxGamePlay && nxGamePlay.mode === 'page'){ nxGameStopAudio(); return; }
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return;
  const groups = [];
  for(const v of L.ayat){
    const sura = Number(v.sura_no);
    const last = groups[groups.length - 1];
    if(last && last.sura === sura) last.last = v; else groups.push({ sura, first: v, last: v });
  }
  Promise.all(groups.map(gr => nxGameLoadTiming(gr.sura))).then(timings => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    let degraded = false;
    const segs = groups.map((gr, i) => {
      const a = nxGameAyaSegment(timings[i], gr.first.aya_no);
      const b = nxGameAyaSegment(timings[i], gr.last.aya_no);
      if(!a || !b){ degraded = true; return { sura: gr.sura, start: 0, end: null }; }
      return { sura: gr.sura, start: a.start, end: b.end };
    });
    if(degraded) showToast('توقيت الآيات غير متاح — سيُكرَّر صوت السورة كاملاً');
    nxGameStartPlay('page', segs);
  });
}
function nxGameSetRepeat(v){
  const g = nxGameState();
  g.repeat = nxGameNormalizeRepeat(v);
  saveState();
  if(nxGamePlay && nxGamePlay.mode !== 'sura') nxGamePlay.left = g.repeat;
  nxGamePaintPlay();
}
function nxGameCycleRate(){
  const g = nxGameState();
  g.rate = nxGameRateNext(g.rate);
  saveState();
  if(nxGameAudio) nxGameAudio.playbackRate = g.rate;
  nxGamePaintPlay();
}
/* Sélection colorée d'une āyah (toucher, précédent/suivant, ou suivi audio). */
function nxGameSelectAya(i){
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return;
  L.sel = nxGameClampSel(i, L.ayat.length);
  if(L.hide === 'all') L.revealed[L.sel] = !L.revealed[L.sel];
  nxGamePaintSel(false);
  const v = nxGameSelAya();
  if(!v) return;
  if(nxGamePlay && nxGamePlay.mode === 'aya'){ nxGameStopAudio(); nxGameRepeatAya(); return; }
  if(nxGamePlay && nxGamePlay.mode === 'sura'){
    const sura = Number(v.sura_no);
    nxGameLoadTiming(sura).then(timing => {
      if(!nxGamePlay || nxGamePlay.mode !== 'sura') return;
      const seg = nxGameAyaSegment(timing, v.aya_no);
      nxGameStartPlay('sura', [{ sura, start: seg ? seg.start : 0, end: null }]);
    });
  }
}
function nxGameStepAya(d){
  const L = nxGameLesson;
  if(!L || !L.ayat) return;
  L.sel = nxGameClampSel((L.sel || 0) + d, L.ayat.length);
  nxGamePaintSel(true);
}
function nxGameAyaKey(ev, i){
  if(ev && (ev.key === 'Enter' || ev.key === ' ')){ ev.preventDefault(); nxGameSelectAya(i); }
}
/* إخفاء النص / إخفاء الآية : flou pour tester la mémorisation. */
function nxGameToggleHide(mode){
  const L = nxGameLesson;
  if(!L) return;
  L.hide = L.hide === mode ? 'off' : mode;
  L.revealed = {};
  nxGamePaintSel(false);
  nxGamePaintPlay();
}
function nxGamePaintSel(scroll){
  const L = nxGameLesson;
  if(!L || !L.ayat) return;
  const spans = document.querySelectorAll('.nx-game-aya');
  spans.forEach((el, i) => {
    el.classList.toggle('is-sel', i === L.sel);
    el.classList.toggle('is-masked', L.hide === 'aya' && i === L.sel);
    el.classList.toggle('is-revealed', !!L.revealed[i]);
    el.setAttribute('aria-pressed', i === L.sel ? 'true' : 'false');
  });
  const text = document.getElementById('nxGamePageText');
  if(text) text.classList.toggle('hide-all', L.hide === 'all');
  const v = nxGameSelAya();
  const label = document.getElementById('nxGameSelLabel');
  if(label && v) label.textContent = 'الآية ' + n(v.aya_no) + ' من ' + n(L.ayat.length) + ' في الصفحة';
  if(scroll && spans[L.sel] && spans[L.sel].scrollIntoView){
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{ spans[L.sel].scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); }catch(e){}
  }
}
function nxGamePaintPlay(){
  const L = nxGameLesson;
  const g = nxGameState();
  const P = nxGamePlay;
  const playing = !!(P && nxGameAudio && !nxGameAudio.paused);
  const listenBtn = document.getElementById('nxGameListenBtn');
  if(listenBtn) listenBtn.innerHTML = P && P.mode === 'sura' ? '⏸ إيقاف الصوت' : '🔊 استمع إلى السورة';
  const repAyaBtn = document.getElementById('nxGameRepAyaBtn');
  if(repAyaBtn){
    repAyaBtn.classList.toggle('is-on', !!(P && P.mode === 'aya'));
    repAyaBtn.innerHTML = P && P.mode === 'aya' ? '⏹ إيقاف التكرار' : '🔁 تكرار الآية';
  }
  const repPageBtn = document.getElementById('nxGameRepPageBtn');
  if(repPageBtn){
    repPageBtn.classList.toggle('is-on', !!(P && P.mode === 'page'));
    repPageBtn.innerHTML = P && P.mode === 'page' ? '⏹ إيقاف التكرار' : '🔁 تكرار الصفحة';
  }
  const status = document.getElementById('nxGameRepStatus');
  if(status){
    if(P && P.mode !== 'sura'){
      status.hidden = false;
      status.innerHTML = '🔁 ' + (P.mode === 'aya' ? 'تكرار الآية' : 'تكرار الصفحة') +
        (P.left === 0 ? ' — بلا نهاية ∞' : ' — تبقّى ' + n(P.left)) +
        (playing ? '' : ' …');
    } else status.hidden = true;
  }
  document.querySelectorAll('.nx-game-rep-chip').forEach(chip => {
    const on = Number(chip.dataset.repeat) === nxGameNormalizeRepeat(g.repeat);
    chip.classList.toggle('is-on', on);
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const rateBtn = document.getElementById('nxGameRateBtn');
  if(rateBtn) rateBtn.innerHTML = '⏩ السرعة ' + String(nxGameNormalizeRate(g.rate)).replace('.', '٫') + '×';
  const hideAllBtn = document.getElementById('nxGameHideAllBtn');
  if(hideAllBtn){
    hideAllBtn.classList.toggle('is-on', !!(L && L.hide === 'all'));
    hideAllBtn.innerHTML = L && L.hide === 'all' ? '👁 إظهار النص' : '🙈 إخفاء النص';
  }
  const hideAyaBtn = document.getElementById('nxGameHideAyaBtn');
  if(hideAyaBtn){
    hideAyaBtn.classList.toggle('is-on', !!(L && L.hide === 'aya'));
    hideAyaBtn.innerHTML = L && L.hide === 'aya' ? '👁 إظهار الآية' : '🙈 إخفاء الآية';
  }
}
function nxGameLessonHeadHtml(){
  const L = nxGameLesson;
  const g = nxGameState();
  const steps = ['اقرأ واستمع', 'التحدي', 'أحسنت'];
  const cur = L.step === 'read' ? 0 : (L.step === 'challenge' ? 1 : 2);
  return '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxJourneyOpen(' + L.juz + ')" aria-label="عودة إلى صفحات الجزء">› الجزء ' + n(L.juz) + '</button>' +
      '<div class="nx-game-subtitle">صفحة ' + n(L.page) + '</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b></span>' +
    '</div>' +
    '<div class="nx-game-steps" aria-label="خطوات الدرس">' + steps.map((s, i) =>
      '<span class="nx-game-step-dot' + (i < cur ? ' done' : (i === cur ? ' on' : '')) + '">' + (i < cur ? '✓' : n(i + 1)) + ' ' + s + '</span>'
    ).join('<i class="nx-game-step-line"></i>') + '</div>';
}
function nxGameRenderLesson(){
  const box = document.getElementById('journeyBody');
  const L = nxGameLesson;
  if(!box || !L) return;
  let body = '';
  if(L.step === 'read'){
    if(L.error){
      body = '<div class="nx-game-card"><p class="nx-game-msg">تعذّر تحميل نص الصفحة الآن. تحقق من الاتصال ثم أعد المحاولة.</p>' +
        '<button type="button" class="nx-game-btn" onclick="nxGameOpenPage(' + L.page + ')">إعادة المحاولة</button></div>';
    } else if(!L.ayat){
      body = '<div class="nx-game-card"><p class="nx-game-msg">جارٍ تجهيز الصفحة… 🏮</p></div>';
    } else if(!L.ayat.length){
      body = '<div class="nx-game-card"><p class="nx-game-msg">لا نص متاح لهذه الصفحة في بيانات المصحف.</p></div>';
    } else {
      const suraName = String(L.ayat[0].sura_name_ar || '').trim();
      const gfs = nxGameState().fontSize || 26;
      const g = nxGameState();
      L.sel = nxGameClampSel(L.sel, L.ayat.length);
      const selV = L.ayat[L.sel];
      const repChips = [3, 5, 10, 0].map(v =>
        '<button type="button" class="nx-game-rep-chip' + (nxGameNormalizeRepeat(g.repeat) === v ? ' is-on' : '') + '" data-repeat="' + v + '" onclick="nxGameSetRepeat(' + v + ')" aria-pressed="' + (nxGameNormalizeRepeat(g.repeat) === v) + '" aria-label="عدد مرات التكرار ' + (v === 0 ? 'بلا نهاية' : n(v)) + '">' + (v === 0 ? '∞' : '×' + n(v)) + '</button>'
      ).join('');
      body =
        '<div class="nx-game-card nx-game-mushaf-card">' +
          '<span class="nx-game-sparkle s1" aria-hidden="true">✦</span>' +
          '<span class="nx-game-sparkle s2" aria-hidden="true">✦</span>' +
          '<span class="nx-game-sparkle s3" aria-hidden="true">✦</span>' +
          '<span class="nx-game-lantern-badge" aria-hidden="true">🏮</span>' +
          '<div class="nx-game-mushaf-head">' +
            '<h3 class="nx-game-mushaf-title">سورة ' + nxEsc(suraName) + '</h3>' +
            '<div class="nx-game-mushaf-line" aria-hidden="true"><i></i></div>' +
            '<div class="nx-game-mushaf-meta">' + n(L.ayat.length) + ' آية في الصفحة • صفحة ' + n(L.page) + ' • رواية ورش</div>' +
            '<div class="nx-game-font" role="group" aria-label="حجم خط مصحف اللعبة">' +
              '<button type="button" class="nx-game-font-btn" onclick="nxGameStepFont(-2)" aria-label="تصغير الخط">−</button>' +
              '<span class="nx-game-font-val">' + n(gfs) + '</span>' +
              '<button type="button" class="nx-game-font-btn" onclick="nxGameStepFont(2)" aria-label="تكبير الخط">+</button>' +
            '</div>' +
          '</div>' +
          '<div class="nx-game-page-text' + (L.hide === 'all' ? ' hide-all' : '') + '" id="nxGamePageText" lang="ar" dir="rtl" style="font-size:' + gfs + 'px">' +
            L.ayat.map((v, i) =>
              '<span class="nx-game-aya' + (i === L.sel ? ' is-sel' : '') + (L.hide === 'aya' && i === L.sel ? ' is-masked' : '') + (L.revealed[i] ? ' is-revealed' : '') + '"' +
              ' role="button" tabindex="0" aria-pressed="' + (i === L.sel) + '" aria-label="آية ' + n(v.aya_no) + ' — اخترها للحفظ والتكرار"' +
              ' style="animation-delay:' + Math.min(i * 70, 900) + 'ms"' +
              ' onclick="nxGameSelectAya(' + i + ')" onkeydown="nxGameAyaKey(event,' + i + ')">' + nxEsc(v.aya_text) + '</span>'
            ).join(' ') +
          '</div>' +
          '<div class="nx-game-hifd" aria-label="أدوات الحفظ">' +
            '<div class="nx-game-hifd-row">' +
              '<button type="button" class="nx-game-tool-btn" onclick="nxGameStepAya(1)" aria-label="الآية التالية">الآية التالية ›</button>' +
              '<span class="nx-game-sel-label" id="nxGameSelLabel">الآية ' + n(selV.aya_no) + ' من ' + n(L.ayat.length) + ' في الصفحة</span>' +
              '<button type="button" class="nx-game-tool-btn" onclick="nxGameStepAya(-1)" aria-label="الآية السابقة">‹ الآية السابقة</button>' +
            '</div>' +
            '<div class="nx-game-hifd-row">' +
              '<span class="nx-game-hifd-label">عدد التكرار</span>' + repChips +
              '<button type="button" class="nx-game-tool-btn" id="nxGameRateBtn" onclick="nxGameCycleRate()" aria-label="سرعة الاستماع">⏩ السرعة ' + String(nxGameNormalizeRate(g.rate)).replace('.', '٫') + '×</button>' +
            '</div>' +
            '<div class="nx-game-hifd-grid">' +
              '<button type="button" class="nx-game-tool-btn is-main" id="nxGameRepAyaBtn" onclick="nxGameRepeatAya()" aria-label="تكرار الآية المختارة">🔁 تكرار الآية</button>' +
              '<button type="button" class="nx-game-tool-btn is-main" id="nxGameRepPageBtn" onclick="nxGameRepeatPage()" aria-label="تكرار الصفحة كاملة">🔁 تكرار الصفحة</button>' +
              '<button type="button" class="nx-game-tool-btn' + (L.hide === 'all' ? ' is-on' : '') + '" id="nxGameHideAllBtn" onclick="nxGameToggleHide(\'all\')" aria-label="إخفاء نص الصفحة لاختبار الحفظ">' + (L.hide === 'all' ? '👁 إظهار النص' : '🙈 إخفاء النص') + '</button>' +
              '<button type="button" class="nx-game-tool-btn' + (L.hide === 'aya' ? ' is-on' : '') + '" id="nxGameHideAyaBtn" onclick="nxGameToggleHide(\'aya\')" aria-label="إخفاء الآية المختارة فقط">' + (L.hide === 'aya' ? '👁 إظهار الآية' : '🙈 إخفاء الآية') + '</button>' +
            '</div>' +
            '<p class="nx-game-rep-status" id="nxGameRepStatus" hidden></p>' +
            '<p class="nx-game-hifd-hint">المس آية لاختيارها، وستتلوّن أثناء الاستماع 🌟</p>' +
          '</div>' +
          '<div class="nx-game-actions">' +
            '<button type="button" class="nx-game-btn is-soft" id="nxGameListenBtn" onclick="nxGameListen()" aria-label="استمع إلى سورة ' + nxEsc(suraName) + '">🔊 استمع إلى السورة</button>' +
            '<button type="button" class="nx-game-btn" onclick="nxGameReadDone()">قرأتُ الصفحة ✓ إلى التحدي</button>' +
          '</div>' +
        '</div>';
    }
  } else if(L.step === 'challenge'){
    const c = L.challenge;
    if(!c){
      body = '<div class="nx-game-card"><p class="nx-game-msg">لا تحدي لهذه الصفحة اليوم — أكمل مباشرة 🌴</p>' +
        '<div class="nx-game-actions"><button type="button" class="nx-game-btn" onclick="nxGameFinish(false)">إنهاء الصفحة ✓</button></div></div>';
    } else {
      body =
        '<div class="nx-game-card nx-game-mushaf-card">' +
          '<div class="nx-game-page-head">🧩 أكمل الآية — سورة ' + nxEsc(c.sura_name) + '، آية ' + n(c.aya_no) + '</div>' +
          '<p class="nx-game-challenge-text" lang="ar" dir="rtl">' + nxEsc(c.masked) + '</p>' +
          '<p class="nx-game-msg" id="nxGameFeedback">' + (L.tries ? 'قريب! جرّب مرة أخرى، أنت قادر 💪' : 'ما الكلمة الناقصة؟') + '</p>' +
          '<div class="nx-game-choices">' + c.choices.map((ch, i) =>
            '<button type="button" class="nx-game-choice" onclick="nxGameAnswer(' + i + ')" aria-label="اختيار: ' + nxEsc(ch) + '">' + nxEsc(ch) + '</button>'
          ).join('') + '</div>' +
        '</div>';
    }
  } else if(L.step === 'done'){
    const r = L.result || { gained: 0, first: false, quest: false };
    const next = L.page < 604 ? L.page + 1 : 0;
    const praise = r.praise || { title: '🎉 أحسنت يا بطل!', sub: 'خطوة نور جديدة في رحلتك ✨' };
    const pageStars = Math.max(0, Math.min(3, r.pageStars || 0));
    const rain = Array.from({ length: 18 }, (_, i) => {
      const icons = ['✦', '⭐', '✨', '🏮'];
      return '<span style="inset-inline-start:' + ((i * 53) % 96) + '%;animation-delay:' + (i * 0.14).toFixed(2) +
        's;animation-duration:' + (2.4 + (i % 5) * 0.35).toFixed(2) + 's">' + icons[i % icons.length] + '</span>';
    }).join('');
    const starsHtml = [1, 2, 3].map(i =>
      '<span class="nx-game-page-star' + (i <= pageStars ? ' on' : '') + '" style="animation-delay:' + (0.25 + i * 0.28).toFixed(2) + 's" aria-hidden="true">★</span>'
    ).join('');
    const newBadges = (r.newBadges || []).map(b =>
      '<div class="nx-game-new-badge" role="status">' +
        '<span class="nx-game-new-badge-halo" aria-hidden="true"></span>' +
        '<span class="nx-game-new-badge-icon" aria-hidden="true">' + b.icon + '</span>' +
        '<span class="nx-game-new-badge-txt"><b>🏅 شارة جديدة! ' + nxEsc(b.name) + '</b><small>' + nxEsc(b.desc) + '</small></span>' +
      '</div>'
    ).join('');
    body =
      '<div class="nx-game-card nx-game-celebrate">' +
        '<div class="nx-game-star-rain" aria-hidden="true">' + rain + '</div>' +
        '<div class="nx-game-stars-burst" aria-hidden="true"><span>⭐</span><span>✨</span><span>🏮</span><span>✨</span><span>⭐</span></div>' +
        '<div class="nx-game-celebrate-stage"><span class="nx-game-light-ring" aria-hidden="true"></span>' +
          nxGameTravelerSvg('nx-game-traveler is-celebrate') + '</div>' +
        '<h3 class="nx-game-done-title">' + nxEsc(praise.title) + '</h3>' +
        '<p class="nx-game-praise-sub">' + nxEsc(praise.sub) + '</p>' +
        '<p class="nx-game-done-page">صفحة ' + n(L.page) + ' تمت 🎉</p>' +
        '<div class="nx-game-page-stars" role="img" aria-label="نجوم الصفحة ' + n(pageStars) + ' من ٣">' + starsHtml + '</div>' +
        '<p class="nx-game-msg">' +
          (r.gained > 0
            ? '+' + n(r.gained) + ' نقطة نور ✨ · مجموعك <b class="nx-game-noor-count" id="nxGameNoorCount" data-from="' +
              n(r.noorFrom || 0) + '" data-to="' + n(r.noorTo || 0) + '">' + n(r.noorTo || 0) + '</b> نور'
            : 'صفحة منجزة من قبل — مراجعة موفقة 🌴') +
          (r.quest ? '<br>🎯 مهمة اليوم تمت!' : '') +
          (L.chestHint ? '<br>🎁 أكملتَ الجزء! صندوق ينتظرك في صفحات الجزء' : '') +
        '</p>' +
        newBadges +
        nxGameNextBadgeHtml(r.nextBadge || null) +
        '<div class="nx-game-actions">' +
          (next ? '<button type="button" class="nx-game-btn" onclick="nxGameOpenPage(' + next + ')">الصفحة التالية ' + n(next) + ' ←</button>' : '') +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxJourneyOpen(' + L.juz + ')">صفحات الجزء</button>' +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxGameOpenBadges()">🏅 شاراتي</button>' +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxGameBackToMap()">🗺️ الخريطة</button>' +
        '</div>' +
      '</div>';
  }
  box.innerHTML = nxGameLessonHeadHtml() + body;
  nxGamePaintPlay();
  if(L.step === 'done') nxGameAnimateNoor();
  const sec = document.getElementById('journey');
  if(sec && typeof sec.scrollIntoView === 'function'){
    try{ sec.scrollIntoView({ block: 'start' }); }catch(e){}
  }
}
/* v99 : compteur نور qui défile jusqu'au nouveau total (reduced-motion : direct) */
function nxGameAnimateNoor(){
  const el = document.getElementById('nxGameNoorCount');
  if(!el) return;
  const from = Math.max(0, Math.floor(Number(el.dataset.from) || 0));
  const to = Math.max(0, Math.floor(Number(el.dataset.to) || 0));
  if(from === to || typeof requestAnimationFrame !== 'function' ||
     (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)){
    el.textContent = n(to);
    return;
  }
  const t0 = Date.now(), dur = 950;
  const tick = () => {
    const k = Math.min(1, (Date.now() - t0) / dur);
    const ease = 1 - Math.pow(1 - k, 3);
    el.textContent = n(Math.round(from + (to - from) * ease));
    if(k < 1) requestAnimationFrame(tick);
  };
  el.textContent = n(from);
  requestAnimationFrame(tick);
}
function nxGameReadDone(){
  if(!nxGameLesson) return;
  nxGameStopAudio();
  nxGameLesson.step = 'challenge';
  nxGameRenderLesson();
}
function nxGameAnswer(i){
  const L = nxGameLesson;
  if(!L || !L.challenge) return;
  if(i === L.challenge.correctIndex){
    L.firstTry = L.tries === 0;
    nxGameSound('win');
    nxGameVibrate(30);
    // choix explicite : إنهاء بالتلاوة فقط، أو تأكيد الحفظ aussi
    const box = document.getElementById('journeyBody');
    if(box){
      box.innerHTML = nxGameLessonHeadHtml() +
        '<div class="nx-game-card nx-game-mushaf-card nx-game-celebrate">' +
          '<div class="nx-game-stars-burst" aria-hidden="true"><span>⭐</span><span>✨</span><span>⭐</span></div>' +
          '<h3 class="nx-game-done-title">إجابة صحيحة! 🎉</h3>' +
          '<p class="nx-game-challenge-text" lang="ar" dir="rtl">' + nxEsc(L.challenge.masked.replace('……', L.challenge.answer)) + '</p>' +
          '<p class="nx-game-msg">سورة ' + nxEsc(L.challenge.sura_name) + '، آية ' + n(L.challenge.aya_no) + '</p>' +
          '<div class="nx-game-actions">' +
            '<button type="button" class="nx-game-btn" onclick="nxGameFinish(false)">إنهاء الصفحة ✓</button>' +
            '<button type="button" class="nx-game-btn is-gold" onclick="nxGameFinish(true)">حفظتُها أيضاً 🌟</button>' +
          '</div>' +
        '</div>';
    }
  } else {
    L.tries++;
    nxGameVibrate(15);
    const btns = document.querySelectorAll('.nx-game-choice');
    if(btns[i]){ btns[i].classList.add('is-wrong'); btns[i].disabled = true; }
    const fb = document.getElementById('nxGameFeedback');
    if(fb) fb.textContent = 'قريب! جرّب مرة أخرى، أنت قادر 💪';
  }
}
function nxGameFinish(hifz){
  const L = nxGameLesson;
  if(!L) return;
  nxGameStopAudio();
  const before = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const wasDone = before.steps[L.juz - 1] && before.steps[L.juz - 1].done;
  const g = nxGameState();
  const noorFrom = g.noor;
  // v99 : badges déjà mérités avant cette page = vus en silence, jamais célébrés
  nxGameBadgesInitSilent(g, nxGameBadgeStats(g, getPage, before.doneCount, before.streak));
  // progression réelle : تلاوة toujours, حفظ seulement si confirmé explicitement
  const patch = { t: 1 };
  if(hifz) patch.h = 1;
  setPage(L.page, patch);
  const result = nxGameAward(g, L.page, todayStr(), { firstTry: L.firstTry, hifz: !!hifz });
  const after = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  L.chestHint = !wasDone && after.steps[L.juz - 1] && after.steps[L.juz - 1].done && !g.chests[L.juz];
  const statsAfter = nxGameBadgeStats(g, getPage, after.doneCount, after.streak);
  const newBadges = nxGameBadgesCollect(g, statsAfter);
  const praise = nxGamePraise({
    chestHint: !!L.chestHint,
    firstPage: result.first && statsAfter.pages === 1,
    hifz: !!hifz, firstTry: !!L.firstTry, quest: result.quest,
    review: !result.first,
    seed: L.page + ':' + statsAfter.pages + ':' + g.questCount + ':' + g.firstTryCount
  }, g.lastPraise);
  g.lastPraise = praise.ix;
  L.result = Object.assign({}, result, {
    newBadges,
    nextBadge: nxGameNextBadge(nxGameBadgesEval(statsAfter, g)),
    praise,
    pageStars: nxGamePageStars(getPage(L.page)),
    noorFrom, noorTo: g.noor
  });
  saveState();
  L.step = 'done';
  if(newBadges.length){ nxGameSound('chest'); nxGameVibrate([40, 60, 40, 60, 80]); }
  else if(result.gained > 0){ nxGameSound('win'); nxGameVibrate([30, 50, 30]); }
  nxGameRenderLesson();
  if(typeof nxRenderHomeProgress === 'function') nxRenderHomeProgress();
}

/* ---------- v59 : carte تقدم الحفظ de l'accueil (anneau doré, 4 barres, pastilles du jour) ---------- */
function nxRenderHomeProgress(){
  if(!document.getElementById('homeProgCard')) return;
  let t=0,h=0,near=0,far=0;
  for(let p=1;p<=604;p++){ const s=getPage(p); if(s.t) t++; if(s.h) h++; if(s.n) near++; if(s.f) far++; }
  const pT=percent(t,604), pH=percent(h,604), pN=percent(near,604), pF=percent(far,604);
  const txt=(id,val)=>{ const el=document.getElementById(id); if(el && el.textContent !== val) el.textContent = val; };
  const bar=(id,pct)=>{ const el=document.getElementById(id); if(el) el.style.width = pct + '%'; };
  txt('homeProgRingPct', n(pH)+'%');
  const ring=document.getElementById('homeProgRing');
  if(ring){ const circ=2*Math.PI*50; ring.style.strokeDasharray=String(circ); ring.style.strokeDashoffset=String(circ*(1-pH/100)); }
  txt('homeProgTilawaPct', n(pT)+'%'); bar('homeProgTilawaBar', pT);
  txt('homeProgHifdhPct', n(pH)+'%'); bar('homeProgHifdhBar', pH);
  txt('homeProgNearPct', n(pN)+'%'); bar('homeProgNearBar', pN);
  txt('homeProgFarPct', n(pF)+'%'); bar('homeProgFarBar', pF);
  const today=getTodayPlan().filter(item=>!item.skipped);
  const count=type=>today.filter(item=>item.type===type).length;
  txt('homeProgTodayH', n(count('h')));
  txt('homeProgTodayN', n(count('n')));
  txt('homeProgTodayF', n(count('f')));
  txt('homeProgStreak', n(calcStreak())+' يوم مواظبة');
  if(document.getElementById('homeJourneySub')){
    const jd = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
    const gm = nxGameState();
    txt('homeJourneySub', '🏜️ ' + n(jd.doneCount) + '/30 جزءاً محفوظاً · ' + n(jd.starsTotal) + ' نجمة' + (jd.current ? ' · أنت في الجزء ' + n(jd.current) : ' · ختمة كاملة 🏆'));
    txt('homeJourneyNoor', '✨ ' + n(gm.noor) + ' نور');
    txt('homeJourneyStreak', '🔥 ' + n(jd.streak) + ' يوم');
    txt('homeJourneyQuest', nxGameQuestDone(gm, todayStr()) ? '✅ مهمة اليوم تمت' : '🎯 أكمل صفحة اليوم +15');
  }
}
function nxInit(){
  nxNormalizeState(state);
  nxRenderAvatar();
  nxMenuFilter(state.nx.menuFilter);
  nxBuildCompassRose();
  nxSyncHeaderSpacer();
  nxHeaderScrollNow();
  nxHeaderRouteBind();
  nxRefresh();
  nxCheckPrayerAlerts();
  nxMaybeStartLocationWatch();
  nxHeroAutoQibla();
  nxSyncNativeSchedule(true);
  nxRecitersRender();
  nxHafsRecitersRender();
  nxMushafRecitersRender();
  // Déverrouillage audio au premier geste (politique d'autoplay des navigateurs)
  ['pointerdown','touchstart','keydown'].forEach(ev=>window.addEventListener(ev, nxUnlockAudio, { once:true, passive:true }));
  // Préchargement hors ligne des adhans utilisés
  try{
    const tracks = new Set();
    NX_PRAYERS.forEach(p=>{ if(state.nx.alerts[p.key] && (state.nx.modes[p.key] || 'silent') === 'audio') tracks.add(nxPrayerAdhan(p.key)); });
    if(state.nx.adhan > 0) tracks.add(state.nx.adhan);
    tracks.forEach(i=>nxWarmAdhan(i));
  }catch(e){}
  setInterval(nxRefresh, 30000);
  setInterval(nxHeroTick, 1000);
  setInterval(nxCheckPrayerAlerts, 15000);
  requestAnimationFrame(()=>{ const dot = document.getElementById('nxHeroDot'); if(dot) dot.classList.add('live'); });
  window.addEventListener('scroll', nxHeaderScroll, {passive:true});
  window.addEventListener('resize', ()=>{ nxSyncHeaderSpacer(); nxHeaderScrollNow(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ nxSyncHeaderSpacer(); nxHeaderScrollNow(); });
  document.addEventListener('visibilitychange', ()=>{
    if(!document.hidden){ nxRefresh(); nxCheckPrayerAlerts(); nxMaybeStartLocationWatch(); nxHeroAutoQibla(); }
  });
  window.addEventListener('online', ()=>{ nxRefresh(); nxRenderLiveStatus(); nxMaybeStartLocationWatch(); });
  window.addEventListener('offline', nxRenderLiveStatus);
}


/* ---------- v68 : تلاوات الشيوخ — récitateurs Warsh (mp3quran.net) + lecteur intégré ---------- */
const NX_QURAN_RECITERS = [
  {id:118,name:'محمود خليل الحصري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/'},
  {id:51,name:'عبدالباسط عبدالصمد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/'},
  {id:80,name:'عمر القزابري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/omar-kazabri/r1/'},
  {id:14,name:'القارئ ياسين',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/'},
  {id:16,name:'العيون الكوشي',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/'},
  {id:21199,name:'عبد المجيب بنكيران',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1/'},
  {id:305,name:'هشام الهراز',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/hicham-lharraz/r1/',surahs:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114]},
  {id:27,name:'رشيد بلعالية',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/rachid-belalia/r1/'},
  {id:115,name:'محمد عبدالكريم',riwaya:'ورش عن نافع من طريق أبي بكر الأصبهاني',server:'https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r2/'},
  {id:265,name:'أحمد ديبان',riwaya:'ورش عن نافع من طريق الأزرق',server:'https://cdn.mp3quran.net/audio/ahmad-deeban/r7/'},
  {id:134,name:'محمد سايد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/'},
  {id:178,name:'إبراهيم الدوسري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/'},
  {id:21204,name:'مصطفى غربي',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/mustapha-gharbi/r1/'},
  {id:104,name:'محمد الأيراوي',riwaya:'ورش عن نافع من طريق الأزرق',server:'https://cdn.mp3quran.net/audio/muhammad-iraoui/r1/',surahs:[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114]},
  {id:264,name:'يونس اسويلص',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/younes-souilass/r1/',surahs:[1,2,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,45,46,47,48,50,51,52,53,54,56,57,67,71,73,76,77,78,79,80,81,82,86,89,90,91,93,95,97,112]},
  {id:26,name:'رشيد إفراد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/rachid-ifrad/r1/',surahs:[1,12,13,14,18,20,22,23,25,26,27,28,29,30,31,33,35,36,37,38,39,40,41,42,43,46,47,48,49,67,68,69,70,71,74,75,79,82,86,87,88,89,93,94,104,109,112]},
  {id:307,name:'عبدالعزيز سحيم',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/',surahs:[1,18,19,31,49,50,51,55,56,66,67,72,75,87,89,112]}
];
const nxReciterBySlug = s => NX_QURAN_RECITERS.find(r => nxReciterSlug(r) === s);
const nxAzRec = (slug, az) => Object.assign({}, nxReciterBySlug(slug), {riwaya: 'ورش عن نافع من طريق الأزرق', az: az, sub: 'طريق الأزرق • توقيت الآيات'});
const NX_MUSHAF_RECITERS = {
  asbahani: [
    {name:'توفيق الخزاعي',riwaya:'ورش عن نافع من طريق الأصبهاني',slug:'toufik-khouzai',rid:-101,asb:'khouzai',sub:'المصحف المرتل • توقيت الآيات'},
    {name:'أحمد الحداد',riwaya:'ورش عن نافع من طريق الأصبهاني',slug:'ahmed-al-haddad',asb:'haddad',sub:'آية بآية • 64kbps'},
    nxReciterBySlug('muhammad-abdulkareem'),
    {name:'أحمد عيسى المعصراوي',riwaya:'ورش عن نافع من طريق الأصبهاني',slug:'ahmed-al-maasrawi',rid:-2,server:'https://media.way2quran.com/ahmed-al-maasrawi/warsh-an-nafi-min-tariq-al-asbahani/'},
    {name:'محمد كريم سعيد راجح',riwaya:'ورش عن نافع من طريق الأصبهاني',slug:'muhammad-karim-saeed-rajeh',rid:-3,server:'https://media.way2quran.com/muhammad-karim-saeed-rajeh/warsh-an-nafi-min-tariq-al-asbahani/'},
    {name:'منصور بلحاج',riwaya:'ورش عن نافع من طريق الأصبهاني',slug:'mnswr-blhaj',rid:-5,server:'https://media.way2quran.com/mnswr-blhaj/warsh-an-nafi-min-tariq-al-asbahani/'}
  ],
  tajwid: [],
  /* ---------- v82 : الشاطبية (tariq azraq) — 9 récitateurs de az_quran.db fusionnés avec محمد الأيراوي (sans doublons) ---------- */
  shatibiyya: [
    nxAzRec('yassen-jazairi', 'yacine'),
    nxAzRec('mahmoud-husary', '7osari_warch'),
    nxAzRec('abdulbasit-abdulsamad', 'abd_lbaset_warch'),
    nxAzRec('ibrahim-dosari', 'ibrahim_dosary'),
    nxAzRec('ahmad-deeban', 'ahmed_deban'),
    nxAzRec('laayoun-kouchi', 'laayoun_lkouchi'),
    nxAzRec('mustapha-gharbi', 'mustapha_gharbi'),
    nxAzRec('omar-kazabri', 'omar_l9azabiri'),
    nxAzRec('muhammad-saayed', 'Mohamed_Sayed'),
    nxReciterBySlug('muhammad-iraoui')
  ]
};
/* ---------- v83 : التجويد الملون (mushaf-warsh-webp) — mêmes شيوخ tariq azraq que الشاطبية ---------- */
NX_MUSHAF_RECITERS.tajwid = NX_MUSHAF_RECITERS.shatibiyya;
const NX_QURAN_ALL_SURAHS = Array.from({length:114}, (_, i)=> i + 1);
const NX_Q_SVG_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
const NX_Q_SVG_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/></svg>';
let nxQAudio = null;
let nxQCur = null;

function nxReciterSurahs(r){ return (r && r.surahs) ? r.surahs : NX_QURAN_ALL_SURAHS; }
function nxReciterShort(r, compact){
  const t = (r && r.riwaya) || '';
  const az = t.indexOf('الأزرق') >= 0, as = t.indexOf('الأصبهاني') >= 0;
  if(compact){
    if(az) return 'أزرق';
    if(as) return 'أصبهاني';
    return '';
  }
  if(az) return 'طريق الأزرق';
  if(as) return 'طريق الأصبهاني';
  return 'ورش عن نافع';
}
function nxReciterSub(r){
  if(r && r.sub) return r.sub;
  const short = nxReciterShort(r, true);
  if(r && r.surahs) return (short || 'ورش') + ' • ' + r.surahs.length + ' سورة';
  return nxReciterShort(r);
}
function nxSurahName(n){
  try{ return (SURAHS[n - 1] && SURAHS[n - 1][1]) || ('سورة ' + n); }catch(e){ return 'سورة ' + n; }
}
function nxReciterUrl(r, surah){ return r.server + String(surah).padStart(3, '0') + '.mp3'; }
function nxFmtTime(sec){
  if(!isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60), m = Math.floor(sec / 60) % 60, h = Math.floor(sec / 3600);
  const mm = h ? (m < 10 ? '0' : '') + m : String(m);
  return (h ? h + ':' : '') + mm + ':' + (s < 10 ? '0' : '') + s;
}
function nxReciterSlug(r){
  if(r && r.slug) return r.slug;
  const m = r && typeof r.server === 'string' ? /\/audio\/([a-z0-9-]+)\//.exec(r.server) : null;
  return m ? m[1] : '';
}
function nxReciterIcon(r){
  const slug = nxReciterSlug(r);
  const photo = slug ? '<img class="nx-rec-photo" src="reciters/' + slug + '.jpg" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove(\'has-photo\');this.remove()">' : '';
  return '<span class="nx-rec-ic' + (slug ? ' has-photo' : '') + '" aria-hidden="true">' + photo + '<span class="ic ic-qari"></span></span>';
}
function nxRecitersRender(){
  const box = document.getElementById('nxReciters');
  if(!box) return;
  box.innerHTML = NX_QURAN_RECITERS.map((r, i)=>{
    const active = nxQCur && !nxQCur.listKey && nxQCur.idx === i ? ' active' : '';
    const sub = nxReciterSub(r);
    return '<button type="button" class="nx-rec' + active + '" data-rec="' + i + '" onclick="nxOpenReciter(' + i + ')" aria-label="تلاوات ' + r.name + '">' +
      nxReciterIcon(r) +
      '<span class="nx-rec-copy"><span class="nx-rec-name">' + r.name + '</span><span class="nx-rec-sub">' + sub + '</span></span>' +
    '</button>';
  }).join('');
  const c = document.getElementById('nxRecCount');
  if(c) c.textContent = NX_QURAN_RECITERS.length + ' قارئاً';
}
function nxOpenRecitersSheet(){
  const html = '<div class="nx-su-list">' + NX_QURAN_RECITERS.map((r, i)=>{
    const active = nxQCur && !nxQCur.listKey && nxQCur.idx === i ? ' active' : '';
    const sub = nxReciterSub(r);
    return '<button type="button" class="nx-su-item' + active + '" onclick="nxOpenReciter(' + i + ')">' +
      '<span class="nx-su-num">' + (i + 1) + '</span>' +
      '<span class="nx-su-copy"><span class="nx-su-name">' + r.name + '</span><span class="nx-su-sub">' + sub + '</span></span>' +
      '<span class="nx-su-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></span>' +
    '</button>';
  }).join('') + '</div>';
  nxShowSheet('تلاوات الشيوخ', html);
}
function nxOpenReciter(idx){ nxOpenReciterIn(NX_QURAN_RECITERS, idx, ''); }
function nxOpenReciterIn(list, idx, listKey){
  const r = list[idx];
  if(!r) return;
  const cur = nxQCur && nxQCur.list === list && nxQCur.idx === idx;
  const surahs = nxReciterSurahs(r);
  const arg = listKey ? ",'" + listKey + "'" : '';
  const html = '<div class="nx-su-list">' + surahs.map(s=>{
    const on = cur && nxQCur.surah === s;
    const playing = on && nxQAudio && !nxQAudio.paused;
    return '<button type="button" class="nx-su-item' + (on ? ' active' : '') + '" data-su="' + s + '" onclick="nxPlaySurah(' + idx + ',' + s + arg + ')">' +
      '<span class="nx-su-num">' + s + '</span>' +
      '<span class="nx-su-title">سورة ' + nxSurahName(s) + '</span>' +
      '<span class="nx-su-go nx-su-play' + (on ? ' is-on' : '') + '" aria-hidden="true">' + (playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY) + '</span>' +
    '</button>';
  }).join('') + '</div>';
  nxShowSheet(r.name, html, listKey ? function(){ nxOpenMushafRecitersSheet(listKey); } : nxOpenRecitersSheet);
}
function nxMushafRecitersHTML(kind){
  const list = NX_MUSHAF_RECITERS[kind] || [];
  return list.map((r, i)=>{
    const active = (nxQCur && nxQCur.listKey === kind && nxQCur.idx === i) || (r && typeof nxAsbRecActive === 'function' && nxAsbRecActive(kind, r)) ? ' active' : '';
    return '<button type="button" class="nx-rec' + active + '" data-mushaf-rec="' + i + '" onclick="nxOpenMushafReciter(\'' + kind + '\',' + i + ')" aria-label="تلاوات ' + r.name + '">' +
      nxReciterIcon(r) +
      '<span class="nx-rec-copy"><span class="nx-rec-name">' + r.name + '</span><span class="nx-rec-sub">' + nxReciterSub(r) + '</span></span>' +
    '</button>';
  }).join('');
}
function nxOpenMushafReciter(kind, idx){
  const list = NX_MUSHAF_RECITERS[kind];
  if(!list || !list[idx]) return;
  if(list[idx].asb && typeof nxAsbChoose === 'function'){ nxAsbChoose(list[idx].asb); return; }
  if(list[idx].az && typeof nxAsbChoose === 'function'){ nxAsbChoose(list[idx].az); return; }
  nxOpenReciterIn(list, idx, kind);
}
function nxMushafRecitersRender(){
  const kind = (typeof currentMushafKey === 'function') ? currentMushafKey() : 'asbahani';
  const box = document.getElementById('mushafReciters');
  if(box) box.innerHTML = nxMushafRecitersHTML(kind);
  const sub = document.getElementById('mushafRecitersSub');
  if(sub) sub.textContent = (typeof MUSHAFS !== 'undefined' && MUSHAFS[kind] && MUSHAFS[kind].name) || '';
  const cnt = document.getElementById('mushafRecitersCount');
  if(cnt) cnt.textContent = (NX_MUSHAF_RECITERS[kind] || []).length + ' قرّاء';
}
function nxOpenMushafRecitersSheet(kind){
  const k = (kind && NX_MUSHAF_RECITERS[kind]) ? kind : ((typeof currentMushafKey === 'function') ? currentMushafKey() : 'asbahani');
  if(!NX_MUSHAF_RECITERS[k]) return;
  const name = (typeof MUSHAFS !== 'undefined' && MUSHAFS[k] && MUSHAFS[k].name) || '';
  const html = '<p class="muted" style="margin:0 0 12px;font-size:13px">' + name + '</p><div class="nx-rec-grid">' + nxMushafRecitersHTML(k) + '</div>';
  nxShowSheet('شيوخ هذا المصحف', html);
}
function nxQList(){ return (nxQCur && nxQCur.list) || NX_QURAN_RECITERS; }
function nxQNeighbors(){
  if(!nxQCur) return {prev: null, next: null};
  const list = nxReciterSurahs(nxQList()[nxQCur.idx]);
  const i = list.indexOf(nxQCur.surah);
  return {prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null};
}
function nxQEnsureAudio(){
  if(nxQAudio) return nxQAudio;
  const a = new Audio();
  a.preload = 'auto';
  a.addEventListener('timeupdate', nxQPaintProgress);
  a.addEventListener('durationchange', nxQPaintProgress);
  a.addEventListener('loadedmetadata', nxQPaintProgress);
  a.addEventListener('play', nxQPaintState);
  a.addEventListener('pause', nxQPaintState);
  a.addEventListener('playing', ()=>{ nxQSetLoading(false); nxQPaintState(); });
  a.addEventListener('waiting', ()=>{ nxQSetLoading(true); });
  a.addEventListener('canplay', ()=>{ nxQSetLoading(false); });
  a.addEventListener('ended', nxQOnEnded);
  a.addEventListener('loadedmetadata', ()=>nxAudioApplyRate(a));
  a.addEventListener('play', ()=>nxAudioApplyRate(a));
  a.addEventListener('error', ()=>{
    nxQSetLoading(false);
    nxQPaintState();
    if(nxQCur) showToast('تعذر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
  nxQAudio = a;
  return a;
}
function nxQSetLoading(on){
  const box = document.getElementById('nxQuranPlayer');
  if(box) box.classList.toggle('loading', !!on);
}
function nxQPaintProgress(){
  const a = nxQAudio;
  const t = a ? a.currentTime : 0;
  const d = a && isFinite(a.duration) ? a.duration : 0;
  const cur = document.getElementById('nxQpCur'), dur = document.getElementById('nxQpDur'), seek = document.getElementById('nxQpSeek');
  if(cur) cur.textContent = nxFmtTime(t);
  if(dur) dur.textContent = d ? nxFmtTime(d) : '0:00';
  if(seek) seek.value = d ? Math.round(t / d * 1000) : 0;
}
function nxQPaintState(){
  nxAudioPaintRates();
  const playing = !!(nxQAudio && nxQAudio.src && !nxQAudio.paused);
  const play = document.getElementById('nxQpPlay');
  if(play){
    play.innerHTML = playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY;
    play.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل');
  }
  const nb = nxQNeighbors();
  const prev = document.getElementById('nxQpPrev'), next = document.getElementById('nxQpNext');
  if(prev) prev.disabled = !nb.prev;
  if(next) next.disabled = !nb.next;
  if(nxQCur && ('mediaSession' in navigator)){
    try{ navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }catch(e){}
  }
}
function nxQPut(){
  const r = nxQList()[nxQCur.idx];
  const box = document.getElementById('nxQuranPlayer');
  if(box) box.classList.remove('hidden');
  const t = document.getElementById('nxQpTitle'); if(t) t.textContent = 'سورة ' + nxSurahName(nxQCur.surah);
  const s = document.getElementById('nxQpSub'); if(s) s.textContent = r.name + ' • ' + nxReciterShort(r);
  document.body.classList.add('nx-qp-on');
  nxQPaintProgress();
  nxQPaintState();
  nxRecitersRender();
  nxMushafRecitersRender();
}
function nxPlaySurah(idx, surah, listKey){
  const list = (listKey && NX_MUSHAF_RECITERS[listKey]) ? NX_MUSHAF_RECITERS[listKey] : NX_QURAN_RECITERS;
  const r = list[idx];
  if(!r) return;
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  const a = nxQEnsureAudio();
  nxAudioBusStopAll('quran');
  nxQCur = {idx: idx, surah: surah, list: list, listKey: listKey || ''};
  nxQSetLoading(true);
  try{ a.pause(); }catch(e){}
  a.src = nxReciterUrl(r, surah);
  nxAudioApplyRate(a);
  nxQPut();
  nxMediaSession();
  const p = a.play();
  if(p && typeof p.catch === 'function') p.catch(err=>{
    if(err && err.name === 'AbortError') return;
    nxQSetLoading(false);
    nxQPaintState();
    if(nxQCur && nxQCur.idx === idx && nxQCur.surah === surah) showToast('تعذر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
  nxCloseSheet();
}
function nxQuranPlayPause(force){
  if(!nxQCur || !nxQAudio) return;
  const want = typeof force === 'boolean' ? force : nxQAudio.paused;
  if(want){
    nxAudioBusStopAll('quran');
    const p = nxQAudio.play();
    if(p && typeof p.catch === 'function') p.catch(()=>{ nxQPaintState(); showToast('تعذر تشغيل التلاوة — تحقق من اتصالك بالإنترنت'); });
  } else {
    nxQAudio.pause();
  }
}
function nxQuranStop(){
  nxQCur = null;
  if(nxQAudio){ try{ nxQAudio.pause(); nxQAudio.removeAttribute('src'); nxQAudio.load(); }catch(e){} }
  const box = document.getElementById('nxQuranPlayer');
  if(box){ box.classList.add('hidden'); box.classList.remove('loading'); }
  document.body.classList.remove('nx-qp-on');
  nxRecitersRender();
  nxMushafRecitersRender();
  if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){} }
}
function nxQuranStep(dir){
  if(!nxQCur) return;
  const nb = nxQNeighbors();
  const s = dir < 0 ? nb.prev : nb.next;
  if(s) nxPlaySurah(nxQCur.idx, s, nxQCur.listKey);
}
function nxQuranPrev(){ nxQuranStep(-1); }
function nxQuranNext(){ nxQuranStep(1); }
function nxQOnEnded(){
  if(!nxQCur) return;
  const nb = nxQNeighbors();
  if(nb.next) nxPlaySurah(nxQCur.idx, nb.next);
  else nxQPaintState();
}
function nxQuranSeek(value){
  if(!nxQAudio || !nxQCur) return;
  const d = nxQAudio.duration;
  if(!isFinite(d) || d <= 0) return;
  const v = Number(value);
  if(!isFinite(v)) return;
  nxQAudio.currentTime = Math.max(0, Math.min(d, (v / 1000) * d));
  nxQPaintProgress();
}
function nxQuranOpenPicker(){
  if(!nxQCur){ nxOpenRecitersSheet(); return; }
  if(nxQCur.listKey) nxOpenMushafReciter(nxQCur.listKey, nxQCur.idx);
  else nxOpenReciter(nxQCur.idx);
}
function nxMediaSession(){
  if(!('mediaSession' in navigator) || !nxQCur) return;
  const r = nxQList()[nxQCur.idx];
  const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn); }catch(e){} };
  try{
    if(typeof MediaMetadata === 'function'){
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'سورة ' + nxSurahName(nxQCur.surah),
        artist: r.name,
        album: 'القرآن الكريم — رواية ورش عن نافع'
      });
    }
    set('play', ()=>nxQuranPlayPause(true));
    set('pause', ()=>nxQuranPlayPause(false));
    set('stop', ()=>nxQuranStop());
    set('previoustrack', ()=>nxQuranPrev());
    set('nexttrack', ()=>nxQuranNext());
    set('seekto', ev=>{
      if(nxQAudio && ev && ev.seekTime != null && isFinite(nxQAudio.duration)) nxQAudio.currentTime = ev.seekTime;
    });
  }catch(e){}
}

const NX_WARSH_DATA_URL = 'warsh/data/warshData_v10.json';
const NX_WARSH_HIZB = [[1,1],[2,13],[2,141],[2,201],[2,251],[3,15],[3,91],[3,171],[4,24],[4,86],[4,147],[5,25],[5,84],[6,37],[6,112],[7,4],[7,59],[7,171],[8,41],[9,34],[9,94],[10,26],[11,6],[11,83],[12,53],[13,21],[15,1],[16,51],[17,1],[17,99],[18,74],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,58],[28,51],[29,46],[31,21],[33,31],[34,24],[36,27],[37,145],[39,31],[40,41],[41,46],[43,23],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
let nxWarshAyat = null;
let nxWarshList = null;
let nxWarshCur = 0;
let nxWarshSel = 0;
let nxWarshLoadP = null;
let nxWarshKeyBound = false;
let nxWarshIx = 'sura';
let nxWarshIxData = null;

function nxWarshFontSize(){
  const f = Number(state.nx.warshFont);
  return (isFinite(f) && f >= 20 && f <= 44) ? f : 28;
}
function nxWarshApplyFont(){
  const art = document.getElementById('nxWarshSura');
  if(art) art.style.setProperty('--nx-warsh-fs', nxWarshFontSize() + 'px');
  const lbl = document.getElementById('nxWarshFontVal');
  if(lbl) lbl.textContent = String(nxWarshFontSize());
}
function nxWarshStepFont(d){
  state.nx.warshFont = Math.max(20, Math.min(44, nxWarshFontSize() + d));
  saveState();
  nxWarshApplyFont();
}
function nxWarshLoad(){
  if(nxWarshList) return Promise.resolve(nxWarshList);
  if(nxWarshLoadP) return nxWarshLoadP;
  const dataUrl = nxWarshProf().data;
  nxWarshLoadP = fetch(dataUrl)
    .then(res=>{ if(!res.ok) throw new Error('warsh ' + res.status); return res.json(); })
    .then(data=>{
      if(!Array.isArray(data)) throw new Error('warsh data');
      if(nxWarshProf().data !== dataUrl){ nxWarshLoadP = null; return nxWarshLoad(); }
      nxWarshDataUrl = dataUrl;
      nxWarshAyat = data.slice();
      const map = new Map();
      for(const v of nxWarshAyat){
        const no = Number(v.sura_no);
        let s = map.get(no);
        if(!s){ s = {no, name: String(v.sura_name_ar || '').trim(), ayat: []}; map.set(no, s); }
        s.ayat.push(v);
      }
      nxWarshList = Array.from(map.values()).sort((a, b)=>a.no - b.no);
      for(const s of nxWarshList){
        s.ayat.sort((a, b)=>Number(a.aya_no) - Number(b.aya_no));
        s.count = s.ayat.length;
        s.firstPage = String(s.ayat[0].page);
        s.lastPage = String(s.ayat[s.ayat.length - 1].page);
      }
      nxWarshRenderIndex();
      return nxWarshList;
    })
    .catch(err=>{ nxWarshLoadP = null; throw err; });
  return nxWarshLoadP;
}
function nxWarshSuraByNo(no){ return nxWarshList ? (nxWarshList.find(s=>s.no === Number(no)) || null) : null; }
function nxWarshMeta(s){
  const pages = s.firstPage === s.lastPage ? 'صفحة ' + s.firstPage : 'صفحات ' + s.firstPage + '–' + s.lastPage;
  return s.count + ' آية • ' + pages;
}
function nxWarshSetState(loading, msg){
  const box = document.getElementById('nxWarshState');
  if(!box) return;
  box.classList.remove('hidden');
  box.classList.toggle('is-loading', !!loading);
  const txt = document.getElementById('nxWarshStateTxt');
  if(txt) txt.textContent = msg || '';
  const retry = document.getElementById('nxWarshRetry');
  if(retry) retry.classList.toggle('hidden', !!loading);
  if(loading){
    const art = document.getElementById('nxWarshSura');
    if(art) art.classList.add('hidden');
    const pn = document.getElementById('nxWarshPn');
    if(pn) pn.classList.add('hidden');
    nxWarshBar(false);
  }
}
function nxWarshKey(e){
  if(e.key !== 'Escape') return;
  const ov = document.getElementById('nxWarsh');
  if(!ov || ov.classList.contains('hidden')) return;
  const rd = document.getElementById('nxWarshReads');
  if(rd && !rd.classList.contains('hidden')){ nxWarshReadsClose(); return; }
  const rp = document.getElementById('nxWarshRep');
  if(rp && !rp.classList.contains('hidden')){ nxWarshRepClose(); return; }
  const hz = document.getElementById('nxWarshHifz');
  if(hz && !hz.classList.contains('hidden')){ nxWarshHifzClose(); return; }
  const idx = document.getElementById('nxWarshIndex');
  if(idx && !idx.classList.contains('hidden')) nxWarshIndexClose();
  else nxWarshClose();
}
async function nxWarshOpen(sura, opts){
  const ov = document.getElementById('nxWarsh');
  if(!ov) return;
  const wasOpen = !ov.classList.contains('hidden');
  nxWarshSetProfile((opts && opts.profile) || (wasOpen ? nxWarshProfile : 'warsh'));
  if(nxQCur && nxQAudio && !nxQAudio.paused) nxQuranStop();
  if(nxHA.loaded) nxHafsAudioStop();
  if(!nxWarshKeyBound){ document.addEventListener('keydown', nxWarshKey); nxWarshKeyBound = true; }
  ov.classList.remove('hidden');
  document.body.classList.add('nx-warsh-open');
  nxWarshIndexClose();
  nxWarshReadsClose();
  if(!nxWarshList){
    const tt = document.getElementById('nxWarshTitle');
    if(tt) tt.textContent = 'المصحف — ' + nxWarshProf().name;
    nxWarshSetState(true, 'جارٍ تحميل نص المصحف…');
  }
  try{
    await nxWarshLoad();
  }catch(err){
    nxWarshSetState(false, 'تعذّر تحميل نص المصحف. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.');
    return;
  }
  const wanted = Number(sura) || Number(state.nx.warshSura) || 1;
  nxWarshShow(nxWarshSuraByNo(wanted) ? wanted : 1);
}
function nxWarshShow(no, opts){
  const s = nxWarshSuraByNo(no);
  if(!s) return;
  nxWarshCur = s.no;
  nxWarshSel = 0;
  state.nx.warshSura = s.no;
  saveState();
  document.getElementById('nxWarshTitle').textContent = 'سورة ' + s.name;
  document.getElementById('nxWarshSub').textContent = nxWarshMeta(s) + ' — ' + nxWarshProf().riwaya;
  const art = document.getElementById('nxWarshSura');
  art.innerHTML =
    '<div class="nx-warsh-sura-head">' +
      '<span class="nx-warsh-sura-line" aria-hidden="true"></span>' +
      '<div class="nx-warsh-sura-mid">' +
        '<h3 class="nx-warsh-sura-name">سورة ' + nxEsc(s.name) + '</h3>' +
        '<p class="nx-warsh-sura-meta">' + nxEsc(nxWarshMeta(s)) + '</p>' +
        '<div class="nx-warsh-font" role="group" aria-label="حجم خط المصحف">' +
          '<button type="button" class="nx-warsh-font-btn" onclick="nxWarshStepFont(2)" aria-label="تكبير الخط">+</button>' +
          '<span class="nx-warsh-font-val" id="nxWarshFontVal">' + nxWarshFontSize() + '</span>' +
          '<button type="button" class="nx-warsh-font-btn" onclick="nxWarshStepFont(-2)" aria-label="تصغير الخط">−</button>' +
        '</div>' +
      '</div>' +
      '<span class="nx-warsh-sura-line" aria-hidden="true"></span>' +
    '</div>' +
    '<div class="nx-warsh-text" id="nxWarshText" lang="ar" dir="rtl">' +
      s.ayat.map(v=>'<span role="button" tabindex="0" class="nx-ayah" data-aya="' + Number(v.aya_no) + '" aria-pressed="false" onclick="nxWarshPick(' + Number(v.aya_no) + ')" onkeydown="nxWarshAyahKey(event,' + Number(v.aya_no) + ')">' + nxEsc(v.aya_text) + '</span>').join('\n') +
    '</div>';
  art.classList.remove('hidden');
  document.getElementById('nxWarshState').classList.add('hidden');
  document.getElementById('nxWarshPn').classList.remove('hidden');
  nxWarshApplyFont();
  nxWarshPaintNav();
  nxWarshBar(false);
  nxWarshMarkIndex();
  const sc = document.getElementById('nxWarshScroll');
  if(sc) sc.scrollTop = 0;
  nxWarshAudioOnShow(s.no, opts);
  nxWarshAbPaint();
}
function nxWarshBar(show){
  const bar = document.getElementById('nxWarshBar');
  const ov = document.getElementById('nxWarsh');
  if(bar) bar.classList.toggle('hidden', !show);
  if(ov) ov.classList.toggle('nx-warsh-sel', !!show);
}
function nxWarshPick(ayaNo){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  const no = Number(ayaNo);
  const v = s.ayat.find(a=>Number(a.aya_no) === no);
  if(!v) return;
  nxWarshSel = no;
  const box = document.getElementById('nxWarshText');
  if(box){
    box.querySelectorAll('.nx-ayah').forEach(b=>{
      const on = Number(b.dataset.aya) === no;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  nxWarshBar(true);
  const ref = document.getElementById('nxWarshRef');
  if(ref) ref.textContent = 'سورة ' + s.name + ' • الآية ' + no;
  const prev = document.getElementById('nxWarshAyaPrev');
  if(prev) prev.disabled = no <= Number(s.ayat[0].aya_no);
  const next = document.getElementById('nxWarshAyaNext');
  if(next) next.disabled = no >= Number(s.ayat[s.ayat.length - 1].aya_no);
  nxWarshAudioFollow(no);
}
function nxWarshAyahKey(e, ayaNo){
  if(e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  nxWarshPick(ayaNo);
}
function nxWarshStepAya(d){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s || !nxWarshSel) return;
  const i = s.ayat.findIndex(a=>Number(a.aya_no) === nxWarshSel);
  const t = s.ayat[i + d];
  if(!t) return;
  nxWarshPick(Number(t.aya_no));
  const el = document.querySelector('#nxWarshText .nx-ayah[data-aya="' + Number(t.aya_no) + '"]');
  if(el && el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
}
function nxWarshCopy(){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s || !nxWarshSel) return;
  const v = s.ayat.find(a=>Number(a.aya_no) === nxWarshSel);
  if(!v) return;
  const text = v.aya_text;
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(()=>showToast('تم نسخ الآية ✓')).catch(()=>nxFallbackCopy(text));
  else nxFallbackCopy(text);
}
function nxWarshStep(d){
  if(!nxWarshList) return;
  const i = nxWarshList.findIndex(s=>s.no === nxWarshCur);
  const t = nxWarshList[i + d];
  if(t) nxWarshShow(t.no);
}
function nxWarshPaintNav(){
  const i = nxWarshList ? nxWarshList.findIndex(s=>s.no === nxWarshCur) : -1;
  const prev = i > 0 ? nxWarshList[i - 1] : null;
  const next = nxWarshList && i >= 0 ? (nxWarshList[i + 1] || null) : null;
  const bp = document.getElementById('nxWarshPrev');
  const bn = document.getElementById('nxWarshNext');
  if(bp){ bp.disabled = !prev; bp.querySelector('.nx-warsh-pn-name').textContent = prev ? 'سورة ' + prev.name : '—'; }
  if(bn){ bn.disabled = !next; bn.querySelector('.nx-warsh-pn-name').textContent = next ? 'سورة ' + next.name : '—'; }
}
function nxWarshIxBuild(){
  if(nxWarshIxData || !nxWarshAyat || !nxWarshList) return nxWarshIxData;
  const ord = nxWarshAyat.slice().sort((a, b)=>(Number(a.sura_no) - Number(b.sura_no)) || (Number(a.aya_no) - Number(b.aya_no)));
  const ref = v=>[Number(v.sura_no), Number(v.aya_no)];
  const pg = v=>{ const p = String(v.page).split('-'); return [parseInt(p[0], 10) || 1, parseInt(p[p.length - 1], 10) || 1]; };
  const label = r=>{ const s = nxWarshSuraByNo(r[0]); return (s ? s.name : ('سورة ' + r[0])) + ' ' + r[1]; };
  const juz = [];
  for(let j=1;j<=30;j++){
    const first = ord.find(v=>Number(v.jozz) === j);
    if(!first) continue;
    let last = first;
    for(const v of ord){ if(Number(v.jozz) === j) last = v; }
    juz.push({n: j, ref: ref(first), s: label(ref(first)), e: label(ref(last))});
  }
  const hizb = [];
  for(let k=0;k<NX_WARSH_HIZB.length;k++){
    const r = NX_WARSH_HIZB[k];
    const i = ord.findIndex(v=>Number(v.sura_no) === r[0] && Number(v.aya_no) === r[1]);
    if(i < 0) continue;
    const nx = k + 1 < NX_WARSH_HIZB.length ? NX_WARSH_HIZB[k + 1] : null;
    let end = ref(ord[ord.length - 1]);
    if(nx){
      const j = ord.findIndex(v=>Number(v.sura_no) === nx[0] && Number(v.aya_no) === nx[1]);
      if(j > 0) end = ref(ord[j - 1]);
    }
    hizb.push({n: k + 1, ref: r.slice(), s: label(r), e: label(end)});
  }
  const pages = [];
  for(let p=1;p<=604;p++){
    const v = ord.find(x=>{ const q = pg(x); return q[0] <= p && q[1] >= p; });
    pages.push(v ? ref(v) : (pages.length ? pages[pages.length - 1] : [1, 1]));
  }
  nxWarshIxData = {juz: juz, hizb: hizb, pages: pages};
  return nxWarshIxData;
}
function nxWarshIxRow(n, num, name, sub, act){
  return '<button type="button" class="nx-warsh-su" data-n="' + n + '" onclick="' + act + '">' +
    '<span class="nx-warsh-su-num">' + num + '</span>' +
    '<span class="nx-warsh-su-main"><span class="nx-warsh-su-name">' + nxEsc(name) + '</span><span class="nx-warsh-su-sub">' + nxEsc(sub) + '</span></span>' +
    '<svg class="nx-warsh-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
  '</button>';
}
function nxWarshRenderIndex(){
  const list = document.getElementById('nxWarshIndexList');
  if(!list || !nxWarshList) return;
  const tab = nxWarshIx || 'sura';
  const p = document.getElementById('nxWarshIndex');
  if(p) p.querySelectorAll('.nx-ix-tab').forEach(b=>{ const on = b.dataset.ix === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  const tot = document.getElementById('nxWarshIndexTotal');
  if(tab === 'sura'){
    list.innerHTML = nxWarshList.map(s=>
      '<button type="button" class="nx-warsh-su" data-sura="' + s.no + '" onclick="nxWarshPickSura(' + s.no + ')">' +
        '<span class="nx-warsh-su-num">' + s.no + '</span>' +
        '<span class="nx-warsh-su-main"><span class="nx-warsh-su-name">' + nxEsc(s.name) + '</span><span class="nx-warsh-su-sub">' + nxEsc(nxWarshMeta(s)) + '</span></span>' +
        '<svg class="nx-warsh-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>'
    ).join('');
    if(tot) tot.textContent = nxWarshList.length + ' سورة • ' + nxWarshAyat.length + ' آية';
    return;
  }
  const d = nxWarshIxBuild();
  if(!d) return;
  if(tab === 'juz'){
    list.innerHTML = d.juz.map(j=>nxWarshIxRow(j.n, j.n, 'الجزء ' + j.n, j.s + ' – ' + j.e, 'nxWarshPickIx(' + j.n + ')')).join('');
    if(tot) tot.textContent = d.juz.length + ' جزءاً';
  } else if(tab === 'hizb'){
    list.innerHTML = d.hizb.map(h=>nxWarshIxRow(h.n, h.n, 'الحزب ' + h.n, h.s + ' – ' + h.e, 'nxWarshPickIx(' + h.n + ')')).join('');
    if(tot) tot.textContent = d.hizb.length + ' حزباً';
  } else {
    list.innerHTML = d.pages.map((r, i)=>nxWarshIxRow(i + 1, i + 1, 'الصفحة ' + (i + 1), (nxWarshSuraByNo(r[0]) ? nxWarshSuraByNo(r[0]).name : ('سورة ' + r[0])) + ' • الآية ' + r[1], 'nxWarshPickIx(' + (i + 1) + ')')).join('');
    if(tot) tot.textContent = d.pages.length + ' صفحة';
  }
}
function nxWarshMarkIndex(){
  const list = document.getElementById('nxWarshIndexList');
  if(!list) return;
  const tab = nxWarshIx || 'sura';
  if(tab === 'sura'){
    list.querySelectorAll('.nx-warsh-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.sura) === nxWarshCur));
    return;
  }
  const d = nxWarshIxBuild();
  if(!d) return;
  const aya = Number(nxWarshSel) || ((nxWA.loaded && nxWA.surah === nxWarshCur && nxWA.cur) ? Number(nxWA.cur) : 1);
  const k = nxWarshCur * 1000 + aya;
  let cur = 0;
  if(tab === 'juz' || tab === 'hizb'){
    const arr = tab === 'juz' ? d.juz : d.hizb;
    for(const x of arr){ if(x.ref[0] * 1000 + x.ref[1] <= k) cur = x.n; else break; }
  } else if(tab === 'page'){
    const s = nxWarshSuraByNo(nxWarshCur);
    const v = s ? s.ayat.find(x=>Number(x.aya_no) === aya) : null;
    if(v) cur = Math.max(1, Math.min(604, parseInt(String(v.page).split('-')[0], 10) || 1));
  }
  list.querySelectorAll('.nx-warsh-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.n) === cur));
}
function nxWarshIxTab(tab){
  if(tab !== 'sura' && tab !== 'juz' && tab !== 'hizb' && tab !== 'page') return;
  nxWarshIx = tab;
  nxWarshRenderIndex();
  nxWarshMarkIndex();
  const sc = document.getElementById('nxWarshIndexList');
  if(sc){
    sc.scrollTop = 0;
    const cur = sc.querySelector('.is-cur');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
  }
}
function nxWarshPickIx(n){
  const no = Number(n);
  const d = nxWarshIxBuild();
  if(!d) return;
  const tab = nxWarshIx || 'sura';
  let r = null;
  if(tab === 'juz'){ const x = d.juz.find(v=>v.n === no); if(x) r = x.ref; }
  else if(tab === 'hizb'){ const x = d.hizb.find(v=>v.n === no); if(x) r = x.ref; }
  else if(tab === 'page'){ r = d.pages[no - 1] || null; }
  if(!r) return;
  nxWarshJump(r[0], r[1]);
}
function nxWarshJump(sura, aya){
  const no = Number(sura), a = Number(aya);
  if(!nxWarshSuraByNo(no)) return;
  nxWarshIndexClose();
  if(nxWarshCur !== no) nxWarshShow(no);
  nxWarshSel = a;
  requestAnimationFrame(()=>{
    const box = document.getElementById('nxWarshText');
    const el = box ? box.querySelector('.nx-ayah[data-aya="' + a + '"]') : null;
    if(!el) return;
    box.querySelectorAll('.nx-ayah.is-sel').forEach(x=>{ x.classList.remove('is-sel'); x.setAttribute('aria-pressed', 'false'); });
    el.classList.add('is-sel');
    el.setAttribute('aria-pressed', 'true');
    if(el.scrollIntoView) el.scrollIntoView({block: 'center'});
    el.classList.add('is-jump');
    setTimeout(()=>{ el.classList.remove('is-jump'); }, 2200);
  });
}
function nxWarshIndexToggle(){
  const p = document.getElementById('nxWarshIndex');
  if(!p || !nxWarshList) return;
  if(p.classList.contains('hidden')){
    nxWarshReadsClose();
    nxWarshRepClose();
    nxWarshHifzClose();
    nxWarshMarkIndex();
    p.classList.remove('hidden');
    const cur = p.querySelector('.nx-warsh-su.is-cur');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
  } else p.classList.add('hidden');
}
function nxWarshIndexClose(){
  const p = document.getElementById('nxWarshIndex');
  if(p) p.classList.add('hidden');
}
function nxWarshPickSura(no){
  nxWarshIndexClose();
  nxWarshShow(no);
}
function nxWarshClose(){
  const ov = document.getElementById('nxWarsh');
  if(!ov) return;
  ov.classList.add('hidden');
  ov.classList.remove('nx-warsh-sel');
  document.body.classList.remove('nx-warsh-open');
  nxWarshHifzClose();
  nxWarshSel = 0;
  nxWarshAudioStop();
  nxWarshReadsClose();
  nxWarshRepClose();
}
function nxWarshOpenMushaf(){
  const k = (typeof currentMushafKey === 'function') ? currentMushafKey() : 'asbahani';
  if(typeof nxAsbPause === 'function') nxAsbPause();
  nxWarshOpen(0, {profile: k});
}

/* ---------- v70 : تلاوة المصحف النصي (ورش) — توقيت الآيات عبر mp3quran.net ---------- */
const NX_WARSH_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';
const NX_WARSH_AUDIO_READS = [
  {id:14,name:'القارئ ياسين',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/'},
  {id:16,name:'العيون الكوشي',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/'},
  {id:26,name:'رشيد إفراد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/rachid-ifrad/r1/'},
  {id:27,name:'رشيد بلعالية',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/rachid-belalia/r1/'},
  {id:52,name:'عبدالباسط عبدالصمد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/'},
  {id:80,name:'عمر القزابري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/omar-kazabri/r1/'},
  {id:104,name:'محمد الأيراوي',riwaya:'ورش عن نافع من طريق الأزرق',server:'https://cdn.mp3quran.net/audio/muhammad-iraoui/r1/'},
  {id:120,name:'محمود خليل الحصري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/'},
  {id:134,name:'محمد سايد',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/'},
  {id:178,name:'إبراهيم الدوسري',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/'},
  {id:210,name:'محمد عبدالكريم',riwaya:'ورش عن نافع من طريق أبي بكر الأصبهاني',server:'https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r2/'},
  {id:264,name:'يونس اسويلص',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/younes-souilass/r1/'},
  {id:301,name:'أحمد ديبان',riwaya:'ورش عن نافع من طريق الأزرق',server:'https://cdn.mp3quran.net/audio/ahmad-deeban/r7/'},
  {id:317,name:'هشام الهراز',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/hicham-lharraz/r1/'},
  {id:319,name:'عبدالعزيز سحيم',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/'},
  {id:10920,name:'عبد المجيب بنكيران',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1/'},
  {id:10926,name:'مصطفى غربي',riwaya:'ورش عن نافع',server:'https://cdn.mp3quran.net/audio/mustapha-gharbi/r1/'}
];
NX_WARSH_AUDIO_READS.forEach(r=>{ const base = NX_QURAN_RECITERS.find(q=>q.server === r.server); if(base && base.surahs) r.surahs = base.surahs; });
/* ---------- v79 : مصاحف نصية — الأصبهاني / التجويد الملون / الشاطبية ---------- */
const NX_ASBAHANI_DATA_URL = 'asbahani/data/asbahaniData_v1.json';
function nxReadsForMushaf(kind){
  const out = [];
  (NX_MUSHAF_RECITERS[kind] || []).forEach((r, i)=>{
    if(!r || r.asb === 'haddad') return;
    if(r.asb === 'khouzai'){
      out.push({id: r.rid || -101, name: r.name, riwaya: r.riwaya, khzai: true, server: '', surahs: null, sub: r.sub});
      return;
    }
    const a = NX_WARSH_AUDIO_READS.find(x=>x.server === r.server);
    if(r.az && a){ out.push(Object.assign({}, a, {az: r.az, sub: r.sub})); return; }
    out.push(a || {id: (r.rid || -(i + 1)), name: r.name, riwaya: r.riwaya, server: r.server, surahs: r.surahs, noTiming: true});
  });
  return out;
}
const NX_READER_PROFILES = {
  warsh: { name: 'ورش', data: NX_WARSH_DATA_URL, riwaya: 'رواية ورش عن نافع', album: 'القرآن الكريم — رواية ورش عن نافع', reads: NX_WARSH_AUDIO_READS, font: '' },
  shatibiyya: { name: 'الشاطبية', data: NX_WARSH_DATA_URL, riwaya: 'طريق الشاطبية', album: 'القرآن الكريم — رواية ورش عن نافع من طريق الشاطبية', reads: nxReadsForMushaf('shatibiyya'), font: '' },
  tajwid: { name: 'التجويد الملون', data: NX_WARSH_DATA_URL, riwaya: 'التجويد الملون', album: 'القرآن الكريم — رواية ورش عن نافع', reads: nxReadsForMushaf('tajwid'), font: '' },
  asbahani: { name: 'الأصبهاني', data: NX_ASBAHANI_DATA_URL, riwaya: 'طريق الأصبهاني', album: 'القرآن الكريم — رواية ورش عن نافع من طريق الأصبهاني', reads: nxReadsForMushaf('asbahani'), font: 'is-asbahani' }
};
let nxWarshProfile = 'warsh';
let nxWarshDataUrl = NX_WARSH_DATA_URL;
function nxWarshProf(){ return NX_READER_PROFILES[nxWarshProfile] || NX_READER_PROFILES.warsh; }
function nxWarshProfReads(){ return nxWarshProf().reads; }
function nxWarshSetProfile(kind){
  if(!NX_READER_PROFILES[kind]) kind = 'warsh';
  if(nxWarshProfile === kind) return;
  nxWarshAudioStop();
  nxWarshProfile = kind;
  const p = nxWarshProf();
  const ov = document.getElementById('nxWarsh');
  if(ov){
    Object.keys(NX_READER_PROFILES).forEach(k=>{ if(NX_READER_PROFILES[k].font) ov.classList.remove(NX_READER_PROFILES[k].font); });
    if(p.font) ov.classList.add(p.font);
  }
  if(nxWarshDataUrl !== p.data){
    nxWarshAyat = null; nxWarshList = null; nxWarshIxData = null; nxWarshLoadP = null; nxWarshCur = 0; nxWarshSel = 0;
  }
  nxWarshReadsClose();
  if(nxWarshList) nxWarshRenderIndex();
  if(kind === 'asbahani' && typeof nxAsbLoadKind === 'function') nxAsbLoadKind('asbahani').catch(()=>{});
}
let nxWAudio = null;
let nxWA = { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null };
let nxWarshRep = { a: 1, b: 1, n: 3 };
const nxWTimingCache = new Map();

function nxWarshReadById(id){ return nxWarshProfReads().find(r=>r.id === Number(id)) || null; }
function nxWarshReadId(){
  const reads = nxWarshProfReads();
  const map = state.nx.warshReads;
  const saved = Number((map && typeof map === 'object' ? map[nxWarshProfile] : 0) || (nxWarshProfile === 'warsh' ? state.nx.warshRead : 0));
  return nxWarshReadById(saved) ? saved : reads[0].id;
}
function nxWarshReadHasSurah(r, no){ return !!r && (!r.surahs || r.surahs.indexOf(Number(no)) >= 0); }
function nxWarshReadNextSurah(r, no){
  const n = Number(no);
  if(!r) return null;
  if(!r.surahs) return n < 114 ? n + 1 : null;
  for(const s of r.surahs){ if(s > n) return s; }
  return null;
}
function nxWarshSuraName(no){
  const s = nxWarshSuraByNo(no);
  return s ? s.name : ('سورة ' + no);
}
function nxWarshReadUrl(r, no){
  if(r && r.khzai) return nxAsbKhouzaiUrl(no);
  return r.server + String(no).padStart(3, '0') + '.mp3';
}
function nxWarshTimingKey(r, surah){ return ((r && r.az) ? 'az:' + r.az : (r && r.id)) + ':' + surah; }
function nxWarshTiming(readId, surah){
  const r = nxWarshReadById(readId);
  if(r && r.noTiming) return Promise.resolve([]);
  const key = nxWarshTimingKey(r, surah);
  if(nxWTimingCache.has(key)) return Promise.resolve(nxWTimingCache.get(key));
  if(r && r.khzai){
    let list = [];
    try{ list = nxAsbKhouzaiBase(surah).map(x=>({a: x.a, s: x.s, e: x.e})); }catch(e){ list = []; }
    if(list.length) nxWTimingCache.set(key, list);
    return Promise.resolve(list);
  }
  /* ---------- v82 : توقيت الآيات من az_quran.db (durées par آية) pour les récitateurs tariq azraq ---------- */
  if(r && r.az){
    const ready = (typeof nxAsbLoadKind === 'function') ? nxAsbLoadKind('shatibiyya').catch(()=>null) : Promise.resolve(null);
    return ready.then(()=>{
      let list = [];
      try{ list = nxAsbAzBase(r.az, surah).map(x=>({a: x.a, s: x.s, e: x.e})); }catch(e){ list = []; }
      if(list.length) nxWTimingCache.set(key, list);
      return list;
    });
  }
  const url = NX_WARSH_TIMING_API + '?surah=' + Number(surah) + '&read=' + Number(readId);
  return fetch(url)
    .then(res=>{ if(!res.ok) throw new Error('timing ' + res.status); return res.json(); })
    .then(data=>{
      const list = (Array.isArray(data) ? data : [])
        .map(x=>({a: Number(x && x.ayah), s: Number(x && x.start_time) / 1000, e: Number(x && x.end_time) / 1000}))
        .filter(x=>x.a >= 1 && isFinite(x.s) && isFinite(x.e))
        .sort((p, q)=>p.a - q.a);
      nxWTimingCache.set(key, list);
      return list;
    })
    .catch(()=>[]);
}
function nxWarshTimingAyah(list, t){
  if(!list || !list.length || t < list[0].s) return 0;
  let lo = 0, hi = list.length - 1, ans = 0;
  while(lo <= hi){
    const m = (lo + hi) >> 1;
    if(list[m].s <= t){ ans = m; lo = m + 1; }
    else hi = m - 1;
  }
  return list[ans].a;
}
function nxWarshAudioEl(){
  if(nxWAudio) return nxWAudio;
  const a = new Audio();
  a.preload = 'metadata';
  a.addEventListener('timeupdate', nxWarshAudioTick);
  a.addEventListener('durationchange', ()=>{ nxWarshScaleTiming(); nxWarshAudioPaintTime(); });
  a.addEventListener('loadedmetadata', nxWarshAudioMeta);
  a.addEventListener('play', nxWarshAudioPaintState);
  a.addEventListener('pause', nxWarshAudioPaintState);
  a.addEventListener('playing', ()=>{ nxWA.loading = false; nxWarshAudioPaintState(); });
  a.addEventListener('waiting', ()=>{ if(nxWA.loaded){ nxWA.loading = true; nxWarshAudioPaintState(); } });
  a.addEventListener('canplay', ()=>{ nxWA.loading = false; nxWarshAudioPaintState(); });
  a.addEventListener('ended', nxWarshAudioEnded);
  a.addEventListener('loadedmetadata', ()=>nxAudioApplyRate(a));
  a.addEventListener('play', ()=>nxAudioApplyRate(a));
  a.addEventListener('error', ()=>{
    if(!nxWA.loaded) return;
    nxWarshAudioStop();
    showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
  nxWarshMediaSession();
  nxWAudio = a;
  return a;
}
function nxWarshAudioSeekTo(sec){
  const a = nxWAudio;
  if(!a || !nxWA.loaded) return;
  const s = Math.max(0, Number(sec) || 0);
  if(a.readyState >= 1){ try{ a.currentTime = s; }catch(e){} nxWA.pendingSeek = null; }
  else nxWA.pendingSeek = s;
  nxWarshAudioPaintTime();
}
function nxWarshTimingScale(r, list){
  if(!r || (!r.khzai && !r.az) || !list || !list.length) return list;
  const a = nxWAudio;
  const tot = list[list.length - 1].e;
  const d = a && isFinite(a.duration) && a.duration > 0 ? a.duration : 0;
  if(!d || !tot) return list;
  const k = r.az ? Math.max(0.5, Math.min(2, d / tot)) : Math.max(0.9, Math.min(1.1, d / tot));
  if(Math.abs(k - 1) < 0.002) return list;
  return list.map(x=>({a: x.a, s: x.s * k, e: x.e * k}));
}
function nxWarshScaleTiming(){
  const a = nxWAudio;
  if(!a || !nxWA.loaded || !nxWA.read || !nxWA.surah) return;
  const r = nxWarshReadById(nxWA.read);
  if(!r || (!r.khzai && !r.az)) return;
  const base = nxWTimingCache.get(nxWarshTimingKey(r, nxWA.surah));
  if(!base || !base.length) return;
  nxWA.timing = nxWarshTimingScale(r, base);
  if(nxWA.startAya){
    const hit = nxWA.timing.find(x=>x.a === nxWA.startAya);
    if(hit) nxWA.pendingSeek = hit.s;
    nxWA.startAya = 0;
  }
}
function nxWarshAudioMeta(){
  const a = nxWAudio;
  nxWarshScaleTiming();
  if(a && nxWA.pendingSeek != null){ try{ a.currentTime = nxWA.pendingSeek; }catch(e){} nxWA.pendingSeek = null; }
  nxWarshAudioPaintTime();
}
function nxWarshAudioPaintTime(){
  const a = nxWAudio;
  const on = !!(a && nxWA.loaded);
  const t = on ? a.currentTime : 0;
  const d = on && isFinite(a.duration) ? a.duration : 0;
  const pct = d ? Math.max(0, Math.min(100, t / d * 100)) : 0;
  const fill = document.getElementById('nxWarshApFill');
  if(fill) fill.style.width = pct.toFixed(2) + '%';
  const tm = document.getElementById('nxWarshApTime');
  if(tm) tm.textContent = d ? (nxFmtTime(t) + ' / ' + nxFmtTime(d)) : '0:00';
  const pr = document.getElementById('nxWarshApProg');
  if(pr) pr.setAttribute('aria-valuenow', String(Math.round(pct)));
}
function nxWarshAudioPaintState(){
  nxAudioPaintRates();
  const a = nxWAudio;
  const playing = !!(a && nxWA.loaded && a.src && !a.paused && !a.ended);
  const bar = document.getElementById('nxWarshAp');
  if(bar) bar.classList.toggle('is-loading', !!(nxWA.loaded && nxWA.loading));
  const btn = document.getElementById('nxWarshApPlay');
  if(btn){
    btn.innerHTML = playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY;
    btn.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة');
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }
  const nm = document.getElementById('nxWarshApRecName');
  if(nm){ const r = nxWarshReadById(nxWA.read || nxWarshReadId()); if(r) nm.textContent = r.name; }
  if('mediaSession' in navigator && nxWA.loaded){ try{ navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }catch(e){} }
}
function nxWarshRecAyah(no){
  const box = document.getElementById('nxWarshText');
  const next = Number(no) || 0;
  if(box && next !== nxWA.cur){ const p = box.querySelector('.nx-ayah.is-rec'); if(p) p.classList.remove('is-rec'); }
  nxWA.cur = next;
  if(!box || !next) return;
  const el = box.querySelector('.nx-ayah[data-aya="' + next + '"]');
  if(el && !el.classList.contains('is-rec')){
    el.classList.add('is-rec');
    if(el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
  }
}
function nxWarshAudioTick(){
  const a = nxWAudio;
  if(!a || !nxWA.loaded) return;
  nxWarshAudioPaintTime();
  if(nxWA.timing && nxWA.timing.length){
    const cur = nxWarshTimingAyah(nxWA.timing, a.currentTime);
    if(cur !== nxWA.cur) nxWarshRecAyah(cur);
    if(nxWA.ab) nxWarshAbTick(a);
    else if(nxWHf) nxWarshHifzTick(a);
  }
}
function nxWarshAudioLoad(readId, surah, autoplay, startAya){
  const r = nxWarshReadById(readId);
  const no = Number(surah);
  if(!r) return false;
  if(!nxWarshReadHasSurah(r, no)){ showToast('سورة ' + nxWarshSuraName(no) + ' غير متوفرة لدى ' + r.name); return false; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return false; }
  if(r.khzai && typeof nxAsbReady === 'function' && !nxAsbReady('asbahani') && typeof nxAsbLoadKind === 'function' && typeof nxAsbKhouzaiUrl === 'function'){
    nxAsbLoadKind('asbahani').then(()=>{ nxWarshAudioLoad(readId, surah, autoplay, startAya); }).catch(()=>showToast('تعذّر تحميل تلاوة ' + r.name));
    return true;
  }
  nxAudioBusStopAll('warsh');
  const a = nxWarshAudioEl();
  nxWA.read = r.id; nxWA.surah = no; nxWA.loaded = true; nxWA.loading = true; nxWA.timing = null; nxWA.pendingSeek = null;
  nxWA.startAya = Number(startAya) > 0 ? Number(startAya) : 0;
  nxWA.ab = null;
  nxWHf = null;
  state.nx.warshRead = r.id;
  if(!state.nx.warshReads || typeof state.nx.warshReads !== 'object') state.nx.warshReads = {};
  state.nx.warshReads[nxWarshProfile] = r.id;
  saveState();
  nxWarshRecAyah(0);
  nxWarshAbPaint();
  nxWarshHifzPaint();
  try{ a.pause(); }catch(e){}
  a.src = nxWarshReadUrl(r, no);
  nxAudioApplyRate(a);
  nxWarshMediaSet(r, no);
  nxWarshAudioPaintState();
  nxWarshAudioPaintTime();
  nxWarshTiming(r.id, no).then(list=>{
    if(!nxWA.loaded || nxWA.read !== r.id || nxWA.surah !== no) return;
    nxWA.timing = nxWarshTimingScale(r, list);
    if(nxWA.startAya){
      const want = nxWA.startAya;
      if(r.khzai && a.readyState < 1) return;
      nxWA.startAya = 0;
      const hit = nxWA.timing.find(x=>x.a === want);
      if(hit) nxWarshAudioSeekTo(hit.s);
      else if(!list.length && want > 1) showToast(r.noTiming ? 'تلاوة ' + r.name + ' بدون توقيت للآيات — التشغيل من بداية السورة' : 'توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
    }
    nxWarshAudioTick();
  });
  if(autoplay){
    const p = a.play();
    if(p && typeof p.catch === 'function') p.catch(err=>{
      if(err && err.name === 'AbortError') return;
      if(nxWA.read === r.id && nxWA.surah === no){ nxWA.loading = false; nxWarshAudioPaintState(); showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت'); }
    });
  } else {
    nxWA.loading = false;
    nxWarshAudioPaintState();
  }
  return true;
}
function nxWarshAudioToggle(){
  if(nxWA.loading) return;
  const readId = nxWarshReadId();
  const surah = nxWarshCur || 1;
  const a = nxWarshAudioEl();
  if(!nxWA.loaded || nxWA.surah !== surah || nxWA.read !== readId){
    nxWarshAudioLoad(readId, surah, true, nxWarshSel);
    return;
  }
  if(a.paused || a.ended){
    nxAudioBusStopAll('warsh');
    if(a.ended) nxWarshAudioSeekTo(0);
    nxWarshHifzPlay();
    nxWarshAudioResume();
  } else {
    a.pause();
  }
}
function nxWarshAudioStop(){
  nxWA.loaded = false; nxWA.loading = false; nxWA.timing = null; nxWA.pendingSeek = null; nxWA.startAya = 0; nxWA.surah = 0; nxWA.read = 0; nxWA.ab = null;
  nxWHf = null;
  const a = nxWAudio;
  if(a){ try{ a.pause(); a.removeAttribute('src'); a.load(); }catch(e){} }
  nxWarshRecAyah(0);
  nxWarshAbPaint();
  nxWarshHifzPaint();
  nxWarshAudioPaintState();
  nxWarshAudioPaintTime();
  if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){} }
}
function nxWarshAudioEnded(){
  if(!nxWA.loaded) return;
  if(nxWA.ab){ nxWA.ab = null; nxWarshAbPaint(); }
  if(nxWHf){ nxWHf = null; nxWarshHifzPaint(); showToast('تمّ حفظ السورة ✓'); nxWarshAudioPaintState(); nxWarshAudioPaintTime(); return; }
  const r = nxWarshReadById(nxWA.read);
  const next = nxWarshReadNextSurah(r, nxWA.surah);
  if(next){ nxWarshShow(next, {autoplay: true}); return; }
  nxWarshAudioPaintState();
  nxWarshAudioPaintTime();
}
function nxWarshAudioOnShow(no, opts){
  const wasPlaying = !!(nxWAudio && nxWA.loaded && !nxWAudio.paused && !nxWAudio.ended);
  if(!nxWA.loaded){ nxWarshAudioPaintState(); return; }
  if(nxWA.surah === no) return;
  const readId = nxWA.read || nxWarshReadId();
  const wantPlay = wasPlaying || !!(opts && opts.autoplay);
  if(!nxWarshAudioLoad(readId, no, wantPlay, 0)) nxWarshAudioStop();
}
function nxWarshAudioFollow(ayaNo){
  const no = Number(ayaNo);
  const surah = nxWarshCur || 1;
  const readId = nxWarshReadId();
  if(!nxWA.loaded || nxWA.surah !== surah || nxWA.read !== readId){
    if(!nxWarshAudioLoad(readId, surah, true, no)) nxWarshAudioStop();
    return;
  }
  if(nxWA.ab && (no < nxWA.ab.a || no > nxWA.ab.b)){ nxWA.ab = null; nxWarshAbPaint(); }
  if(nxWHf) nxWarshHifzReset(no);
  if(nxWA.timing){
    const hit = nxWA.timing.find(x=>x.a === no);
    if(hit){ nxWarshAudioSeekTo(hit.s); nxWarshAudioTick(); }
    else if(!nxWA.timing.length && no > 1){
      const r = nxWarshReadById(readId);
      if(r && r.noTiming){
        const paused = !nxWAudio || nxWAudio.paused || nxWAudio.ended;
        if(paused) showToast('تلاوة ' + r.name + ' بدون توقيت للآيات — التشغيل من بداية السورة');
      } else showToast('توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
    }
  } else {
    nxWA.startAya = no;
  }
  nxWarshAudioResume();
}
function nxWarshAudioSeekEv(e){
  const a = nxWAudio;
  if(!a || !nxWA.loaded || !isFinite(a.duration) || a.duration <= 0) return;
  const tr = document.getElementById('nxWarshApProg');
  if(!tr) return;
  const rect = tr.getBoundingClientRect();
  if(!(rect.width > 0)) return;
  const x = e && typeof e.clientX === 'number' ? e.clientX : 0;
  const ratio = Math.max(0, Math.min(1, (rect.right - x) / rect.width));
  nxWarshAudioSeekTo(ratio * a.duration);
  if(nxWHf) nxWarshHifzSeek();
  nxWarshAudioTick();
}
function nxWarshReadsRender(){
  const list = document.getElementById('nxWarshReadsList');
  if(!list) return;
  const cur = nxWarshReadId();
  const reads = nxWarshProfReads();
  list.innerHTML = reads.map((r, i)=>{
    const on = r.id === cur;
    const na = !nxWarshReadHasSurah(r, nxWarshCur);
    return '<button type="button" class="nx-warsh-su nx-warsh-rd' + (on ? ' is-cur' : '') + (na ? ' is-na' : '') + '" data-read="' + r.id + '" onclick="nxWarshPickRead(' + r.id + ')">' +
      '<span class="nx-warsh-su-num">' + (i + 1) + '</span>' +
      '<span class="nx-warsh-su-main"><span class="nx-warsh-su-name">' + nxEsc(r.name) + '</span><span class="nx-warsh-su-sub">' + nxEsc(nxReciterSub(r) + (r.noTiming ? ' • بدون توقيت الآيات' : '')) + '</span></span>' +
      (na ? '<span class="nx-warsh-na">غير متاحة</span>' : '') +
      '<svg class="nx-warsh-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
    '</button>';
  }).join('');
  const tot = document.getElementById('nxWarshReadsTotal');
  if(tot){
    const timed = reads.filter(r=>!r.noTiming).length;
    tot.textContent = reads.length + ' قارئاً' + (timed === reads.length ? ' • مع توقيت الآيات' : (timed ? ' • توقيت الآيات لـ ' + timed + ' منهم' : ''));
  }
}
function nxWarshReadsOpen(){
  const p = document.getElementById('nxWarshReads');
  if(!p) return;
  nxWarshIndexClose();
  nxWarshRepClose();
  nxWarshHifzClose();
  nxWarshReadsRender();
  p.classList.remove('hidden');
  const cur = p.querySelector('.nx-warsh-rd.is-cur');
  if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
}
function nxWarshReadsClose(){
  const p = document.getElementById('nxWarshReads');
  if(p) p.classList.add('hidden');
}
function nxWarshPickRead(id){
  const r = nxWarshReadById(id);
  if(!r) return;
  nxWarshReadsClose();
  const surah = nxWarshCur || 1;
  if(!nxWarshReadHasSurah(r, surah)){ showToast('سورة ' + nxWarshSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(nxWA.read === r.id && nxWA.loaded && nxWA.surah === surah) return;
  nxWarshAudioLoad(r.id, surah, true, nxWarshSel);
}
function nxWarshMediaSet(r, surah){
  if(!('mediaSession' in navigator)) return;
  try{
    if(typeof MediaMetadata === 'function'){
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'سورة ' + nxWarshSuraName(surah),
        artist: r.name,
        album: nxWarshProf().album
      });
    }
  }catch(e){}
}
function nxWarshMediaSession(){
  if(!('mediaSession' in navigator)) return;
  const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn); }catch(e){} };
  set('play', ()=>{ if(nxWA.loaded && nxWAudio){ const p = nxWAudio.play(); if(p && typeof p.catch === 'function') p.catch(()=>{}); } });
  set('pause', ()=>{ if(nxWAudio) nxWAudio.pause(); });
  set('stop', ()=>{ nxWarshAudioStop(); });
  set('previoustrack', ()=>{ if(nxWA.loaded) nxWarshStep(-1); });
  set('nexttrack', ()=>{ if(nxWA.loaded) nxWarshStep(1); });
  set('seekto', ev=>{ if(ev && ev.seekTime != null) nxWarshAudioSeekTo(ev.seekTime); });
}

/* ---------- v71 : suivi du verset en cours, appui = lecture à cet endroit, répétition أ–ب ---------- */
function nxWarshAudioResume(){
  const a = nxWAudio;
  if(!a || !nxWA.loaded) return;
  if(!a.paused && !a.ended) return;
  const p = a.play();
  if(p && typeof p.catch === 'function') p.catch(err=>{
    if(err && err.name === 'AbortError') return;
    nxWarshAudioPaintState();
    showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
}
function nxWarshAbTick(a){
  const ab = nxWA.ab;
  const list = nxWA.timing || [];
  const x = list.find(v=>v.a === ab.a);
  const y = list.find(v=>v.a === ab.b);
  if(!x || !y){ nxWA.ab = null; nxWarshAbPaint(); return; }
  if(a.currentTime < y.e) return;
  if(ab.done + 1 < ab.max){
    ab.done++;
    nxWarshAudioSeekTo(x.s);
    nxWarshRecAyah(ab.a);
    nxWarshAbPaint();
  } else {
    nxWA.ab = null;
    nxWarshAbPaint();
    showToast('انتهى تكرار المقطع ✓');
  }
}
function nxWarshAbMark(){
  const box = document.getElementById('nxWarshText');
  if(!box) return;
  const ab = nxWA.loaded ? nxWA.ab : null;
  const same = !!(ab && nxWA.surah === nxWarshCur);
  box.querySelectorAll('.nx-ayah.is-ab').forEach(el=>el.classList.remove('is-ab'));
  if(!same) return;
  box.querySelectorAll('.nx-ayah').forEach(el=>{
    const n = Number(el.dataset.aya);
    if(n >= ab.a && n <= ab.b) el.classList.add('is-ab');
  });
}
function nxWarshAbPaint(){
  const ab = nxWA.ab;
  const on = !!(ab && nxWA.loaded);
  const btn = document.getElementById('nxWarshApRep');
  if(btn){ btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  const chip = document.getElementById('nxWarshApAb');
  if(chip){
    if(on){ chip.textContent = (ab.done + 1) + '/' + ab.max; chip.classList.remove('hidden'); }
    else chip.classList.add('hidden');
  }
  nxWarshAbMark();
  nxWarshRepPaint();
}
function nxWarshRepBounds(s){
  const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
  nxWarshRep.n = Math.max(1, Math.min(20, Math.round(Number(nxWarshRep.n) || 3)));
  nxWarshRep.a = Math.max(lo, Math.min(hi, Math.round(Number(nxWarshRep.a) || lo)));
  nxWarshRep.b = Math.max(nxWarshRep.a, Math.min(hi, Math.round(Number(nxWarshRep.b) || nxWarshRep.a)));
  return {lo: lo, hi: hi};
}
function nxWarshRepPaint(){
  const s = nxWarshSuraByNo(nxWarshCur);
  const su = document.getElementById('nxWarshRepSura');
  if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
  const aEl = document.getElementById('nxWarshRepA'), bEl = document.getElementById('nxWarshRepB'), nEl = document.getElementById('nxWarshRepN');
  if(aEl) aEl.textContent = String(nxWarshRep.a);
  if(bEl) bEl.textContent = String(nxWarshRep.b);
  if(nEl) nEl.textContent = String(nxWarshRep.n);
  const info = document.getElementById('nxWarshRepInfo');
  if(info){
    if(nxWA.ab) info.textContent = 'التكرار جارٍ: من الآية ' + nxWA.ab.a + ' إلى ' + nxWA.ab.b + ' — ' + (nxWA.ab.done + 1) + '/' + nxWA.ab.max;
    else if(nxWarshRep.b === nxWarshRep.a) info.textContent = 'اختر آية النهاية (ب) بعد آية البداية (أ)';
    else info.textContent = 'يُعاد المقطع ' + nxWarshRep.n + ' مرة ثم تستمر التلاوة';
  }
  const go = document.getElementById('nxWarshRepGo');
  if(go){ go.textContent = nxWA.ab ? 'إيقاف التكرار' : 'ابدأ التكرار'; go.classList.toggle('is-stop', !!nxWA.ab); }
}
function nxWarshRepOpen(){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  nxWarshIndexClose();
  nxWarshReadsClose();
  nxWarshHifzClose();
  if(nxWA.ab){
    nxWarshRep = { a: nxWA.ab.a, b: nxWA.ab.b, n: nxWA.ab.max };
  } else {
    const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
    let a = Number(nxWarshSel || nxWA.cur) || lo;
    a = Math.max(lo, Math.min(hi, a));
    let b = Math.min(hi, a + 1);
    if(b < a) b = a;
    nxWarshRep = { a: a, b: b, n: nxWarshRep.n || 3 };
  }
  nxWarshRepPaint();
  const p = document.getElementById('nxWarshRep');
  if(p) p.classList.remove('hidden');
}
function nxWarshRepClose(){
  const p = document.getElementById('nxWarshRep');
  if(p) p.classList.add('hidden');
}
function nxWarshRepStep(which, d){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  const bd = nxWarshRepBounds(s);
  if(which === 'n') nxWarshRep.n = Math.max(1, Math.min(20, nxWarshRep.n + d));
  else if(which === 'a'){ nxWarshRep.a = Math.max(bd.lo, Math.min(bd.hi, nxWarshRep.a + d)); if(nxWarshRep.b < nxWarshRep.a) nxWarshRep.b = nxWarshRep.a; }
  else if(which === 'b') nxWarshRep.b = Math.max(nxWarshRep.a, Math.min(bd.hi, nxWarshRep.b + d));
  if(nxWA.ab){ nxWA.ab.a = nxWarshRep.a; nxWA.ab.b = nxWarshRep.b; nxWA.ab.max = nxWarshRep.n; nxWarshAbPaint(); }
  nxWarshRepPaint();
}
function nxWarshRepStart(){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  if(nxWHf){ nxWHf = null; nxWarshHifzPaint(); }
  nxWarshRepBounds(s);
  const rep = { a: nxWarshRep.a, b: nxWarshRep.b, n: nxWarshRep.n };
  const surah = s.no;
  const readId = nxWarshReadId();
  const r = nxWarshReadById(readId);
  if(!r) return;
  if(!nxWarshReadHasSurah(r, surah)){ showToast('سورة ' + nxWarshSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  nxWarshTiming(readId, surah).then(list=>{
    if(nxWarshCur !== surah) return;
    if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — التكرار يحتاج التوقيت'); return; }
    const x = list.find(v=>v.a === rep.a);
    const y = list.find(v=>v.a === rep.b);
    if(!x || !y) return;
    if(nxWA.loaded && nxWA.surah === surah && nxWA.read === readId && nxWA.timing && nxWA.timing.length){
      nxWA.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
      nxWarshAudioSeekTo(x.s);
      nxWarshRecAyah(rep.a);
      nxWarshAbPaint();
      nxWarshAudioResume();
    } else {
      if(!nxWarshAudioLoad(readId, surah, true, rep.a)) return;
      nxWA.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
      nxWarshAbPaint();
    }
    nxWarshRepClose();
  });
}
function nxWarshRepToggle(){
  if(nxWA.ab){ nxWA.ab = null; nxWarshAbPaint(); return; }
  nxWarshRepStart();
}

/* ---------- v73 : تكرار كل آية للحفظ (تلاوة السورة آية بآية مع تكرار كل آية) ---------- */
let nxWarshHifz = { n: 3, p: 2 };
let nxWHf = null;
function nxWarshHifzCfg(){
  const c = state.nx.warshHifz;
  if(c && typeof c === 'object'){
    const n = Math.round(Number(c.n)), p = Math.round(Number(c.p));
    if(isFinite(n) && n >= 1 && n <= 10) nxWarshHifz.n = n;
    if(isFinite(p) && p >= 0 && p <= 10) nxWarshHifz.p = p;
  }
  return nxWarshHifz;
}
function nxWarshHifzSave(){
  state.nx.warshHifz = { n: nxWarshHifz.n, p: nxWarshHifz.p };
  saveState();
}
function nxWarshHifzPaint(){
  const hf = nxWHf;
  const btn = document.getElementById('nxWarshApHifz');
  if(btn){ btn.classList.toggle('is-on', !!hf); btn.setAttribute('aria-pressed', hf ? 'true' : 'false'); }
  const chip = document.getElementById('nxWarshApHf');
  if(chip){
    if(hf && nxWA.loaded && nxWA.surah === nxWarshCur){ chip.textContent = Math.min(hf.done + 1, hf.n) + '/' + hf.n; chip.classList.remove('hidden'); }
    else chip.classList.add('hidden');
  }
  const s = nxWarshSuraByNo(nxWarshCur);
  const su = document.getElementById('nxWarshHifzSura');
  if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
  const nEl = document.getElementById('nxWarshHifzN'), pEl = document.getElementById('nxWarshHifzP');
  if(nEl) nEl.textContent = String(nxWarshHifz.n);
  if(pEl) pEl.textContent = String(nxWarshHifz.p);
  const info = document.getElementById('nxWarshHifzInfo');
  if(info){
    if(hf){
      if(hf.wait) info.textContent = 'توقف قصير…';
      else info.textContent = 'الآية ' + hf.aya + ' — التكرار ' + Math.min(hf.done + 1, hf.n) + '/' + hf.n + (hf.p ? ' — توقف ' + hf.p + ' ثانية' : '');
    } else {
      info.textContent = 'تُعاد كل آية ' + nxWarshHifz.n + ' مرات' + (nxWarshHifz.p ? ' مع توقف ' + nxWarshHifz.p + ' ثانية قبل الانتقال إلى الآية التالية' : ' ثم تُقرأ الآية التالية مباشرة');
    }
  }
  const go = document.getElementById('nxWarshHifzGo');
  if(go){ go.textContent = hf ? 'إيقاف الحفظ' : 'ابدأ الحفظ'; go.classList.toggle('is-stop', !!hf); }
}
function nxWarshHifzOpen(){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  nxWarshIndexClose();
  nxWarshReadsClose();
  nxWarshRepClose();
  nxWarshHifzCfg();
  nxWarshHifzPaint();
  const p = document.getElementById('nxWarshHifz');
  if(p) p.classList.remove('hidden');
}
function nxWarshHifzClose(){
  const p = document.getElementById('nxWarshHifz');
  if(p) p.classList.add('hidden');
}
function nxWarshHifzStep(which, d){
  nxWarshHifzCfg();
  if(which === 'n') nxWarshHifz.n = Math.max(1, Math.min(10, nxWarshHifz.n + d));
  else if(which === 'p') nxWarshHifz.p = Math.max(0, Math.min(10, nxWarshHifz.p + d));
  if(nxWHf){ nxWHf.n = nxWarshHifz.n; nxWHf.p = nxWarshHifz.p; }
  nxWarshHifzSave();
  nxWarshHifzPaint();
}
function nxWarshHifzReset(aya){
  const hf = nxWHf;
  if(!hf) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
  if(aya) hf.aya = Number(aya);
  nxWarshHifzPaint();
}
function nxWarshHifzSeek(){
  const hf = nxWHf;
  if(!hf) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
  const cur = nxWarshTimingAyah(nxWA.timing, nxWAudio ? nxWAudio.currentTime : 0);
  if(cur) hf.aya = cur;
  nxWarshHifzPaint();
}
function nxWarshHifzPlay(){
  const hf = nxWHf;
  if(!hf || !hf.wait) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.fin = 0;
  const x = (nxWA.timing || []).find(v=>v.a === hf.aya);
  if(x){ nxWarshAudioSeekTo(x.s); hf.hold = Date.now() + 900; }
  nxWarshHifzPaint();
}
function nxWarshHifzWait(seekTo, aya, pause, resetDone){
  const hf = nxWHf;
  if(!hf) return;
  const tok = hf.tok = (hf.tok || 0) + 1;
  hf.wait = true;
  const a = nxWAudio;
  if(a) a.pause();
  nxWarshHifzPaint();
  setTimeout(()=>{
    if(nxWHf !== hf || hf.tok !== tok || !nxWA.loaded) return;
    hf.wait = false;
    if(resetDone) hf.done = 0;
    hf.aya = Number(aya); hf.fin = 0;
    if(seekTo != null){ nxWarshAudioSeekTo(seekTo); hf.hold = Date.now() + 900; }
    nxWarshRecAyah(hf.aya);
    nxWarshHifzPaint();
    nxWarshAudioResume();
  }, Math.max(0, Number(pause) || 0) * 1000);
}
function nxWarshHifzTick(a){
  const hf = nxWHf, list = nxWA.timing;
  if(!hf || hf.wait || !list || !list.length) return;
  if(hf.hold && Date.now() < hf.hold) return;
  const idx = list.findIndex(v=>v.a === hf.aya);
  if(idx < 0){
    const cur = nxWarshTimingAyah(list, a.currentTime);
    if(cur){ hf.aya = cur; hf.done = 0; hf.fin = 0; nxWarshHifzPaint(); }
    return;
  }
  const x = list[idx];
  if(a.currentTime < x.e - 0.05) return;
  if(hf.fin !== x.a){ hf.fin = x.a; hf.done++; nxWarshHifzPaint(); }
  if(hf.done < hf.n){ nxWarshHifzWait(x.s, x.a, hf.p, false); return; }
  if(idx >= list.length - 1){
    nxWHf = null;
    nxWarshHifzPaint();
    showToast('تمّ حفظ السورة ✓');
    nxWarshAudioPaintState();
    return;
  }
  const nxt = list[idx + 1];
  nxWarshHifzWait(nxt.s, nxt.a, hf.p, true);
}
function nxWarshHifzStart(){
  const s = nxWarshSuraByNo(nxWarshCur);
  if(!s) return;
  nxWarshHifzCfg();
  const surah = s.no;
  const readId = nxWarshReadId();
  const r = nxWarshReadById(readId);
  if(!r) return;
  if(!nxWarshReadHasSurah(r, surah)){ showToast('سورة ' + nxWarshSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
  const start = Math.max(lo, Math.min(hi, Number(nxWarshSel || nxWA.cur) || lo));
  nxWarshTiming(readId, surah).then(list=>{
    if(nxWarshCur !== surah || !nxWarshList) return;
    if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — الحفظ يحتاج التوقيت'); return; }
    const hit = list.find(v=>v.a === start) || list[0];
    const st = { n: nxWarshHifz.n, p: nxWarshHifz.p, done: 0, aya: hit.a, fin: 0, wait: false, tok: 0, hold: 0 };
    if(nxWA.loaded && nxWA.surah === surah && nxWA.read === readId && nxWA.timing && nxWA.timing.length){
      if(nxWA.ab){ nxWA.ab = null; nxWarshAbPaint(); }
      nxWHf = st;
      nxWarshAudioSeekTo(hit.s);
      nxWarshRecAyah(hit.a);
      st.hold = Date.now() + 900;
      nxWarshHifzPaint();
      nxWarshAudioResume();
    } else {
      if(!nxWarshAudioLoad(readId, surah, true, hit.a)) return;
      nxWHf = st;
      st.hold = Date.now() + 1200;
      nxWarshHifzPaint();
    }
    nxWarshHifzClose();
  });
}
function nxWarshHifzToggle(){
  if(nxWHf){ nxWHf = null; nxWarshHifzPaint(); nxWarshAudioPaintState(); return; }
  nxWarshHifzStart();
}

/* ---------- v72 : المصحف النصي برواية حفص عن عاصم + تلاوة الشيوخ (clone du lecteur ورش v69-v71) ---------- */
const NX_HAFS_DATA_URL = 'hafs/data/hafsData_v18.json';
const NX_HAFS_HIZB = [[1,1],[2,75],[2,142],[2,203],[2,253],[3,15],[3,93],[3,171],[4,24],[4,88],[4,148],[5,27],[5,82],[6,36],[6,111],[7,1],[7,88],[7,171],[8,41],[9,34],[9,93],[10,26],[11,6],[11,84],[12,53],[13,19],[15,1],[16,51],[17,1],[17,99],[18,75],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,56],[28,51],[29,46],[31,22],[33,31],[34,24],[36,28],[37,145],[39,32],[40,41],[41,47],[43,24],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
let nxHafsAyat = null;
let nxHafsList = null;
let nxHafsCur = 0;
let nxHafsSel = 0;
let nxHafsLoadP = null;
let nxHafsKeyBound = false;
let nxHafsIx = 'sura';
let nxHafsIxData = null;

function nxHafsFontSize(){
  const f = Number(state.nx.hafsFont);
  return (isFinite(f) && f >= 20 && f <= 44) ? f : 28;
}
function nxHafsApplyFont(){
  const art = document.getElementById('nxHafsSura');
  if(art) art.style.setProperty('--nx-hafs-fs', nxHafsFontSize() + 'px');
  const lbl = document.getElementById('nxHafsFontVal');
  if(lbl) lbl.textContent = String(nxHafsFontSize());
}
function nxHafsStepFont(d){
  state.nx.hafsFont = Math.max(20, Math.min(44, nxHafsFontSize() + d));
  saveState();
  nxHafsApplyFont();
}
function nxHafsLoad(){
  if(nxHafsList) return Promise.resolve(nxHafsList);
  if(nxHafsLoadP) return nxHafsLoadP;
  nxHafsLoadP = fetch(NX_HAFS_DATA_URL)
    .then(res=>{ if(!res.ok) throw new Error('hafs ' + res.status); return res.json(); })
    .then(data=>{
      if(!Array.isArray(data)) throw new Error('hafs data');
      nxHafsAyat = data.slice();
      const map = new Map();
      for(const v of nxHafsAyat){
        const no = Number(v.sora);
        let s = map.get(no);
        if(!s){ s = {no, name: String(v.sora_name_ar || '').trim(), ayat: []}; map.set(no, s); }
        s.ayat.push(v);
      }
      nxHafsList = Array.from(map.values()).sort((a, b)=>a.no - b.no);
      for(const s of nxHafsList){
        s.ayat.sort((a, b)=>Number(a.aya_no) - Number(b.aya_no));
        s.count = s.ayat.length;
        s.firstPage = String(s.ayat[0].page);
        s.lastPage = String(s.ayat[s.ayat.length - 1].page);
      }
      nxHafsRenderIndex();
      return nxHafsList;
    })
    .catch(err=>{ nxHafsLoadP = null; throw err; });
  return nxHafsLoadP;
}
function nxHafsSuraByNo(no){ return nxHafsList ? (nxHafsList.find(s=>s.no === Number(no)) || null) : null; }
function nxHafsMeta(s){
  const pages = s.firstPage === s.lastPage ? 'صفحة ' + s.firstPage : 'صفحات ' + s.firstPage + '–' + s.lastPage;
  return s.count + ' آية • ' + pages;
}
function nxHafsSetState(loading, msg){
  const box = document.getElementById('nxHafsState');
  if(!box) return;
  box.classList.remove('hidden');
  box.classList.toggle('is-loading', !!loading);
  const txt = document.getElementById('nxHafsStateTxt');
  if(txt) txt.textContent = msg || '';
  const retry = document.getElementById('nxHafsRetry');
  if(retry) retry.classList.toggle('hidden', !!loading);
  if(loading){
    const art = document.getElementById('nxHafsSura');
    if(art) art.classList.add('hidden');
    const pn = document.getElementById('nxHafsPn');
    if(pn) pn.classList.add('hidden');
    nxHafsBar(false);
  }
}
function nxHafsKey(e){
  if(e.key !== 'Escape') return;
  const ov = document.getElementById('nxHafs');
  if(!ov || ov.classList.contains('hidden')) return;
  const rd = document.getElementById('nxHafsReads');
  if(rd && !rd.classList.contains('hidden')){ nxHafsReadsClose(); return; }
  const rp = document.getElementById('nxHafsRep');
  if(rp && !rp.classList.contains('hidden')){ nxHafsRepClose(); return; }
  const hz = document.getElementById('nxHafsHifz');
  if(hz && !hz.classList.contains('hidden')){ nxHafsHifzClose(); return; }
  const idx = document.getElementById('nxHafsIndex');
  if(idx && !idx.classList.contains('hidden')) nxHafsIndexClose();
  else nxHafsClose();
}
async function nxHafsOpen(sura){
  const ov = document.getElementById('nxHafs');
  if(!ov) return;
  if(nxQCur && nxQAudio && !nxQAudio.paused) nxQuranStop();
  if(nxWA.loaded) nxWarshAudioStop();
  if(!nxHafsKeyBound){ document.addEventListener('keydown', nxHafsKey); nxHafsKeyBound = true; }
  ov.classList.remove('hidden');
  document.body.classList.add('nx-hafs-open');
  nxHafsIndexClose();
  nxHafsReadsClose();
  if(!nxHafsList) nxHafsSetState(true, 'جارٍ تحميل نص المصحف…');
  try{
    await nxHafsLoad();
  }catch(err){
    nxHafsSetState(false, 'تعذّر تحميل نص المصحف. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.');
    return;
  }
  const wanted = Number(sura) || Number(state.nx.hafsSura) || 1;
  nxHafsShow(nxHafsSuraByNo(wanted) ? wanted : 1);
}
function nxHafsShow(no, opts){
  const s = nxHafsSuraByNo(no);
  if(!s) return;
  nxHafsCur = s.no;
  nxHafsSel = 0;
  state.nx.hafsSura = s.no;
  saveState();
  document.getElementById('nxHafsTitle').textContent = 'سورة ' + s.name;
  document.getElementById('nxHafsSub').textContent = nxHafsMeta(s) + ' — رواية حفص عن عاصم';
  const art = document.getElementById('nxHafsSura');
  art.innerHTML =
    '<div class="nx-hafs-sura-head">' +
      '<span class="nx-hafs-sura-line" aria-hidden="true"></span>' +
      '<div class="nx-hafs-sura-mid">' +
        '<h3 class="nx-hafs-sura-name">سورة ' + nxEsc(s.name) + '</h3>' +
        '<p class="nx-hafs-sura-meta">' + nxEsc(nxHafsMeta(s)) + '</p>' +
        '<div class="nx-hafs-font" role="group" aria-label="حجم خط المصحف">' +
          '<button type="button" class="nx-hafs-font-btn" onclick="nxHafsStepFont(2)" aria-label="تكبير الخط">+</button>' +
          '<span class="nx-hafs-font-val" id="nxHafsFontVal">' + nxHafsFontSize() + '</span>' +
          '<button type="button" class="nx-hafs-font-btn" onclick="nxHafsStepFont(-2)" aria-label="تصغير الخط">−</button>' +
        '</div>' +
      '</div>' +
      '<span class="nx-hafs-sura-line" aria-hidden="true"></span>' +
    '</div>' +
    '<div class="nx-hafs-text" id="nxHafsText" lang="ar" dir="rtl">' +
      s.ayat.map(v=>'<span role="button" tabindex="0" class="nx-ayah" data-aya="' + Number(v.aya_no) + '" aria-pressed="false" onclick="nxHafsPick(' + Number(v.aya_no) + ')" onkeydown="nxHafsAyahKey(event,' + Number(v.aya_no) + ')">' + nxEsc(v.aya_text) + '</span>').join('\n') +
    '</div>';
  art.classList.remove('hidden');
  document.getElementById('nxHafsState').classList.add('hidden');
  document.getElementById('nxHafsPn').classList.remove('hidden');
  nxHafsApplyFont();
  nxHafsPaintNav();
  nxHafsBar(false);
  nxHafsMarkIndex();
  const sc = document.getElementById('nxHafsScroll');
  if(sc) sc.scrollTop = 0;
  nxHafsAudioOnShow(s.no, opts);
  nxHafsAbPaint();
}
function nxHafsBar(show){
  const bar = document.getElementById('nxHafsBar');
  const ov = document.getElementById('nxHafs');
  if(bar) bar.classList.toggle('hidden', !show);
  if(ov) ov.classList.toggle('nx-hafs-sel', !!show);
}
function nxHafsPick(ayaNo){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  const no = Number(ayaNo);
  const v = s.ayat.find(a=>Number(a.aya_no) === no);
  if(!v) return;
  nxHafsSel = no;
  const box = document.getElementById('nxHafsText');
  if(box){
    box.querySelectorAll('.nx-ayah').forEach(b=>{
      const on = Number(b.dataset.aya) === no;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  nxHafsBar(true);
  const ref = document.getElementById('nxHafsRef');
  if(ref) ref.textContent = 'سورة ' + s.name + ' • الآية ' + no;
  const prev = document.getElementById('nxHafsAyaPrev');
  if(prev) prev.disabled = no <= Number(s.ayat[0].aya_no);
  const next = document.getElementById('nxHafsAyaNext');
  if(next) next.disabled = no >= Number(s.ayat[s.ayat.length - 1].aya_no);
  nxHafsAudioFollow(no);
}
function nxHafsAyahKey(e, ayaNo){
  if(e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  nxHafsPick(ayaNo);
}
function nxHafsStepAya(d){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s || !nxHafsSel) return;
  const i = s.ayat.findIndex(a=>Number(a.aya_no) === nxHafsSel);
  const t = s.ayat[i + d];
  if(!t) return;
  nxHafsPick(Number(t.aya_no));
  const el = document.querySelector('#nxHafsText .nx-ayah[data-aya="' + Number(t.aya_no) + '"]');
  if(el && el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
}
function nxHafsCopy(){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s || !nxHafsSel) return;
  const v = s.ayat.find(a=>Number(a.aya_no) === nxHafsSel);
  if(!v) return;
  const text = v.aya_text;
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(()=>showToast('تم نسخ الآية ✓')).catch(()=>nxFallbackCopy(text));
  else nxFallbackCopy(text);
}
function nxHafsStep(d){
  if(!nxHafsList) return;
  const i = nxHafsList.findIndex(s=>s.no === nxHafsCur);
  const t = nxHafsList[i + d];
  if(t) nxHafsShow(t.no);
}
function nxHafsPaintNav(){
  const i = nxHafsList ? nxHafsList.findIndex(s=>s.no === nxHafsCur) : -1;
  const prev = i > 0 ? nxHafsList[i - 1] : null;
  const next = nxHafsList && i >= 0 ? (nxHafsList[i + 1] || null) : null;
  const bp = document.getElementById('nxHafsPrev');
  const bn = document.getElementById('nxHafsNext');
  if(bp){ bp.disabled = !prev; bp.querySelector('.nx-hafs-pn-name').textContent = prev ? 'سورة ' + prev.name : '—'; }
  if(bn){ bn.disabled = !next; bn.querySelector('.nx-hafs-pn-name').textContent = next ? 'سورة ' + next.name : '—'; }
}
function nxHafsIxBuild(){
  if(nxHafsIxData || !nxHafsAyat || !nxHafsList) return nxHafsIxData;
  const ord = nxHafsAyat.slice().sort((a, b)=>(Number(a.sora) - Number(b.sora)) || (Number(a.aya_no) - Number(b.aya_no)));
  const ref = v=>[Number(v.sora), Number(v.aya_no)];
  const pg = v=>{ const p = String(v.page).split('-'); return [parseInt(p[0], 10) || 1, parseInt(p[p.length - 1], 10) || 1]; };
  const label = r=>{ const s = nxHafsSuraByNo(r[0]); return (s ? s.name : ('سورة ' + r[0])) + ' ' + r[1]; };
  const juz = [];
  for(let j=1;j<=30;j++){
    const first = ord.find(v=>Number(v.jozz) === j);
    if(!first) continue;
    let last = first;
    for(const v of ord){ if(Number(v.jozz) === j) last = v; }
    juz.push({n: j, ref: ref(first), s: label(ref(first)), e: label(ref(last))});
  }
  const hizb = [];
  for(let k=0;k<NX_HAFS_HIZB.length;k++){
    const r = NX_HAFS_HIZB[k];
    const i = ord.findIndex(v=>Number(v.sora) === r[0] && Number(v.aya_no) === r[1]);
    if(i < 0) continue;
    const nx = k + 1 < NX_HAFS_HIZB.length ? NX_HAFS_HIZB[k + 1] : null;
    let end = ref(ord[ord.length - 1]);
    if(nx){
      const j = ord.findIndex(v=>Number(v.sora) === nx[0] && Number(v.aya_no) === nx[1]);
      if(j > 0) end = ref(ord[j - 1]);
    }
    hizb.push({n: k + 1, ref: r.slice(), s: label(r), e: label(end)});
  }
  const pages = [];
  for(let p=1;p<=604;p++){
    const v = ord.find(x=>{ const q = pg(x); return q[0] <= p && q[1] >= p; });
    pages.push(v ? ref(v) : (pages.length ? pages[pages.length - 1] : [1, 1]));
  }
  nxHafsIxData = {juz: juz, hizb: hizb, pages: pages};
  return nxHafsIxData;
}
function nxHafsIxRow(n, num, name, sub, act){
  return '<button type="button" class="nx-hafs-su" data-n="' + n + '" onclick="' + act + '">' +
    '<span class="nx-hafs-su-num">' + num + '</span>' +
    '<span class="nx-hafs-su-main"><span class="nx-hafs-su-name">' + nxEsc(name) + '</span><span class="nx-hafs-su-sub">' + nxEsc(sub) + '</span></span>' +
    '<svg class="nx-hafs-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
  '</button>';
}
function nxHafsRenderIndex(){
  const list = document.getElementById('nxHafsIndexList');
  if(!list || !nxHafsList) return;
  const tab = nxHafsIx || 'sura';
  const p = document.getElementById('nxHafsIndex');
  if(p) p.querySelectorAll('.nx-ix-tab').forEach(b=>{ const on = b.dataset.ix === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  const tot = document.getElementById('nxHafsIndexTotal');
  if(tab === 'sura'){
    list.innerHTML = nxHafsList.map(s=>
      '<button type="button" class="nx-hafs-su" data-sura="' + s.no + '" onclick="nxHafsPickSura(' + s.no + ')">' +
        '<span class="nx-hafs-su-num">' + s.no + '</span>' +
        '<span class="nx-hafs-su-main"><span class="nx-hafs-su-name">' + nxEsc(s.name) + '</span><span class="nx-hafs-su-sub">' + nxEsc(nxHafsMeta(s)) + '</span></span>' +
        '<svg class="nx-hafs-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>'
    ).join('');
    if(tot) tot.textContent = nxHafsList.length + ' سورة • ' + nxHafsAyat.length + ' آية';
    return;
  }
  const d = nxHafsIxBuild();
  if(!d) return;
  if(tab === 'juz'){
    list.innerHTML = d.juz.map(j=>nxHafsIxRow(j.n, j.n, 'الجزء ' + j.n, j.s + ' – ' + j.e, 'nxHafsPickIx(' + j.n + ')')).join('');
    if(tot) tot.textContent = d.juz.length + ' جزءاً';
  } else if(tab === 'hizb'){
    list.innerHTML = d.hizb.map(h=>nxHafsIxRow(h.n, h.n, 'الحزب ' + h.n, h.s + ' – ' + h.e, 'nxHafsPickIx(' + h.n + ')')).join('');
    if(tot) tot.textContent = d.hizb.length + ' حزباً';
  } else {
    list.innerHTML = d.pages.map((r, i)=>nxHafsIxRow(i + 1, i + 1, 'الصفحة ' + (i + 1), (nxHafsSuraByNo(r[0]) ? nxHafsSuraByNo(r[0]).name : ('سورة ' + r[0])) + ' • الآية ' + r[1], 'nxHafsPickIx(' + (i + 1) + ')')).join('');
    if(tot) tot.textContent = d.pages.length + ' صفحة';
  }
}
function nxHafsMarkIndex(){
  const list = document.getElementById('nxHafsIndexList');
  if(!list) return;
  const tab = nxHafsIx || 'sura';
  if(tab === 'sura'){
    list.querySelectorAll('.nx-hafs-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.sura) === nxHafsCur));
    return;
  }
  const d = nxHafsIxBuild();
  if(!d) return;
  const aya = Number(nxHafsSel) || ((nxHA.loaded && nxHA.surah === nxHafsCur && nxHA.cur) ? Number(nxHA.cur) : 1);
  const k = nxHafsCur * 1000 + aya;
  let cur = 0;
  if(tab === 'juz' || tab === 'hizb'){
    const arr = tab === 'juz' ? d.juz : d.hizb;
    for(const x of arr){ if(x.ref[0] * 1000 + x.ref[1] <= k) cur = x.n; else break; }
  } else if(tab === 'page'){
    const s = nxHafsSuraByNo(nxHafsCur);
    const v = s ? s.ayat.find(x=>Number(x.aya_no) === aya) : null;
    if(v) cur = Math.max(1, Math.min(604, parseInt(String(v.page).split('-')[0], 10) || 1));
  }
  list.querySelectorAll('.nx-hafs-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.n) === cur));
}
function nxHafsIxTab(tab){
  if(tab !== 'sura' && tab !== 'juz' && tab !== 'hizb' && tab !== 'page') return;
  nxHafsIx = tab;
  nxHafsRenderIndex();
  nxHafsMarkIndex();
  const sc = document.getElementById('nxHafsIndexList');
  if(sc){
    sc.scrollTop = 0;
    const cur = sc.querySelector('.is-cur');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
  }
}
function nxHafsPickIx(n){
  const no = Number(n);
  const d = nxHafsIxBuild();
  if(!d) return;
  const tab = nxHafsIx || 'sura';
  let r = null;
  if(tab === 'juz'){ const x = d.juz.find(v=>v.n === no); if(x) r = x.ref; }
  else if(tab === 'hizb'){ const x = d.hizb.find(v=>v.n === no); if(x) r = x.ref; }
  else if(tab === 'page'){ r = d.pages[no - 1] || null; }
  if(!r) return;
  nxHafsJump(r[0], r[1]);
}
function nxHafsJump(sura, aya){
  const no = Number(sura), a = Number(aya);
  if(!nxHafsSuraByNo(no)) return;
  nxHafsIndexClose();
  if(nxHafsCur !== no) nxHafsShow(no);
  nxHafsSel = a;
  requestAnimationFrame(()=>{
    const box = document.getElementById('nxHafsText');
    const el = box ? box.querySelector('.nx-ayah[data-aya="' + a + '"]') : null;
    if(!el) return;
    box.querySelectorAll('.nx-ayah.is-sel').forEach(x=>{ x.classList.remove('is-sel'); x.setAttribute('aria-pressed', 'false'); });
    el.classList.add('is-sel');
    el.setAttribute('aria-pressed', 'true');
    if(el.scrollIntoView) el.scrollIntoView({block: 'center'});
    el.classList.add('is-jump');
    setTimeout(()=>{ el.classList.remove('is-jump'); }, 2200);
  });
}
function nxHafsIndexToggle(){
  const p = document.getElementById('nxHafsIndex');
  if(!p || !nxHafsList) return;
  if(p.classList.contains('hidden')){
    nxHafsReadsClose();
    nxHafsRepClose();
    nxHafsHifzClose();
    nxHafsMarkIndex();
    p.classList.remove('hidden');
    const cur = p.querySelector('.nx-hafs-su.is-cur');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
  } else p.classList.add('hidden');
}
function nxHafsIndexClose(){
  const p = document.getElementById('nxHafsIndex');
  if(p) p.classList.add('hidden');
}
function nxHafsPickSura(no){
  nxHafsIndexClose();
  nxHafsShow(no);
}
function nxHafsClose(){
  const ov = document.getElementById('nxHafs');
  if(!ov) return;
  ov.classList.add('hidden');
  ov.classList.remove('nx-hafs-sel');
  document.body.classList.remove('nx-hafs-open');
  nxHafsHifzClose();
  nxHafsSel = 0;
  nxHafsAudioStop();
  nxHafsReadsClose();
  nxHafsRepClose();
}

/* ---------- v70 : تلاوة المصحف النصي (ورش) — توقيت الآيات عبر mp3quran.net ---------- */
const NX_HAFS_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';
const NX_HAFS_AUDIO_READS = [
  {id:123,name:'مشاري العفاسي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/'},
  {id:54,name:'عبدالرحمن السديس',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/'},
  {id:31,name:'سعود الشريم',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/saud-shuraim/r1/'},
  {id:102,name:'ماهر المعيقلي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/'},
  {id:51,name:'عبدالباسط عبدالصمد',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/'},
  {id:118,name:'محمود خليل الحصري',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/'},
  {id:112,name:'محمد صديق المنشاوي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/'},
  {id:5,name:'أحمد بن علي العجمي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/'},
  {id:30,name:'سعد الغامدي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/'},
  {id:62,name:'عبدالله عواد الجهني',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/'},
  {id:92,name:'ياسر الدوسري',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/yasser-dosari/r1/'},
  {id:74,name:'علي بن عبدالرحمن الحذيفي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/'},
  {id:43,name:'صلاح البدير',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/salah-budair/r1/'},
  {id:20,name:'خالد الجليل',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/khalid-jalil/r1/'},
  {id:4,name:'شيخ أبو بكر الشاطري',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/abubakr-shatri/r1/'},
  {id:12,name:'إدريس أبكر',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/idrees-abkar/r1/'},
  {id:76,name:'علي جابر',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/ali-jaber/r1/'},
  {id:86,name:'ناصر القطامي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/nasser-qatami/r1/'},
  {id:81,name:'فارس عباد',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/fares-abbad/r1/'},
  {id:217,name:'بندر بليله',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/bandar-baleela/r1/'},
  {id:89,name:'هاني الرفاعي',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/hani-rifai/r1/'},
  {id:46,name:'صلاح بو خاطر',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/salah-bukhatir/r1/'},
  {id:109,name:'محمد أيوب',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/'},
  {id:121,name:'محمود علي البنا',riwaya:'حفص عن عاصم',server:'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/'}
];
let nxHAudio = null;
let nxHA = { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null };
let nxHafsRep = { a: 1, b: 1, n: 3 };
const nxHTimingCache = new Map();

function nxHafsReadById(id){ return NX_HAFS_AUDIO_READS.find(r=>r.id === Number(id)) || null; }
function nxHafsReadId(){
  const id = Number(state.nx.hafsRead);
  return nxHafsReadById(id) ? id : NX_HAFS_AUDIO_READS[0].id;
}
function nxHafsReadHasSurah(r, no){ return !!r && (!r.surahs || r.surahs.indexOf(Number(no)) >= 0); }
function nxHafsReadNextSurah(r, no){
  const n = Number(no);
  if(!r) return null;
  if(!r.surahs) return n < 114 ? n + 1 : null;
  for(const s of r.surahs){ if(s > n) return s; }
  return null;
}
function nxHafsSuraName(no){
  const s = nxHafsSuraByNo(no);
  return s ? s.name : ('سورة ' + no);
}
function nxHafsTiming(readId, surah){
  const key = readId + ':' + surah;
  if(nxHTimingCache.has(key)) return Promise.resolve(nxHTimingCache.get(key));
  const url = NX_HAFS_TIMING_API + '?surah=' + Number(surah) + '&read=' + Number(readId);
  return fetch(url)
    .then(res=>{ if(!res.ok) throw new Error('timing ' + res.status); return res.json(); })
    .then(data=>{
      const list = (Array.isArray(data) ? data : [])
        .map(x=>({a: Number(x && x.ayah), s: Number(x && x.start_time) / 1000, e: Number(x && x.end_time) / 1000}))
        .filter(x=>x.a >= 1 && isFinite(x.s) && isFinite(x.e))
        .sort((p, q)=>p.a - q.a);
      nxHTimingCache.set(key, list);
      return list;
    })
    .catch(()=>[]);
}
function nxHafsTimingAyah(list, t){
  if(!list || !list.length || t < list[0].s) return 0;
  let lo = 0, hi = list.length - 1, ans = 0;
  while(lo <= hi){
    const m = (lo + hi) >> 1;
    if(list[m].s <= t){ ans = m; lo = m + 1; }
    else hi = m - 1;
  }
  return list[ans].a;
}
function nxHafsAudioEl(){
  if(nxHAudio) return nxHAudio;
  const a = new Audio();
  a.preload = 'metadata';
  a.addEventListener('timeupdate', nxHafsAudioTick);
  a.addEventListener('durationchange', nxHafsAudioPaintTime);
  a.addEventListener('loadedmetadata', nxHafsAudioMeta);
  a.addEventListener('play', nxHafsAudioPaintState);
  a.addEventListener('pause', nxHafsAudioPaintState);
  a.addEventListener('playing', ()=>{ nxHA.loading = false; nxHafsAudioPaintState(); });
  a.addEventListener('waiting', ()=>{ if(nxHA.loaded){ nxHA.loading = true; nxHafsAudioPaintState(); } });
  a.addEventListener('canplay', ()=>{ nxHA.loading = false; nxHafsAudioPaintState(); });
  a.addEventListener('ended', nxHafsAudioEnded);
  a.addEventListener('loadedmetadata', ()=>nxAudioApplyRate(a));
  a.addEventListener('play', ()=>nxAudioApplyRate(a));
  a.addEventListener('error', ()=>{
    if(!nxHA.loaded) return;
    nxHafsAudioStop();
    showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
  nxHafsMediaSession();
  nxHAudio = a;
  return a;
}
function nxHafsAudioSeekTo(sec){
  const a = nxHAudio;
  if(!a || !nxHA.loaded) return;
  const s = Math.max(0, Number(sec) || 0);
  if(a.readyState >= 1){ try{ a.currentTime = s; }catch(e){} nxHA.pendingSeek = null; }
  else nxHA.pendingSeek = s;
  nxHafsAudioPaintTime();
}
function nxHafsAudioMeta(){
  const a = nxHAudio;
  if(a && nxHA.pendingSeek != null){ try{ a.currentTime = nxHA.pendingSeek; }catch(e){} nxHA.pendingSeek = null; }
  nxHafsAudioPaintTime();
}
function nxHafsAudioPaintTime(){
  const a = nxHAudio;
  const on = !!(a && nxHA.loaded);
  const t = on ? a.currentTime : 0;
  const d = on && isFinite(a.duration) ? a.duration : 0;
  const pct = d ? Math.max(0, Math.min(100, t / d * 100)) : 0;
  const fill = document.getElementById('nxHafsApFill');
  if(fill) fill.style.width = pct.toFixed(2) + '%';
  const tm = document.getElementById('nxHafsApTime');
  if(tm) tm.textContent = d ? (nxFmtTime(t) + ' / ' + nxFmtTime(d)) : '0:00';
  const pr = document.getElementById('nxHafsApProg');
  if(pr) pr.setAttribute('aria-valuenow', String(Math.round(pct)));
}
function nxHafsAudioPaintState(){
  nxAudioPaintRates();
  const a = nxHAudio;
  const playing = !!(a && nxHA.loaded && a.src && !a.paused && !a.ended);
  const bar = document.getElementById('nxHafsAp');
  if(bar) bar.classList.toggle('is-loading', !!(nxHA.loaded && nxHA.loading));
  const btn = document.getElementById('nxHafsApPlay');
  if(btn){
    btn.innerHTML = playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY;
    btn.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة');
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }
  const nm = document.getElementById('nxHafsApRecName');
  if(nm){ const r = nxHafsReadById(nxHA.read || nxHafsReadId()); if(r) nm.textContent = r.name; }
  if('mediaSession' in navigator && nxHA.loaded){ try{ navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }catch(e){} }
}
function nxHafsRecAyah(no){
  const box = document.getElementById('nxHafsText');
  const next = Number(no) || 0;
  if(box && next !== nxHA.cur){ const p = box.querySelector('.nx-ayah.is-rec'); if(p) p.classList.remove('is-rec'); }
  nxHA.cur = next;
  if(!box || !next) return;
  const el = box.querySelector('.nx-ayah[data-aya="' + next + '"]');
  if(el && !el.classList.contains('is-rec')){
    el.classList.add('is-rec');
    if(el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
  }
}
function nxHafsAudioTick(){
  const a = nxHAudio;
  if(!a || !nxHA.loaded) return;
  nxHafsAudioPaintTime();
  if(nxHA.timing && nxHA.timing.length){
    const cur = nxHafsTimingAyah(nxHA.timing, a.currentTime);
    if(cur !== nxHA.cur) nxHafsRecAyah(cur);
    if(nxHA.ab) nxHafsAbTick(a);
    else if(nxHHf) nxHafsHifzTick(a);
  }
}
function nxHafsAudioLoad(readId, surah, autoplay, startAya){
  const r = nxHafsReadById(readId);
  const no = Number(surah);
  if(!r) return false;
  if(!nxHafsReadHasSurah(r, no)){ showToast('سورة ' + nxHafsSuraName(no) + ' غير متوفرة لدى ' + r.name); return false; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return false; }
  nxAudioBusStopAll('hafs');
  const a = nxHafsAudioEl();
  nxHA.read = r.id; nxHA.surah = no; nxHA.loaded = true; nxHA.loading = true; nxHA.timing = null; nxHA.pendingSeek = null;
  nxHA.startAya = Number(startAya) > 0 ? Number(startAya) : 0;
  nxHA.ab = null;
  nxHHf = null;
  state.nx.hafsRead = r.id; saveState();
  nxHafsRecAyah(0);
  nxHafsAbPaint();
  nxHafsHifzPaint();
  try{ a.pause(); }catch(e){}
  a.src = r.server + String(no).padStart(3, '0') + '.mp3';
  nxHafsMediaSet(r, no);
  nxHafsRecitersRender();
  nxHafsAudioPaintState();
  nxHafsAudioPaintTime();
  nxHafsTiming(r.id, no).then(list=>{
    if(!nxHA.loaded || nxHA.read !== r.id || nxHA.surah !== no) return;
    nxHA.timing = list;
    if(nxHA.startAya){
      const want = nxHA.startAya;
      nxHA.startAya = 0;
      const hit = list.find(x=>x.a === want);
      if(hit) nxHafsAudioSeekTo(hit.s);
      else if(!list.length && want > 1) showToast('توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
    }
    nxHafsAudioTick();
  });
  if(autoplay){
    const p = a.play();
    if(p && typeof p.catch === 'function') p.catch(err=>{
      if(err && err.name === 'AbortError') return;
      if(nxHA.read === r.id && nxHA.surah === no){ nxHA.loading = false; nxHafsAudioPaintState(); showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت'); }
    });
  } else {
    nxHA.loading = false;
    nxHafsAudioPaintState();
  }
  return true;
}
function nxHafsAudioToggle(){
  if(nxHA.loading) return;
  const readId = nxHafsReadId();
  const surah = nxHafsCur || 1;
  const a = nxHafsAudioEl();
  if(!nxHA.loaded || nxHA.surah !== surah || nxHA.read !== readId){
    nxHafsAudioLoad(readId, surah, true, nxHafsSel);
    return;
  }
  if(a.paused || a.ended){
    nxAudioBusStopAll('hafs');
    if(a.ended) nxHafsAudioSeekTo(0);
    nxHafsHifzPlay();
    nxHafsAudioResume();
  } else {
    a.pause();
  }
}
function nxHafsAudioStop(){
  nxHA.loaded = false; nxHA.loading = false; nxHA.timing = null; nxHA.pendingSeek = null; nxHA.startAya = 0; nxHA.surah = 0; nxHA.ab = null;
  nxHHf = null;
  const a = nxHAudio;
  if(a){ try{ a.pause(); a.removeAttribute('src'); a.load(); }catch(e){} }
  nxHafsRecAyah(0);
  nxHafsAbPaint();
  nxHafsHifzPaint();
  nxHafsRecitersRender();
  nxHafsAudioPaintState();
  nxHafsAudioPaintTime();
  if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){} }
}
function nxHafsAudioEnded(){
  if(!nxHA.loaded) return;
  if(nxHA.ab){ nxHA.ab = null; nxHafsAbPaint(); }
  if(nxHHf){ nxHHf = null; nxHafsHifzPaint(); showToast('تمّ حفظ السورة ✓'); nxHafsAudioPaintState(); nxHafsAudioPaintTime(); return; }
  const r = nxHafsReadById(nxHA.read);
  const next = nxHafsReadNextSurah(r, nxHA.surah);
  if(next){ nxHafsShow(next, {autoplay: true}); return; }
  nxHafsAudioPaintState();
  nxHafsAudioPaintTime();
}
function nxHafsAudioOnShow(no, opts){
  const wasPlaying = !!(nxHAudio && nxHA.loaded && !nxHAudio.paused && !nxHAudio.ended);
  if(!nxHA.loaded){ nxHafsAudioPaintState(); return; }
  if(nxHA.surah === no) return;
  const readId = nxHA.read || nxHafsReadId();
  const wantPlay = wasPlaying || !!(opts && opts.autoplay);
  if(!nxHafsAudioLoad(readId, no, wantPlay, 0)) nxHafsAudioStop();
}
function nxHafsAudioFollow(ayaNo){
  const no = Number(ayaNo);
  const surah = nxHafsCur || 1;
  const readId = nxHafsReadId();
  if(!nxHA.loaded || nxHA.surah !== surah || nxHA.read !== readId){
    if(!nxHafsAudioLoad(readId, surah, true, no)) nxHafsAudioStop();
    return;
  }
  if(nxHA.ab && (no < nxHA.ab.a || no > nxHA.ab.b)){ nxHA.ab = null; nxHafsAbPaint(); }
  if(nxHHf) nxHafsHifzReset(no);
  if(nxHA.timing){
    const hit = nxHA.timing.find(x=>x.a === no);
    if(hit){ nxHafsAudioSeekTo(hit.s); nxHafsAudioTick(); }
    else if(!nxHA.timing.length && no > 1) showToast('توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
  } else {
    nxHA.startAya = no;
  }
  nxHafsAudioResume();
}
function nxHafsAudioSeekEv(e){
  const a = nxHAudio;
  if(!a || !nxHA.loaded || !isFinite(a.duration) || a.duration <= 0) return;
  const tr = document.getElementById('nxHafsApProg');
  if(!tr) return;
  const rect = tr.getBoundingClientRect();
  if(!(rect.width > 0)) return;
  const x = e && typeof e.clientX === 'number' ? e.clientX : 0;
  const ratio = Math.max(0, Math.min(1, (rect.right - x) / rect.width));
  nxHafsAudioSeekTo(ratio * a.duration);
  if(nxHHf) nxHafsHifzSeek();
  nxHafsAudioTick();
}
function nxHafsReadsRender(){
  const list = document.getElementById('nxHafsReadsList');
  if(!list) return;
  const cur = nxHafsReadId();
  list.innerHTML = NX_HAFS_AUDIO_READS.map((r, i)=>{
    const on = r.id === cur;
    const na = !nxHafsReadHasSurah(r, nxHafsCur);
    return '<button type="button" class="nx-hafs-su nx-hafs-rd' + (on ? ' is-cur' : '') + (na ? ' is-na' : '') + '" data-read="' + r.id + '" onclick="nxHafsPickRead(' + r.id + ')">' +
      '<span class="nx-hafs-su-num">' + (i + 1) + '</span>' +
      '<span class="nx-hafs-su-main"><span class="nx-hafs-su-name">' + nxEsc(r.name) + '</span><span class="nx-hafs-su-sub">' + nxEsc(nxHafsReciterSub(r)) + '</span></span>' +
      (na ? '<span class="nx-hafs-na">غير متاحة</span>' : '') +
      '<svg class="nx-hafs-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
    '</button>';
  }).join('');
  const tot = document.getElementById('nxHafsReadsTotal');
  if(tot) tot.textContent = NX_HAFS_AUDIO_READS.length + ' قارئاً • مع توقيت الآيات';
}
function nxHafsReadsOpen(){
  const p = document.getElementById('nxHafsReads');
  if(!p) return;
  nxHafsIndexClose();
  nxHafsRepClose();
  nxHafsHifzClose();
  nxHafsReadsRender();
  p.classList.remove('hidden');
  const cur = p.querySelector('.nx-hafs-rd.is-cur');
  if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
}
function nxHafsReadsClose(){
  const p = document.getElementById('nxHafsReads');
  if(p) p.classList.add('hidden');
}
function nxHafsPickRead(id){
  const r = nxHafsReadById(id);
  if(!r) return;
  nxHafsReadsClose();
  const surah = nxHafsCur || 1;
  if(!nxHafsReadHasSurah(r, surah)){ showToast('سورة ' + nxHafsSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(nxHA.read === r.id && nxHA.loaded && nxHA.surah === surah) return;
  nxHafsAudioLoad(r.id, surah, true, nxHafsSel);
}
function nxHafsMediaSet(r, surah){
  if(!('mediaSession' in navigator)) return;
  try{
    if(typeof MediaMetadata === 'function'){
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'سورة ' + nxHafsSuraName(surah),
        artist: r.name,
        album: 'القرآن الكريم — رواية حفص عن عاصم'
      });
    }
  }catch(e){}
}
function nxHafsMediaSession(){
  if(!('mediaSession' in navigator)) return;
  const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn); }catch(e){} };
  set('play', ()=>{ if(nxHA.loaded && nxHAudio){ const p = nxHAudio.play(); if(p && typeof p.catch === 'function') p.catch(()=>{}); } });
  set('pause', ()=>{ if(nxHAudio) nxHAudio.pause(); });
  set('stop', ()=>{ nxHafsAudioStop(); });
  set('previoustrack', ()=>{ if(nxHA.loaded) nxHafsStep(-1); });
  set('nexttrack', ()=>{ if(nxHA.loaded) nxHafsStep(1); });
  set('seekto', ev=>{ if(ev && ev.seekTime != null) nxHafsAudioSeekTo(ev.seekTime); });
}

/* ---------- v71 : suivi du verset en cours, appui = lecture à cet endroit, répétition أ–ب ---------- */
function nxHafsAudioResume(){
  const a = nxHAudio;
  if(!a || !nxHA.loaded) return;
  if(!a.paused && !a.ended) return;
  const p = a.play();
  if(p && typeof p.catch === 'function') p.catch(err=>{
    if(err && err.name === 'AbortError') return;
    nxHafsAudioPaintState();
    showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
}
function nxHafsAbTick(a){
  const ab = nxHA.ab;
  const list = nxHA.timing || [];
  const x = list.find(v=>v.a === ab.a);
  const y = list.find(v=>v.a === ab.b);
  if(!x || !y){ nxHA.ab = null; nxHafsAbPaint(); return; }
  if(a.currentTime < y.e) return;
  if(ab.done + 1 < ab.max){
    ab.done++;
    nxHafsAudioSeekTo(x.s);
    nxHafsRecAyah(ab.a);
    nxHafsAbPaint();
  } else {
    nxHA.ab = null;
    nxHafsAbPaint();
    showToast('انتهى تكرار المقطع ✓');
  }
}
function nxHafsAbMark(){
  const box = document.getElementById('nxHafsText');
  if(!box) return;
  const ab = nxHA.loaded ? nxHA.ab : null;
  const same = !!(ab && nxHA.surah === nxHafsCur);
  box.querySelectorAll('.nx-ayah.is-ab').forEach(el=>el.classList.remove('is-ab'));
  if(!same) return;
  box.querySelectorAll('.nx-ayah').forEach(el=>{
    const n = Number(el.dataset.aya);
    if(n >= ab.a && n <= ab.b) el.classList.add('is-ab');
  });
}
function nxHafsAbPaint(){
  const ab = nxHA.ab;
  const on = !!(ab && nxHA.loaded);
  const btn = document.getElementById('nxHafsApRep');
  if(btn){ btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  const chip = document.getElementById('nxHafsApAb');
  if(chip){
    if(on){ chip.textContent = (ab.done + 1) + '/' + ab.max; chip.classList.remove('hidden'); }
    else chip.classList.add('hidden');
  }
  nxHafsAbMark();
  nxHafsRepPaint();
}
function nxHafsRepBounds(s){
  const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
  nxHafsRep.n = Math.max(1, Math.min(20, Math.round(Number(nxHafsRep.n) || 3)));
  nxHafsRep.a = Math.max(lo, Math.min(hi, Math.round(Number(nxHafsRep.a) || lo)));
  nxHafsRep.b = Math.max(nxHafsRep.a, Math.min(hi, Math.round(Number(nxHafsRep.b) || nxHafsRep.a)));
  return {lo: lo, hi: hi};
}
function nxHafsRepPaint(){
  const s = nxHafsSuraByNo(nxHafsCur);
  const su = document.getElementById('nxHafsRepSura');
  if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
  const aEl = document.getElementById('nxHafsRepA'), bEl = document.getElementById('nxHafsRepB'), nEl = document.getElementById('nxHafsRepN');
  if(aEl) aEl.textContent = String(nxHafsRep.a);
  if(bEl) bEl.textContent = String(nxHafsRep.b);
  if(nEl) nEl.textContent = String(nxHafsRep.n);
  const info = document.getElementById('nxHafsRepInfo');
  if(info){
    if(nxHA.ab) info.textContent = 'التكرار جارٍ: من الآية ' + nxHA.ab.a + ' إلى ' + nxHA.ab.b + ' — ' + (nxHA.ab.done + 1) + '/' + nxHA.ab.max;
    else if(nxHafsRep.b === nxHafsRep.a) info.textContent = 'اختر آية النهاية (ب) بعد آية البداية (أ)';
    else info.textContent = 'يُعاد المقطع ' + nxHafsRep.n + ' مرة ثم تستمر التلاوة';
  }
  const go = document.getElementById('nxHafsRepGo');
  if(go){ go.textContent = nxHA.ab ? 'إيقاف التكرار' : 'ابدأ التكرار'; go.classList.toggle('is-stop', !!nxHA.ab); }
}
function nxHafsRepOpen(){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  nxHafsIndexClose();
  nxHafsReadsClose();
  nxHafsHifzClose();
  if(nxHA.ab){
    nxHafsRep = { a: nxHA.ab.a, b: nxHA.ab.b, n: nxHA.ab.max };
  } else {
    const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
    let a = Number(nxHafsSel || nxHA.cur) || lo;
    a = Math.max(lo, Math.min(hi, a));
    let b = Math.min(hi, a + 1);
    if(b < a) b = a;
    nxHafsRep = { a: a, b: b, n: nxHafsRep.n || 3 };
  }
  nxHafsRepPaint();
  const p = document.getElementById('nxHafsRep');
  if(p) p.classList.remove('hidden');
}
function nxHafsRepClose(){
  const p = document.getElementById('nxHafsRep');
  if(p) p.classList.add('hidden');
}
function nxHafsRepStep(which, d){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  const bd = nxHafsRepBounds(s);
  if(which === 'n') nxHafsRep.n = Math.max(1, Math.min(20, nxHafsRep.n + d));
  else if(which === 'a'){ nxHafsRep.a = Math.max(bd.lo, Math.min(bd.hi, nxHafsRep.a + d)); if(nxHafsRep.b < nxHafsRep.a) nxHafsRep.b = nxHafsRep.a; }
  else if(which === 'b') nxHafsRep.b = Math.max(nxHafsRep.a, Math.min(bd.hi, nxHafsRep.b + d));
  if(nxHA.ab){ nxHA.ab.a = nxHafsRep.a; nxHA.ab.b = nxHafsRep.b; nxHA.ab.max = nxHafsRep.n; nxHafsAbPaint(); }
  nxHafsRepPaint();
}
function nxHafsRepStart(){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  if(nxHHf){ nxHHf = null; nxHafsHifzPaint(); }
  nxHafsRepBounds(s);
  const rep = { a: nxHafsRep.a, b: nxHafsRep.b, n: nxHafsRep.n };
  const surah = s.no;
  const readId = nxHafsReadId();
  const r = nxHafsReadById(readId);
  if(!r) return;
  if(!nxHafsReadHasSurah(r, surah)){ showToast('سورة ' + nxHafsSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  nxHafsTiming(readId, surah).then(list=>{
    if(nxHafsCur !== surah) return;
    if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — التكرار يحتاج التوقيت'); return; }
    const x = list.find(v=>v.a === rep.a);
    const y = list.find(v=>v.a === rep.b);
    if(!x || !y) return;
    if(nxHA.loaded && nxHA.surah === surah && nxHA.read === readId && nxHA.timing && nxHA.timing.length){
      nxHA.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
      nxHafsAudioSeekTo(x.s);
      nxHafsRecAyah(rep.a);
      nxHafsAbPaint();
      nxHafsAudioResume();
    } else {
      if(!nxHafsAudioLoad(readId, surah, true, rep.a)) return;
      nxHA.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
      nxHafsAbPaint();
    }
    nxHafsRepClose();
  });
}
function nxHafsRepToggle(){
  if(nxHA.ab){ nxHA.ab = null; nxHafsAbPaint(); return; }
  nxHafsRepStart();
}

/* ---------- v73 : تكرار كل آية للحفظ (تلاوة السورة آية بآية مع تكرار كل آية) ---------- */
let nxHafsHifz = { n: 3, p: 2 };
let nxHHf = null;
function nxHafsHifzCfg(){
  const c = state.nx.hafsHifz;
  if(c && typeof c === 'object'){
    const n = Math.round(Number(c.n)), p = Math.round(Number(c.p));
    if(isFinite(n) && n >= 1 && n <= 10) nxHafsHifz.n = n;
    if(isFinite(p) && p >= 0 && p <= 10) nxHafsHifz.p = p;
  }
  return nxHafsHifz;
}
function nxHafsHifzSave(){
  state.nx.hafsHifz = { n: nxHafsHifz.n, p: nxHafsHifz.p };
  saveState();
}
function nxHafsHifzPaint(){
  const hf = nxHHf;
  const btn = document.getElementById('nxHafsApHifz');
  if(btn){ btn.classList.toggle('is-on', !!hf); btn.setAttribute('aria-pressed', hf ? 'true' : 'false'); }
  const chip = document.getElementById('nxHafsApHf');
  if(chip){
    if(hf && nxHA.loaded && nxHA.surah === nxHafsCur){ chip.textContent = Math.min(hf.done + 1, hf.n) + '/' + hf.n; chip.classList.remove('hidden'); }
    else chip.classList.add('hidden');
  }
  const s = nxHafsSuraByNo(nxHafsCur);
  const su = document.getElementById('nxHafsHifzSura');
  if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
  const nEl = document.getElementById('nxHafsHifzN'), pEl = document.getElementById('nxHafsHifzP');
  if(nEl) nEl.textContent = String(nxHafsHifz.n);
  if(pEl) pEl.textContent = String(nxHafsHifz.p);
  const info = document.getElementById('nxHafsHifzInfo');
  if(info){
    if(hf){
      if(hf.wait) info.textContent = 'توقف قصير…';
      else info.textContent = 'الآية ' + hf.aya + ' — التكرار ' + Math.min(hf.done + 1, hf.n) + '/' + hf.n + (hf.p ? ' — توقف ' + hf.p + ' ثانية' : '');
    } else {
      info.textContent = 'تُعاد كل آية ' + nxHafsHifz.n + ' مرات' + (nxHafsHifz.p ? ' مع توقف ' + nxHafsHifz.p + ' ثانية قبل الانتقال إلى الآية التالية' : ' ثم تُقرأ الآية التالية مباشرة');
    }
  }
  const go = document.getElementById('nxHafsHifzGo');
  if(go){ go.textContent = hf ? 'إيقاف الحفظ' : 'ابدأ الحفظ'; go.classList.toggle('is-stop', !!hf); }
}
function nxHafsHifzOpen(){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  nxHafsIndexClose();
  nxHafsReadsClose();
  nxHafsRepClose();
  nxHafsHifzCfg();
  nxHafsHifzPaint();
  const p = document.getElementById('nxHafsHifz');
  if(p) p.classList.remove('hidden');
}
function nxHafsHifzClose(){
  const p = document.getElementById('nxHafsHifz');
  if(p) p.classList.add('hidden');
}
function nxHafsHifzStep(which, d){
  nxHafsHifzCfg();
  if(which === 'n') nxHafsHifz.n = Math.max(1, Math.min(10, nxHafsHifz.n + d));
  else if(which === 'p') nxHafsHifz.p = Math.max(0, Math.min(10, nxHafsHifz.p + d));
  if(nxHHf){ nxHHf.n = nxHafsHifz.n; nxHHf.p = nxHafsHifz.p; }
  nxHafsHifzSave();
  nxHafsHifzPaint();
}
function nxHafsHifzReset(aya){
  const hf = nxHHf;
  if(!hf) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
  if(aya) hf.aya = Number(aya);
  nxHafsHifzPaint();
}
function nxHafsHifzSeek(){
  const hf = nxHHf;
  if(!hf) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
  const cur = nxHafsTimingAyah(nxHA.timing, nxHAudio ? nxHAudio.currentTime : 0);
  if(cur) hf.aya = cur;
  nxHafsHifzPaint();
}
function nxHafsHifzPlay(){
  const hf = nxHHf;
  if(!hf || !hf.wait) return;
  hf.tok = (hf.tok || 0) + 1;
  hf.wait = false; hf.fin = 0;
  const x = (nxHA.timing || []).find(v=>v.a === hf.aya);
  if(x){ nxHafsAudioSeekTo(x.s); hf.hold = Date.now() + 900; }
  nxHafsHifzPaint();
}
function nxHafsHifzWait(seekTo, aya, pause, resetDone){
  const hf = nxHHf;
  if(!hf) return;
  const tok = hf.tok = (hf.tok || 0) + 1;
  hf.wait = true;
  const a = nxHAudio;
  if(a) a.pause();
  nxHafsHifzPaint();
  setTimeout(()=>{
    if(nxHHf !== hf || hf.tok !== tok || !nxHA.loaded) return;
    hf.wait = false;
    if(resetDone) hf.done = 0;
    hf.aya = Number(aya); hf.fin = 0;
    if(seekTo != null){ nxHafsAudioSeekTo(seekTo); hf.hold = Date.now() + 900; }
    nxHafsRecAyah(hf.aya);
    nxHafsHifzPaint();
    nxHafsAudioResume();
  }, Math.max(0, Number(pause) || 0) * 1000);
}
function nxHafsHifzTick(a){
  const hf = nxHHf, list = nxHA.timing;
  if(!hf || hf.wait || !list || !list.length) return;
  if(hf.hold && Date.now() < hf.hold) return;
  const idx = list.findIndex(v=>v.a === hf.aya);
  if(idx < 0){
    const cur = nxHafsTimingAyah(list, a.currentTime);
    if(cur){ hf.aya = cur; hf.done = 0; hf.fin = 0; nxHafsHifzPaint(); }
    return;
  }
  const x = list[idx];
  if(a.currentTime < x.e - 0.05) return;
  if(hf.fin !== x.a){ hf.fin = x.a; hf.done++; nxHafsHifzPaint(); }
  if(hf.done < hf.n){ nxHafsHifzWait(x.s, x.a, hf.p, false); return; }
  if(idx >= list.length - 1){
    nxHHf = null;
    nxHafsHifzPaint();
    showToast('تمّ حفظ السورة ✓');
    nxHafsAudioPaintState();
    return;
  }
  const nxt = list[idx + 1];
  nxHafsHifzWait(nxt.s, nxt.a, hf.p, true);
}
function nxHafsHifzStart(){
  const s = nxHafsSuraByNo(nxHafsCur);
  if(!s) return;
  nxHafsHifzCfg();
  const surah = s.no;
  const readId = nxHafsReadId();
  const r = nxHafsReadById(readId);
  if(!r) return;
  if(!nxHafsReadHasSurah(r, surah)){ showToast('سورة ' + nxHafsSuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
  const start = Math.max(lo, Math.min(hi, Number(nxHafsSel || nxHA.cur) || lo));
  nxHafsTiming(readId, surah).then(list=>{
    if(nxHafsCur !== surah || !nxHafsList) return;
    if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — الحفظ يحتاج التوقيت'); return; }
    const hit = list.find(v=>v.a === start) || list[0];
    const st = { n: nxHafsHifz.n, p: nxHafsHifz.p, done: 0, aya: hit.a, fin: 0, wait: false, tok: 0, hold: 0 };
    if(nxHA.loaded && nxHA.surah === surah && nxHA.read === readId && nxHA.timing && nxHA.timing.length){
      if(nxHA.ab){ nxHA.ab = null; nxHafsAbPaint(); }
      nxHHf = st;
      nxHafsAudioSeekTo(hit.s);
      nxHafsRecAyah(hit.a);
      st.hold = Date.now() + 900;
      nxHafsHifzPaint();
      nxHafsAudioResume();
    } else {
      if(!nxHafsAudioLoad(readId, surah, true, hit.a)) return;
      nxHHf = st;
      st.hold = Date.now() + 1200;
      nxHafsHifzPaint();
    }
    nxHafsHifzClose();
  });
}
function nxHafsHifzToggle(){
  if(nxHHf){ nxHHf = null; nxHafsHifzPaint(); nxHafsAudioPaintState(); return; }
  nxHafsHifzStart();
}


function nxHafsReciterSub(r){
  if(!r) return '';
  return r.riwaya || 'حفص عن عاصم';
}
function nxHafsRecitersRender(){
  const box = document.getElementById('nxHafsReciters');
  if(!box) return;
  box.innerHTML = NX_HAFS_AUDIO_READS.map(r=>{
    const active = nxHA.loaded && nxHA.read === r.id ? ' active' : '';
    return '<button type="button" class="nx-rec' + active + '" data-rec="' + r.id + '" onclick="nxHafsOpenRec(' + r.id + ')" aria-label="تلاوات ' + nxEsc(r.name) + '">' +
      nxReciterIcon(r) +
      '<span class="nx-rec-copy"><span class="nx-rec-name">' + nxEsc(r.name) + '</span><span class="nx-rec-sub">' + nxEsc(nxHafsReciterSub(r)) + '</span></span>' +
    '</button>';
  }).join('');
  const c = document.getElementById('nxHafsRecCount');
  if(c) c.textContent = NX_HAFS_AUDIO_READS.length + ' قارئاً';
}
function nxHafsOpenRec(id){
  const r = nxHafsReadById(id);
  if(!r) return;
  state.nx.hafsRead = r.id;
  saveState();
  nxHafsOpen().then(()=>{
    if(!nxHafsList) return;
    const surah = nxHafsCur || 1;
    const a = nxHAudio;
    if(nxHA.loaded && nxHA.read === r.id && nxHA.surah === surah){
      nxHafsRecitersRender();
      if(a && a.paused) nxHafsAudioResume();
      return;
    }
    if(!nxHafsAudioLoad(r.id, surah, true, nxHafsSel)) nxHafsAudioStop();
    nxHafsRecitersRender();
  });
}


/* ---------- v81 : mushaf الأصبهاني (big_mushaf) — surlignage des آيات، توفيق الخزاعي (توقيت) et أحمد الحداد (آية بآية) ---------- */
/* ---------- v82 : الشاطبية (big_mushaf azraq) — même مشغّل، données et état séparés، 9 récitateurs tariq azraq ---------- */
const NX_ASB_MUSHAF_URL = 'asbahani/data/asbahaniMushaf_v1.json';
const NX_SHB_MUSHAF_URL = 'shatibiyya/data/shatibiyyaMushaf_v1.json';
const NX_ASB_HADDAD_BASE = 'https://raw.githubusercontent.com/mahmoud01090723076-max/ahmad-alhaddad-warsh-asbahani-64kbps-ayat/main/';
const NX_ASB_KHOUZAI_BASE = 'https://archive.org/download/x_202208xxxxxxxxxxxxxxxxxx/';
const NX_JUZ_AYAT = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
function nxAsbFresh(){ return { rec: '', cur: null, playing: false, loading: false, audio: null, audioSura: 0, audioAya: 0, srcKey: '', seq: [0, 0], seqIx: 0, khPending: 0, khK: 1 }; }
const nxAsbStore = {
  asbahani: { url: NX_ASB_MUSHAF_URL, data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null },
  shatibiyya: { url: NX_SHB_MUSHAF_URL, data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null },
  /* ---------- v83 : التجويد الملون (mushaf-warsh-webp) — mêmes pages que الشاطبية (twin), mêmes شيوخ azraq, sans surlignage des آيات ---------- */
  tajwid: { url: NX_SHB_MUSHAF_URL, twin: 'shatibiyya', data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null, noGl: true }
};

function nxAsbKind(){ const k = (typeof currentMushafKey === 'function') ? currentMushafKey() : ''; return nxAsbStore[k] ? k : ''; }
function nxAsbIsOn(){ return !!nxAsbKind(); }
function nxAsbReady(kind){ const p = nxAsbStore[kind || nxAsbKind()]; return !!(p && p.data); }
function nxAsbD(){ const p = nxAsbStore[nxAsbKind()]; return p ? p.data : null; }
function nxAsbSt(){ const p = nxAsbStore[nxAsbKind()]; return p ? p.st : null; }
function nxAsbLoadKind(kind){
  const p = nxAsbStore[kind];
  if(!p) return Promise.reject(new Error('asb kind'));
  if(p.data) return Promise.resolve(p.data);
  if(p.prom) return p.prom;
  const src = p.twin ? nxAsbLoadKind(p.twin) : fetch(p.url).then(res=>{ if(!res.ok) throw new Error('asb ' + res.status); return res.json(); }).then(d=>{
    if(!d || !d.gl || !d.pg || !d.sr || !(d.mp || d.rc)) throw new Error('asb data');
    return d;
  });
  p.prom = src.then(d=>{
    p.data = d;
    if(kind === nxAsbKind()){
      nxAsbLayout();
      nxAsbPaint();
      nxAsbPaintPlayer();
      if(typeof nxMushafMappingReady === 'function') nxMushafMappingReady();
    }
    return d;
  }).catch(err=>{ p.prom = null; throw err; });
  return p.prom;
}
function nxAsbLoad(){ const k = nxAsbKind(); return k ? nxAsbLoadKind(k) : Promise.reject(new Error('asb off')); }
function nxAsbKhouzaiBase(no){
  const s = Number(no);
  const p = nxAsbStore.asbahani;
  const d = p.data;
  if(!d) return [];
  if(p.base[s]) return p.base[s];
  const sr = d.sr[s - 1];
  const tm = d.tm || {};
  const list = [];
  let t = 0;
  for(let a = 1; a <= (sr ? sr[2] : 0); a++){
    const sec = Number(tm[s + ':' + a]) || 0;
    list.push({a: a, s: t, e: t + sec});
    t += sec;
  }
  p.base[s] = list;
  return list;
}
function nxAsbKhouzaiUrl(no){
  const d = nxAsbStore.asbahani.data;
  const name = d && d.kh && d.kh[Number(no) - 1];
  return name ? NX_ASB_KHOUZAI_BASE + encodeURIComponent(name) : '';
}
function nxAsbAzRec(key){
  const d = nxAsbD();
  if(!d || !d.rc) return null;
  for(let i = 0; i < d.rc.length; i++) if(d.rc[i].k === key) return d.rc[i];
  return null;
}
function nxAsbAzBase(key, no, kind){
  const p = nxAsbStore[(kind === 'tajwid') ? 'tajwid' : 'shatibiyya'];
  const d = p.data;
  if(!d || !d.tm || !d.tm[key]) return [];
  const s = Number(no);
  const ck = key + ':' + s;
  if(p.azBase[ck]) return p.azBase[ck];
  const sr = d.sr[s - 1];
  const tm = d.tm[key];
  const list = [];
  let t = 0;
  for(let a = 1; a <= (sr ? sr[2] : 0); a++){
    const sec = Number(tm[s + ':' + a]) || 0;
    list.push({a: a, s: t, e: t + sec});
    t += sec;
  }
  p.azBase[ck] = list;
  return list;
}
function nxAsbDefaultAz(){ const d = nxAsbD() || nxAsbStore.shatibiyya.data; return (d && d.rc && d.rc[0]) ? d.rc[0].k : ''; }
function nxAsbBaseOf(kind, s){
  if(kind === 'shatibiyya' || kind === 'tajwid'){
    const st = nxAsbStore[kind].st;
    return (st.rec && st.rec !== 'khouzai' && st.rec !== 'haddad') ? nxAsbAzBase(st.rec, s, kind) : [];
  }
  return nxAsbKhouzaiBase(s);
}
function nxAsbBase(s){ return nxAsbBaseOf(nxAsbKind(), s); }
function nxAsbSurahUrl(no){
  const k = nxAsbKind();
  if(k === 'shatibiyya' || k === 'tajwid'){
    const rc = nxAsbAzRec(nxAsbStore[k].st.rec);
    return rc ? rc.u + String(Number(no)).padStart(3, '0') + '.mp3' : '';
  }
  return nxAsbKhouzaiUrl(no);
}
function nxAsbHaddadUrl(s, k){ return NX_ASB_HADDAD_BASE + String(s).padStart(3, '0') + String(k).padStart(3, '0') + '.mp3'; }
function nxAsbPageOf(s, a){
  const d = nxAsbD();
  const pg = d && d.pg;
  if(!pg) return 1;
  for(let i = 0; i < pg.length; i++){
    const r = pg[i];
    if(((s > r[1]) || (s === r[1] && a >= r[2])) && ((s < r[3]) || (s === r[3] && a <= r[4]))) return r[0];
  }
  return 1;
}
function nxAsbAyahsOnPage(p){
  const d = nxAsbD();
  const row = d && d.pg && d.pg[p - 1];
  if(!row) return [];
  const out = [];
  for(let s = row[1]; s <= row[3]; s++){
    const a0 = s === row[1] ? row[2] : 1;
    const a1 = s === row[3] ? row[4] : d.sr[s - 1][2];
    for(let a = a0; a <= a1; a++) out.push([s, a]);
  }
  return out;
}
function nxAsbNextAyah(s, a){
  const d = nxAsbD();
  if(!d) return null;
  const cnt = d.sr[s - 1][2];
  if(a < cnt) return [s, a + 1];
  return s < 114 ? [s + 1, 1] : null;
}
function nxAsbPrevAyah(s, a){
  const d = nxAsbD();
  if(!d) return null;
  if(a > 1) return [s, a - 1];
  return s > 1 ? [s - 1, d.sr[s - 2][2]] : null;
}
/* ---------- v82 : accès par سورة et جزء selon la pagination du mushaf affiché ---------- */
function nxAsbMapping(){
  const k = nxAsbKind();
  const p = nxAsbStore[k];
  if(!p || !p.data) return null;
  if(p.map) return p.map;
  const d = p.data;
  const suraStart = [];
  for(let s = 1; s <= 114; s++) suraStart[s] = nxAsbPageOf(s, 1);
  const jzAyat = (d.jz && d.jz.length === 30) ? d.jz : NX_JUZ_AYAT;
  const jzStart = [];
  for(let j = 1; j <= 30; j++) jzStart[j] = nxAsbPageOf(jzAyat[j - 1][0], jzAyat[j - 1][1]);
  p.map = { suraStart: suraStart, jzStart: jzStart };
  return p.map;
}
function nxAsbSurahNoAt(p){
  const m = nxAsbMapping();
  if(!m) return 0;
  let s = 1;
  for(let i = 1; i <= 114; i++){ if(m.suraStart[i] <= p) s = i; else break; }
  return s;
}
function nxAsbSurahAt(p){
  const s = nxAsbSurahNoAt(p);
  const d = nxAsbD();
  return (d && d.sr[s - 1]) ? d.sr[s - 1][0] : '';
}
function nxAsbSurahName(s){
  const d = nxAsbD();
  return (d && d.sr[s - 1]) ? d.sr[s - 1][0] : '';
}
function nxAsbSurahStartPage(s){ const m = nxAsbMapping(); return m ? m.suraStart[s] : 0; }
function nxAsbJuzAt(p){
  const m = nxAsbMapping();
  if(!m) return 0;
  let j = 1;
  for(let i = 1; i <= 30; i++){ if(m.jzStart[i] <= p) j = i; else break; }
  return j;
}
function nxAsbJuzRange(j){
  const m = nxAsbMapping();
  if(!m) return null;
  const d = nxAsbStore[nxAsbKind()].data;
  const end = j < 30 ? m.jzStart[j + 1] - 1 : d.pg[d.pg.length - 1][0];
  return { start: m.jzStart[j], end: end };
}
function nxAsbRecActive(kind, r){
  const p = nxAsbStore[kind];
  if(!p || !r) return false;
  if(r.asb) return p.st.rec === r.asb;
  if(r.az) return p.st.rec === r.az;
  return false;
}
function nxAsbLayout(){
  const img = document.getElementById('mushafImg');
  const hl = document.getElementById('asbHl');
  if(!img || !hl) return;
  if(!nxAsbIsOn()){ hl.classList.remove('on'); hl.innerHTML = ''; hl.style.transform = ''; return; }
  hl.style.left = img.offsetLeft + 'px';
  hl.style.top = img.offsetTop + 'px';
  hl.style.width = img.offsetWidth + 'px';
  hl.style.height = img.offsetHeight + 'px';
}
function nxAsbPaint(){
  const hl = document.getElementById('asbHl');
  if(!hl) return;
  if(!nxAsbIsOn() || nxAsbStore[nxAsbKind()].noGl){ hl.innerHTML = ''; hl.classList.remove('on'); hl.style.transform = ''; return; }
  const d = nxAsbD();
  const st = nxAsbSt();
  if(!d || !st || !st.cur){ hl.innerHTML = ''; hl.classList.remove('on'); return; }
  const rows = (d.gl[String(currentPage)] || []).filter(g => g[0] === st.cur[0] && g[1] === st.cur[1]);
  const cv = d.cv || [1224, 1824];
  hl.innerHTML = rows.map(g=>{
    const x0 = Math.max(0, g[2]), x1 = Math.min(cv[0], g[3]), y0 = Math.max(0, g[4]), y1 = Math.min(cv[1], g[5]);
    return '<i class="asb-box' + (st.playing ? ' is-on' : '') + '" style="left:' + (x0 / cv[0] * 100).toFixed(3) + '%;top:' + (y0 / cv[1] * 100).toFixed(3) + '%;width:' + ((x1 - x0) / cv[0] * 100).toFixed(3) + '%;height:' + ((y1 - y0) / cv[1] * 100).toFixed(3) + '%"></i>';
  }).join('');
  hl.classList.toggle('on', rows.length > 0);
}
function nxAsbTapAt(x, y){
  const d = nxAsbD();
  const st = nxAsbSt();
  if(!d || !st || !nxAsbIsOn() || nxAsbStore[nxAsbKind()].noGl) return;
  const img = document.getElementById('mushafImg');
  if(!img) return;
  const rect = img.getBoundingClientRect();
  if(!(rect.width > 0) || !(rect.height > 0)) return;
  const cv = d.cv || [1224, 1824];
  const cx = (x - rect.left) / rect.width * cv[0];
  const cy = (y - rect.top) / rect.height * cv[1];
  const rows = d.gl[String(currentPage)] || [];
  let best = null, bestScore = 1e9;
  for(let i = 0; i < rows.length; i++){
    const g = rows[i];
    if(cx < g[2] - 14 || cx > g[3] + 14) continue;
    if(cy < g[4] - 10 || cy > g[5] + 10) continue;
    const score = Math.abs(cy - (g[4] + g[5]) / 2) + (cx < g[2] ? g[2] - cx : (cx > g[3] ? cx - g[3] : 0));
    if(score < bestScore){ bestScore = score; best = g; }
  }
  if(!best) return;
  if(st.cur && st.cur[0] === best[0] && st.cur[1] === best[1]){ nxAsbToggle(); return; }
  nxAsbPick(best[0], best[1]);
}
function nxAsbPick(s, a){
  const st = nxAsbSt();
  if(!st) return;
  if(!st.rec) st.rec = nxAsbKind() === 'asbahani' ? 'khouzai' : nxAsbDefaultAz();
  nxAsbPlayAyah(s, a, true);
}
function nxAsbAudio(){
  const k = nxAsbKind();
  const p = nxAsbStore[k];
  if(!p) return null;
  const st = p.st;
  if(st.audio) return st.audio;
  const a = new Audio();
  a.preload = 'auto';
  a.addEventListener('loadedmetadata', ()=>nxAsbMeta(nxAsbOwner(a)));
  a.addEventListener('durationchange', ()=>nxAsbMeta(nxAsbOwner(a)));
  a.addEventListener('timeupdate', ()=>{ nxAsbTick(nxAsbOwner(a)); nxAsbPaintProgress(); });
  a.addEventListener('play', ()=>{ st.playing = true; nxAsbPaint(); nxAsbPaintPlayer(); });
  a.addEventListener('pause', ()=>{ st.playing = false; nxAsbPaint(); nxAsbPaintPlayer(); });
  a.addEventListener('waiting', ()=>{ st.loading = true; nxAsbPaintPlayer(); });
  a.addEventListener('playing', ()=>{ st.loading = false; nxAsbPaintPlayer(); });
  a.addEventListener('canplay', ()=>{ st.loading = false; nxAsbPaintPlayer(); });
  a.addEventListener('ended', ()=>nxAsbEnded(nxAsbOwner(a)));
  a.addEventListener('error', ()=>{
    if(!st.srcKey) return;
    st.loading = false; st.playing = false;
    nxAsbPaint(); nxAsbPaintPlayer();
    showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
  st.audio = a;
  nxAsbMediaSession();
  return a;
}
function nxAsbPlay(){
  const st = nxAsbSt();
  const aEl = nxAsbAudio();
  if(!st || !aEl) return;
  const p = aEl.play();
  if(p && typeof p.catch === 'function') p.catch(err=>{
    if(err && err.name === 'AbortError') return;
    st.loading = false; st.playing = false;
    nxAsbPaint(); nxAsbPaintPlayer();
    if(st.srcKey) showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
  });
}
function nxAsbSetCur(s, a){
  const st = nxAsbSt();
  if(!st) return;
  st.cur = [s, a];
  const page = nxAsbPageOf(s, a);
  if(page !== currentPage) setCurrentPage(page, false);
  nxAsbPaint();
  nxAsbPaintPlayer();
}
function nxAsbPlayAyah(s, a, autoplay){
  s = Number(s); a = Number(a);
  const play = autoplay !== false;
  const k = nxAsbKind();
  if(!k) return;
  if(!nxAsbReady(k)){ nxAsbLoad().then(()=>nxAsbPlayAyah(s, a, autoplay)).catch(()=>{}); return; }
  if(play && navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  const st = nxAsbStore[k].st;
  if(!st.rec) st.rec = k === 'asbahani' ? 'khouzai' : nxAsbDefaultAz();
  if(play) nxAudioBusStopAll('asb');
  nxAsbSetCur(s, a);
  if(k === 'asbahani' && st.rec === 'haddad') nxAsbHaddadStart(s, a, play);
  else nxAsbKhStart(s, a, play);
  if(typeof nxMushafRecitersRender === 'function') nxMushafRecitersRender();
  nxAsbPaintPlayer();
}
function nxAsbHaddadStart(s, a, play){
  const st = nxAsbSt();
  const aEl = nxAsbAudio();
  if(!st || !aEl) return;
  const d = nxAsbD();
  const rng = (d.mp && d.mp[String(s)] && d.mp[String(s)][a - 1]) || [a, a];
  st.srcKey = 'h';
  st.audioSura = s; st.audioAya = a; st.seq = [rng[0], rng[1]]; st.seqIx = 0; st.khPending = 0;
  try{ aEl.pause(); }catch(e){}
  aEl.src = nxAsbHaddadUrl(s, rng[0]);
  st.loading = play;
  nxAsbPaint();
  nxAsbPaintPlayer();
  if(play) nxAsbPlay();
}
function nxAsbKhStart(s, a, play){
  const st = nxAsbSt();
  const aEl = nxAsbAudio();
  if(!st || !aEl) return;
  const url = nxAsbSurahUrl(s);
  if(!url){ showToast('تلاوة هذه السورة غير متوفرة'); return; }
  const key = 'k:' + st.rec + ':' + s;
  const same = st.srcKey === key && st.audioSura === s;
  if(!same){
    st.srcKey = key;
    st.audioSura = s; st.audioAya = a; st.khPending = a; st.khK = 1;
    try{ aEl.pause(); }catch(e){}
    aEl.src = url;
    st.loading = play;
    nxAsbPaint();
    nxAsbPaintPlayer();
    if(play) nxAsbPlay();
    return;
  }
  st.audioAya = a;
  nxAsbKhSeek(a);
  nxAsbPaint();
  if(play){ if(aEl.ended || aEl.paused) nxAsbPlay(); }
  else if(!aEl.paused){ try{ aEl.pause(); }catch(e){} }
  nxAsbPaintPlayer();
}
function nxAsbKhSeek(a){
  const st = nxAsbSt();
  if(!st) return;
  const aEl = st.audio;
  if(!aEl) return;
  const base = nxAsbBase(st.audioSura);
  if(aEl.readyState < 1 || !base.length){ st.khPending = a; return; }
  const hit = base.find(x=>x.a === a);
  if(hit){ try{ aEl.currentTime = hit.s * (st.khK || 1); }catch(e){} }
  st.khPending = 0;
}
function nxAsbMeta(kind){
  const k = kind || nxAsbKind();
  const p = nxAsbStore[k];
  if(!p) return;
  const st = p.st;
  const aEl = st.audio;
  if(!aEl || !st.srcKey) return;
  if(st.srcKey.indexOf('k:') === 0){
    const s = st.audioSura;
    const base = nxAsbBaseOf(k, s);
    const tot = base.length ? base[base.length - 1].e : 0;
    const d = isFinite(aEl.duration) && aEl.duration > 0 ? aEl.duration : 0;
    if(d && tot){
      const r = d / tot;
      st.khK = (k === 'asbahani') ? Math.max(0.9, Math.min(1.1, r)) : Math.max(0.5, Math.min(2, r));
    } else st.khK = 1;
    if(st.khPending){
      const hit = base.find(x=>x.a === st.khPending);
      if(hit && aEl.readyState >= 1){ try{ aEl.currentTime = hit.s * st.khK; }catch(e){} st.khPending = 0; }
    }
  }
  nxAsbPaintPlayer();
}
function nxAsbTick(kind){
  const k = kind || nxAsbKind();
  const p = nxAsbStore[k];
  if(!p || !p.data) return;
  const st = p.st;
  const aEl = st.audio;
  if(!aEl || !st.srcKey || st.srcKey.indexOf('k:') !== 0 || st.khPending) return;
  if(k !== nxAsbKind()) return;
  const s = st.audioSura;
  const base = nxAsbBaseOf(k, s);
  if(!base.length) return;
  const t = aEl.currentTime / (st.khK || 1);
  let lo = 0, hi = base.length - 1, ans = 0;
  while(lo <= hi){
    const m = (lo + hi) >> 1;
    if(base[m].s <= t + 0.05){ ans = m; lo = m + 1; } else hi = m - 1;
  }
  const ay = base[ans].a;
  if(!st.cur || st.cur[0] !== s || st.cur[1] !== ay) nxAsbSetCur(s, ay);
}
function nxAsbEnded(kind){
  const k = kind || nxAsbKind();
  const p = nxAsbStore[k];
  if(!p || !p.data) return;
  const st = p.st;
  if(!st.srcKey) return;
  const s = st.audioSura, ay = st.audioAya;
  if(st.srcKey === 'h'){
    const rng = (p.data.mp[String(s)] && p.data.mp[String(s)][ay - 1]) || [ay, ay];
    if(st.seqIx < rng[1] - rng[0]){
      st.seqIx++;
      st.audio.src = nxAsbHaddadUrl(s, rng[0] + st.seqIx);
      nxAsbPlay();
      return;
    }
    const next = (k === nxAsbKind()) ? nxAsbNextAyah(s, ay) : null;
    if(next) nxAsbPlayAyah(next[0], next[1], true);
    else { st.playing = false; nxAsbPaint(); nxAsbPaintPlayer(); }
    return;
  }
  if(st.srcKey.indexOf('k:') === 0){
    if(s < 114) nxAsbPlayAyah(s + 1, 1, true);
    else { st.playing = false; nxAsbPaint(); nxAsbPaintPlayer(); }
  }
}
function nxAsbToggle(){
  const st = nxAsbSt();
  if(!st) return;
  const k = nxAsbKind();
  if(!st.cur || !st.srcKey){
    if(!nxAsbReady(k)){ nxAsbLoad().then(()=>nxAsbToggle()).catch(()=>{}); return; }
    const list = nxAsbAyahsOnPage(currentPage);
    if(list.length) nxAsbPlayAyah(list[0][0], list[0][1], true);
    return;
  }
  const aEl = nxAsbAudio();
  if(!aEl) return;
  if(!aEl.paused && !aEl.ended){ try{ aEl.pause(); }catch(e){} return; }
  if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
  if(aEl.ended){ nxAsbPlayAyah(st.cur[0], st.cur[1], true); return; }
  if(st.srcKey.indexOf('k:') === 0){
    const base = nxAsbBaseOf(k, st.audioSura);
    const hit = base.find(x=>x.a === st.cur[1]);
    const scl = st.khK || 1;
    if(st.audioSura !== st.cur[0]){ nxAsbPlayAyah(st.cur[0], st.cur[1], true); return; }
    if(hit && (aEl.currentTime < hit.s * scl - 0.4 || aEl.currentTime > hit.e * scl + 0.4)){ try{ aEl.currentTime = hit.s * scl; }catch(e){} }
  }
  nxAudioBusStopAll('asb');
  st.loading = true;
  nxAsbPaintPlayer();
  nxAsbPlay();
}
function nxAsbStep(d){
  const k = nxAsbKind();
  if(!k) return;
  if(!nxAsbReady(k)){ nxAsbLoad().then(()=>nxAsbStep(d)).catch(()=>{}); return; }
  const st = nxAsbStore[k].st;
  let cur = st.cur;
  if(!cur){
    const list = nxAsbAyahsOnPage(currentPage);
    if(!list.length) return;
    cur = d > 0 ? list[0] : list[list.length - 1];
    if(!st.rec) st.rec = k === 'asbahani' ? 'khouzai' : nxAsbDefaultAz();
    nxAsbPlayAyah(cur[0], cur[1], true);
    return;
  }
  const next = d > 0 ? nxAsbNextAyah(cur[0], cur[1]) : nxAsbPrevAyah(cur[0], cur[1]);
  if(!next) return;
  const wasActive = !!st.srcKey;
  const playing = st.audio ? (!st.audio.paused && !st.audio.ended) : false;
  if(!st.rec) st.rec = k === 'asbahani' ? 'khouzai' : nxAsbDefaultAz();
  nxAsbPlayAyah(next[0], next[1], wasActive ? playing : true);
}
function nxAsbStopOf(k){
  const p = nxAsbStore[k];
  if(!p) return;
  const st = p.st;
  const aEl = st.audio;
  st.srcKey = ''; st.rec = ''; st.cur = null; st.playing = false; st.loading = false; st.audioSura = 0; st.audioAya = 0; st.seq = [0, 0]; st.seqIx = 0; st.khPending = 0; st.khK = 1;
  if(aEl){ try{ aEl.pause(); aEl.removeAttribute('src'); aEl.load(); }catch(e){} }
  if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){} }
}
function nxAsbStop(){
  nxAsbStopOf(nxAsbKind());
  nxAsbPaint();
  nxAsbPaintPlayer();
  if(typeof nxMushafRecitersRender === 'function') nxMushafRecitersRender();
}
function nxAsbPause(){
  const st = nxAsbSt();
  const aEl = st && st.audio;
  if(aEl && !aEl.paused){ try{ aEl.pause(); }catch(e){} }
}
function nxAsbChoose(rec){
  const k = nxAsbKind();
  if(!k) return;
  if(!nxAsbReady(k)){ nxAsbLoad().then(()=>nxAsbChoose(rec)).catch(()=>{}); return; }
  if(k === 'asbahani'){
    if(rec !== 'khouzai' && rec !== 'haddad') return;
  } else if(!nxAsbAzRec(rec)) return;
  if(typeof nxCloseSheet === 'function') nxCloseSheet();
  const st = nxAsbStore[k].st;
  if(st.rec === rec && st.srcKey){
    nxAsbPaintPlayer();
    if(typeof nxMushafRecitersRender === 'function') nxMushafRecitersRender();
    return;
  }
  st.rec = rec;
  nxAsbPaintPlayer();
  if(typeof nxMushafRecitersRender === 'function') nxMushafRecitersRender();
  const cur = st.cur || (function(){ const l = nxAsbAyahsOnPage(currentPage); return l.length ? l[0] : null; })();
  if(cur) nxAsbPlayAyah(cur[0], cur[1], true);
}
function nxAsbOnRender(){
  const k = nxAsbKind();
  if(!k){ nxAsbPaint(); nxAsbPaintPlayer(); return; }
  if(!nxAsbReady(k)){ nxAsbLoad().then(()=>{ nxAsbLayout(); nxAsbPaint(); nxAsbPaintPlayer(); }).catch(()=>{}); return; }
  nxAsbLayout();
  nxAsbPaint();
  nxAsbPaintPlayer();
}
/* ---------- v85 : التلاوة تنتقل بين الشاطبية والتجويد الملون (نفس الصفحات والقرّاء) بدل إيقافها، وإيقاف واضح عند مغادرة المجموعة ---------- */
function nxAsbTwin(k){ return k === 'shatibiyya' ? 'tajwid' : (k === 'tajwid' ? 'shatibiyya' : ''); }
function nxAsbOwner(a){
  if(a){
    const keys = Object.keys(nxAsbStore);
    for(let i = 0; i < keys.length; i++){ const p = nxAsbStore[keys[i]]; if(p && p.st && p.st.audio === a) return keys[i]; }
  }
  return nxAsbKind();
}
function nxAsbOnMushafChange(v){
  let stopped = false;
  Object.keys(nxAsbStore).forEach(k=>{
    if(v === k || !nxAsbStore[k].st.srcKey) return;
    if(nxAsbTwin(k) === v){
      nxAsbStore[v].st = nxAsbStore[k].st;
      nxAsbStore[k].st = nxAsbFresh();
      return;
    }
    nxAsbStopOf(k);
    stopped = true;
  });
  nxAsbPaint();
  nxAsbPaintPlayer();
  return stopped;
}
function nxAsbRecLabel(kind, rec){
  if(kind === 'asbahani') return rec === 'haddad' ? 'أحمد الحداد' : 'توفيق الخزاعي';
  const list = NX_MUSHAF_RECITERS[kind] || NX_MUSHAF_RECITERS.shatibiyya || [];
  for(let i = 0; i < list.length; i++) if(list[i].az === rec) return list[i].name;
  const d = nxAsbStore[kind] && nxAsbStore[kind].data;
  const rc = d && d.rc;
  if(rc) for(let i = 0; i < rc.length; i++) if(rc[i].k === rec) return rc[i].n;
  return rec;
}
function nxAsbPaintPlayer(){
  const bar = document.getElementById('asbPlayer');
  const k = nxAsbKind();
  const st = k ? nxAsbStore[k].st : null;
  const show = !!k && !!st && !!st.rec && !!st.cur;
  document.body.classList.toggle('asb-on', show);
  if(bar) bar.classList.toggle('hidden', !show);
  if(!show) return;
  const btn = document.getElementById('asbPlayBtn');
  if(btn){
    btn.innerHTML = st.playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY;
    btn.classList.toggle('is-loading', !!st.loading);
    btn.setAttribute('aria-label', st.playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة');
    btn.setAttribute('aria-pressed', st.playing ? 'true' : 'false');
  }
  const nm = document.getElementById('asbRecName');
  if(nm) nm.textContent = nxAsbRecLabel(k, st.rec);
  const rf = document.getElementById('asbRef');
  const d = k ? nxAsbStore[k].data : null;
  if(rf && d && st.cur){
    const sr = d.sr[st.cur[0] - 1];
    rf.textContent = 'سورة ' + (sr ? sr[0] : st.cur[0]) + ' • آية ' + st.cur[1];
  }
  nxAsbPaintProgress();
  nxAsbMedia();
}
/* ---------- v85 : شريط تقدم التلاوة (سحب للتنقل داخل السورة / الآية) ---------- */
let nxAsbSeekUntil = 0;
function nxAsbSeek(v){
  const st = nxAsbSt();
  const aEl = st && st.audio;
  if(!aEl) return;
  const d = isFinite(aEl.duration) && aEl.duration > 0 ? aEl.duration : 0;
  if(!d) return;
  const t = Math.max(0, Math.min(1, (Number(v) || 0) / 1000)) * d;
  nxAsbSeekUntil = Date.now() + 1500;
  try{ aEl.currentTime = t; }catch(e){}
  const cur = document.getElementById('asbCur');
  if(cur) cur.textContent = nxFmtTime(t);
}
function nxAsbPaintProgress(){
  const st = nxAsbSt();
  const aEl = st && st.audio;
  if(!aEl || !st.srcKey) return;
  if(Date.now() <= nxAsbSeekUntil) return;
  const d = isFinite(aEl.duration) && aEl.duration > 0 ? aEl.duration : 0;
  const t = aEl.currentTime || 0;
  const cur = document.getElementById('asbCur'), dur = document.getElementById('asbDur'), rng = document.getElementById('asbRange');
  if(cur) cur.textContent = nxFmtTime(t);
  if(dur) dur.textContent = nxFmtTime(d);
  if(rng) rng.value = String(d ? Math.round(Math.max(0, Math.min(1, t / d)) * 1000) : 0);
}
function nxAsbMedia(){
  const k = nxAsbKind();
  const p = nxAsbStore[k];
  if(!('mediaSession' in navigator) || !p || !p.data || !p.st.cur || !p.st.rec) return;
  const st = p.st;
  try{
    if(typeof MediaMetadata === 'function'){
      const sr = p.data.sr[st.cur[0] - 1];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'سورة ' + (sr ? sr[0] : st.cur[0]) + ' — آية ' + st.cur[1],
        artist: nxAsbRecLabel(k, st.rec),
        album: k === 'asbahani' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأصبهاني' : (k === 'tajwid' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — التجويد الملون' : 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — الشاطبية')
      });
    }
    navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused';
  }catch(e){}
}
function nxAsbMediaSession(){
  if(!('mediaSession' in navigator)) return;
  const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn); }catch(e){} };
  set('play', ()=>{ const st = nxAsbSt(); if(st && st.cur && st.audio && st.audio.paused) nxAsbToggle(); });
  set('pause', ()=>{ nxAsbPause(); });
  set('stop', ()=>{ const st = nxAsbSt(); if(st && st.cur) nxAsbStop(); });
  set('nexttrack', ()=>{ const st = nxAsbSt(); if(st && st.cur) nxAsbStep(1); });
  set('previoustrack', ()=>{ const st = nxAsbSt(); if(st && st.cur) nxAsbStep(-1); });
}
(function(){
  if(typeof ResizeObserver !== 'function') return;
  const img = document.getElementById('mushafImg');
  const wrap = document.querySelector('#mushafViewer .mushaf-wrap');
  const ro = new ResizeObserver(()=>{ nxAsbLayout(); });
  if(img) ro.observe(img);
  if(wrap) ro.observe(wrap);
})();
