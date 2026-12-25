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
function nxAdhanUrl(i){ return 'Adhan%20mp3/azan' + i + '.mp3'; }
const NX_PRAYERS = [
  { key: 'fajr',    name: 'الفجر',   icon: '<path d="M12 3v2M4.2 4.2l1.4 1.4M19.8 4.2l-1.4 1.4M2 12h2M20 12h2M5 19h14M8 22h8"/>' },
  { key: 'sunrise', name: 'الشروق', icon: '<path d="M12 3v4M5.6 5.6l2.8 2.8M18.4 5.6l-2.8 2.8M3 16h18M7 16a5 5 0 0 1 10 0"/>' },
  { key: 'dhuhr',   name: 'الظهر',  icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2"/>' },
  { key: 'asr',     name: 'العصر',  icon: '<circle cx="12" cy="15" r="3.5"/><path d="M12 4v3M4 20h16M5.5 9.5l2 2M18.5 9.5l-2 2"/>' },
  { key: 'maghrib', name: 'المغرب', icon: '<path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 3v3M5.5 6.5l2 2M18.5 6.5l-2 2M6 21h12"/>' },
  { key: 'isha',    name: 'العشاء', icon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/><path d="M17 4v3M15.5 5.5h3"/>' }
];

/* Angles solaires par méthode (source : AlAdhan API / méthodes standardisées) */
const NX_METHODS = {
  UOIF:    { label: 'UOIF',              fajr: 12,   isha: 12,   source: 'اتحاد المنظمات الإسلامية في فرنسا (12° / 12°)' },
  ALGERIA: { label: 'الجزائر',           fajr: 18,   isha: 17,   source: 'وزارة الشؤون الدينية الجزائرية (18° / 17°)' },
  MWL:     { label: 'رابطة العالم الإسلامي', fajr: 18, isha: 17, source: 'رابطة العالم الإسلامي (18° / 17°)' },
  MAKKAH:  { label: 'أم القرى',          fajr: 18.5, ishaMin: 90, source: 'جامعة أم القرى بمكة (18.5° / 90 دقيقة)' },
  EGYPT:   { label: 'الهيئة المصرية',    fajr: 19.5, isha: 17.5, source: 'الهيئة المصرية العامة للمساحة (19.5° / 17.5°)' },
  MOROCCO: { label: 'المغرب / الحبوس',   fajr: 19,   isha: 17,   source: 'وزارة الأوقاف والشؤون الإسلامية بالمغرب (19° / 17°)' },
  KARACHI: { label: 'جامعة كراتشي',      fajr: 18,   isha: 18,   source: 'جامعة العلوم الإسلامية بكراتشي (18° / 18°)' },
  ISNA:    { label: 'الجمعية الإسلامية بأمريكا الشمالية', fajr: 15, isha: 15, source: 'الجمعية الإسلامية بأمريكا الشمالية (15° / 15°)' },
  CUSTOM:  { label: 'مخصصة',             fajr: 18,   isha: 17,   source: 'زوايا مخصصة من المستخدم' }
};

/* مدن أساسية (إحداثيات معتمدة) + إمكانية تحديد الموقع تلقائياً */
const NX_CITIES = [
  { key:'alger',      name:'الجزائر',        lat:36.7538, lon:3.0588,  tz:1 },
  { key:'oran',       name:'وهران',          lat:35.6971, lon:-0.6308, tz:1 },
  { key:'constantine',name:'قسنطينة',        lat:36.3650, lon:6.6147,  tz:1 },
  { key:'setif',      name:'سطيف',           lat:36.1911, lon:5.4139,  tz:1 },
  { key:'blida',      name:'البليدة',        lat:36.4712, lon:2.8260,  tz:1 },
  { key:'annaba',     name:'عنابة',          lat:36.9000, lon:7.7667,  tz:1 },
  { key:'batna',      name:'باتنة',          lat:35.5550, lon:6.1741,  tz:1 },
  { key:'tlemcen',    name:'تلمسان',         lat:34.8811, lon:-1.3181, tz:1 },
  { key:'bejaia',     name:'بجاية',          lat:36.7511, lon:5.0654,  tz:1 },
  { key:'biskra',     name:'بسكرة',          lat:34.7948, lon:5.7281,  tz:1 },
  { key:'tizi',       name:'تيزي وزو',       lat:36.7150, lon:4.0456,  tz:1 },
  { key:'mostaganem', name:'مستغانم',        lat:35.9333, lon:0.0917,  tz:1 },
  { key:'skikda',     name:'سكيكدة',         lat:36.8769, lon:6.9067,  tz:1 },
  { key:'mascara',    name:'معسكر',          lat:35.3917, lon:0.1453,  tz:1 },
  { key:'ouargla',    name:'ورقلة',          lat:31.9500, lon:5.3333,  tz:1 },
  { key:'ghardaia',   name:'غرداية',         lat:32.4946, lon:3.6744,  tz:1 },
  { key:'eloued',     name:'الوادي',         lat:33.3719, lon:6.8519,  tz:1 },
  { key:'chlef',      name:'الشلف',          lat:36.1619, lon:1.3319,  tz:1 },
  { key:'djelfa',     name:'الجلفة',         lat:34.6694, lon:3.2592,  tz:1 },
  { key:'sidi',       name:'سيدي بلعباس',    lat:35.2667, lon:-0.6333, tz:1 },
  { key:'laghouat',   name:'الأغواط',        lat:33.7361, lon:2.9969,  tz:1 },
  { key:'tamanrasset',name:'تمنراست',        lat:22.7850, lon:5.5228,  tz:1 },
  { key:'casablanca', name:'الدار البيضاء',  lat:33.5731, lon:-7.5898, tz:1 },
  { key:'rabat',      name:'الرباط',         lat:34.0209, lon:-6.8416, tz:1 },
  { key:'marrakech',  name:'مراكش',          lat:31.6295, lon:-7.9811, tz:1 },
  { key:'fez',        name:'فاس',            lat:34.0181, lon:-5.0078, tz:1 },
  { key:'tangier',    name:'طنجة',           lat:35.7595, lon:-5.8340, tz:1 },
  { key:'makkah',     name:'مكة المكرمة',    lat:21.4225, lon:39.8262, tz:3 },
  { key:'medina',     name:'المدينة المنورة',lat:24.4672, lon:39.6111, tz:3 },
  { key:'riyadh',     name:'الرياض',         lat:24.7136, lon:46.6753, tz:3 },
  { key:'cairo',      name:'القاهرة',        lat:30.0444, lon:31.2357, tz:2 },
  { key:'paris',      name:'باريس',          lat:48.8566, lon:2.3522,  tz:1 },
  { key:'marseille',  name:'مرسيليا',        lat:43.2965, lon:5.3698,  tz:1 },
  { key:'lyon',       name:'ليون',           lat:45.7640, lon:4.8357,  tz:1 },
  { key:'london',     name:'لندن',           lat:51.5074, lon:-0.1278, tz:0 },
  { key:'montreal',   name:'مونتريال',       lat:45.5017, lon:-73.5673,tz:-5 }
];

/* ---------- Sources fiables :Coran et hadiths sahihs uniquement ---------- */
const NX_ADHKAR = [
  { cat:'صباح', text:'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', ref:'رواه الترمذي (3391)، حسن صحيح' },
  { cat:'مساء', text:'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ المَصِيرُ', ref:'رواه الترمذي (3392)، حسن صحيح' },
  { cat:'general', text:'سُبْحَانَ اللهِ وَبِحَمْدِهِ، سُبْحَانَ اللهِ العَظِيمِ', ref:'رواه البخاري (6406) ومسلم (2694)' },
  { cat:'general', text:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ', ref:'رواه البخاري (4205) ومسلم (2704)' },
  { cat:'general', text:'الحَمْدُ لِلَّهِ حَمْداً كَثِيراً طَيِّباً مُبَارَكاً فِيهِ', ref:'رواه البخاري (6338)' },
  { cat:'general', text:'أَسْتَغْفِرُ اللهَ العَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الحَيُّ القَيُّومُ وَأَتُوبُ إِلَيْهِ', ref:'رواه أبو داود (1517) والترمذي (3577)، حسن' },
  { cat:'صلاة', text:'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ', ref:'رواه البخاري (3370) ومسلم (406)' },
  { cat:'general', text:'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ المُلْكُ وَلَهُ الحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', ref:'رواه البخاري (6403) ومسلم (2694)' }
];
const NX_DUAS = [
  { cat:'قرآن', text:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', ref:'سورة البقرة، الآية 201' },
  { cat:'قرآن', text:'وَقُل رَّبِّ زِدْنِي عِلْمًا', ref:'سورة طه، الآية 114' },
  { cat:'قرآن', text:'رَبِّ اشْرَحْ لِي صَدْرِي، وَيَسِّرْ لِي أَمْرِي، وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي، يَفْقَهُوا قَوْلِي', ref:'سورة طه، الآيتان 25–28' },
  { cat:'قرآن', text:'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي، رَبَّنَا وَتَقَبَّلْ دُعَاءِ', ref:'سورة إبراهيم، الآية 40' },
  { cat:'قرآن', text:'رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا، وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى القَوْمِ الكَافِرِينَ', ref:'سورة آل عمران، الآية 147' },
  { cat:'قرآن', text:'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً، إِنَّكَ أَنتَ الوهَّابُ', ref:'سورة آل عمران، الآية 8' },
  { cat:'سنة', text:'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْماً كَثِيراً، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِندِكَ وَارْحَمْنِي، إِنَّكَ أَنتَ الغَفُورُ الرَّحِيمُ', ref:'رواه البخاري (834) ومسلم (2705)' },
  { cat:'سنة', text:'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي، وَالْهِمْنِي رُشْدِي', ref:'رواه مسلم (2725)' },
  { cat:'سنة', text:'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الهَمِّ وَالحَزَنِ، وَالعَجْزِ وَالكَسَلِ، وَالبُخْلِ وَالجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ', ref:'رواه البخاري (6369)' }
];
const NX_RUQYA = [
  { text:'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ العَلِيمُ', ref:'رواه أبو داود (5088) والترمذي (3388)، صحيح' },
  { text:'بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُضِرُّكَ، مِنْ نَفْسٍ أَوْ عَيْنٍ أَوْ جَنَّةٍ، بِسْمِ اللَّهِ أَرْقِيكَ، لَا يَضُرُّكَ شَيْءٌ إِنْ شَاءَ اللَّهُ', ref:'رواه مسلم (2186)، حديث جبريل عليه السلام في الرقية' },
  { text:'سورة الفاتحة، وآية الكرسي (البقرة 255)، وسور الإخلاص والفلق والناس', ref:'القرآن الكريم • آية الكرسي وسورة الفاتحة والمعوذات (رواه البخاري 5001)' }
];
const NX_FRIDAY = [
  { text:'خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ يَوْمُ الجُمُعَةِ، فِيهِ خُلِقَ آدَمُ، وَفِيهِ أُدْخِلَ الجَنَّةَ، وَفِيهِ أُخْرِجَ مِنْهَا، وَلَا تَقُومُ السَّاعَةُ إِلَّا فِي يَوْمِ الجُمُعَةِ', ref:'رواه مسلم (854)' },
  { text:'فَإِذَا قَضَيْتُمُ الصَّلَاةَ فَانتَشِرُوا فِي الأَرْضِ وَابْتَغُوا مِن فَضْلِ اللَّهِ وَاذْكُرُوا اللَّهَ كَثِيرًا لَّعَلَّكُمْ تُفْلِحُونَ', ref:'سورة الجمعة، الآية 10' },
  { text:'إِنَّ مِنْ أَفْضَلِ أَيَّامِكُمْ يَوْمَ الجُمُعَةِ، فَأَكْثِرُوا فِيهِ مِنَ الصَّلَاةِ عَلَيَّ، فَإِنَّ صَلَاتَكُمْ مَعْرُوضَةٌ عَلَيَّ', ref:'رواه مسلم (408)' }
];
const NX_TASBIH_PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الحَمْدُ لِلَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'
];
const NX_LIVE = [
  { name:'قناة القرآن الكريم', url:'https://www.youtube.com/@AlQuranAlKareemTV', desc:'بث مباشر لتلاوة القرآن الكريم' },
  { name:'قناة اقرأ', url:'https://www.youtube.com/@iqraatv', desc:'قناة اقرأ الإسلامية' },
  { name:'قناة القرآن والتفسير', url:'https://www.youtube.com/@QuranTafsir', desc:'برامج تلاوة وتفسير' }
];

/* ---------- Normalisation de state.nx (sans toucher aux champs existants) ---------- */
function nxDefault(){
  const prayerPreferences = QuranInteraction.normalizePrayerPreferences({}, true);
  return {
    cityKey:'alger', cityName:'الجزائر', lat:36.7538, lon:3.0588, tz:1, elevation:null, gps:false,
    method:'UOIF', asr:'standard', adjust:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},
    alerts:{fajr:true,sunrise:false,dhuhr:true,asr:true,maghrib:true,isha:true},
    modes:prayerPreferences.modes, adhans:prayerPreferences.adhans,
    adhan:1, fired:{}, favs:[], avatar:'', tasbihCount:0, tasbihPhrase:0, contentView:'adhkar', menuFilter:'all', heading:null,
    qiblaVibrate:false
  };
}
function nxNum(v, fallback, min, max){
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : fallback;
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
  out.elevation = (nx.elevation === null || nx.elevation === undefined || !Number.isFinite(Number(nx.elevation))) ? null : nxNum(nx.elevation,0,-500,9000);
  out.method = Object.prototype.hasOwnProperty.call(NX_METHODS, nx.method) ? nx.method : 'UOIF';
  out.asr = nx.asr === 'hanafi' ? 'hanafi' : 'standard';
  out.adjust = Object.assign({}, d.adjust);
  for(const k of Object.keys(d.adjust)) out.adjust[k] = Math.round(nxNum(nx.adjust && nx.adjust[k], 0, -60, 60));
  out.alerts = Object.assign({}, d.alerts);
  const prayerPreferences = QuranInteraction.normalizePrayerPreferences(nx, !hasSavedNx);
  out.modes = prayerPreferences.modes;
  for(const p of NX_PRAYERS){
    out.alerts[p.key] = hasSavedNx ? !!(nx.alerts && nx.alerts[p.key]) : !!d.alerts[p.key];
  }
  out.adhans = prayerPreferences.adhans;
  out.qiblaVibrate = nx.qiblaVibrate === true;
  out.gps = !!nx.gps;
  out.favs = Array.isArray(nx.favs) ? nx.favs.filter(x=>typeof x==='string').slice(0,200) : [];
  out.avatar = typeof nx.avatar === 'string' && nx.avatar.startsWith('data:image/') ? nx.avatar.slice(0,250000) : '';
  out.tasbihCount = Math.floor(nxNum(nx.tasbihCount,0,0,1000000));
  out.tasbihPhrase = Math.floor(nxNum(nx.tasbihPhrase,0,0,NX_TASBIH_PHRASES.length-1));
  out.contentView = ['adhkar','dua','ruqya','friday','tasbih','live','library'].includes(nx.contentView) ? nx.contentView : 'adhkar';
  out.menuFilter = ['all','quran','worship','media'].includes(nx.menuFilter) ? nx.menuFilter : 'all';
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
function nxSunPosition(jd){
  const D = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * D) % 360;
  const q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin(g * NX_RAD) + 0.020 * Math.sin(2 * g * NX_RAD)) % 360;
  const e = 23.439 - 0.00000036 * D;
  const decl = Math.asin(Math.sin(e * NX_RAD) * Math.sin(L * NX_RAD)) * NX_DEG;
  const ra = Math.atan2(Math.cos(e * NX_RAD) * Math.sin(L * NX_RAD), Math.cos(L * NX_RAD)) * NX_DEG;
  let eqt = q / 15 - (ra / 15);
  eqt = ((eqt + 12) % 24 + 24) % 24 - 12;
  return { decl, eqt: eqt * 60 }; // eqt en minutes
}
function nxSunAngleTime(lat, decl, angle, tz, eqt, lon, afternoon){
  const cosH = (Math.cos(angle * NX_RAD) - Math.sin(lat * NX_RAD) * Math.sin(decl * NX_RAD)) / (Math.cos(lat * NX_RAD) * Math.cos(decl * NX_RAD));
  if(cosH < -1 || cosH > 1) return null;
  const H = Math.acos(cosH) * NX_DEG; // degrés
  return 12 + tz - lon / 15 - eqt / 60 + (afternoon ? H : -H) / 15;
}
function nxMinutesToHM(min){
  const m = Math.round(min);
  const day = Math.floor(m / 1440);
  const norm = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60), mm = norm % 60;
  return { h, m: mm, day, str: String(h).padStart(2,'0') + ':' + String(mm).padStart(2,'0') };
}
function nxCalcPrayers(date, nx){
  const method = NX_METHODS[nx.method] || NX_METHODS.UOIF;
  // Midi local fixe : évite toute dérive des horaires au fil de la journée
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const jd = nxJulian(noon);
  const { decl, eqt } = nxSunPosition(jd);
  const lat = nx.lat, lon = nx.lon, tz = nx.tz;
  const dhuhr = 12 + tz - lon / 15 - eqt / 60;
  const sunrise = nxSunAngleTime(lat, decl, 90.833, tz, eqt, lon, false) ?? (12 + tz - lon/15 - eqt/60 - 6);
  const maghrib = nxSunAngleTime(lat, decl, 90.833, tz, eqt, lon, true) ?? (12 + tz - lon/15 - eqt/60 + 6);
  const fajr = nxSunAngleTime(lat, decl, 90 + method.fajr, tz, eqt, lon, false);
  let isha;
  if(method.ishaMin) isha = maghrib + method.ishaMin / 60;
  else isha = nxSunAngleTime(lat, decl, 90 + method.isha, tz, eqt, lon, true);

  // Asr : hauteur du soleil lorsque l'ombre = facteur × hauteur (1 = Shafi'i/Maliki/Hanbali, 2 = Hanafi)
  const factor = nx.asr === 'hanafi' ? 2 : 1;
  const altAsr = Math.atan(1 / (factor + Math.tan(Math.abs(lat - decl) * NX_RAD)));
  const cosHAsr = (Math.sin(altAsr) - Math.sin(lat * NX_RAD) * Math.sin(decl * NX_RAD)) / (Math.cos(lat * NX_RAD) * Math.cos(decl * NX_RAD));
  const hasr = Math.max(0, Math.acos(Math.max(-1, Math.min(1, cosHAsr))) * NX_DEG);
  const asr = dhuhr + hasr / 15;

  const vals = { fajr, sunrise, dhuhr, asr, maghrib, isha };
  const out = {};
  for(const p of NX_PRAYERS){
    let v = vals[p.key];
    if(v === null || !Number.isFinite(v)) v = dhuhr;
    out[p.key] = nxMinutesToHM((v * 60) + (nx.adjust[p.key] || 0));
  }
  return out;
}
function nxNextPrayer(prayers, now){
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for(const p of NX_PRAYERS){
    const t = prayers[p.key];
    const tMin = t.h * 60 + t.m + t.day * 1440;
    if(tMin > nowMin) return { key:p.key, name:p.name, time:t, diff:tMin - nowMin };
  }
  const first = prayers.fajr;
  return { key:'fajr', name:'الفجر', time:first, diff:(24 * 60 - nowMin) + first.h * 60 + first.m, tomorrow:true };
}
function nxFormatRemain(diff){
  const d = Math.max(0, Math.floor(diff));
  const h = Math.floor(d / 60), m = d % 60;
  return h > 0 ? `باقي ${n(h)} س ${n(m)} د` : `باقي ${n(m)} دقيقة`;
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
    setTimeout(()=>{ const c=document.getElementById('nxQiblaCard'); if(c) c.scrollIntoView({behavior:'smooth',block:'start'}); },120);
    return;
  }
  showTab(section);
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
  if(id === 'home' || id === 'mushaf') return 'ward';
  if(id === 'content') return 'content';
  if(id === 'menu' || id === 'settings' || id === 'quiz') return 'menu';
  if(id === 'prayers') return null;
  return 'home';
}

