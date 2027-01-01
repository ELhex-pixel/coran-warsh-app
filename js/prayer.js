/* ==========================================================================
   js/prayer.js — الصلاة : calcul des horaires, القبلة, calendrier hégirien, navigation, en-tête/hero de l’accueil, écran الصلاة, GPS, mosquées proches, panneaux, profil.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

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
  nxSetActiveTab('menu');
}
function nxSetActiveTab(tabKey){
  document.querySelectorAll('.tab').forEach(t=>{
    const active = t.dataset.tab === tabKey;
    t.classList.toggle('active', active);
    if(active) t.setAttribute('aria-current','page'); else t.removeAttribute('aria-current');
  });
}
function nxTabForSection(id){
  // v103 : الرئيسية / وردي / الرحلة / المحتوى / القائمة
  if(id === 'homeNew') return 'home';
  if(id === 'home') return 'ward';
  if(id === 'journey') return 'journey';
  if(id === 'content') return 'content';
  return 'menu'; // المصحف، الصلاة، الاختبار، الإعدادات، البحث…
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
  const t12 = nxTime24(next.time.str);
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
  nxLastPrayers = nxCalcPrayers(now, state.nx);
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
/* v120 : jamais de demande mouvement/orientation automatique (fenêtre iOS).
   Accueil = direction Qibla calculée statique. L'autorisation Apple n'est
   demandée que sur le geste explicite « تفعيل بوصلة الجهاز » (nxEnableCompass). */