/* ---------- Mise à jour de l'accueil ---------- */
function nxRefresh(){
  if(!state.nx) nxNormalizeState(state);
  const nx = state.nx;
  const now = new Date();
  const prayers = nxCalcPrayers(now, nx);
  const next = nxNextPrayer(prayers, now);
  const target = document.getElementById('nxHomeNextName');
  if(!target) return; // écran non chargé

  document.getElementById('nxHomeCity').textContent = nx.cityName;
  target.textContent = next.name;
  document.getElementById('nxHomeNextTime').textContent = next.time.str;
  document.getElementById('nxHomeNextRemain').textContent = (next.tomorrow ? 'غداً، ' : '') + nxFormatRemain(next.diff);
  const bearing = nxQiblaBearing(nx.lat, nx.lon);
  const needle = document.getElementById('nxHomeNeedle');
  if(needle) needle.style.transform = `rotate(${bearing.toFixed(1)}deg)`;
  const head = document.getElementById('nxHeadDate');
  if(head) head.textContent = nxGregString(now) + ' • ' + nxHijriString(now);

  const lp = state.lastPage || 1;
  document.getElementById('nxHomeLastPage').textContent = 'صفحة ' + n(lp);
  const todayPlan=getTodayPlan(false).filter(item=>!item.skipped);
  const plannedCount=type=>todayPlan.filter(item=>item.type===type).length;
  document.getElementById('nxHomePlan').textContent = `اليوم: حفظ ${n(plannedCount('h'))} صفحة، مراجعة قريبة ${n(plannedCount('n'))}، مراجعة بعيدة ${n(plannedCount('f'))}`;
  document.getElementById('nxHomeTilawa').textContent = (document.getElementById('kTilawa')?.textContent || '0%');
  document.getElementById('nxHomeHifdh').textContent = (document.getElementById('kHifdh')?.textContent || '0%');
  document.getElementById('nxHomeNear').textContent = (document.getElementById('kNear')?.textContent || '0%');
  document.getElementById('nxHomeFar').textContent = (document.getElementById('kFar')?.textContent || '0%');
  document.getElementById('nxHomeBar').style.width = (document.getElementById('overallBar')?.style.width || '0%');
  document.getElementById('nxHomeStreak').textContent = n(calcStreak()) + ' يوم مواظبة';
  nxRenderPrayers(prayers, now, bearing);
  nxUpdateAdhanLabel();
  nxRenderContent();
  nxRenderAvatar();
}
function nxRenderAvatar(){
  const btn = document.getElementById('nxProfileBtn');
  if(!btn) return;
  const existing = btn.querySelector('img');
  if(state.nx.avatar){
    if(!existing){ const img=document.createElement('img'); img.alt='الصورة الشخصية'; btn.innerHTML=''; btn.appendChild(img); }
    btn.querySelector('img').src = state.nx.avatar;
  } else if(existing){
    btn.innerHTML = '<svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>';
  }
}

/* ---------- Écran الصلاة ---------- */
function nxRenderPrayers(prayers, now, bearing){
  const nx = state.nx;
  const next = nxNextPrayer(prayers, now);
  const m = NX_METHODS[nx.method] || NX_METHODS.UOIF;
  document.getElementById('nxCityName').textContent = nx.cityName + (nx.gps ? ' (موقع تلقائي)' : '');
  document.getElementById('nxMethodLabel').textContent = m.label;
  document.getElementById('nxPrayerSource').textContent = 'الحساب محلي بدون إنترنت • المرجع: ' + m.source;

  const angleEl = document.getElementById('nxQiblaAngle');
  if(angleEl) angleEl.textContent = n(Math.round(bearing)) + '°';
  const needle = document.getElementById('nxCompassNeedle');
  const compassWrap = document.getElementById('nxCompassWrap');
  if(compassWrap) compassWrap.classList.toggle('aligned', nxQiblaAligned);
  if(angleEl) angleEl.classList.toggle('aligned', nxQiblaAligned);
  const hapticSwitch = document.getElementById('nxQiblaVibrateSwitch');
  if(hapticSwitch) hapticSwitch.checked = nx.qiblaVibrate;
  if(needle){
    const rot = nx.heading === null ? bearing : bearing - nx.heading;
    needle.style.transform = `rotate(${rot.toFixed(1)}deg)`;
  }
  const hint = document.getElementById('nxQiblaHint');
  const hintSpan = hint && hint.querySelector('span');
  if(hintSpan) hintSpan.textContent = nxTurnInstruction(bearing, nx.heading);
  document.getElementById('nxQiblaDist').textContent = n(nxDistanceKm(nx.lat, nx.lon)) + ' كم';
  document.getElementById('nxQiblaAlt').textContent = nx.elevation === null ? 'غير متاح' : n(Math.round(nx.elevation)) + ' م';
  document.getElementById('nxQiblaCoords').textContent = n(nx.lat.toFixed(2)) + '° / ' + n(nx.lon.toFixed(2)) + '°';
  document.getElementById('nxDateGreg').textContent = nxGregString(now);
  document.getElementById('nxDateHijri').textContent = nxHijriString(now);

  const list = document.getElementById('nxPrayerList');
  if(!list) return;
  list.innerHTML = NX_PRAYERS.map(p=>{
    const t = prayers[p.key];
    const isNext = next.key === p.key;
    const on = !!nx.alerts[p.key];
    const mode = nx.modes[p.key] || 'silent';
    const modeChoice = NX_MODES.find(m=>m.key===mode) || NX_MODES[2];
    const modeLabel = modeChoice.key === 'audio' ? `صوت واهتزاز، ${nxAdhanName(nxPrayerAdhan(p.key))}` : modeChoice.key === 'vibrate' ? 'اهتزاز فقط' : 'صامت';
    return `<button type="button" class="nx-prayer-row ${isNext?'next':''}" onclick="nxOpenPrayerAlerts('${p.key}')" aria-label="إعدادات ${p.name}: ${modeLabel}${on?'، التنبيه مفعّل':'، التنبيه متوقف'}">
      <span class="nx-prayer-row-name"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true">${p.icon}</svg><span>${p.name}</span></span>
      <span class="nx-prayer-row-right">
        ${isNext ? '<span class="nx-next-badge">القادمة</span>' : ''}
        <span class="nx-prayer-row-time">${n(t.str)}</span>
        <span class="nx-mode-indicator ${modeChoice.key}" title="${modeLabel}" aria-hidden="true"><svg class="nx-icon" viewBox="0 0 24 24">${modeChoice.icon}</svg></span>
      </span>
    </button>`;
  }).join('');
}
function nxToggleAlert(key){
  state.nx.alerts[key] = !state.nx.alerts[key];
  if(state.nx.alerts[key]) nxRequestNotifications();
  saveState();
  nxRefresh();
  if(typeof nxSheetDetailKey !== 'undefined' && nxSheetDetailKey && document.getElementById('nxSheet').classList.contains('show')){
    nxOpenPrayerAlerts(nxSheetDetailKey);
  }
  showToast(state.nx.alerts[key] ? `تم تفعيل تنبيه ${NX_PRAYERS.find(p=>p.key===key).name}` : 'تم إيقاف التنبيه');
}
function nxOpenCity(){
  const cities = NX_CITIES.map(c=>`<button type="button" class="nx-list-btn ${state.nx.cityKey===c.key?'active':''}" onclick="nxChooseCity('${c.key}')"><span>${c.name}</span><span class="nx-muted">${n(c.lat.toFixed(2))}°, ${n(c.lon.toFixed(2))}°</span></button>`).join('');
  nxShowSheet('اختيار المدينة', `
    <button type="button" class="nx-btn-green" style="width:100%;margin-bottom:14px" onclick="nxDetectLocation()">
      <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
      تحديد موقعي تلقائياً (GPS)
    </button>
    <div class="nx-field"><label>أو ابحث عن مدينة</label><input type="text" id="nxCitySearch" placeholder="اكتب اسم المدينة..." oninput="nxFilterCities()" /></div>
    <div id="nxCityList">${cities}</div>
    <p class="nx-source-box">يعمل الحساب بدون إنترنت. عند اختيار مدينة يُضبط التوقيت المحلي تلقائياً حسب المنطقة الزمنية للمدينة.</p>
  `);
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
  Object.assign(state.nx, { cityKey:c.key, cityName:c.name, lat:c.lat, lon:c.lon, tz:c.tz, gps:false });
  saveState(); nxCloseSheet(); nxRefresh();
  showToast('تم ضبط المدينة: ' + c.name);
}
function nxDetectLocation(){
  if(!('geolocation' in navigator)){ showToast('الموقع غير مدعوم في هذا المتصفح'); return; }
  showToast('جاري تحديد الموقع...');
  navigator.geolocation.getCurrentPosition(pos=>{
    const { latitude, longitude, altitude } = pos.coords;
    const tz = -new Date().getTimezoneOffset() / 60;
    Object.assign(state.nx, {
      cityKey:'gps', cityName:'موقعي الحالي', lat:latitude, lon:longitude,
      tz, elevation: Number.isFinite(altitude) ? altitude : null, gps:true
    });
    saveState(); nxCloseSheet(); nxRefresh();
    showToast('تم تحديد موقعك بنجاح ✓');
  }, err=>{
    let msg = 'تعذر تحديد الموقع، اختر مدينة يدوياً';
    if(err && err.code === 1) msg = 'يرجى السماح بالوصول للموقع من إعدادات المتصفح';
    showToast(msg);
  }, { enableHighAccuracy:true, timeout:12000, maximumAge:120000 });
}
function nxOpenMethod(){
  const cur = state.nx;
  const opts = Object.entries(NX_METHODS).map(([k,v])=>`<button type="button" class="nx-list-btn ${cur.method===k?'active':''}" onclick="nxChooseMethod('${k}')"><span>${v.label}</span><span class="nx-muted">${v.ishaMin ? v.ishaMin+' د' : v.fajr+'° / '+v.isha+'°'}</span></button>`).join('');
  nxShowSheet('طريقة حساب المواقيت', opts + `<p class="nx-source-box">الطريقة الافتراضية UOIF، ويمكنك اختيار الجزائر (18°/17°) أو أي طريقة أخرى. تُحفظ اختياراتك على جهازك.</p>`);
}
function nxChooseMethod(key){
  if(!NX_METHODS[key]) return;
  state.nx.method = key;
  saveState(); nxCloseSheet(); nxRefresh();
  showToast('الطريقة: ' + NX_METHODS[key].label);
}
function nxEnableCompass(){
  const start = ()=>{
    if(typeof DeviceOrientationEvent === 'undefined'){
      showToast('هذا الجهاز لا يدعم مستشعر الاتجاه'); return;
    }
    let handler = (e)=>{
      const heading = QuranInteraction.compassHeadingFromEvent(e);
      if(heading !== null){
        state.nx.heading = heading;
        const bearing = nxQiblaBearing(state.nx.lat, state.nx.lon);
        const difference = QuranInteraction.angularDifference(state.nx.heading, bearing);
        const transition = QuranInteraction.updateAlignmentHysteresis(nxQiblaHapticArmed, difference);
        nxQiblaAligned = transition.aligned;
        nxQiblaHapticArmed = transition.armed;
        if(transition.shouldVibrate && state.nx.qiblaVibrate && typeof navigator.vibrate === 'function'){
          if(navigator.vibrate(250) === false) showToast('تعذر الاهتزاز على هذا الجهاز');
        }
        nxRefresh();
      }
    };
    if(nxCompassHandler) window.removeEventListener('deviceorientation', nxCompassHandler, true);
    window.addEventListener('deviceorientation', handler, true);
    nxCompassHandler = handler;
    showToast('تم تفعيل بوصلة الجهاز ✓');
  };
  if(typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'){
    DeviceOrientationEvent.requestPermission().then(res=>{ if(res==='granted') start(); else showToast('يرجى السماح بالوصول إلى الاتجاه'); }).catch(()=>showToast('تعذر تفعيل البوصلة'));
  } else start();
}
let nxCompassHandler = null;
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
        ${state.nx.avatar ? `<img src="${state.nx.avatar}" alt="الصورة الشخصية" style="width:100%;height:100%;object-fit:cover">` : '<svg class="nx-icon nx-icon-lg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>'}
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
  privacy: { title:'سياسة الخصوصية', body:'بيانات التقدم والمدينة والإعدادات والصورة الشخصية تُخزّن محلياً على جهازك (localStorage) فقط. لا يُرسل أي بيانات شخصية إلى خوادم خارجية. يُستخدم الموقع الجغرافي فقط عند موافقتك لحساب المواقيت والقبلة.' }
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
  state.nx.lat=36.7538; state.nx.lon=3.0588; state.nx.tz=1; state.nx.elevation=null;
  saveState(); nxCloseSheet(); nxRefresh(); showToast('تم مسح بيانات الملف الشخصي');
}