function nxHeroAutoQibla(){
  if(nxCompassHandler || !nxCompassSupported()) return;
  if(!nxCompassNeedsPermission()){ nxCompassRememberChoice('granted'); nxCompassStart(true); return; }
  if(nxCompassSessionChoice() === 'granted'){ nxCompassBindFirstGesture(); nxEnableCompass(true); return; }
  if(nxHeroQibla) nxHeroQiblaPaint();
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
  nxSyncSchedules(false);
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
/* v135 : heures en format 24 h partout (demande YASS : 14:48, pas 2:48 م) */
function nxTime24(str){
  const m = /^(\d{1,2}):(\d{2})/.exec(str || '');
  if(!m) return str || '';
  return String(Number(m[1]) % 24).padStart(2,'0') + ':' + m[2];
}
const nxTime12 = nxTime24;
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
/* ---------- صلاة الجمعة (v132) : heures EXACTES de Mawaqit ----------
   Source principale : données Mawaqit de la mosquée sélectionnée
   (recherche publique mawaqit.net, champs jumua / jumua2, repli confData
   de la page de la mosquée). Aucun arrondi, aucun décalage, aucune valeur
   par défaut : si Mawaqit ne donne pas l'heure, rien ne s'affiche.
   Seule exception : l'heure réglée manuellement par l'utilisateur. */
function nxJumuahValidTime(v){
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(typeof v === 'string' ? v.trim() : '');
  if(!m || Number(m[1]) > 23) return '';
  return String(Number(m[1])).padStart(2,'0') + ':' + m[2];
}
function nxJumuahNormName(name){
  return (name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
}
function nxJumuahFromMawaqitItem(item){
  if(!item || typeof item !== 'object') return null;
  let first = nxJumuahValidTime(item.jumua);
  const second = nxJumuahValidTime(item.jumua2);
  if(!first && item.jumuaAsDuhr === true && Array.isArray(item.times)){
    first = nxJumuahValidTime(item.times[2]); // الظهر exact de Mawaqit
  }
  return { first, second: first ? second : '' };
}
function nxJumuahMatchMawaqit(items, mosque){
  if(!Array.isArray(items) || !mosque) return null;
  const target = nxJumuahNormName(mosque.name);
  const stop = new Set(['mosquee','masjid','mosque','centre','islamique','association','de','du','la','le','el','al']);
  const targetTokens = new Set(target.split(' ').filter(w=>w.length > 2 && !stop.has(w)));
  let best = null, bestScore = 0;
  for(const item of items){
    if(!item || typeof item !== 'object') continue;
    const name = nxJumuahNormName(item.name || item.label || '');
    if(!name) continue;
    const lat = Number(item.latitude ?? item.lat), lon = Number(item.longitude ?? item.lon ?? item.lng);
    const dist = (Number.isFinite(lat) && Number.isFinite(lon))
      ? nxDistanceMeters(mosque.lat, mosque.lon, lat, lon) : Infinity;
    let score = 0;
    if(name === target) score = 100;
    else if(name.includes(target) || target.includes(name)) score = 80;
    else {
      const overlap = name.split(' ').filter(w=>targetTokens.has(w)).length;
      if(overlap) score = 30 + overlap * 15;
    }
    if(dist < 250) score += 25;
    else if(dist < 1000) score += 10;
    else if(dist > 5000) score -= 40;
    if(score > bestScore){ bestScore = score; best = item; }
  }
  // Correspondance sûre uniquement : jamais l'heure d'une autre mosquée.
  return bestScore >= 55 ? best : null;
}
function nxJumuahMawaqitCacheValid(nx, nowMs){
  const c = nx && nx.jumuahMawaqit, mq = nx && nx.mosque;
  if(!c || !mq) return false;
  if(nxJumuahNormName(c.mosqueName) !== nxJumuahNormName(mq.name)) return false;
  if(Math.abs(c.lat - mq.lat) > 0.001 || Math.abs(c.lon - mq.lon) > 0.001) return false;
  return (nowMs - c.at) < 7 * 24 * 3600 * 1000;
}
/* Heures vérifiées intégrées (v133) : Mawaqit bloque la lecture directe
   depuis l'app (API 401, page sans CORS), donc la carte restait invisible.
   Pour cette mosquée précise, heures Mawaqit vérifiées le 2027-01-01
   (page Mawaqit Institut Ibn Badis Nanterre : 12:45 / 13:30).
   Aucune autre mosquée n'a d'heure intégrée : jamais d'heure inventée. */
const NX_JUMUAH_VERIFIED = [
  { tokens:['ibn','badis'], lat:48.88633, lon:2.21683, radius:2500,
    first:'12:45', second:'13:30', verifiedAt:'2027-01-01' }
];
function nxJumuahVerifiedTimes(nx){
  const mq = nx && nx.mosque;
  if(!mq) return null;
  const name = nxJumuahNormName(mq.name);
  for(const v of NX_JUMUAH_VERIFIED){
    if(!v.tokens.every(t => name.split(' ').includes(t))) continue;
    const dist = nxDistanceMeters(mq.lat, mq.lon, v.lat, v.lon);
    if(Number.isFinite(dist) && dist <= v.radius){
      return { first:v.first, second:v.second, source:'mawaqit' };
    }
  }
  return null;
}
function nxJumuahTimes(nx){
  const jm = (nx && nx.jumuah) || {};
  if(jm.edited) return { first: jm.first || '', second: jm.second || '', source:'manual' };
  if(nxJumuahMawaqitCacheValid(nx, Date.now()) && nx.jumuahMawaqit.first){
    return { first: nx.jumuahMawaqit.first || '', second: nx.jumuahMawaqit.second || '', source:'mawaqit' };
  }
  const verified = nxJumuahVerifiedTimes(nx);
  if(verified) return verified;
  return { first:'', second:'', source:'' };
}
let nxJumuahFetchInFlight = false;
let nxJumuahFetchRetryAt = 0;
async function nxFetchJumuahMawaqit(force){
  const nx = state.nx, mq = nx && nx.mosque;
  if(!mq || nxJumuahFetchInFlight) return;
  if(!force && nxJumuahMawaqitCacheValid(nx, Date.now())
     && (Date.now() - nx.jumuahMawaqit.at) < 24 * 3600 * 1000) return;
  if(!force && Date.now() < nxJumuahFetchRetryAt) return;
  nxJumuahFetchInFlight = true;
  const fetchJson = async url => {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(()=>{ try{ ctrl.abort(); }catch(e){} }, 9000) : null;
    try{
      const res = await fetch(url, ctrl ? { signal: ctrl.signal } : {});
      if(timer) clearTimeout(timer);
      if(!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    }catch(e){ if(timer) clearTimeout(timer); throw e; }
  };
  const itemsOf = data => Array.isArray(data) ? data
    : (data && (data.mosques || data.results || data.data)) || [];
  try{
    let items = itemsOf(await fetchJson('https://mawaqit.net/api/2.0/mosque/search?lat='
      + encodeURIComponent(mq.lat) + '&lon=' + encodeURIComponent(mq.lon)));
    let match = nxJumuahMatchMawaqit(items, mq);
    if(!match){
      items = itemsOf(await fetchJson('https://mawaqit.net/api/2.0/mosque/search?word='
        + encodeURIComponent(mq.name)));
      match = nxJumuahMatchMawaqit(items, mq);
    }
    if(!match) throw new Error('no-match');
    let times = nxJumuahFromMawaqitItem(match);
    const slug = typeof match.slug === 'string' ? match.slug : '';
    if(times && !times.first && /^[a-z0-9-]+$/.test(slug)){
      // Repli : confData de la page publique de la mosquée (jumua/jumua2).
      try{
        const res = await fetch('https://mawaqit.net/fr/' + slug);
        if(res.ok){
          const html = await res.text();
          const grab = key => {
            const m = new RegExp('"' + key + '"\\s*:\\s*"(\\d{1,2}:[0-5]\\d)"').exec(html);
            return m ? nxJumuahValidTime(m[1]) : '';
          };
          const first = grab('jumua');
          if(first) times = { first, second: grab('jumua2') };
        }
      }catch(e){ /* rien affiché plutôt qu'une heure fausse */ }
    }
    if(state.nx.mosque && nxJumuahNormName(state.nx.mosque.name) === nxJumuahNormName(mq.name)){
      state.nx.jumuahMawaqit = { mosqueName: mq.name, lat: mq.lat, lon: mq.lon,
        first: times.first, second: times.second, at: Date.now() };
      saveState(); nxRefresh();
    }
  }catch(e){
    nxJumuahFetchRetryAt = Date.now() + 3600 * 1000;
  }finally{
    nxJumuahFetchInFlight = false;
  }
}
function nxIsFriday(now, nx){
  const tz = nxTargetTimeZone(nx || {});
  if(tz){
    try{
      return new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday:'short' }).format(now) === 'Fri';
    }catch(e){ /* repli jour local */ }
  }
  return now.getDay() === 5;
}
function nxRenderJumuah(now){
  const el = document.getElementById('nxJumuahCard');
  if(!el) return;
  if(nxIsFriday(now, state.nx) && state.nx.mosque) nxFetchJumuahMawaqit(false);
  const times = nxJumuahTimes(state.nx);
  const sessions = [times.first, times.second].filter(Boolean);
  if(!nxIsFriday(now, state.nx)){ el.innerHTML = ''; return; }
  if(!sessions.length){ el.innerHTML = ''; return; } /* v144 : الجمعة uniquement si heures exactes (Mawaqit/vérifiées/manuel), sinon rien */
  const rows = sessions.map(t=>nxTime24(t)).join(' · ');
  el.innerHTML = `<div class="nx-jumuah-card" role="note" aria-label="صلاة الجمعة">
    <span class="nx-jumuah-title"><span class="ic ic-mosque" aria-hidden="true"></span><span>صلاة الجمعة${times.source === 'mawaqit' ? '<small class="nx-jumuah-source">مواقيت</small>' : ''}</span></span>
    <span class="nx-jumuah-sessions" dir="ltr">${rows}</span>
  </div>`;
}
function nxSetJumuah(key, value){
  if(key !== 'first' && key !== 'second') return;
  const current = nxJumuahTimes(state.nx);
  const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '') ? value : '';
  state.nx.jumuah = { first: current.first, second: current.second, edited: true };
  state.nx.jumuah[key] = valid;
  saveState(); nxRefresh();
  showToast('تم حفظ وقت صلاة الجمعة ✓');
}
function nxResetJumuah(){
  state.nx.jumuah = { first:'', second:'', edited:false };
  saveState(); nxRefresh(); nxOpenSettings();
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

  nxRenderJumuah(now);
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
      <span class="nx-prayer-row-time">${nxTime24(t.str)}${iq > 0 ? `<small class="nx-iqama">+${n(iq)}</small>` : ''}</span>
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
  nxSyncSchedules(true);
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
  saveState(); nxRefresh(); nxSyncSchedules(true); nxFetchJumuahMawaqit(true);
  nxOpenMosques();
  showToast('تم اختيار المسجد: ' + m.name + ' • ' + nxMethodDef(state.nx).label);
}
function nxClearMosque(){
  if(!state.nx.mosque) return;
  state.nx.mosque = null;
  saveState(); nxRefresh(); nxSyncSchedules(true);
  nxOpenMosques();
  showToast('تم إلغاء اختيار المسجد — المواقيت حسب موقعك');
}
function nxOpenSettings(){
  const nx = state.nx;
  if(nx.mosque) nxFetchJumuahMawaqit(false);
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
    <div class="nx-field" style="margin-bottom:14px"><label>صلاة الجمعة (يوم الجمعة فقط)</label>
      <div class="nx-jumuah-fields">
        <span><label for="nxJumuahFirst">الجلسة الأولى</label><input type="time" id="nxJumuahFirst" value="${nxJumuahTimes(nx).first}" onchange="nxSetJumuah('first', this.value)" /></span>
        <span><label for="nxJumuahSecond">الجلسة الثانية (اختيارية)</label><input type="time" id="nxJumuahSecond" value="${nxJumuahTimes(nx).second}" onchange="nxSetJumuah('second', this.value)" /></span>
      </div>
      <p class="nx-muted" style="margin:8px 2px 0;font-size:12px;line-height:1.7">الأوقات تأتي من مواقيت للمسجد المختار. عدّلها هنا فقط إذا أردت تصحيحها بنفسك، واترك الجلسة الثانية فارغة إذا كانت هناك جلسة واحدة فقط. تُعرض في أسفل شاشة الصلاة يوم الجمعة فقط.</p>
      ${nx.jumuah && nx.jumuah.edited ? '<button type="button" class="nx-btn-ghost" style="width:100%;margin-top:8px" onclick="nxResetJumuah()">إعادة أوقات الجمعة الافتراضية</button>' : ''}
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
  const active = !!nxCompassHandler || nxCompassSessionChoice() === 'granted';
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
/* v145 : autorisation mémorisée définitivement (localStorage), une seule fois.
   Avant : sessionStorage, donc le bouton revenait à chaque réouverture. */
function nxCompassSessionChoice(){
  try{ return localStorage.getItem('qurani_compass_choice') || sessionStorage.getItem('qurani_compass_choice') || ''; }catch(e){ return ''; }
}
function nxCompassRememberChoice(v){
  try{ localStorage.setItem('qurani_compass_choice', v); }catch(e){}
  try{ sessionStorage.setItem('qurani_compass_choice', v); }catch(e){}
}
let nxCompassGestureBound = false;
function nxCompassBindFirstGesture(){
  if(nxCompassGestureBound) return;
  nxCompassGestureBound = true;
  const once = ()=>{
    document.removeEventListener('pointerdown', once, true);
    nxCompassGestureBound = false;
    if(!nxCompassHandler && nxCompassSessionChoice() === 'granted') nxEnableCompass(true);
  };
  document.addEventListener('pointerdown', once, true);
}
/* Geste explicite uniquement (bouton القبلة / تفعيل بوصلة الجهاز) :
   une demande par geste, choix mémorisé pour la session, refus = direction
   statique + bouton visible pour réessayer, sans harcèlement. */
function nxEnableCompass(silent){
  if(nxCompassHandler || nxCompassPermPending) return;
  if(nxCompassNeedsPermission()){
    nxCompassPermPending = true;
    DeviceOrientationEvent.requestPermission().then(res=>{
      nxCompassPermPending = false;
      if(res === 'granted'){
        nxCompassRememberChoice('granted');
        nxCompassStart(!!silent);
      } else if(silent){
        nxCompassBindFirstGesture();
        nxUpdateCompassVisibility();
      } else {
        nxCompassRememberChoice('denied');
        showToast('يرجى السماح بالوصول إلى الاتجاه');
        nxUpdateCompassVisibility();
      }
    }).catch(()=>{
      nxCompassPermPending = false;
      if(silent){ nxCompassBindFirstGesture(); nxUpdateCompassVisibility(); return; }
      nxCompassRememberChoice('denied');
      showToast('تعذر تفعيل البوصلة');
      nxUpdateCompassVisibility();
    });
    return;
  }
  nxCompassRememberChoice('granted');
  nxCompassStart(!!silent);
}
/* Entrée écran الصلاة v145 : Android aucun prompt, capteur auto toujours.
   iOS : si déjà autorisé une fois, pas de bouton, tentative auto puis
   premier toucher quelconque relance sans bouton (exigence Safari).
   Bouton seulement si jamais autorisé ou refusé. */
function nxAutoCompass(){
  if(nxCompassHandler || !nxCompassSupported()) return;
  if(!nxCompassNeedsPermission()){ nxCompassRememberChoice('granted'); nxCompassStart(true); return; }
  if(nxCompassSessionChoice() === 'granted'){
    nxUpdateCompassVisibility();
    nxCompassBindFirstGesture();
    nxEnableCompass(true);
    return;
  }
  nxUpdateCompassVisibility();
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
  if(typeof nxNavSheetOpened === 'function') nxNavSheetOpened();
}
function nxSheetBack(){
  // Le bouton retour de la feuille suit le même historique que la flèche Android.
  if(typeof nxNavSheetDepth !== 'undefined' && nxNavSheetDepth > 0){ history.back(); return; }
  const fn = nxSheetBackFn;
  if(fn) fn();
}
function nxCloseSheet(fromBack){
  if(!fromBack && typeof nxNavSheetConsume === 'function') nxNavSheetConsume();
  document.getElementById('nxSheet').classList.remove('show');
  nxSheetBackFn = null;
  nxSheetDetailKey = null;
  const back = document.getElementById('nxSheetBack');
  if(back) back.classList.add('hidden');
  if(typeof nxAdhanIsPreview !== 'undefined' && nxAdhanIsPreview) nxStopAdhan();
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
  lang: { title:'اللغة', body:'واجهة التطبيق بالعربية أو الفرنسية أو الإنجليزية (القائمة ← اللغة). نصوص القرآن والأذكار والأدعية محفوظة بلغتها الأصلية مع ذكر المصدر.' },
  help: { title:'المساعدة', body:'من الرئيسية يمكنك الوصول إلى المواقيت والقبلة والمصحف والأذكار. من تبويب «وردي» تتابع خطة الحفظ والمراجعة. من «القائمة» تجد الإعدادات والنسخ الاحتياطي والمساعدة.\n\nلضبط المواقيت: اضغط على اسم المدينة في شاشة الصلاة لاختيار مدينة أو تفعيل GPS، واضغط على اسم الطريقة لتغيير مرجع الحساب.' },
  terms: { title:'الشروط', body:'التطبيق للاستخدام الشخصي في متابعة تلاوة القرآن الكريم وحفظه والعبادات. المراجع القرآنية والحديثية مذكورة بجانب كل نص. لا يقدّم التطبيق فتوى أو حكماً شرعياً.' },
  privacy: { title:'سياسة الخصوصية', body:'بيانات التقدم والمدينة والإعدادات والصورة الشخصية تُخزّن محلياً على جهازك (localStorage) فقط. لا يُرسل أي بيانات شخصية إلى خوادم خارجية. يُستخدم الموقع الجغرافي فقط عند موافقتك لحساب المواقيت والقبلة، ويُحفظ على جهازك فقط؛ وعند ضغط «تحديث الموقع» فقط تُرسل الإحداثيات مرة واحدة إلى OpenStreetMap (Nominatim) لمعرفة اسم المدينة.' }
};
function nxOpenInfo(key){
  const info = NX_INFO[key];
  if(!info) return;
  nxShowSheet(info.title, `<p style="white-space:pre-line;font-size:14px;line-height:1.9;color:inherit">${info.body}</p>`);
}
function nxLogout(){
  nxShowSheet('تسجيل الخروج', `
    <p style="font-size:14px;line-height:1.9;color:inherit">لا يتطلب التطبيق حساباً أو تسجيل دخول. «تسجيل الخروج» يمسح الصورة الشخصية والموقع المحفوظ من هذا الجهاز فقط، ويُبقي تقدمك في حفظ القرآن.</p>
    <button type="button" class="nx-btn-green" style="width:100%" onclick="nxClearProfile()">مسح الملف الشخصي والموقع</button>
  `);
}
function nxClearProfile(){
  state.nx.avatar=''; state.nx.gps=false; state.nx.cityKey='alger'; state.nx.cityName='الجزائر';
  state.nx.lat=36.7538; state.nx.lon=3.0588; state.nx.tz=1; state.nx.tzName='Africa/Algiers'; state.nx.elevation=null; state.nx.lastPosition=null;
  saveState(); nxCloseSheet(); nxRefresh(); showToast('تم مسح بيانات الملف الشخصي');
}