/* ---------- المحتوى : الأذكار، الأدعية، الرقية، الجمعة، السبحة، البث، المكتبة ---------- */
const NX_CONTENT_VIEWS = [
  { key:'adhkar', label:'الأذكار' }, { key:'dua', label:'الأدعية' }, { key:'ruqya', label:'الرقية' },
  { key:'friday', label:'الجمعة' }, { key:'tasbih', label:'السبحة' }, { key:'live', label:'البث المباشر' },
  { key:'library', label:'المكتبة' }
];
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
  const data = view==='adhkar' ? NX_ADHKAR : view==='dua' ? NX_DUAS : view==='ruqya' ? NX_RUQYA : view==='friday' ? NX_FRIDAY : null;
  if(data){
    body.innerHTML = `<div class="nx-content-search"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="text" id="nxContentSearch" placeholder="ابحث في النصوص..." oninput="nxFilterContent()" /></div>
      <div id="nxContentItems">${data.map((it,i)=>nxTextCard(it, view+'-'+i)).join('')}</div>
      <p class="nx-source-box">جميع النصوص منشولة من القرآن الكريم أو من الأحاديث النبوية الصحيحة، والمصدر مذكور تحت كل نص. لا يوجد نص مؤلَّف أو مجهول المصدر.</p>`;
    return;
  }
  if(view === 'live'){
    body.innerHTML = `<p class="nx-muted" style="margin:0 0 12px">روابط لقنوات تلاوة القرآن الرسمية (تتطلب اتصالاً بالإنترنت):</p>` +
      NX_LIVE.map(l=>`<a class="nx-list-btn" href="${l.url}" target="_blank" rel="noopener noreferrer" style="text-decoration:none"><span><strong>${l.name}</strong><small class="nx-muted" style="display:block">${l.desc}</small></span><svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></a>`).join('') +
      `<p class="nx-source-box">التطبيق لا يستضيف بثاً مباشراً ولا يضمن استمرار الروابط الخارجية؛ تُفتح القنوات الرسمية في المتصفح.</p>`;
    return;
  }
  body.innerHTML = `
    <div class="nx-menu-intro">
      <div><h2>مكتبتك وأدواتك</h2><p>كل ما تحتاجه للقراءة والمتابعة في مكان واحد.</p></div>
      <span class="nx-menu-intro-icon"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h7"/></svg></span>
    </div>
    <div class="nx-menu-grid">
      <button type="button" class="nx-menu-card tall" onclick="nxGo('mushaf')">
        <span class="nx-menu-icon"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v14m0-14c-2-2-5-2-9-1v13c4-1 7-1 9 1m0-13c2-2 5-2 9-1v13c-4-1-7-1-9 1"/></svg></span>
        <div><h3>المصحف الشريف</h3><p>ثلاث نسخ برواية ورش، 604 صفحة، متاح دون إنترنت.</p></div>
        <span class="nx-menu-foot">متابعة القراءة <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="nxGo('settings')">
        <span class="nx-menu-icon"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h16M7 15l4-4 3 3 6-7"/><path d="M16 7h4v4"/></svg></span>
        <div><h3>الحفظ والمراجعة</h3><p>اضبط أهداف وردك اليومي.</p></div>
        <span class="nx-menu-foot">إعداد الخطة <svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
      <button type="button" class="nx-menu-card" onclick="showTab('quiz')">
        <span class="nx-menu-icon"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.1 1-1.8 1.2-1.8 2.7M12 17h.01"/></svg></span>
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
function nxTextCard(it, id){
  const fav = state.nx.favs.includes(id);
  return `<div class="nx-dua-card" data-search="${(it.text + ' ' + it.ref).replace(/"/g,'&quot;')}">
    <p class="nx-dua-text">${it.text}</p>
    <span class="nx-dua-ref">${it.ref}</span>
    <div class="nx-dua-actions">
      <button type="button" class="${fav?'fav':''}" onclick="nxToggleFav('${id}')"><svg class="nx-icon" viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg><span>${fav?'في المفضلة':'حفظ'}</span></button>
      <button type="button" onclick="nxCopyText('${id}')"><svg class="nx-icon" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>نسخ</span></button>
    </div>
  </div>`;
}
function nxCurrentItem(id){
  const view = id.split('-')[0];
  const idx = parseInt(id.split('-')[1],10);
  const data = view==='adhkar' ? NX_ADHKAR : view==='dua' ? NX_DUAS : view==='ruqya' ? NX_RUQYA : NX_FRIDAY;
  return data && data[idx] ? data[idx] : null;
}
function nxContentView(view){
  if(!NX_CONTENT_VIEWS.some(v=>v.key===view)) return;
  state.nx.contentView = view;
  saveState(); nxRenderContent(true);
}
function nxFilterContent(){
  const q = (document.getElementById('nxContentSearch')?.value || '').trim();
  document.querySelectorAll('#nxContentItems .nx-dua-card').forEach(c=>{
    c.classList.toggle('nx-hidden', q && !c.dataset.search.includes(q));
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
  const text = it.text + '\n(' + it.ref + ')';
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(()=>showToast('تم النسخ ✓')).catch(()=>nxFallbackCopy(text));
  else nxFallbackCopy(text);
}
function nxFallbackCopy(text){
  const ta = document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); showToast('تم النسخ ✓'); }catch(e){ showToast('تعذر النسخ'); }
  ta.remove();
}
function nxRenderTasbih(body){
  const phrase = NX_TASBIH_PHRASES[state.nx.tasbihPhrase] || NX_TASBIH_PHRASES[0];
  body.innerHTML = `
    <div class="nx-tasbih-counter">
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
  if(navigator.vibrate) navigator.vibrate(12);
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
const NX_MODES = [
  { key:'audio',   label:'صوت واهتزاز',    icon:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' },
  { key:'vibrate', label:'اهتزاز فقط', icon:'<rect x="8" y="5" width="8" height="14" rx="2"/><path d="M4 9v6M20 9v6"/>' },
  { key:'silent',  label:'صامت',   icon:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6m0-6-5 6"/>' }
];
function nxModeLabel(mode){ const m = NX_MODES.find(x=>x.key===mode); return m ? m.label : 'صوت واهتزاز'; }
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
  nxStopAdhan();
  if(m === 'silent') return;
  if(m === 'audio'){
    const idx = (num === undefined) ? state.nx.adhan : num;
    if(idx > 0){
      try{
        nxAdhanAudio = new Audio(nxAdhanUrl(idx));
        nxAdhanAudio.play().catch(()=>showToast('تعذر تشغيل الأذان. تحقق من إعدادات الصوت أو اتصالك بالإنترنت.'));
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
      <button type="button" class="nx-adhan-play" onclick="nxPreviewAdhan(${i})" aria-label="استماع الأذان ${n(i)}"><svg class="nx-icon nx-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 9 6-9 6V6Z"/></svg></button>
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

/* إعدادات كل صلاة على حدة : تفعيل + صوت/اهتزاز/صامت + اختيار المقطع */
function nxOpenPrayerAlerts(focusKey){
  const detailKey = (focusKey && NX_PRAYERS.some(p=>p.key===focusKey)) ? focusKey : null;
  if(detailKey){
    const p = NX_PRAYERS.find(x=>x.key===detailKey);
    const nx = state.nx;
    const mode = nx.modes[p.key] || 'audio';
    const track = nxPrayerAdhan(p.key);
    const inherited = nx.adhans[p.key] === undefined;
    const modesHtml = NX_MODES.map(m=>`<button type="button" class="nx-mode-btn ${mode===m.key?'active':''}" onclick="nxSetPrayerMode('${p.key}','${m.key}')"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true">${m.icon}</svg><span>${m.label}</span></button>`).join('');
    let tracks = `<button type="button" class="nx-list-btn ${inherited?'active':''}" onclick="nxSetPrayerAdhan('${p.key}','default')"><span>الافتراضي (${nxAdhanName(nx.adhan)})</span><span class="nx-muted">${inherited?'مختار':''}</span></button>`;
    tracks += nxAdhanRows(inherited ? -1 : track, i => `nxSetPrayerAdhan('${p.key}',${i})`);
    const trackPicker = mode === 'audio' ? `<div class="nx-field"><label>مقطع الأذان لهذه الصلاة</label>${tracks}</div>` : '';
    const html = `
      <div class="nx-alert-card" style="margin-bottom:14px">
        <div class="nx-alert-card-head">
          <strong>${p.name}</strong>
          <button type="button" class="nx-bell-toggle ${nx.alerts[p.key]?'on':''}" onclick="nxToggleAlert('${p.key}')" aria-label="تفعيل تنبيه ${p.name}" aria-pressed="${!!nx.alerts[p.key]}"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9Z"/><path d="M10 21h4"/></svg></button>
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
    const mode = nx.modes[p.key] || 'audio';
    const track = nxPrayerAdhan(p.key);
    return `<div class="nx-alert-card">
      <div class="nx-alert-card-head">
        <strong>${p.name}</strong><span class="nx-muted">${n(prayers[p.key].str)}</span>
        <button type="button" class="nx-bell-toggle ${on?'on':''}" onclick="nxToggleAlert('${p.key}')" aria-label="تفعيل تنبيه ${p.name}" aria-pressed="${on}"><svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9Z"/><path d="M10 21h4"/></svg></button>
      </div>
      <div class="nx-alert-line">
        <span>${on ? `${nxModeLabel(mode)} • ${nxAdhanName(track)}` : 'التنبيه متوقف'}</span>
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
  nxOpenPrayerAlerts(key);
}
function nxApplyPrayerToAll(key){
  const mode = state.nx.modes[key] || 'audio';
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
    const tMin = t.h * 60 + t.m;
    const key = today + ':' + p.key;
    if(nx.fired[key] || nowMin < tMin || nowMin > tMin + 2) continue;
    nx.fired[key] = true;
    if(Object.keys(nx.fired).length > 40) nx.fired = { [key]: true };
    saveState();
    const msg = `حان وقت صلاة ${p.name} — ${nx.cityName}`;
    if('Notification' in window && Notification.permission === 'granted'){
      try{ navigator.serviceWorker.ready.then(reg=>reg.showNotification('مواقيت الصلاة', { body:msg, icon:'icons/icon-192.png', badge:'icons/icon-192.png', dir:'rtl', lang:'ar' })).catch(()=>new Notification('مواقيت الصلاة',{body:msg})); }
      catch(e){ try{ new Notification('مواقيت الصلاة',{body:msg}); }catch(_){} }
    }
    const mode = nx.modes[p.key] || 'audio';
    nxPlayAdhan(nxPrayerAdhan(p.key), mode);
    showToast(msg);
  }
}
function nxRequestNotifications(){
  if(!('Notification' in window) || Notification.permission === 'granted') return;
  Notification.requestPermission().catch(()=>{});
}

/* ---------- Initialisation ---------- */
function nxInit(){
  nxNormalizeState(state);
  nxRenderAvatar();
  nxMenuFilter(state.nx.menuFilter);
  nxRefresh();
  nxCheckPrayerAlerts();
  setInterval(nxRefresh, 30000);
  setInterval(nxCheckPrayerAlerts, 15000);
}
