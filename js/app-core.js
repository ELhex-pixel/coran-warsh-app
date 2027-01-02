/* ==========================================================================
   js/app-core.js — script historique de l'app (وردي, suivi حفظ/مراجعة,
   mushaf en images, quiz, réglages, démarrage init()).
   v101 : extrait tel quel du <script> inline d'index.html, chargé en
   dernier dans le même ordre qu'avant (après les modules js/*).
   ========================================================================== */
/* (pas de 'use strict' ici : le script historique n'en avait pas, comportement inchangé) */

const JUZ_START = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582,605];
const JUZ_NAMES = ["آلم","سَيَقُول","تِلْكَ الرُّسُل","لَنْ تَنَالُوا","وَالْمُحْصَنَات","لَا يُحِبُّ اللَّه","وَإِذَا سَمِعُوا","وَلَوْ أَنَّنَا","قَالَ الْمَلَأ","وَاعْلَمُوا","يَعْتَذِرُون","وَمَا مِنْ دَابَّة","وَمَا أُبَرِّئُ","رُبَمَا","سُبْحَانَ الَّذِي","قَالَ أَلَمْ","اقْتَرَبَ","قَدْ أَفْلَحَ","وَقَالَ الَّذِينَ","أَمَّنْ خَلَقَ","اتْلُ مَا أُوحِيَ","وَمَنْ يَقْنُتْ","وَمَا لِيَ","فَمَنْ أَظْلَمُ","إِلَيْهِ يُرَدُّ","حم","قَالَ فَمَا خَطْبُكُمْ","قَدْ سَمِعَ","تَبَارَكَ الَّذِي","عَمَّ"];
const SURAHS = [[1,"الفاتحة"],[2,"البقرة"],[50,"آل عمران"],[77,"النساء"],[106,"المائدة"],[128,"الأنعام"],[151,"الأعراف"],[177,"الأنفال"],[187,"التوبة"],[208,"يونس"],[221,"هود"],[235,"يوسف"],[249,"الرعد"],[255,"إبراهيم"],[262,"الحجر"],[267,"النحل"],[282,"الإسراء"],[293,"الكهف"],[305,"مريم"],[312,"طه"],[322,"الأنبياء"],[332,"الحج"],[342,"المؤمنون"],[350,"النور"],[359,"الفرقان"],[367,"الشعراء"],[377,"النمل"],[385,"القصص"],[396,"العنكبوت"],[404,"الروم"],[411,"لقمان"],[415,"السجدة"],[418,"الأحزاب"],[428,"سبأ"],[434,"فاطر"],[440,"يس"],[446,"الصافات"],[453,"ص"],[458,"الزمر"],[467,"غافر"],[477,"فصلت"],[483,"الشورى"],[489,"الزخرف"],[496,"الدخان"],[499,"الجاثية"],[502,"الأحقاف"],[507,"محمد"],[511,"الفتح"],[515,"الحجرات"],[518,"ق"],[520,"الذاريات"],[523,"الطور"],[526,"النجم"],[528,"القمر"],[531,"الرحمن"],[534,"الواقعة"],[537,"الحديد"],[542,"المجادلة"],[545,"الحشر"],[549,"الممتحنة"],[551,"الصف"],[553,"الجمعة"],[554,"المنافقون"],[556,"التغابن"],[558,"الطلاق"],[560,"التحريم"],[562,"الملك"],[564,"القلم"],[566,"الحاقة"],[568,"المعارج"],[570,"نوح"],[572,"الجن"],[574,"المزمل"],[575,"المدثر"],[577,"القيامة"],[578,"الإنسان"],[580,"المرسلات"],[582,"النبأ"],[583,"النازعات"],[585,"عبس"],[586,"التكوير"],[587,"الإنفطار"],[587,"المطففين"],[589,"الانشقاق"],[590,"البروج"],[591,"الطارق"],[591,"الأعلى"],[592,"الغاشية"],[593,"الفجر"],[594,"البلد"],[595,"الشمس"],[595,"الليل"],[596,"الضحى"],[596,"الشرح"],[597,"التين"],[597,"العلق"],[598,"القدر"],[598,"البينة"],[599,"الزلزلة"],[599,"العاديات"],[600,"القارعة"],[600,"التكاثر"],[601,"العصر"],[601,"الهمزة"],[601,"الفيل"],[602,"قريش"],[602,"الماعون"],[602,"الكوثر"],[603,"الكافرون"],[603,"النصر"],[603,"المسد"],[604,"الإخلاص"],[604,"الفلق"],[604,"الناس"]];
const ENCOURAGE = ["ما شاء الله! إنجاز رائع 🌿","بارك الله في هذا الجهد","عمل جميل، جزاك الله خيراً","خطوة مباركة اليوم","ثبّت الله الحفظ في صدرك","ممتاز! وِرد اليوم يقربك من هدفك","اللهم اجعله نوراً وأجراً","أحسنت، القليل الدائم خير"];

function surahForPage(page){ if(typeof nxAsbSurahAt==='function'){ const v=nxAsbSurahAt(page); if(v) return v; } let name="الفاتحة"; for(const [p,n] of SURAHS){ if(p<=page) name=n; else break; } return name; }
function juzForPage(page){ if(typeof nxAsbJuzAt==='function'){ const v=nxAsbJuzAt(page); if(v) return v; } for(let j=0;j<30;j++){ if(page>=JUZ_START[j] && page < JUZ_START[j+1]) return j+1; } return 30; }
function pagesForJuz(j){ if(typeof nxAsbJuzRange==='function'){ const v=nxAsbJuzRange(j); if(v) return v; } return {start:JUZ_START[j-1], end:JUZ_START[j]-1}; }
/* ---------- v82 : accès par سورة et جزء selon la pagination du mushaf affiché ---------- */
function mushafSurahLabel(s){ if(typeof nxAsbSurahName==='function'){ const v=nxAsbSurahName(s); if(v) return v; } return (SURAHS[s-1] && SURAHS[s-1][1]) || ('سورة ' + s); }
function fillMushafSurahSelect(){
  const sel=document.getElementById('mushafSurahSelect'); if(!sel) return;
  sel.innerHTML='';
  for(let s=1;s<=114;s++){ const o=document.createElement('option'); o.value=String(s); o.textContent=n(s)+' — '+mushafSurahLabel(s); sel.appendChild(o); }
}
function fillMushafJuzSelect(){
  const sel=document.getElementById('mushafJuzSelect'); if(!sel) return;
  sel.innerHTML='';
  for(let j=1;j<=30;j++){ const o=document.createElement('option'); o.value=String(j); o.textContent='الجزء '+n(j)+' — '+JUZ_NAMES[j-1]; sel.appendChild(o); }
}
function renderMushafJumpSelects(){
  const p=currentPage;
  const ss=document.getElementById('mushafSurahSelect');
  if(ss){
    let s=(typeof nxAsbSurahNoAt==='function') ? nxAsbSurahNoAt(p) : 0;
    if(!s){ s=1; for(let i=0;i<114;i++){ if(SURAHS[i][0]<=p) s=i+1; else break; } }
    ss.value=String(s);
  }
  const js=document.getElementById('mushafJuzSelect');
  if(js) js.value=String(juzForPage(p));
}
function jumpToMushafSurah(v){
  const s=Math.max(1,Math.min(114,parseInt(v,10)||1));
  let page=0;
  if(typeof nxAsbSurahStartPage==='function') page=nxAsbSurahStartPage(s)||0;
  if(!page) page=SURAHS[s-1][0];
  goPage(page);
}
function jumpToMushafJuz(v){
  const j=Math.max(1,Math.min(30,parseInt(v,10)||1));
  selectedJuz=j;
  goPage(pagesForJuz(j).start);
}
function refreshMushafMeta(){
  const p=currentPage;
  const meta=document.getElementById('mushafMeta');
  if(meta) meta.textContent = `سورة ${surahForPage(p)} — الجزء ${juzForPage(p)} — صفحة ${p} من 604 — ${MUSHAFS[currentMushafKey()].name}`;
  const lastPlan=document.getElementById('lastPageText');
  if(lastPlan) lastPlan.textContent = `آخر صفحة: ${n(currentPage)} — سورة ${surahForPage(currentPage)} (جزء ${n(juzForPage(currentPage))})`;
}
function nxMushafMappingReady(){
  refreshMushafMeta();
  fillMushafSurahSelect();
  renderMushafJumpSelects();
  renderJuzMap();
  renderBookmarks();
}
function isRecord(value){ return value !== null && typeof value === 'object' && !Array.isArray(value); }
function boundedInt(value, fallback, min, max){
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

const STORE_KEY='quran_program_v4';
const STORE_BACKUP_KEY='quran_program_v4_backup';
const STORE_CORRUPT_KEY='quran_program_v4_corrupt';
const PAGES_CACHE='quran-mushaf-pages';
let state = loadState();
let currentPage = 1;
const MUSHAFS = {
  asbahani: { name: 'ورش عن نافع من طريق الأصبهاني', dir: 'pages_asbahani', ext: 'jpg' },
  tajwid:   { name: 'مصحف التجويد الملون برواية ورش عن نافع', dir: 'pages_tajwid_v2' },
  shatibiyya: { name: 'ورش عن نافع من طريق الشاطبية', dir: 'pages_shatibiyya', ext: 'jpg' }
};
function defaultState(){ return { pages:{}, bookmarks:[], settings:{dailyHifdh:1,dailyNear:2,dailyFar:2,startPage:1,showTilawa:true,showHifdh:true,showNear:true,showFar:true,reminderOn:false,reminderTime:'20:00',lastReminderDay:'',mushaf:'asbahani',theme:'light'}, lastPage:1, currentPage:1, activityDays:{}, reviewMeta:{}, planDay:{date:todayStr(),items:[]}, reviewPlanDay:{date:todayStr(),items:[]} }; }
function normalizeReviewMeta(meta){
  const out={};
  if(!isRecord(meta)) return out;
  for(const [k,v] of Object.entries(meta)){
    const page=parseInt(String(k),10);
    if(!Number.isInteger(page)||page<1||page>604||!isRecord(v)) continue;
    const q=['easy','mid','hard'].includes(v.lastQuality)?v.lastQuality:null;
    out[String(page)]={lastQuality:q,lastReviewAt:typeof v.lastReviewAt==='string'?v.lastReviewAt:'',nextNearDue:typeof v.nextNearDue==='string'?v.nextNearDue:'',nextFarDue:typeof v.nextFarDue==='string'?v.nextFarDue:'',intervalNear:boundedInt(v.intervalNear,2,1,60),intervalFar:boundedInt(v.intervalFar,7,1,120)};
  }
  return out;
}
function normalizePlanItems(items, labels){
  if(!Array.isArray(items)) return [];
  return items.filter(it=>isRecord(it) && labels[it.type] && Number.isInteger(it.page) && it.page>=1 && it.page<=604)
    .map(it=>({type:it.type,label:labels[it.type],page:it.page,postponed:!!it.postponed,skipped:!!it.skipped}));
}
function normalizeBookmarks(value){
  if(!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter(page=>Number.isInteger(page)&&page>=1&&page<=604))].sort((a,b)=>a-b);
}
function normalizePages(value){
  const out={};
  if(!isRecord(value)) return out;
  for(const [key,v] of Object.entries(value)){
    const page=Number(key);
    if(!Number.isInteger(page)||page<1||page>604||!isRecord(v)) continue;
    out[String(page)]={t:v.t?1:0,h:v.h?1:0,n:(v.n!==undefined?v.n:v.m)?1:0,f:(v.f!==undefined?v.f:v.m)?1:0,d:typeof v.d==='string'?v.d.slice(0,10):''};
  }
  return out;
}
function normalizeActivityDays(value){
  const out={};
  if(!isRecord(value)) return out;
  for(const [day,active] of Object.entries(value)){
    if(/^\d{4}-\d{2}-\d{2}$/.test(day) && active) out[day]=true;
  }
  return out;
}
function normalizeLoadedState(st){
  if(!isRecord(st)) throw new Error('invalid state');
  if(!isRecord(st.pages)) st.pages={};
  if(!isRecord(st.settings)) st.settings={};
  const d=defaultState(); st.settings={...d.settings,...st.settings};
  st.settings.dailyHifdh=boundedInt(st.settings.dailyHifdh,1,1,20);
  st.settings.dailyNear=boundedInt(st.settings.dailyNear,2,0,40);
  st.settings.dailyFar=boundedInt(st.settings.dailyFar,2,0,40);
  st.settings.startPage=boundedInt(st.settings.startPage,1,1,604);
  const validMushafs=['asbahani','tajwid','shatibiyya'];
  st.settings.mushaf=(st.settings.mushaf==='noor'?'shatibiyya':(validMushafs.includes(st.settings.mushaf)?st.settings.mushaf:'asbahani'));
  st.settings.theme=st.settings.theme==='dark'?'dark':'light';
  st.lastPage=boundedInt(st.lastPage,1,1,604);
  st.currentPage=boundedInt(st.currentPage,st.lastPage,1,604);
  st.pages=normalizePages(st.pages);
  st.activityDays=normalizeActivityDays(st.activityDays);
  st.bookmarks=normalizeBookmarks(st.bookmarks);
  if(st.settings.dailyMuraja!==undefined && st.settings.dailyNear===undefined){ st.settings.dailyNear=st.settings.dailyMuraja; st.settings.dailyFar=st.settings.dailyMuraja; }
  if(st.settings.showMuraja!==undefined && st.settings.showNear===undefined){ st.settings.showNear=!!st.settings.showMuraja; st.settings.showFar=!!st.settings.showMuraja; }
  st.reviewMeta = normalizeReviewMeta(st.reviewMeta);
  const labels={t:'تلاوة',h:'حفظ',n:'مراجعة قريبة',f:'مراجعة بعيدة'};
  st.planDay = isRecord(st.planDay) ? {date:(typeof st.planDay.date==='string'?st.planDay.date:todayStr()), items:normalizePlanItems(st.planDay.items,labels)} : {date:todayStr(),items:[]};
  st.reviewPlanDay = isRecord(st.reviewPlanDay) ? {date:(typeof st.reviewPlanDay.date==='string'?st.reviewPlanDay.date:todayStr()), items:normalizePlanItems(st.reviewPlanDay.items,{n:'مراجعة قريبة',f:'مراجعة بعيدة'})} : {date:todayStr(),items:[]};
  if(typeof nxNormalizeState==='function') nxNormalizeState(st);
  return st;
}
function loadState(){
  let raw=null;
  try{ raw=localStorage.getItem(STORE_KEY); }catch(e){}
  if(!raw){
    try{ return migrateOld() || defaultState(); }catch(e){ return defaultState(); }
  }
  try{
    return normalizeLoadedState(JSON.parse(raw));
  }catch(error){
    // v100 : ne jamais écraser silencieusement un état illisible.
    // L'original est conservé, et on restaure la copie de secours si elle existe.
    try{ localStorage.setItem(STORE_CORRUPT_KEY, raw); }catch(e){}
    try{
      const backup=localStorage.getItem(STORE_BACKUP_KEY);
      if(backup){
        const restored=normalizeLoadedState(JSON.parse(backup));
        try{ localStorage.setItem(STORE_KEY, backup); }catch(e){}
        console.error('État illisible, copie de secours restaurée:', error);
        return restored;
      }
    }catch(e){}
    console.error('État illisible conservé sous '+STORE_CORRUPT_KEY+':', error);
    return defaultState();
  }
}
function migrateOld(){
  try{
    let raw=localStorage.getItem('quran_program_v3');
    if(!raw) raw=localStorage.getItem('quran_program_v2');
    if(!raw) return null;
    const s=JSON.parse(raw); const d=defaultState();
    const pages={};
    for(const k in (s.pages||{})){ const v=s.pages[k]||{}; pages[k]={t:v.t?1:0,h:v.h?1:0,n:(v.n!==undefined?v.n:v.m)?1:0,f:(v.f!==undefined?v.f:v.m)?1:0,d:v.d||''}; }
    d.pages=pages; d.lastPage=s.lastPage||1; d.currentPage=s.currentPage||s.lastPage||1;
    const st=s.settings||{};
    d.settings={...d.settings,dailyHifdh:st.dailyHifdh||1,dailyNear:(st.dailyNear!==undefined?st.dailyNear:st.dailyMuraja)||2,dailyFar:(st.dailyFar!==undefined?st.dailyFar:st.dailyMuraja)||2,startPage:st.startPage||1,showTilawa:st.showTilawa!==false,showHifdh:st.showHifdh!==false,showNear:(st.showNear!==undefined?st.showNear:st.showMuraja)!==false,showFar:(st.showFar!==undefined?st.showFar:st.showMuraja)!==false,reminderOn:!!st.reminderOn,reminderTime:st.reminderTime||'20:00',lastReminderDay:st.lastReminderDay||''};
    localStorage.setItem(STORE_KEY,JSON.stringify(d)); return d;
  }catch(e){ return null; }
}
let saveTimer=null;
function saveState(){
  try{
    const serialized=JSON.stringify(state);
    localStorage.setItem(STORE_KEY, serialized);
    try{ localStorage.setItem(STORE_BACKUP_KEY, serialized); }catch(e){ /* la copie de secours ne doit jamais bloquer la sauvegarde principale */ }
  }
  catch(error){
    const el=document.getElementById('saveInd');
    el.textContent='تعذر الحفظ';
    el.title='يُرجى التحقق من توفر مساحة التخزين في المتصفح.';
    showToast('تعذر حفظ البيانات على هذا الجهاز.');
    console.error('تعذر حفظ تقدم القرآن:',error);
    return false;
  }
  const el=document.getElementById('saveInd');
  el.textContent='محفوظ ✓';
  el.removeAttribute('title');
  clearTimeout(saveTimer);
  el.style.opacity='1'; saveTimer=setTimeout(()=>{el.style.opacity='0'; setTimeout(()=>{el.textContent='';el.style.opacity='';},320);},1500);
  return true;
}
function getPage(p){ const s=state.pages[String(p)]||{}; return {t:s.t?1:0,h:s.h?1:0,n:(s.n!==undefined?s.n:s.m)?1:0,f:(s.f!==undefined?s.f:s.m)?1:0,d:s.d||""}; }
function setPage(p, patch){ const k=String(p); const cur=getPage(p); state.pages[k]={...cur,...patch}; state.lastPage=p; markActivity(); saveState(); refreshAll(); }
const AR_NUM = '٠١٢٣٤٥٦٧٨٩';
const FA_NUM = '۰۱۲۳۴۵۶۷۸۹';
function toLatinDigits(value){
  return String(value ?? '').replace(/[٠-٩۰-۹]/g, d => {
    const idx = AR_NUM.indexOf(d);
    return String(idx >= 0 ? idx : FA_NUM.indexOf(d));
  });
}
function n(value){ return toLatinDigits(value); }
function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function formatDateLat(iso){
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(String(iso||''));
  if(!m) return toLatinDigits(iso||'');
  return `${m[1]}/${m[2]}/${m[3]}`;
}
function addDaysStr(iso, days){
  const base = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.test(iso||'') ? new Date(iso+'T00:00:00') : new Date();
  base.setDate(base.getDate() + Number(days||0));
  return base.getFullYear()+'-'+String(base.getMonth()+1).padStart(2,'0')+'-'+String(base.getDate()).padStart(2,'0');
}
function markActivity(){ state.activityDays[todayStr()]=true; }


/* v158 : retour Android/PWA interne. Chaque écran et chaque feuille crée une
   entrée d'historique : retour ferme la feuille, puis revient à l'écran
   précédent, puis à l'accueil ; la sortie n'arrive qu'après l'accueil.
   L'APK charge ce même site distant, donc le correctif y est actif sans
   rebuild ; MainActivity relaie aussi le retour natif au WebView. */
let nxNavCurrent = 'homeNew';
let nxNavRestoring = false;
let nxNavSheetDepth = 0;
let nxNavSuppressPop = 0;
function nxNavPush(kind, id){
  try{ history.pushState({ quraniNav: kind, id: id || nxNavCurrent }, '', location.pathname + location.search + '#' + (kind === 'sheet' ? 'sheet' : (id || nxNavCurrent))); }catch(e){}
}
function nxNavSheetOpened(){ nxNavSheetDepth++; nxNavPush('sheet'); }
function nxNavSheetConsume(){
  if(nxNavSheetDepth <= 0) return false;
  nxNavSheetDepth--; nxNavSuppressPop++;
  try{ history.back(); }catch(e){ nxNavSuppressPop--; }
  return true;
}
function nxNavOverlayBack(){
  const sheet = document.getElementById('nxSheet');
  if(sheet && sheet.classList.contains('show')){
    nxNavSheetDepth = Math.max(0, nxNavSheetDepth - 1);
    if(typeof nxSheetBackFn !== 'undefined' && nxSheetBackFn) nxSheetBackFn();
    else if(typeof nxCloseSheet === 'function') nxCloseSheet(true);
    return true;
  }
  const warsh = document.getElementById('nxWarsh');
  if(warsh && !warsh.classList.contains('hidden') && typeof nxWarshClose === 'function'){ nxWarshClose(); nxNavPush('section', nxNavCurrent); return true; }
  const hafs = document.getElementById('nxHafs');
  if(hafs && !hafs.classList.contains('hidden') && typeof nxHafsClose === 'function'){ nxHafsClose(); nxNavPush('section', nxNavCurrent); return true; }
  const quality = document.getElementById('qualitySheet');
  if(quality && quality.classList.contains('show')){ closeQualityPrompt(); nxNavPush('section', nxNavCurrent); return true; }
  const install = document.getElementById('nxInstallBanner');
  if(install){ install.remove(); nxNavPush('section', nxNavCurrent); return true; }
  if(nxNavCurrent === 'journey' && typeof nxJourneyView !== 'undefined' && nxJourneyView.mode !== 'map'){
    if(nxJourneyView.mode === 'lesson' && nxJourneyView.juz && typeof nxJourneyOpen === 'function') nxJourneyOpen(nxJourneyView.juz);
    else if(typeof nxGameBackToMap === 'function') nxGameBackToMap();
    nxNavPush('section', 'journey');
    return true;
  }
  return false;
}
try{
  history.replaceState({ quraniNav: 'section', id: 'homeNew' }, '', location.pathname + location.search + '#homeNew');
  nxNavPush('section', 'homeNew'); // garde : un retour à l'accueil peut fermer une feuille/lecteur
  window.addEventListener('popstate', (e)=>{
    if(nxNavSuppressPop > 0){ nxNavSuppressPop--; return; }
    if(nxNavOverlayBack()) return;
    const target = (e.state && e.state.quraniNav === 'section' && document.getElementById(e.state.id)) ? e.state.id : 'homeNew';
    nxNavRestoring = true;
    try{ showTab(target); }finally{ nxNavRestoring = false; }
    nxNavCurrent = target;
  });
}catch(e){}

function showTab(id){
  const target = (id==='ward') ? 'home' : id;
  const el = document.getElementById(target); if(!el) return;
  if(target!=='mushaf' && document.body.classList.contains('mushaf-fullscreen')) toggleMushafFullscreen(false);
  document.body.classList.toggle('nx-prayers-full', target==='prayers');
  document.documentElement.classList.toggle('nx-prayers-full', target==='prayers');
  if(target!=='prayers'){
    document.body.classList.remove('nx-qibla-found');
    const prayersSection = document.getElementById('prayers');
    if(prayersSection) prayersSection.classList.remove('found');
  }
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  el.classList.add('active');
  const navKey = (typeof nxTabForSection==='function') ? nxTabForSection(target) : target;
  document.querySelectorAll('.tab').forEach(t=>{const active=t.dataset.tab===navKey;t.classList.toggle('active',active);if(active)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');});
  if(target==='home' || target==='homeNew'){ renderTodayPlan(); renderReviewPlan(); renderBookmarks(); syncMushafUI(); if(typeof nxHeroAutoQibla==='function') nxHeroAutoQibla(); }
  if(target==='mushaf'){
    currentPage = Math.max(1, Math.min(604, parseInt(state.lastPage||state.currentPage||1,10)));
    state.currentPage = currentPage;
    renderPages(); renderMushaf(); renderJuzMap();
    toggleMushafFullscreen(true);
  }
  if(target==='quiz'){ buildQuizJuzSelect(); }
  if(target==='settings'){ if(typeof nxRenderOfflineManager==='function') nxRenderOfflineManager(); if(typeof nxRefreshNotifStatus==='function') nxRefreshNotifStatus(); }
  if(target==='journey' && typeof nxRenderJourney==='function') nxRenderJourney();
  if(target==='prayers' && typeof nxEnterPrayers==='function') nxEnterPrayers();
  if(typeof nxRefresh==='function') nxRefresh();
  window.scrollTo({top:0,behavior: target==='journey' ? 'auto' : 'smooth'});
  if(target==='journey') requestAnimationFrame(()=>{window.scrollTo(0,0);document.querySelectorAll('.section.active,.nx-journey-scroll').forEach(e=>{e.scrollTop=0});});
  if(!nxNavRestoring && target !== nxNavCurrent) nxNavPush('section', target);
  nxNavCurrent = target;
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>showTab(QuranInteraction.sectionForTab(t.dataset.tab))));

function percent(n,d){ return d? Math.round((n/d)*100):0; }
let _toastActionHandler = null;
function showToast(msg, opts){
  const t=document.getElementById('toast');
  const msgEl=document.getElementById('toastMsg');
  const btn=document.getElementById('toastAction');
  if(msgEl) msgEl.textContent = toLatinDigits(msg);
  else t.textContent = toLatinDigits(msg);
  _toastActionHandler = opts && typeof opts.onAction === 'function' ? opts.onAction : null;
  if(btn){
    if(_toastActionHandler){
      btn.textContent = toLatinDigits((opts && opts.actionLabel) || 'تراجع');
      btn.style.display='inline-flex';
      btn.onclick = () => { const fn=_toastActionHandler; hideToast(); if(fn) fn(); };
    } else {
      btn.style.display='none'; btn.onclick=null; btn.textContent='';
    }
  }
  t.classList.add('show');
  clearTimeout(window._toastT);
  window._toastT=setTimeout(()=>hideToast(), _toastActionHandler ? 5000 : 2200);
}
function hideToast(){ const t=document.getElementById('toast'); const btn=document.getElementById('toastAction'); if(t) t.classList.remove('show'); if(btn){btn.style.display='none'; btn.onclick=null;} _toastActionHandler=null; }

function calcStreak(){
  const days=state.activityDays||{}; let count=0; let d=new Date();
  let key=todayStr();
  if(!days[key]){ d.setDate(d.getDate()-1); key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  while(days[key]){ count++; d.setDate(d.getDate()-1); key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  return count;
}

function applyTheme(){
  const dark = state.settings && state.settings.theme === 'dark';
  document.body.classList.toggle('dark', dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute('content', dark ? '#0c2f24' : '#0f3d2e');
  const toggle = document.getElementById('darkModeToggle');
  if(toggle) toggle.checked = dark;
}
function toggleDarkMode(on){
  state.settings.theme = on ? 'dark' : 'light';
  applyTheme();
  saveState();
}
function updateOfflineIndicator(){
  const el = document.getElementById('offlineInd');
  if(el) el.classList.toggle('hidden', navigator.onLine !== false);
}

function refreshAll(){
  let t=0,h=0,nCount=0,fCount=0; for(let p=1;p<=604;p++){ const s=getPage(p); if(s.t) t++; if(s.h) h++; if(s.n) nCount++; if(s.f) fCount++; }
  document.getElementById('kTilawa').textContent=n(percent(t,604))+'%';
  document.getElementById('kHifdh').textContent=n(percent(h,604))+'%';
  document.getElementById('kNear').textContent=n(percent(nCount,604))+'%';
  document.getElementById('kFar').textContent=n(percent(fCount,604))+'%';
  document.getElementById('kTilawaN').textContent=n(t)+' / '+n(604);
  document.getElementById('kHifdhN').textContent=n(h)+' / '+n(604);
  document.getElementById('kNearN').textContent=n(nCount)+' / '+n(604);
  document.getElementById('kFarN').textContent=n(fCount)+' / '+n(604);
  let juzDone=0; for(let j=1;j<=30;j++){ const r=pagesForJuz(j); let ok=true; for(let p=r.start;p<=r.end;p++){ if(!getPage(p).h){ok=false;break;} } if(ok) juzDone++; }
  const kj=document.getElementById('kJuz'); if(kj) kj.textContent=n(juzDone);
  document.getElementById('overallPct').textContent=n(percent(h,604))+'%';
  document.getElementById('overallBar').style.width=percent(h,604)+'%';

  const st=state.settings;
  const todayItems=getTodayPlan().filter(item=>!item.skipped);
  const planCount=type=>todayItems.filter(item=>item.type===type).length;
  const firstHifdh=todayItems.find(item=>item.type==='h');
  document.getElementById('todayPlanText').textContent = `اليوم: حفظ ${n(planCount('h'))} صفحة، مراجعة قريبة ${n(planCount('n'))}، مراجعة بعيدة ${n(planCount('f'))}${firstHifdh?`. نبدأ من صفحة ${n(firstHifdh.page)}.`:'.'}`;
  const lp=state.lastPage||1;
  document.getElementById('lastPageText').textContent = `آخر صفحة: ${n(lp)} — سورة ${surahForPage(lp)} (جزء ${n(juzForPage(lp))})`;
  document.getElementById('streakNum').textContent = n(calcStreak());
  const streakPill=document.getElementById('planStreakPill'); if(streakPill) streakPill.textContent = n(calcStreak()) + ' أيام متتالية';
  const planDate=document.getElementById('planDateLabel'); if(planDate) planDate.textContent = formatDateLat(todayStr());

  document.getElementById('kpiTilawa').classList.toggle('hidden', !st.showTilawa);
  document.getElementById('kpiHifdh').classList.toggle('hidden', !st.showHifdh);
  document.getElementById('kpiNear').classList.toggle('hidden', !st.showNear);
  document.getElementById('kpiFar').classList.toggle('hidden', !st.showFar);
  document.getElementById('reviewCard').classList.toggle('hidden', !st.showNear);
  document.getElementById('farCard').classList.toggle('hidden', !st.showFar);

  document.getElementById('dailyHifdh').value=st.dailyHifdh;
  document.getElementById('dailyNear').value=st.dailyNear;
  document.getElementById('dailyFar').value=st.dailyFar;
  document.getElementById('startPage').value=st.startPage;
  document.getElementById('showTilawa').checked=!!st.showTilawa;
  document.getElementById('showHifdh').checked=!!st.showHifdh;
  document.getElementById('showNear').checked=!!st.showNear;
  document.getElementById('showFar').checked=!!st.showFar;
  document.getElementById('reminderOn').checked=!!st.reminderOn;
  document.getElementById('reminderTime').value=st.reminderTime||'20:00';
  const nt=(state.nx&&state.nx.notifs)||{};
  const preEl=document.getElementById('nxNotifPreAdhan'); if(preEl) preEl.checked=!!nt.preAdhan;
  const duaEl=document.getElementById('nxNotifDua'); if(duaEl) duaEl.checked=!!nt.dua;
  const revEl=document.getElementById('nxNotifReview'); if(revEl) revEl.checked=nt.review!==false;
  applyTheme();
  updateOfflineIndicator();
  updateReminderStatus();

  renderReview();
  if(typeof nxRenderHomeProgress==='function') nxRenderHomeProgress();
  const active=document.querySelector('.section.active');
  if(active && active.id==='mushaf'){ renderPages(); renderMushaf(); }
  if(typeof nxRefresh==='function') nxRefresh();
}


function nextUnmarked(field){ const start=Math.max(1, Math.min(604, parseInt(state.settings.startPage||1,10))); for(let i=0;i<604;i++){ const p=((start-1+i)%604)+1; if(!getPage(p)[field]) return p; } return null; }

let selectedJuz=1;
function buildJuzSelect(){ renderJuzMap(); }
function renderJuzPicker(){ renderJuzMap(); }
function renderJuzMap(){
  const grid=document.getElementById('juzMap'); if(!grid) return;
  grid.innerHTML='';
  for(let j=1;j<=30;j++){
    const r=pagesForJuz(j);
    let hCount=0, started=false, needReview=false;
    for(let pg=r.start;pg<=r.end;pg++){ const sp=getPage(pg); if(sp.h) hCount++; if(sp.t||sp.h||sp.n||sp.f) started=true; if(sp.h && (!sp.n || !sp.f)) needReview=true; }
    const total=r.end-r.start+1;
    let status='todo';
    if(hCount===total) status='done';
    else if(needReview) status='review';
    else if(started || hCount>0) status='active';
    const b=document.createElement('button');
    b.type='button';
    b.className='juz-cell-map '+status+(j===selectedJuz?' selected':'');
    b.textContent=n(j);
    b.title='الجزء '+n(j)+' — '+JUZ_NAMES[j-1];
    b.setAttribute('aria-label','الجزء '+n(j));
    b.onclick=()=>{ selectedJuz=j; renderJuzMap(); openSelectedJuz(); };
    grid.appendChild(b);
  }
}
function setJuz(j, keepGrid){
  selectedJuz=Math.max(1, Math.min(30, parseInt(j,10)||1));
  renderJuzMap();
}
function stepJuz(delta){ setJuz(selectedJuz + delta); renderJuzMap(); }
function toggleJuzGrid(){ renderJuzMap(); }
function renderPages(){ renderTodayPlan(); }
function openSelectedJuz(){ const r=pagesForJuz(selectedJuz); goPage(r.start); renderJuzMap(); }

const PLAN_ICONS={
  t:'<span class="ic ic-tilawa" aria-hidden="true"></span>',
  h:'<span class="ic ic-hifz-brain" aria-hidden="true"></span>',
  n:'<span class="ic ic-khatm" aria-hidden="true"></span>',
  f:'<span class="ic ic-wird" aria-hidden="true"></span>'
};
function getTodayPlan(forceNew){
  const st=state.settings;
  const d=todayStr();
  state.planDay = state.planDay || {};
  const labels={t:'تلاوة',h:'حفظ',n:'مراجعة قريبة',f:'مراجعة بعيدة'};
  if(!forceNew && state.planDay.date===d && Array.isArray(state.planDay.items) && state.planDay.items.length){
    const safeItems=normalizePlanItems(state.planDay.items, labels).filter(it=>!it.skipped);
    const invalidReview=safeItems.some(it=>(it.type==='n'||it.type==='f') && !getPage(it.page).h);
    const pendingHifdh=safeItems.find(it=>it.type==='h' && !getPage(it.page).h);
    const expectedHifdh=st.showHifdh ? nextUnmarked('h') : null;
    const staleHifdh=!!(pendingHifdh && expectedHifdh!==null && pendingHifdh.page!==expectedHifdh);
    if(safeItems.length && !invalidReview && !staleHifdh){
      state.planDay.items=safeItems;
      return safeItems;
    }
  }
  const planned=QuranInteraction.buildTodayPlan({
    pageCount:604,
    startPage:st.startPage,
    dailyHifdh:boundedInt(st.dailyHifdh,1,1,20),
    dailyNear:boundedInt(st.dailyNear,2,0,40),
    dailyFar:boundedInt(st.dailyFar,2,0,40),
    showTilawa:st.showTilawa,
    showHifdh:st.showHifdh,
    showNear:st.showNear,
    showFar:st.showFar,
    today:d,
    getPage,
    getReviewMeta:page=>state.reviewMeta[String(page)]||{}
  });
  const items=planned.map(task=>({
    type:task.type,
    label:labels[task.type],
    page:task.page,
    postponed:false,
    skipped:false
  }));
  state.planDay = {date:d, items};
  saveState();
  return items;
}
function refreshTodayPlan(forceNew){ getTodayPlan(!!forceNew); renderTodayPlan(); }
function planRemainingPhrase(remaining){
  if(remaining<=0) return 'لا مهام متبقية';
  if(remaining===1) return 'بقيت مهمة واحدة';
  if(remaining===2) return 'بقيت مهمتان';
  if(remaining<=10) return 'بقيت ' + n(remaining) + ' مهام';
  return 'بقيت ' + n(remaining) + ' مهمة';
}
function planDayLeftLabel(){
  const now=new Date();
  const end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,0);
  const mins=Math.max(1,Math.ceil((end-now)/60000));
  if(mins>=60){ const h=Math.floor(mins/60); return h===1?'ساعة واحدة':h===2?'ساعتان':(h<=10?n(h)+' ساعات':n(h)+' ساعة'); }
  return mins===1?'دقيقة واحدة':mins===2?'دقيقتان':(mins<=10?n(mins)+' دقائق':n(mins)+' دقيقة');
}
function renderWeekStrip(){
  const box=document.getElementById('weekStrip'); if(!box) return;
  const names=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  const today=new Date(); const todayKey=todayStr();
  const days=[]; for(let i=6;i>=0;i--){ const d=new Date(today); d.setDate(today.getDate()-i); const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); days.push({key,name:names[d.getDay()],num:d.getDate(),isToday:key===todayKey,future:key>todayKey}); }
  const planDate=(state.planDay&&state.planDay.date)||todayKey;
  const planItems=(planDate===todayKey && Array.isArray(state.planDay?.items)) ? state.planDay.items.filter(it=>!it.skipped) : [];
  const planDone=planItems.length && planItems.every(it=>getPage(it.page)[it.type]);
  box.innerHTML = days.map(day=>{
    const active=!!(state.activityDays&&state.activityDays[day.key]);
    let cls='future';
    if(day.future) cls='future';
    else if(day.isToday) cls = planDone ? 'done today' : (active ? 'partial today' : 'today');
    else cls = active ? 'done' : 'missed';
    const label = day.name + ' ' + n(day.num) + (day.isToday ? ' — اليوم' : '');
    return `<div class="week-day ${cls}" aria-label="${label}"><span class="week-name">${day.name}</span><span class="week-num">${n(day.num)}</span><span class="week-dot" aria-hidden="true"></span></div>`;
  }).join('');
}
function renderTodayPlan(){
  const box=document.getElementById('todayCards'); if(!box) return;
  const items=getTodayPlan(false).filter(it=>!it.skipped);
  const doneItems=items.filter(item=>getPage(item.page)[item.type]);
  const total=items.length; const done=doneItems.length; const remaining=Math.max(0,total-done);
  const progress=total?Math.round(done/total*100):0;
  const ring=document.getElementById('planRingFg');
  if(ring){ const circ=2*Math.PI*ring.r.baseVal.value; ring.style.strokeDasharray=String(circ); ring.style.strokeDashoffset=String(circ*(1-progress/100)); }
  const main=document.getElementById('planRingMain'); if(main) main.textContent = n(done)+'/'+n(total);
  const nextItem=items.find(it=>!getPage(it.page)[it.type]);
  const anchor=nextItem||items[0];
  const sub=document.getElementById('planDaySub');
  if(sub) sub.textContent = (anchor ? ('الجزء ' + n(juzForPage(anchor.page)) + '، ') : '') + planRemainingPhrase(remaining);
  const left=document.getElementById('planTimeLeft'); if(left) left.textContent = planDayLeftLabel();
  const btn=document.getElementById('continuePlanBtn'); if(btn) btn.disabled = remaining===0;
  const lbl=document.getElementById('continuePlanLabel');
  if(lbl) lbl.textContent = remaining===0 ? 'تم إنجاز الورد ✓' : (nextItem && nextItem.type==='h' ? 'ابدأ الحفظ' : (nextItem && (nextItem.type==='n'||nextItem.type==='f') ? 'ابدأ المراجعة' : 'ابدأ التلاوة'));
  const card=document.getElementById('todayPlanCard'); if(card) card.classList.toggle('is-done', total>0 && remaining===0);
  renderWeekStrip();
  if(!items.length){ box.innerHTML='<div class="nx-day-empty">لا توجد مهام اليوم. يمكنك تعديل الإعدادات أو تحديث الخطة.</div>'; return; }
  box.innerHTML='';
  items.forEach((item, idx)=>{
    const sp=getPage(item.page);
    const isDone=!!sp[item.type];
    const row=document.createElement('article');
    row.className='nx-day-task'+(isDone?' done':'');
    row.tabIndex=0;
    row.setAttribute('role','button');
    row.onclick=(e)=>{ if(e.target.closest('.task-check')||e.target.closest('.task-menu')) return; goPage(item.page); };
    row.onkeydown=(e)=>{ if(e.key==='Enter'||e.key===' '){ if(e.target.closest('.task-check')||e.target.closest('.task-menu')) return; e.preventDefault(); goPage(item.page); } };
    row.innerHTML = `
      <label class="task-check" title="تم الإنجاز" onclick="event.stopPropagation()">
        <input type="checkbox" ${isDone?'checked':''} aria-label="إنجاز ${item.label} صفحة ${n(item.page)}" onchange="togglePlan(${idx}, this.checked)">
        <span class="check-mark" aria-hidden="true">✓</span>
      </label>
      <div class="task-body">
        <div class="task-title">${item.label}</div>
        <div class="task-meta">صفحة ${n(item.page)}، حوالي دقيقتين</div>
      </div>
      <div class="task-icon" aria-hidden="true">${PLAN_ICONS[item.type] || '•'}</div>
      <details class="task-menu" onclick="event.stopPropagation()">
        <summary aria-label="خيارات المهمة" title="خيارات">⋯</summary>
        <div class="task-menu-pop">
          <button type="button" onclick="postponePlanItem(${idx}); this.closest('details').open=false;">تأجيل لوقت لاحق</button>
          <button type="button" onclick="replacePlanItem(${idx}); this.closest('details').open=false;">استبدال الصفحة</button>
          <button type="button" onclick="skipPlanItem(${idx}); this.closest('details').open=false;">تجاهل اليوم</button>
        </div>
      </details>`;
    box.appendChild(row);
  });
  if(total>0 && remaining===0) state._celebratedPlanDate=todayStr();
}
function continueNextPlanTask(){
  const items=getTodayPlan(false).filter(it=>!it.skipped);
  const next = items.find(it=>!getPage(it.page)[it.type]);
  if(next){ goPage(next.page); showToast('تابع المهمة التالية'); }
  else showToast('أحسنت! أكملت ورد اليوم');
}
function togglePlan(idx, val){
  const items=getTodayPlan(false); const item=items[idx]; if(!item) return;
  const prev = !!getPage(item.page)[item.type];
  toggle(item.page, item.type, val, {silent:true});
  renderTodayPlan();
  renderReviewPlan();
  renderReview();
  if(val && (item.type==='n' || item.type==='f')){ promptReviewQuality(item.page, item.type); }
  const msg = val ? ENCOURAGE[Math.floor(Math.random()*ENCOURAGE.length)] : 'تم إلغاء تحديد المهمة';
  showToast(msg, {actionLabel:'تراجع', onAction:()=>{ toggle(item.page, item.type, prev, {silent:true}); closeQualityPrompt(); renderTodayPlan(); renderReviewPlan(); renderReview(); showToast('تم التراجع'); }});
}
function postponePlanItem(idx){
  const items=getTodayPlan(false).filter(it=>!it.skipped); const visible=items[idx]; if(!visible) return;
  const realIndex = (state.planDay.items||[]).findIndex(it=>it && it.type===visible.type && it.page===visible.page && !it.skipped);
  if(realIndex>-1){ const [it]=state.planDay.items.splice(realIndex,1); it.postponed=true; state.planDay.items.push(it); saveState(); renderTodayPlan(); showToast('تم تأجيل المهمة'); }
}
function skipPlanItem(idx){
  const items=getTodayPlan(false).filter(it=>!it.skipped); const visible=items[idx]; if(!visible) return;
  const realIndex = (state.planDay.items||[]).findIndex(it=>it && it.type===visible.type && it.page===visible.page && !it.skipped);
  if(realIndex>-1){ state.planDay.items[realIndex].skipped=true; saveState(); renderTodayPlan(); showToast('تم تجاهل المهمة لهذا اليوم'); }
}
function replacePlanItem(idx){
  const all=getTodayPlan(false).filter(it=>!it.skipped); const item=all[idx]; if(!item) return;
  const used=new Set(all.map(x=>x.page));
  let found=null;
  if(item.type==='n'){
    for(let p=604;p>=1;p--){ const stp=getPage(p); const meta=state.reviewMeta[String(p)]||{}; if(stp.h && !stp.n && !used.has(p) && (!meta.nextNearDue || meta.nextNearDue<=todayStr())){ found=p; break; } }
    if(found===null){ for(let p=604;p>=1;p--){ const stp=getPage(p); if(stp.h && !stp.n && !used.has(p)){ found=p; break; } } }
  } else if(item.type==='f'){
    for(let p=1;p<=604;p++){ const stp=getPage(p); const meta=state.reviewMeta[String(p)]||{}; if(stp.h && !stp.f && !used.has(p) && (!meta.nextFarDue || meta.nextFarDue<=todayStr())){ found=p; break; } }
    if(found===null){ for(let p=1;p<=604;p++){ const stp=getPage(p); if(stp.h && !stp.f && !used.has(p)){ found=p; break; } } }
  }
  if(found===null){ for(let p=1;p<=604;p++){ const pg=((item.page + p - 1) % 604) + 1; if(!used.has(pg) && !getPage(pg)[item.type]){ found=pg; break; } } }
  if(found===null){ for(let p=1;p<=604;p++){ const pg=((item.page + p - 1) % 604) + 1; if(!used.has(pg)){ found=pg; break; } } }
  if(found!==null){
    const realIndex=(state.planDay.items||[]).findIndex(it=>it && it.type===item.type && it.page===item.page && !it.skipped);
    if(realIndex>-1){ state.planDay.items[realIndex].page=found; state.planDay.items[realIndex].postponed=false; saveState(); renderTodayPlan(); showToast('تم استبدال الصفحة'); }
  }
}
let pendingQuality = null;
function promptReviewQuality(page, type){
  pendingQuality = {page:Number(page), type};
  const sheet=document.getElementById('qualitySheet');
  const title=document.getElementById('qualityTitle');
  const sub=document.getElementById('qualitySub');
  if(title) title.textContent = 'كيف كان تذكّر صفحة ' + n(page) + '؟';
  if(sub) sub.textContent = (type==='n' ? 'هذا يساعد على ضبط المراجعة القريبة القادمة.' : 'هذا يساعد على ضبط المراجعة البعيدة القادمة.');
  if(sheet) sheet.classList.add('show');
}
function closeQualityPrompt(){ pendingQuality=null; const sheet=document.getElementById('qualitySheet'); if(sheet) sheet.classList.remove('show'); }
function answerReviewQuality(level){
  if(!pendingQuality) return;
  const {page,type}=pendingQuality;
  const key=String(page);
  const meta = state.reviewMeta[key] || {lastQuality:null,lastReviewAt:'',nextNearDue:'',nextFarDue:'',intervalNear:2,intervalFar:7};
  const today=todayStr();
  let near=Number(meta.intervalNear||2); let far=Number(meta.intervalFar||7);
  if(level==='easy'){ near=Math.min(14, near+2); far=Math.min(60, far+7); }
  else if(level==='mid'){ near=Math.max(7, near); far=Math.max(7, far); }
  else { near=1; far=Math.max(2, Math.round(far*0.5)); }
  meta.lastQuality=level; meta.lastReviewAt=today;
  if(type==='n') meta.nextNearDue = addDaysStr(today, near);
  if(type==='f') meta.nextFarDue = addDaysStr(today, far);
  meta.intervalNear=near; meta.intervalFar=far;
  state.reviewMeta[key]=meta; saveState();
  closeQualityPrompt();
  showToast(level==='easy' ? 'ممتاز! سنباعد المراجعة قليلاً' : (level==='mid' ? 'جيد، سنبقي نفس الوتيرة' : 'لا بأس، سنقرب المراجعة القادمة'));
}

function toggle(p, field, val, opts){
  const patch={}; patch[field]=val?1:0; if(val) patch.d=new Date().toISOString().slice(0,10);
  if(field==='h' && val) patch.t=1;
  setPage(p, patch);
  if(val && !(opts && opts.silent)){ showToast(ENCOURAGE[Math.floor(Math.random()*ENCOURAGE.length)]); }
}

function getReviewPlan(forceNew){
  const st = state.settings || {};
  const d = todayStr();
  state.reviewPlanDay = state.reviewPlanDay || {};
  const labels = {n:'مراجعة قريبة', f:'مراجعة بعيدة'};
  if(!forceNew && state.reviewPlanDay.date===d && Array.isArray(state.reviewPlanDay.items) && state.reviewPlanDay.items.length){
    const safe = normalizePlanItems(state.reviewPlanDay.items, labels).filter(item=>getPage(item.page).h);
    const wantNear = st.showNear!==false;
    const wantFar = st.showFar!==false;
    const hasNear = safe.some(x=>x.type==='n');
    const hasFar = safe.some(x=>x.type==='f');
    if(safe.length && (hasNear||!wantNear) && (hasFar||!wantFar)){
      state.reviewPlanDay.items = safe;
      return safe;
    }
  }
  const used = new Set();
  function metaScore(page,type){
    const m=state.reviewMeta[String(page)]||{}; const due = type==='n'?m.nextNearDue:m.nextFarDue;
    let score = 0; if(due && due<=d) score += 100; if(m.lastQuality==='hard') score += 40; if(m.lastQuality==='mid') score += 15; return score;
  }
  function pickNear(){
    const c=[]; for(let i=1;i<=604;i++){ const sp=getPage(i); if(sp.h && !sp.n && !used.has(i)) c.push(i); }
    c.sort((a,b)=>metaScore(b,'n')-metaScore(a,'n') || b-a); if(c[0]){used.add(c[0]); return c[0];}
    for(let i=604;i>=1;i--){ const sp=getPage(i); if(sp.h && !used.has(i)){ used.add(i); return i; } }
    return null;
  }
  function pickFar(){
    const c=[]; for(let i=1;i<=604;i++){ const sp=getPage(i); if(sp.h && !sp.f && !used.has(i)) c.push(i); }
    c.sort((a,b)=>metaScore(b,'f')-metaScore(a,'f') || a-b); if(c[0]){used.add(c[0]); return c[0];}
    for(let i=1;i<=604;i++){ const sp=getPage(i); if(sp.h && !used.has(i)){ used.add(i); return i; } }
    return null;
  }
  const items=[];
  if(st.showNear!==false){ const pg=pickNear(); if(pg!==null) items.push({type:'n', label:labels.n, page:pg}); }
  if(st.showFar!==false){ const pg=pickFar(); if(pg!==null) items.push({type:'f', label:labels.f, page:pg}); }
  state.reviewPlanDay = {date:d, items};
  saveState();
  return items;
}

function renderReviewPlan(){
  const box=document.getElementById('reviewPlanList');
  const count=document.getElementById('reviewPlanCount');
  const card=document.getElementById('reviewPlanCard');
  if(!box||!count) return;
  const st=state.settings||{};
  if(card) card.classList.toggle('hidden', st.showNear===false && st.showFar===false);
  const items=getReviewPlan(false);
  if(card) card.classList.toggle('is-empty', !items.length);
  if(!items.length){
    box.innerHTML='';
    count.textContent=n(0)+'/'+n(0);
    return;
  }
  const doneCount = items.filter(it=>!!getPage(it.page)[it.type]).length;
  count.textContent = n(doneCount) + '/' + n(items.length);
  box.innerHTML='';
  items.forEach((item, idx)=>{
    const sp=getPage(item.page);
    const done=!!sp[item.type];
    const row=document.createElement('div');
    row.className='task-card'+(done?' done':'');
    row.onclick=(e)=>{ if(e.target.closest('.task-check')||e.target.closest('button')) return; goPage(item.page); };
    row.innerHTML = `
      <label class="task-check" title="تمت المراجعة" onclick="event.stopPropagation()" style="margin:0">
        <input type="checkbox" ${done?'checked':''} aria-label="تمت ${item.label} صفحة ${n(item.page)}" onchange="toggleReviewPlan(${idx}, this.checked)">
        <span class="check-mark" aria-hidden="true">✓</span>
      </label>
      <div class="task-body">
        <div class="task-title">${item.label} — صفحة ${n(item.page)}</div>
        <div class="task-meta">سورة ${surahForPage(item.page)} — الجزء ${n(juzForPage(item.page))}</div>
      </div>
      <div class="task-icon ${item.type==='n'?'near':'far'}" aria-hidden="true">${PLAN_ICONS[item.type] || '•'}</div>`;
    box.appendChild(row);
  });
}

function toggleReviewPlan(idx, val){
  const items=getReviewPlan(false); const item=items[idx]; if(!item) return;
  const prev = !!getPage(item.page)[item.type];
  toggle(item.page, item.type, val, {silent:true});
  renderReviewPlan();
  renderReview();
  renderTodayPlan();
  if(val) promptReviewQuality(item.page, item.type);
  const msg = val ? 'تم تسجيل المراجعة' : 'تم إلغاء تحديد المراجعة';
  showToast(msg, {actionLabel:'تراجع', onAction:()=>{ toggle(item.page, item.type, prev, {silent:true}); closeQualityPrompt(); renderReviewPlan(); renderReview(); renderTodayPlan(); showToast('تم التراجع'); }});
}

function refreshReviewPlan(forceNew){
  getReviewPlan(!!forceNew);
  renderReviewPlan();
  if(forceNew) showToast('تم اقتراح صفحات مراجعة جديدة');
}

function renderReview(){
  const near=[]; const far=[];
  for(let p=604;p>=1;p--){ const s=getPage(p); if(s.h && !s.n) near.push(p); }
  for(let p=1;p<=604;p++){ const s=getPage(p); if(s.h && !s.f) far.push(p); }
  const nearBox=document.getElementById('nearList');
  const farBox=document.getElementById('farList');
  if(!near.length){ nearBox.innerHTML='<span class="muted">لا يوجد حالياً.</span>'; }
  else { nearBox.innerHTML = near.slice(0,10).map(p=>`<div style="padding:10px 0;border-bottom:1px solid #eee" class="row-between"><span>صفحة ${n(p)} — ${surahForPage(p)}</span><button class="btn small light" onclick="goPage(${p})">فتح</button></div>`).join('') + (near.length>10?`<div class="muted" style="margin-top:8px">وباقي ${n(near.length-10)} صفحات…</div>`:''); }
  if(!far.length){ farBox.innerHTML='<span class="muted">لا يوجد حالياً.</span>'; }
  else { farBox.innerHTML = far.slice(0,10).map(p=>`<div style="padding:10px 0;border-bottom:1px solid #eee" class="row-between"><span>صفحة ${n(p)} — ${surahForPage(p)}</span><button class="btn small light" onclick="goPage(${p})">فتح</button></div>`).join('') + (far.length>10?`<div class="muted" style="margin-top:8px">وباقي ${n(far.length-10)} صفحات…</div>`:''); }
}

function currentMushafKey(){ 
  const k = state.settings && state.settings.mushaf;
  if(k==='noor') { state.settings.mushaf='shatibiyya'; saveState(); return 'shatibiyya'; }
  return (k && Object.prototype.hasOwnProperty.call(MUSHAFS,k)) ? k : 'asbahani';
}
function pageFile(p){ const m=MUSHAFS[currentMushafKey()]; return m.dir + '/' + String(p).padStart(3,'0') + '.' + (m.ext || 'webp'); }
function syncMushafUI(){
  const k=currentMushafKey();
  document.querySelectorAll('[data-mushaf]').forEach(el=>{
    const on = el.dataset.mushaf===k;
    el.classList.toggle('active', on);
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const select=document.getElementById('mushafFullscreenSelect');
  if(select) select.value=k;
  if(typeof nxMushafRecitersRender==='function') nxMushafRecitersRender();
  const trT=document.getElementById('mushafTextReaderTitle'), trS=document.getElementById('mushafTextReaderSub');
  if(trT) trT.textContent='اقرأ المصحف نصاً — '+(k==='tajwid'?'التجويد الملون':(k==='shatibiyya'?'الشاطبية':'الأصبهاني'));
  if(trS) trS.textContent='النص الكامل مع التلاوة وتوقيت الآيات'+(k==='asbahani'?' لـ توفيق الخزاعي':'')+' • 114 سورة';
}
function changeMushaf(v){ if(!MUSHAFS[v]) return; state.settings.mushaf=v; saveState(); const was=Object.keys(nxAsbStore).some(k=>k!==v && nxAsbStore[k].st.srcKey); if(typeof nxAsbOnMushafChange==='function') nxAsbOnMushafChange(v); const stopped=was && !nxAsbStore[v].st.srcKey; renderMushaf(); syncMushafUI(); if(document.body.classList.contains('mushaf-fullscreen')) showMushafControls(4500); showToast(stopped ? 'تم تغيير المصحف — توقف الاستماع' : 'تم تغيير المصحف'); }
function setCurrentPage(p, openTab){
  currentPage = Math.max(1, Math.min(604, parseInt(p,10)||1));
  state.currentPage = currentPage;
  state.lastPage = currentPage;
  saveState();
  resetMushafZoom();
  renderMushaf();
  const lastPlan = document.getElementById('lastPageText');
  if(lastPlan) lastPlan.textContent = `آخر صفحة: ${n(currentPage)} — سورة ${surahForPage(currentPage)} (جزء ${n(juzForPage(currentPage))})`;
  if(openTab) showTab('mushaf');
}
const mushafPreloaders = [new Image(), new Image()];
mushafPreloaders.forEach(im=>{ im.decoding='async'; });
function preloadAdjacentPages(p){
  const targets = [p + 1, p - 1].filter(x => x >= 1 && x <= 604);
  targets.forEach((tp, idx)=>{
    const url = pageFile(tp);
    if(mushafPreloaders[idx].dataset.src !== url){
      mushafPreloaders[idx].dataset.src = url;
      mushafPreloaders[idx].src = url;
    }
  });
}
function renderMushaf(){
  const p=currentPage;
  const img=document.getElementById('mushafImg');
  const nextSrc = pageFile(p);
  if(img.getAttribute('src') !== nextSrc) img.src = nextSrc;
  img.alt = 'صفحة المصحف رقم ' + p;
  document.getElementById('mushafPageBadge').textContent = 'صفحة ' + p;
  document.getElementById('mushafMeta').textContent = `سورة ${surahForPage(p)} — الجزء ${juzForPage(p)} — صفحة ${p} من 604 — ${MUSHAFS[currentMushafKey()].name}`;
  document.getElementById('jumpPageInput').value = p;
  renderMushafJumpSelects();
  renderMushafChecks();
  renderBookmarks();
  preloadAdjacentPages(p);
  if(typeof nxAsbOnRender==='function') nxAsbOnRender(p);
}
function renderBookmarks(){
  const saved=state.bookmarks||[];
  const button=document.getElementById('bookmarkPageBtn');
  if(button){
    const active=saved.includes(currentPage);
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',active?'إزالة الصفحة من الصفحات المحفوظة':'حفظ الصفحة في الصفحات المحفوظة');
    button.title=active?'إزالة الصفحة المحفوظة':'حفظ الصفحة';
  }
  const list=document.getElementById('bookmarkList');
  const count=document.getElementById('bookmarkCount');
  if(!list) return;
  if(count) count.textContent=String(saved.length);
  list.textContent='';
  if(!saved.length){
    const empty=document.createElement('span');
    empty.className='muted';
    empty.textContent='لا توجد صفحات محفوظة بعد.';
    list.appendChild(empty);
    return;
  }
  saved.forEach(page=>{
    const row=document.createElement('div');
    row.className='bookmark-item';
    const label=document.createElement('span');
    label.className='bookmark-page';
    label.textContent=`صفحة ${page} — سورة ${surahForPage(page)} — الجزء ${juzForPage(page)}`;
    const actions=document.createElement('div');
    actions.className='bookmark-actions';
    const open=document.createElement('button');
    open.type='button';
    open.className='btn light small';
    open.textContent='فتح';
    open.addEventListener('click',()=>goPage(page));
    const remove=document.createElement('button');
    remove.type='button';
    remove.className='btn alt small';
    remove.textContent='حذف';
    remove.setAttribute('aria-label',`حذف الصفحة المحفوظة ${page}`);
    remove.addEventListener('click',()=>removeBookmark(page));
    actions.append(open,remove);
    row.append(label,actions);
    list.appendChild(row);
  });
}
function toggleBookmark(){
  const page=currentPage;
  if(state.bookmarks.includes(page)){
    state.bookmarks=state.bookmarks.filter(savedPage=>savedPage!==page);
    showToast('تمت إزالة الصفحة من المحفوظات');
  }else{
    state.bookmarks=normalizeBookmarks([...state.bookmarks,page]);
    showToast('تم حفظ الصفحة للرجوع إليها');
  }
  saveState();
  renderBookmarks();
}
function removeBookmark(page){
  state.bookmarks=state.bookmarks.filter(savedPage=>savedPage!==page);
  saveState();
  renderBookmarks();
  showToast('تم حذف الصفحة المحفوظة');
}
function toggleMushafFullscreen(desiredState){
  const wasActive=document.body.classList.contains('mushaf-fullscreen');
  const active=typeof desiredState==='boolean' ? desiredState : !wasActive;
  if(active && !wasActive) resetMushafZoom();
  document.body.classList.toggle('mushaf-fullscreen',active);
  const button=document.getElementById('mushafFullscreenBtn');
  button.setAttribute('aria-pressed',String(active));
  button.querySelector('.mushaf-fullscreen-label').textContent=active?'خروج':'ملء الشاشة';
  button.setAttribute('aria-label',active?'إغلاق المصحف':'فتح المصحف بملء الشاشة');
  if(active){
    document.getElementById('mushaf').scrollTop=0;
    syncMushafUI();
    document.body.classList.remove('mushaf-controls-visible');
    clearTimeout(mushafControlsTimer);
  }else{
    document.body.classList.remove('mushaf-controls-visible');
    clearTimeout(mushafControlsTimer);
    mushafGesture=null;
    resetMushafZoom();
    window.scrollTo({top:0,behavior:'smooth'});
  }
}
let mushafControlsTimer=null;
function showMushafControls(holdMs){
  if(!document.body.classList.contains('mushaf-fullscreen')) return;
  document.body.classList.add('mushaf-controls-visible');
  clearTimeout(mushafControlsTimer);
  mushafControlsTimer=setTimeout(()=>document.body.classList.remove('mushaf-controls-visible'),holdMs||3500);
}
let mushafScale=1;
let mushafPanX=0;
let mushafPanY=0;
let mushafGesture=null;
let mushafLastTap=null;
let mushafTransformRaf=0;
let mushafBounds=null;
function resetMushafZoom(){
  mushafScale=1; mushafPanX=0; mushafPanY=0; mushafBounds=null;
  if(mushafTransformRaf){ cancelAnimationFrame(mushafTransformRaf); mushafTransformRaf=0; }
  const img=document.getElementById('mushafImg');
  if(img) img.style.transform='';
  const hl=document.getElementById('asbHl');
  if(hl) hl.style.transform='';
}
function applyMushafTransformNow(){
  const img=document.getElementById('mushafImg');
  const wrap=img && img.parentElement;
  if(!img || !wrap) return;
  const iw = mushafBounds ? mushafBounds.iw : img.offsetWidth;
  const ih = mushafBounds ? mushafBounds.ih : img.offsetHeight;
  const ww = mushafBounds ? mushafBounds.ww : wrap.clientWidth;
  const wh = mushafBounds ? mushafBounds.wh : wrap.clientHeight;
  const maxX=Math.max(0,(iw*mushafScale-ww)/2);
  const maxY=Math.max(0,(ih*mushafScale-wh)/2);
  mushafPanX=Math.max(-maxX,Math.min(maxX,mushafPanX));
  mushafPanY=Math.max(-maxY,Math.min(maxY,mushafPanY));
  img.style.transform=`translate3d(${mushafPanX.toFixed(1)}px,${mushafPanY.toFixed(1)}px,0) scale(${mushafScale.toFixed(3)})`;
  const hl=document.getElementById('asbHl');
  if(hl) hl.style.transform=img.style.transform;
}
function updateMushafTransform(){
  if(mushafTransformRaf) return;
  mushafTransformRaf=requestAnimationFrame(()=>{
    mushafTransformRaf=0;
    applyMushafTransformNow();
  });
}
function mushafDistance(a,b){ return Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY); }
function mushafMidpoint(a,b){ return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}; }
function initMushafGestures(){
  const wrap=document.querySelector('#mushafViewer .mushaf-wrap');
  if(!wrap) return;
  const isControl=target=>target.closest && target.closest('.mushaf-topbar,.mushaf-fullscreen-checks,.mushaf-checks,.nav-pages,.page-jump,.mushaf-goto');
  wrap.addEventListener('click',event=>{
    if(isControl(event.target)) return;
    if(document.body.classList.contains('mushaf-fullscreen')) showMushafControls();
    if(typeof nxAsbTapAt==='function') nxAsbTapAt(event.clientX,event.clientY);
  });
  wrap.addEventListener('touchstart',event=>{
    if(!document.body.classList.contains('mushaf-fullscreen') || isControl(event.target)) return;
    event.preventDefault();
    const img=document.getElementById('mushafImg');
    mushafBounds=img ? {iw:img.offsetWidth,ih:img.offsetHeight,ww:wrap.clientWidth,wh:wrap.clientHeight} : null;
    const touches=event.touches;
    if(touches.length>=2){
      const a=touches[0], b=touches[1], midpoint=mushafMidpoint(a,b);
      mushafGesture={kind:'pinch',distance:mushafDistance(a,b),scale:mushafScale,midpoint,panX:mushafPanX,panY:mushafPanY};
    }else if(touches.length===1){
      const t=touches[0];
      mushafGesture={kind:'single',startX:t.clientX,startY:t.clientY,lastX:t.clientX,lastY:t.clientY,scale:mushafScale,panX:mushafPanX,panY:mushafPanY};
    }
  },{passive:false});
  wrap.addEventListener('touchmove',event=>{
    if(!mushafGesture || !document.body.classList.contains('mushaf-fullscreen')) return;
    event.preventDefault();
    if(event.touches.length>=2 && mushafGesture.kind==='pinch'){
      const a=event.touches[0], b=event.touches[1], midpoint=mushafMidpoint(a,b);
      mushafScale=QuranInteraction.pinchScale(mushafGesture.scale,mushafGesture.distance,mushafDistance(a,b));
      mushafPanX=mushafGesture.panX+midpoint.x-mushafGesture.midpoint.x;
      mushafPanY=mushafGesture.panY+midpoint.y-mushafGesture.midpoint.y;
      if(mushafScale===1){mushafPanX=0;mushafPanY=0;}
      updateMushafTransform();
    }else if(event.touches.length===1 && mushafGesture.kind==='single'){
      const t=event.touches[0];
      mushafGesture.lastX=t.clientX;mushafGesture.lastY=t.clientY;
      if(mushafGesture.scale>1.01 || mushafScale>1.01){
        mushafPanX=mushafGesture.panX+t.clientX-mushafGesture.startX;
        mushafPanY=mushafGesture.panY+t.clientY-mushafGesture.startY;
        updateMushafTransform();
      }
    }
  },{passive:false});
  wrap.addEventListener('touchend',event=>{
    if(!mushafGesture) return;
    const gesture=mushafGesture;
    if(gesture.kind==='pinch'){
      mushafGesture=null; showMushafControls(); return;
    }
    if(event.changedTouches.length){
      const t=event.changedTouches[0], dx=t.clientX-gesture.startX, dy=t.clientY-gesture.startY;
      if(gesture.scale<=1.01 && Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)){
        const page=QuranInteraction.pageFromSwipe(currentPage,dx,mushafScale);
        if(page!==null && page!==currentPage){
          if(page>currentPage) nextPage(); else prevPage();
        }
        mushafGesture=null; showMushafControls(); return;
      }
      if(Math.abs(dx)<12 && Math.abs(dy)<12){
        const now=Date.now();
        if(mushafLastTap && now-mushafLastTap.time<320 && Math.hypot(t.clientX-mushafLastTap.x,t.clientY-mushafLastTap.y)<36){
          mushafScale=QuranInteraction.doubleTapScale(mushafScale);
          if(mushafScale===1){mushafPanX=0;mushafPanY=0;}
          mushafLastTap=null;
          updateMushafTransform();
        }else{
          mushafLastTap={time:now,x:t.clientX,y:t.clientY};
          if(typeof nxAsbTapAt==='function') nxAsbTapAt(t.clientX,t.clientY);
        }
      }
    }
    mushafGesture=null; showMushafControls();
  },{passive:false});
  wrap.addEventListener('touchcancel',()=>{mushafGesture=null;});
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && document.body.classList.contains('mushaf-fullscreen')) toggleMushafFullscreen();
});
function renderMushafChecks(){
  const box=document.getElementById('mushafChecks'); if(!box) return;
  const p=currentPage; const s=getPage(p); const st=state.settings;
  const checks=[
    {field:'t',on:st.showTilawa,done:s.t,label:'تلاوة'},
    {field:'h',on:st.showHifdh,done:s.h,label:'حفظ'},
    {field:'n',on:st.showNear,done:s.n,label:'مراجعة قريبة'},
    {field:'f',on:st.showFar,done:s.f,label:'مراجعة بعيدة'}
  ];
  const render=(items,includeHidden)=>items.filter(c=>includeHidden || c.on).map(c=>
    `<label class="check-chip ${c.done?'done':''}"><input type="checkbox" ${c.done?'checked':''} onchange="toggle(${p},'${c.field}',this.checked)"><span>${c.label}</span></label>`
  ).join('');
  box.innerHTML=render(checks);
  const fullscreenBox=document.getElementById('mushafFullscreenChecks');
  if(fullscreenBox){
    const fullscreenChecks=checks.filter(c=>['t','h','n'].includes(c.field)).map(c=>c.field==='n'?Object.assign({},c,{label:'مراجعة'}):c);
    fullscreenBox.innerHTML='<button type="button" class="check-chip mushaf-read-chip" onclick="nxWarshOpenMushaf()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10.2 5.1 7.6 4.5 4 4.5v13c3.6 0 6.2.6 8 2 1.8-1.4 4.4-2 8-2v-13c-3.6 0-6.2.6-8 2z"/><path d="M12 6.5v13"/></svg><span>قراءة</span></button><button type="button" class="check-chip mushaf-listen-chip" onclick="nxOpenMushafRecitersSheet()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg><span>استماع</span></button>'+render(fullscreenChecks,true);
  }
}
function prevPage(){ setCurrentPage(currentPage-1,false); }
function nextPage(){ setCurrentPage(currentPage+1,false); }
function jumpToPage(){ setCurrentPage(document.getElementById('jumpPageInput').value,false); }
function goPage(p){ setCurrentPage(p,true); setJuz(juzForPage(p)); }
function goToday(){ const p = nextUnmarked('h') || parseInt(state.settings.startPage||1,10); goPage(p); }
function goLast(){ goPage(state.lastPage||1); }

function saveSettings(){
  const st=state.settings;
  st.dailyHifdh=Math.max(1, Math.min(20, parseInt(document.getElementById('dailyHifdh').value||1,10)));
  st.dailyNear=Math.max(0, Math.min(40, parseInt(document.getElementById('dailyNear').value||0,10)));
  st.dailyFar=Math.max(0, Math.min(40, parseInt(document.getElementById('dailyFar').value||0,10)));
  st.startPage=Math.max(1, Math.min(604, parseInt(document.getElementById('startPage').value||1,10)));
  st.showTilawa=document.getElementById('showTilawa').checked;
  st.showHifdh=document.getElementById('showHifdh').checked;
  st.showNear=document.getElementById('showNear').checked;
  st.showFar=document.getElementById('showFar').checked;
  if(!st.showTilawa && !st.showHifdh && !st.showNear && !st.showFar){ st.showHifdh=true; }
  delete state.planDay;
  saveState(); refreshAll(); showToast('تم حفظ الإعدادات ✓');
}

async function saveReminder(){
  const st=state.settings;
  st.reminderOn=document.getElementById('reminderOn').checked;
  st.reminderTime=document.getElementById('reminderTime').value||'20:00';
  saveState();
  if(st.reminderOn && 'Notification' in window){
    try{ const perm = await Notification.requestPermission(); if(perm!=='granted'){ showToast('يرجى السماح بالإشعارات من إعدادات الهاتف'); } else { showToast('تم تفعيل التذكير ✓'); } }
    catch(e){ showToast('تم حفظ وقت التذكير'); }
  } else {
    showToast('تم حفظ إعداد التذكير');
  }
  updateReminderStatus(); refreshAll();
}
function updateReminderStatus(){
  const st=state.settings; const el=document.getElementById('reminderStatus');
  if(!st.reminderOn){ el.textContent='التذكير غير مفعّل.'; return; }
  const perm = ('Notification' in window) ? Notification.permission : 'غير مدعوم';
  const permText = perm==='granted' ? 'الإشعارات مسموحة' : (perm==='denied' ? 'الإشعارات مرفوضة من الهاتف' : 'بانتظار السماح بالإشعارات');
  el.textContent = `الوقت: ${st.reminderTime} — ${permText}.`;
}
function checkReminder(){
  const st=state.settings; if(!st.reminderOn) return;
  const now=new Date(); const hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const today=todayStr();
  if(hm===st.reminderTime && st.lastReminderDay!==today){
    st.lastReminderDay=today; saveState();
    const msg='حان وقت ورد القرآن 🌿';
    if('Notification' in window && Notification.permission==='granted'){
      if(typeof nxShowWebNotification==='function') nxShowWebNotification('🌿 حان وقت وردك', msg, (typeof nxNotifGroupTag==='function'?nxNotifGroupTag('wird','wird',Date.now()):'q-wird'), 'wird', { claim: todayStr()+':wird' });
    }
    showToast(msg);
  }
}

function exportData(){ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='quran-program-backup.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
function normalizeBackup(data){
  if(!isRecord(data) || !isRecord(data.pages)) throw new Error('invalid backup');
  const normalized=defaultState();
  for(const [key,value] of Object.entries(data.pages)){
    const page=Number(key);
    if(!Number.isInteger(page) || page<1 || page>604 || !isRecord(value)) continue;
    normalized.pages[String(page)]={
      t:value.t?1:0,h:value.h?1:0,
      n:(value.n!==undefined?value.n:value.m)?1:0,
      f:(value.f!==undefined?value.f:value.m)?1:0,
      d:typeof value.d==='string'?value.d.slice(0,10):''
    };
  }
  const settings=isRecord(data.settings)?data.settings:{};
  normalized.settings.dailyHifdh=boundedInt(settings.dailyHifdh,1,1,20);
  normalized.settings.dailyNear=boundedInt(settings.dailyNear!==undefined?settings.dailyNear:settings.dailyMuraja,2,0,40);
  normalized.settings.dailyFar=boundedInt(settings.dailyFar!==undefined?settings.dailyFar:settings.dailyMuraja,2,0,40);
  normalized.settings.startPage=boundedInt(settings.startPage,1,1,604);
  normalized.settings.showTilawa=settings.showTilawa!==false;
  normalized.settings.showHifdh=settings.showHifdh!==false;
  normalized.settings.showNear=(settings.showNear!==undefined?settings.showNear:settings.showMuraja)!==false;
  normalized.settings.showFar=(settings.showFar!==undefined?settings.showFar:settings.showMuraja)!==false;
  normalized.settings.reminderOn=!!settings.reminderOn;
  normalized.settings.reminderTime=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(settings.reminderTime)?settings.reminderTime:'20:00';
  normalized.settings.lastReminderDay=typeof settings.lastReminderDay==='string'?settings.lastReminderDay:'';
  normalized.settings.mushaf=settings.mushaf==='noor'?'shatibiyya':(Object.prototype.hasOwnProperty.call(MUSHAFS,settings.mushaf)?settings.mushaf:'asbahani');
  normalized.settings.theme=settings.theme==='dark'?'dark':'light';
  normalized.lastPage=boundedInt(data.lastPage,1,1,604);
  normalized.currentPage=boundedInt(data.currentPage,normalized.lastPage,1,604);
  normalized.bookmarks=normalizeBookmarks(data.bookmarks);
  normalized.reviewMeta=normalizeReviewMeta(data.reviewMeta);
  const planLabels={t:'تلاوة',h:'حفظ',n:'مراجعة قريبة',f:'مراجعة بعيدة'};
  const reviewLabels={n:'مراجعة قريبة',f:'مراجعة بعيدة'};
  if(isRecord(data.planDay)){
    normalized.planDay={date:(typeof data.planDay.date==='string'?data.planDay.date:todayStr()), items:normalizePlanItems(data.planDay.items,planLabels)};
  }
  if(isRecord(data.reviewPlanDay)){
    normalized.reviewPlanDay={date:(typeof data.reviewPlanDay.date==='string'?data.reviewPlanDay.date:todayStr()), items:normalizePlanItems(data.reviewPlanDay.items,reviewLabels)};
  }
  normalized.activityDays=normalizeActivityDays(data.activityDays);
  if(isRecord(data.nx)) normalized.nx = data.nx;
  if(typeof nxNormalizeState==='function') nxNormalizeState(normalized);
  return normalized;
}
function backupSummary(st){
  const pages=Object.values((st&&st.pages)||{});
  const hifz=pages.filter(v=>v&&v.h).length;
  const read=pages.filter(v=>v&&v.t).length;
  const days=Object.keys((st&&st.activityDays)||{}).length;
  return 'صفحات مقروءة: '+n(read)+' — صفحات محفوظة: '+n(hifz)+' — أيام نشاط: '+n(days);
}
function importData(ev){
  const input=ev.target; const file=input.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=()=>{
    let imported;
    try{ imported=normalizeBackup(JSON.parse(reader.result)); }
    catch(error){ alert('ملف غير صالح أو تالف.'); return; }
    const ok=confirm('استرجاع هذه النسخة؟\n\nالنسخة الجديدة: '+backupSummary(imported)+'\nبياناتك الحالية: '+backupSummary(state)+'\n\nسيُحفظ تقدّمك الحالي تلقائياً قبل الاستبدال.');
    if(!ok){ showToast('أُلغي الاسترجاع'); return; }
    try{ localStorage.setItem(STORE_BACKUP_KEY, JSON.stringify(state)); }catch(e){}
    const previous=state; state=imported;
    if(!saveState()){ state=previous; refreshAll(); return; }
    refreshAll(); showToast('تم استرجاع النسخة ✓');
  };
  reader.onerror=()=>showToast('تعذرت قراءة ملف النسخة الاحتياطية.');
  reader.readAsText(file); input.value='';
}
async function cacheAllPages(){
  const status=document.getElementById('cachePagesStatus');
  if(!('caches' in window)){ status.textContent='المتصفح لا يدعم التخزين بدون إنترنت هنا.'; return; }
  const m = MUSHAFS[currentMushafKey()];
  status.textContent='جاري تجهيز صفحات ' + m.name + ' ... 0 / 604';
  try{
    const cache = await caches.open(PAGES_CACHE);
    let done=0;
    for(let i=1;i<=604;i++){
      const url = new URL(m.dir + '/' + String(i).padStart(3,'0') + '.' + (m.ext || 'webp'), location.href).href;
      const exists = await cache.match(url);
      if(!exists){
        const resp = await fetch(url, {cache:'no-cache'});
        if(!resp.ok) throw new Error('HTTP '+resp.status+' page '+i);
        await cache.put(url, resp.clone());
      }
      done++;
      if(done % 20 === 0 || done===604) status.textContent = 'جاري تجهيز صفحات ' + m.name + ' ... ' + done + ' / 604';
    }
    status.textContent='تم تجهيز صفحات ' + m.name + ' بدون إنترنت ✓';
    showToast('تم تجهيز الصفحات ✓');
  }catch(e){
    status.textContent='تعذر التحميل الكامل. يُرجى التحقق من الاتصال ثم إعادة المحاولة.';
  }
}

function resetAll(){
  if(confirm('قبل المسح، هل تريد حفظ نسخة من تقدّمك الحالي في ملف؟')) exportData();
  if(!confirm('سيتم مسح جميع البيانات من هذا الجهاز ('+backupSummary(state)+'). هل تريد المتابعة؟')) return;
  try{ localStorage.setItem(STORE_BACKUP_KEY, JSON.stringify(state)); }catch(e){}
  state=defaultState(); if(typeof nxNormalizeState==='function') nxNormalizeState(state);
  try{ localStorage.removeItem('qurani_push_v1'); localStorage.removeItem('qurani_notif_panel_dismissed'); }catch(e){}
  saveState(); refreshAll(); showTab('home'); showToast('تم المسح');
}

/* v151 : ouverture depuis une notification (?open=review|prayer|dua|wird)
   ou message du service worker quand l'app est déjà ouverte. */
function nxOpenFromNotification(kind){
  try{
    if(kind==='review'){ showTab('journey'); setTimeout(()=>{ if(typeof nxGameOpenReview==='function') nxGameOpenReview(); }, 350); }
    else if(kind==='prayer') showTab('prayers');
    else if(kind==='dua'){ try{ state.nx.contentView='dua'; saveState(); }catch(e){} showTab('content'); if(typeof nxRenderContent==='function') nxRenderContent(true); }
    else if(kind==='wird' || kind==='home' || kind==='test') showTab('home');
  }catch(e){}
}
try{
  const nxOpenParam = new URLSearchParams(location.search).get('open');
  if(nxOpenParam) setTimeout(()=>nxOpenFromNotification(nxOpenParam), 600);
  if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e)=>{
    if(e.data && e.data.type==='qurani-open') nxOpenFromNotification(e.data.kind);
  });
}catch(e){}
const APP_BUILD='quran-program-v167';
const APP_UPDATE_NOTICE_KEY='quran_app_update_notified';
let updateCheckRunning=false;
let updateAvailable=false;
let updateNoticeShown=false;
let appUpdateInProgress=false;
function showAppUpdate(version){
  updateAvailable=true;
  const btn=document.getElementById('updateAppBtn');
  if(btn) btn.classList.remove('hidden');
  if(updateNoticeShown) return;
  let shouldNotify=true;
  try{
    const lastNotified=localStorage.getItem(APP_UPDATE_NOTICE_KEY)||'';
    shouldNotify=QuranInteraction.shouldNotifyAppUpdate(lastNotified,version);
    if(shouldNotify) localStorage.setItem(APP_UPDATE_NOTICE_KEY,version);
  }catch(error){
    console.error('تعذر حفظ إصدار التحديث الذي تم عرضه:',error);
  }
  if(shouldNotify){
    updateNoticeShown=true;
    showToast('يتوفر تحديث جديد للتطبيق');
  }
}
async function checkForAppUpdate(){
  if(updateCheckRunning || updateAvailable || location.protocol==='file:') return;
  updateCheckRunning=true;
  try{
    // version.json لا يُخزَّن في الكاش أبداً، فيُعتمد عليه لمعرفة الإصدار المنشور
    const resp=await fetch('./version.json?update-check='+Date.now(),{cache:'no-store'});
    if(!resp.ok) throw new Error('HTTP '+resp.status);
    const published=String((await resp.json()).version||'');
    if(published && published===APP_BUILD){ updateAvailable=false; const b=document.getElementById('updateAppBtn'); if(b) b.classList.add('hidden'); }
    else if(published && published!==APP_BUILD){
      // Forcer l'installation du nouveau service worker avant le rechargement
      if('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(reg=>reg&&reg.update()).catch(()=>{});
      showAppUpdate(published);
    }
  }catch(error){
    if(navigator.onLine) console.error('تعذر التحقق من تحديث التطبيق:',error);
  }finally{
    updateCheckRunning=false;
  }
}
function watchForAppUpdate(registration){
  const watchWorker=worker=>{
    if(!worker) return;
    const checkWhenInstalled=()=>{
      if(worker.state==='installed' && navigator.serviceWorker.controller) checkForAppUpdate();
    };
    worker.addEventListener('statechange',checkWhenInstalled);
    checkWhenInstalled();
  };
  registration.addEventListener('updatefound',()=>watchWorker(registration.installing));
  watchWorker(registration.installing);
}
function waitForAppWorker(registration){
  if(registration.waiting) return Promise.resolve(registration.waiting);
  const worker=registration.installing;
  if(!worker) return Promise.resolve(null);
  return new Promise((resolve,reject)=>{
    const onStateChange=()=>{
      if(worker.state==='installed'){
        worker.removeEventListener('statechange',onStateChange);
        resolve(registration.waiting || worker);
      }else if(worker.state==='activated'){
        worker.removeEventListener('statechange',onStateChange);
        resolve(registration.waiting);
      }else if(worker.state==='redundant'){
        worker.removeEventListener('statechange',onStateChange);
        reject(new Error('تعذر تثبيت تحديث التطبيق'));
      }
    };
    worker.addEventListener('statechange',onStateChange);
    onStateChange();
  });
}
let swRegistration=null;
function wakeAppUpdateCheck(){
  if(updateAvailable || updateCheckRunning) return;
  if(swRegistration) swRegistration.update().catch(()=>{});
  checkForAppUpdate();
}
let swControllerReloaded=false;
function watchSwController(){
  if(!('serviceWorker' in navigator) || swControllerReloaded) return;
  /* v117 : le nouveau service worker s'active tout seul (skipWaiting).
     On recharge UNE fois quand il prend le contrôle d'une page déjà
     contrôlée par l'ancien, pour ne jamais mélanger ancien code en
     mémoire et nouveaux fichiers. Première installation (aucun
     contrôleur au départ) : pas de rechargement. Garde anti-boucle
     15 s en sessionStorage. */
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadController){ hadController=true; return; }
    if(swControllerReloaded) return;
    try{
      const last=Number(sessionStorage.getItem('qurani_sw_reload_ts')||0);
      if(Date.now()-last<15000) return;
      sessionStorage.setItem('qurani_sw_reload_ts',String(Date.now()));
    }catch(e){}
    swControllerReloaded=true;
    if(navigator.serviceWorker.controller) reloadApp();
  });
}
async function updateApp(){
  if(appUpdateInProgress) return;
  appUpdateInProgress=true;
  const btn = document.getElementById('updateAppBtn');
  if(btn){ btn.disabled = true; btn.textContent = '…'; btn.classList.add('hidden'); }
  updateAvailable=false;
  try{ if(window.caches){ const keys=await caches.keys(); await Promise.all(keys.filter(k=>k.startsWith('quran-program-')).map(k=>caches.delete(k))); } }catch(e){}
  setTimeout(()=>{ if(appUpdateInProgress) reloadApp(); }, 6000);
  try{
    let worker=null;
    if('serviceWorker' in navigator){
      const registration=await navigator.serviceWorker.getRegistration();
      if(registration){
        worker=registration.waiting;
        if(!worker){
          if(!registration.installing) await registration.update();
          worker=registration.waiting || await waitForAppWorker(registration);
        }
      }
    }
    if(worker){
      // watchSwController() يُعيد تحميل التطبيق عند تفعيل العامل الجديد
      worker.postMessage({type:'SKIP_WAITING'});
      return;
    }
    reloadApp();
  }catch(error){
    appUpdateInProgress=false;
    if(btn){ btn.disabled=false; btn.textContent='↻ تحديث'; }
    console.error('تعذر تحديث التطبيق:',error);
    showToast('تعذر تحديث التطبيق. تحقق من الاتصال ثم أعد المحاولة.');
  }
}
function reloadApp(){
  const url = new URL(window.location.href);
  url.searchParams.set('v', Date.now().toString());
  window.location.replace(url.toString());
}

let selectedQuizMode='today';
let selectedQuizJuz=1;
const GENERAL_QUIZ = [
  {topic:'surahs',q:'كم عدد آيات سورة الفاتحة؟',options:['7','5','6','8'],answer:'7',explanation:'بيانات سورة الفاتحة في دلائل تذكر أنها سبع آيات.',source:'دلائل — بيانات سورة الفاتحة',sourceUrl:'https://chat.dalail.ai/mushaf/page/1'},
  {topic:'surahs',q:'كم عدد آيات سورة الإخلاص؟',options:['4','3','5','7'],answer:'4',explanation:'تذكر بيانات سورة الإخلاص في دلائل أنها أربع آيات.',source:'دلائل — بيانات سورة الإخلاص',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'surahs',q:'أي سورة ورد فيها مطلع «قُلْ هُوَ اللَّهُ أَحَدٌ»؟',options:['الإخلاص','الفلق','الناس','الكوثر'],answer:'الإخلاص',explanation:'هذا مطلع سورة الإخلاص، الآية الأولى منها.',source:'القرآن الكريم — الإخلاص 112:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'ayahs',q:'في أي شهر يذكر القرآن أن القرآن أُنزل؟',passage:'شَهْرُ رَمَضَانَ ٱلَّذِىٓ أُنزِلَ فِيهِ ٱلْقُرْءَانُ هُدًى لِّلنَّاسِ وَبَيِّنَـٰتٍ مِّنَ ٱلْهُدَىٰ وَٱلْفُرْقَانِ ۚ فَمَن شَهِدَ مِنكُمُ ٱلشَّهْرَ فَلْيَصُمْهُ ۖ وَمَن كَانَ مَرِيضًا أَوْ عَلَىٰ سَفَرٍ فَعِدَّةٌ مِّنْ أَيَّامٍ أُخَرَ ۗ يُرِيدُ ٱللَّهُ بِكُمُ ٱلْيُسْرَ وَلَا يُرِيدُ بِكُمُ ٱلْعُسْرَ وَلِتُكْمِلُوا۟ ٱلْعِدَّةَ وَلِتُكَبِّرُوا۟ ٱللَّهَ عَلَىٰ مَا هَدَىٰكُمْ وَلَعَلَّكُمْ تَشْكُرُونَ',options:['رمضان','محرم','رجب','شعبان'],answer:'رمضان',explanation:'تذكر الآية شهر رمضان صراحةً في سياق إنزال القرآن.',source:'القرآن الكريم — البقرة 2:185',sourceUrl:'https://chat.dalail.ai/mushaf/page/28'},
  {topic:'ayahs',q:'ما العبادة المفروضة في هذه الآية؟',passage:'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ كُتِبَ عَلَيْكُمُ ٱلصِّيَامُ كَمَا كُتِبَ عَلَى ٱلَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',options:['الصيام','الحج','الزكاة','الاعتكاف'],answer:'الصيام',explanation:'تنص الآية على أن الصيام كُتب على المؤمنين كما كُتب على من قبلهم.',source:'القرآن الكريم — البقرة 2:183',sourceUrl:'https://chat.dalail.ai/mushaf/page/28'},
  {topic:'ayahs',q:'إلى أي جهة تأمر هذه الآية بالتوجه؟',passage:'قَدْ نَرَىٰ تَقَلُّبَ وَجْهِكَ فِى ٱلسَّمَآءِ ۖ فَلَنُوَلِّيَنَّكَ قِبْلَةً تَرْضَىٰهَا ۚ فَوَلِّ وَجْهَكَ شَطْرَ ٱلْمَسْجِدِ ٱلْحَرَامِ ۚ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا۟ وُجُوهَكُمْ شَطْرَهُۥ ۗ وَإِنَّ ٱلَّذِينَ أُوتُوا۟ ٱلْكِتَـٰبَ لَيَعْلَمُونَ أَنَّهُ ٱلْحَقُّ مِن رَّبِّهِمْ ۗ وَمَا ٱللَّهُ بِغَـٰفِلٍ عَمَّا يَعْمَلُونَ',options:['المسجد الحرام','المسجد الأقصى','المسجد النبوي','جبل الطور'],answer:'المسجد الحرام',explanation:'تأمر الآية بتولية الوجه شطر المسجد الحرام.',source:'القرآن الكريم — البقرة 2:144',sourceUrl:'https://chat.dalail.ai/mushaf/page/22'},
  {topic:'stories',q:'في أي سورة دعا الفتية بهذا الدعاء؟',passage:'إِذْ أَوَى ٱلْفِتْيَةُ إِلَى ٱلْكَهْفِ فَقَالُوا۟ رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',options:['الكهف','مريم','يوسف','الأنبياء'],answer:'الكهف',explanation:'ورد دعاء الفتية عند إيوائهم إلى الكهف في الآية العاشرة.',source:'القرآن الكريم — الكهف 18:10',sourceUrl:'https://chat.dalail.ai/mushaf/page/294'},
  {topic:'stories',q:'ماذا رأى يوسف عليه السلام في رؤياه؟',passage:'إِذْ قَالَ يُوسُفُ لِأَبِيهِ يَـٰٓأَبَتِ إِنِّى رَأَيْتُ أَحَدَ عَشَرَ كَوْكَبًا وَٱلشَّمْسَ وَٱلْقَمَرَ رَأَيْتُهُمْ لِى سَـٰجِدِينَ',options:['أحد عشر كوكباً والشمس والقمر','سبعة كواكب فقط','قمراً واحداً','نجماً واحداً'],answer:'أحد عشر كوكباً والشمس والقمر',explanation:'هذا هو ما ذكره يوسف لأبيه في مطلع السورة.',source:'القرآن الكريم — يوسف 12:4',sourceUrl:'https://chat.dalail.ai/mushaf/page/235'},
  {topic:'stories',q:'أي نبي أُمر أن يضرب البحر بعصاه؟',passage:'فَأَوْحَيْنَآ إِلَىٰ مُوسَىٰٓ أَنِ ٱضْرِب بِّعَصَاكَ ٱلْبَحْرَ ۖ فَٱنفَلَقَ فَكَانَ كُلُّ فِرْقٍ كَٱلطَّوْدِ ٱلْعَظِيمِ',options:['موسى عليه السلام','إبراهيم عليه السلام','نوح عليه السلام','يوسف عليه السلام'],answer:'موسى عليه السلام',explanation:'تذكر الآية أن الله أوحى إلى موسى أن يضرب البحر بعصاه.',source:'القرآن الكريم — الشعراء 26:63',sourceUrl:'https://chat.dalail.ai/mushaf/page/370'},
  {topic:'stories',q:'لمن قيل هذا؟',passage:'قُلْنَا يَـٰنَارُ كُونِى بَرْدًا وَسَلَـٰمًا عَلَىٰٓ إِبْرَٰهِيمَ',options:['إبراهيم عليه السلام','موسى عليه السلام','يوسف عليه السلام','نوح عليه السلام'],answer:'إبراهيم عليه السلام',explanation:'تسمي الآية إبراهيم عليه السلام صراحةً.',source:'القرآن الكريم — الأنبياء 21:69',sourceUrl:'https://chat.dalail.ai/mushaf/page/327'},
  {topic:'ayahs',q:'بحسب هذه الآية، لا يكلّف الله نفساً إلا...',passage:'لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَـٰفِرِينَ',options:['وسعها','ما لا تطيق','مثل غيرها','أكثر من عملها'],answer:'وسعها',explanation:'تبدأ الآية ببيان أن التكليف يكون في حدود الوسع.',source:'القرآن الكريم — البقرة 2:286',sourceUrl:'https://chat.dalail.ai/mushaf/page/49'},
  {topic:'ayahs',q:'في أي ليلة أُنزل القرآن بحسب هذه الآية؟',passage:'إِنَّآ أَنزَلْنَـٰهُ فِى لَيْلَةِ ٱلْقَدْرِ',options:['ليلة القدر','ليلة الجمعة','ليلة النصف من شعبان','ليلة العيد'],answer:'ليلة القدر',explanation:'تنص الآية الأولى من سورة القدر على ذلك.',source:'القرآن الكريم — القدر 97:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/598'},
  {topic:'ayahs',q:'بماذا وصفت هذه الآية ليلة القدر؟',passage:'لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ',options:['خير من ألف شهر','ليلة من ألف يوم','خير من سنة','ليلة مباركة فقط'],answer:'خير من ألف شهر',explanation:'هذا نص وصفها في الآية الثالثة من السورة.',source:'القرآن الكريم — القدر 97:3',sourceUrl:'https://chat.dalail.ai/mushaf/page/598'},
  {topic:'surahs',q:'ما عدد آيات سورة القدر وفق بيانات السورة؟',options:['5','4','6','7'],answer:'5',explanation:'تذكر بيانات سورة القدر في دلائل أنها خمس آيات.',source:'دلائل — بيانات سورة القدر',sourceUrl:'https://chat.dalail.ai/mushaf/page/598'},
  {topic:'ayahs',q:'ما العبارة التي تلي «قُلْ هُوَ اللَّهُ أَحَدٌ»؟',passage:'ٱللَّهُ ٱلصَّمَدُ',options:['اللَّهُ الصَّمَدُ','مَالِكِ يَوْمِ الدِّينِ','قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ','إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ'],answer:'اللَّهُ الصَّمَدُ',explanation:'هي الآية الثانية من سورة الإخلاص.',source:'القرآن الكريم — الإخلاص 112:2',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'ayahs',q:'في أي سورة وردت هذه العبارة؟',passage:'لَمْ يَلِدْ وَلَمْ يُولَدْ',options:['الإخلاص','الفاتحة','الفلق','الناس'],answer:'الإخلاص',explanation:'وردت العبارة في الآية الثالثة من سورة الإخلاص.',source:'القرآن الكريم — الإخلاص 112:3',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'surahs',q:'أي سورة تقع بياناتها في الصفحة 187 وتبدأ دون بسملة قبلها؟',options:['التوبة','الأنفال','يونس','هود'],answer:'التوبة',explanation:'تسجل بيانات السورة في دلائل أن التوبة تبدأ في الصفحة 187 ولا تسبقها بسملة.',source:'دلائل — بيانات سورة التوبة',sourceUrl:'https://chat.dalail.ai/mushaf/page/187'},
  {topic:'ayahs',q:'ما الأمران اللذان تنفيهما هذه الآية؟',passage:'ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُۥ مَا فِى ٱلسَّمَـٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ',options:['السِّنة والنوم','الجوع والعطش','النسيان والخطأ','الليل والنهار'],answer:'السِّنة والنوم',explanation:'تنفي الآية عن الله السِّنة والنوم.',source:'القرآن الكريم — البقرة 2:255',sourceUrl:'https://chat.dalail.ai/mushaf/page/42'},
  {topic:'hadith',q:'بماذا تُوزن الأعمال بحسب الحديث؟',passage:'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى دُنْيَا يُصِيبُهَا، أَوْ إِلَى امْرَأَةٍ يَنْكِحُهَا، فَهِجْرَتُهُ إِلَى مَا هَاجَرَ إِلَيْهِ.',options:['بالنيات','بكثرة السفر','بالأنساب','بالأماني'],answer:'بالنيات',explanation:'يذكر الحديث ارتباط العمل بالنية التي يقصدها صاحبه.',source:'صحيح البخاري (1، ترقيم البغا)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/3?page_id=13'},
  {topic:'hadith',q:'ما صفة المسلم التي يذكرها الحديث؟',passage:'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ، وَالْمُهَاجِرُ مَنْ هَجَرَ مَا نَهَى اللَّهُ عَنْهُ.',options:['يكفّ أذاه عن المسلمين','يهاجر من بلده','يكثر السفر','لا يتكلم مطلقاً'],answer:'يكفّ أذاه عن المسلمين',explanation:'يصف الحديث المسلم بأنه من يسلم المسلمون من أذى لسانه ويده.',source:'صحيح البخاري (10، ترقيم البغا)؛ صحيح مسلم (41، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/13?page_id=27'},
  {topic:'hadith',q:'مَن خيرُكم بحسب الحديث؟',passage:'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',options:['من تعلّم القرآن وعلّمه','من حفظ القرآن دون تعليمه','من قرأ القرآن في رمضان فقط','من اشترى مصحفاً'],answer:'من تعلّم القرآن وعلّمه',explanation:'يبيّن الحديث أن خيرية المسلم في تعلّم القرآن وتعليمه.',source:'صحيح البخاري (5027)',sourceUrl:'https://shamela.ws/book/1681/7490'},
  {topic:'hadith',q:'ما الشرط الذي ذكره الحديث لكمال الإيمان؟',passage:'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',options:['أن يحبّ لأخيه ما يحبّ لنفسه','أن يصوم كل يوم','أن يتصدّق بماله كله','أن يهاجر من بلده'],answer:'أن يحبّ لأخيه ما يحبّ لنفسه',explanation:'يجعل الحديث محبة الخير للإخوان من خصال الإيمان.',source:'صحيح البخاري (13)؛ صحيح مسلم (45)',sourceUrl:'https://shamela.ws/book/1681/29'},
  {topic:'hadith',q:'بماذا وصف النبي ﷺ الدين؟',passage:'الدِّينُ النَّصِيحَةُ',options:['النصيحة','الصيام','الصدقة','الجهاد'],answer:'النصيحة',explanation:'أجاب النبي ﷺ عن سؤال «لِمَن؟» بأنها لله ولكتابه ولرسوله ولأئمة المسلمين وعامتهم.',source:'صحيح مسلم (55)',sourceUrl:'https://shamela.ws/book/1727/160'},
  {topic:'hadith',q:'أيّ يومٍ وصفه النبي ﷺ بأنه خير يوم طلعت عليه الشمس؟',passage:'خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ، يَوْمُ الْجُمُعَةِ. فِيهِ خُلِقَ آدَمُ. وَفِيهِ أُدْخِلَ الْجَنَّةَ. وَفِيهِ أُخْرِجَ مِنْهَا. وَلَا تَقُومُ السَّاعَةُ إِلَّا فِي يَوْمِ الْجُمُعَةِ',options:['يوم الجمعة','يوم عرفة','يوم الفطر','يوم عاشوراء'],answer:'يوم الجمعة',explanation:'يذكر الحديث فضل يوم الجمعة وما وقع فيه من خلق آدم وإدخاله الجنة وإخراجه منها.',source:'صحيح مسلم (854)',sourceUrl:'https://shamela.ws/book/1727/1905'},
  {topic:'hadith',q:'بمَ يختم المسلم دعاء الصباح فيما يعلّمه النبي ﷺ؟',passage:'إِذَا أَصْبَحَ أَحَدُكُمْ فَلْيَقُلْ: اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ المَصِيرُ',options:['وَإِلَيْكَ المَصِيرُ','وَإِلَيْكَ النُّشُورُ','وَعَلَيْكَ التَّوَكَّلُ','وَلَكَ الحَمْدُ'],answer:'وَإِلَيْكَ المَصِيرُ',explanation:'يُقال «وَإِلَيْكَ المَصِيرُ» عند الصباح، و«وَإِلَيْكَ النُّشُورُ» عند المساء.',source:'سنن الترمذي (3391)، حسن',sourceUrl:'https://shamela.ws/book/1435/5594'},
  {topic:'hadith',q:'ما الكلمتان اللتان وصفهما النبي ﷺ بالخفة على اللسان والثقل في الميزان؟',passage:'كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن. سبحان الله وبحمده. سبحان الله العظيم',options:['سبحان الله وبحمده، سبحان الله العظيم','لا إله إلا الله، الله أكبر','الحمد لله، لا حول ولا قوة إلا بالله','اللهم صلّ على محمد، آتنا في الدنيا حسنة'],answer:'سبحان الله وبحمده، سبحان الله العظيم',explanation:'هاتان الكلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن.',source:'صحيح مسلم (2694)؛ صحيح البخاري (6406)',sourceUrl:'https://shamela.ws/book/1727/6780'},
  {topic:'hadith',q:'أيّ كلمة وصفها النبي ﷺ بأنها «كنز من كنوز الجنة»؟',passage:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ',options:['لا حول ولا قوة إلا بالله','سبحان الله العظيم','الحمد لله رب العالمين','أستغفر الله وأتوب إليه'],answer:'لا حول ولا قوة إلا بالله',explanation:'دلّ النبي ﷺ أبا موسى الأشعري على هذه الكلمة، وبشّره بأنها كنز من كنوز الجنة.',source:'صحيح البخاري (4205)؛ صحيح مسلم (2704)',sourceUrl:'https://shamela.ws/book/1681/6227'},
  {topic:'hadith',q:'أيّ دعاءٍ علّم النبي ﷺ أبا بكر الصديق أن يدعو به في صلاته؟',passage:'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',options:['اللهم إني ظلمت نفسي ظلماً كثيراً، فاغفر لي وارحمني','اللهم اهدني وسددني','اللهم إني أعوذ بك من الهم والحزن','ربّنا آتنا في الدنيا حسنةً'],answer:'اللهم إني ظلمت نفسي ظلماً كثيراً، فاغفر لي وارحمني',explanation:'هذا هو الدعاء الذي علّمه النبي ﷺ أبا بكر الصديق رضي الله عنه أن يقوله في صلاته.',source:'صحيح البخاري (834)؛ صحيح مسلم (2705)',sourceUrl:'https://shamela.ws/book/1681/1370'},
  {topic:'surahs',q:'في أي سورة ورد مطلع «قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ»؟',passage:'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ',options:['الفلق','الناس','الإخلاص','الكافرون'],answer:'الفلق',explanation:'هذه الآية الأولى من سورة الفلق، وهي المعوّذة الأولى.',source:'القرآن الكريم — الفلق 113:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'surahs',q:'ما اسم السورة التي تبدأ بـ «سَبِّحِ ٱسْمَ رَبِّكَ ٱلْأَعْلَى»؟',passage:'سَبِّحِ ٱسْمَ رَبِّكَ ٱلْأَعْلَى',options:['الأعلى','القدر','الإخلاص','التين'],answer:'الأعلى',explanation:'هذه الآية الأولى من سورة الأعلى في الجزء الثلاثين.',source:'القرآن الكريم — الأعلى 87:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/591'},
  {topic:'stories',q:'لأيّ نبيٍّ نجّى الله كما تذكر هذه الآية؟',passage:'وَقِيلَ يَـٰٓأَرْضُ ٱبْلَعِى مَآءَكِ وَيَـٰسَمَآءُ أَقْلِعِى وَغِيضَ ٱلْمَآءُ وَقُضِىَ ٱلْأَمْرُ وَٱسْتَوَتْ عَلَى ٱلْجُودِىِّ ۖ وَقِيلَ بُعْدًا لِّلْقَوْمِ ٱلظَّـٰلِمِينَ',options:['نوح عليه السلام','موسى عليه السلام','يوسف عليه السلام','إبراهيم عليه السلام'],answer:'نوح عليه السلام',explanation:'بعد أن غرقت قوم نوح، استوت سفينته على الجوديّ فنجّاه الله.',source:'القرآن الكريم — هود 11:44',sourceUrl:'https://chat.dalail.ai/mushaf/page/226'},
  {topic:'stories',q:'مع مَن جرت المحاجّة في ربّه التي تذكرها الآية؟',passage:'أَلَمْ تَرَ إِلَى ٱلَّذِى حَآجَّ إِبْرَٰهِـۧمَ فِى رَبِّهِۦٓ أَنْ ءَاتَىٰهُ ٱللَّهُ ٱلْمُلْكَ إِذْ قَالَ إِبْرَٰهِـۧمُ رَبِّىَ ٱلَّذِى يُحْىِۦ وَيُمِيتُ قَالَ أَنَا۠ أُحْىِۦ وَأُمِيتُ ۖ قَالَ إِبْرَٰهِـۧمُ فَإِنَّ ٱللَّهَ يَأْتِى بِٱلشَّمْسِ مِنَ ٱلْمَشْرِقِ فَأْتِ بِهَا مِنَ ٱلْمَغْرِبِ فَبُهِتَ ٱلَّذِى كَفَرَ ۗ وَٱللَّهُ لَا يَهْدِى ٱلْقَوْمَ ٱلظَّـٰلِمِينَ',options:['إبراهيم عليه السلام','موسى عليه السلام','نوح عليه السلام','يوسف عليه السلام'],answer:'إبراهيم عليه السلام',explanation:'تذكر الآية محاجّة إبراهيم عليه السلام لمن أوتي الملك فبُهت حين طلب منه إتيان الشمس من المغرب.',source:'القرآن الكريم — البقرة 2:258',sourceUrl:'https://chat.dalail.ai/mushaf/page/43'},
  {topic:'surahs',q:'كم عدد آيات سورة البقرة؟',options:['286','200','176','255'],answer:'286',explanation:'تذكر بيانات سورة البقرة في دلائل أنها 286 آية، وتبدأ في الصفحة 2 وتنتهي في الصفحة 49.',source:'دلائل — بيانات سورة البقرة',sourceUrl:'https://chat.dalail.ai/mushaf/page/2'},
  {topic:'surahs',q:'أي سورة مدنية فيما يلي؟',options:['آل عمران','الأنعام','مريم','يس'],answer:'آل عمران',explanation:'تذكر بيانات دلائل أن آل عمران مدنية، بينما الأنعام ومريم ويس مكيات.',source:'دلائل — بيانات سورة آل عمران',sourceUrl:'https://chat.dalail.ai/mushaf/page/50'},
  {topic:'surahs',q:'أي سورة مكية فيما يلي؟',options:['الأنعام','آل عمران','الحديد','المجادلة'],answer:'الأنعام',explanation:'تذكر بيانات دلائل أن الأنعام مكية، بينما آل عمران والحديد والمجادلة مدنيات.',source:'دلائل — بيانات سورة الأنعام',sourceUrl:'https://chat.dalail.ai/mushaf/page/128'},
  {topic:'surahs',q:'أي سورة ترتيبها الأول في النزول بحسب بيانات دلائل؟',options:['العلق','البقرة','الناس','النصر'],answer:'العلق',explanation:'تذكر بيانات سورة العلق في دلائل أن ترتيب نزولها الأول.',source:'دلائل — بيانات سورة العلق',sourceUrl:'https://chat.dalail.ai/mushaf/page/597'},
  {topic:'surahs',q:'أي سورة ترتيبها الأخير في النزول بحسب بيانات دلائل؟',options:['النصر','التوبة','الناس','العلق'],answer:'النصر',explanation:'تذكر بيانات سورة النصر في دلائل أن ترتيب نزولها 114، وهو الترتيب الأخير.',source:'دلائل — بيانات سورة النصر',sourceUrl:'https://chat.dalail.ai/mushaf/page/603'},
  {topic:'surahs',q:'كم عدد آيات سورة الكوثر؟',options:['3','6','5','4'],answer:'3',explanation:'تذكر بيانات سورة الكوثر في دلائل أنها ثلاث آيات.',source:'دلائل — بيانات سورة الكوثر',sourceUrl:'https://chat.dalail.ai/mushaf/page/602'},
  {topic:'surahs',q:'كم عدد آيات سورة يس؟',options:['83','110','98','36'],answer:'83',explanation:'تذكر بيانات سورة يس في دلائل أنها 83 آية، وتبدأ في الصفحة 440.',source:'دلائل — بيانات سورة يس',sourceUrl:'https://chat.dalail.ai/mushaf/page/440'},
  {topic:'surahs',q:'كم عدد آيات سورة الكهف؟',options:['110','83','98','100'],answer:'110',explanation:'تذكر بيانات سورة الكهف في دلائل أنها 110 آيات، وتبدأ في الصفحة 293.',source:'دلائل — بيانات سورة الكهف',sourceUrl:'https://chat.dalail.ai/mushaf/page/293'},
  {topic:'surahs',q:'كم عدد آيات سورة الملك؟',options:['30','29','40','22'],answer:'30',explanation:'تذكر بيانات سورة الملك في دلائل أنها 30 آية، وتبدأ في الصفحة 562.',source:'دلائل — بيانات سورة الملك',sourceUrl:'https://chat.dalail.ai/mushaf/page/562'},
  {topic:'surahs',q:'كم عدد آيات سورة مريم؟',options:['98','83','110','96'],answer:'98',explanation:'تذكر بيانات سورة مريم في دلائل أنها 98 آية، وتبدأ في الصفحة 305.',source:'دلائل — بيانات سورة مريم',sourceUrl:'https://chat.dalail.ai/mushaf/page/305'},
  {topic:'surahs',q:'في أي جزء تقع بداية سورة المجادلة؟',options:['الجزء 28','الجزء 27','الجزء 29','الجزء 26'],answer:'الجزء 28',explanation:'تبدأ سورة المجادلة في الصفحة 542 بحسب بيانات دلائل، وهي أول صفحة من الجزء الثامن والعشرين.',source:'دلائل — بيانات سورة المجادلة',sourceUrl:'https://chat.dalail.ai/mushaf/page/542'},
  {topic:'surahs',q:'كم عدد آيات سورة الحديد؟',options:['29','22','30','40'],answer:'29',explanation:'تذكر بيانات سورة الحديد في دلائل أنها 29 آية، وتبدأ في الصفحة 537.',source:'دلائل — بيانات سورة الحديد',sourceUrl:'https://chat.dalail.ai/mushaf/page/537'},
  {topic:'surahs',q:'أي سورة ترتيبها الرابع في النزول بحسب بيانات دلائل؟',options:['المدثر','الناس','النصر','التوبة'],answer:'المدثر',explanation:'تذكر بيانات سورة المدثر في دلائل أن ترتيب نزولها الرابع.',source:'دلائل — بيانات سورة المدثر',sourceUrl:'https://chat.dalail.ai/mushaf/page/575'},
  {topic:'ayahs',q:'إلى أي عبادة تأمر هذه الآية بعد إقامة الصلاة؟',passage:'وَأَقِيمُوا۟ ٱلصَّلَوٰةَ وَءَاتُوا۟ ٱلزَّكَوٰةَ وَٱرْكَعُوا۟ مَعَ ٱلرَّٰكِعِينَ',options:['إيتاء الزكاة','صيام رمضان','الحج إلى البيت','الاعتكاف في المسجد'],answer:'إيتاء الزكاة',explanation:'تأمر الآية بإقامة الصلاة وإيتاء الزكاة والركوع مع الراكعين.',source:'القرآن الكريم — البقرة 2:43',sourceUrl:'https://chat.dalail.ai/mushaf/page/7'},
  {topic:'ayahs',q:'بماذا تأمر الآية المؤمنين أن يستعينوا؟',passage:'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ إِنَّ ٱللَّهَ مَعَ ٱلصَّـٰبِرِينَ',options:['بالصبر والصلاة','بالمال والبنين','بالطعام والشراب','بالسفر والهجرة'],answer:'بالصبر والصلاة',explanation:'تأمر الآية المؤمنين بالاستعانة بالصبر والصلاة، وتخبر أن الله مع الصابرين.',source:'القرآن الكريم — البقرة 2:153',sourceUrl:'https://chat.dalail.ai/mushaf/page/23'},
  {topic:'ayahs',q:'في أي سورة وردت هذه الآية؟',passage:'لَكُمْ دِينُكُمْ وَلِىَ دِينِ',options:['الكافرون','الكوثر','النصر','المسد'],answer:'الكافرون',explanation:'هي الآية السادسة والأخيرة من سورة الكافرون.',source:'القرآن الكريم — الكافرون 109:6',sourceUrl:'https://chat.dalail.ai/mushaf/page/603'},
  {topic:'ayahs',q:'ما الذي أخبر الله نبيه ﷺ أنه أعطاه في هذه الآية؟',passage:'إِنَّآ أَعْطَيْنَـٰكَ ٱلْكَوْثَرَ',options:['الكوثر','الملك','الولد','البستان'],answer:'الكوثر',explanation:'تفتتح سورة الكوثر بالإخبار بأن الله أعطى نبيه ﷺ الكوثر.',source:'القرآن الكريم — الكوثر 108:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/602'},
  {topic:'ayahs',q:'بماذا تبدأ سورة النصر؟',passage:'إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ',options:['بالبشارة بنصر الله والفتح','بالحديث عن يوم القيامة','بقصة موسى عليه السلام','بالنهي عن الشرك'],answer:'بالبشارة بنصر الله والفتح',explanation:'تفتتح السورة بالإخبار عن نصر الله والفتح.',source:'القرآن الكريم — النصر 110:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/603'},
  {topic:'ayahs',q:'من المقصود في هذه الآية؟',passage:'تَبَّتْ يَدَآ أَبِى لَهَبٍ وَتَبَّ',options:['أبو لهب','أبو جهل','أبو سفيان','أبو طالب'],answer:'أبو لهب',explanation:'تذكر الآية أبا لهب صراحةً في أول سورة المسد.',source:'القرآن الكريم — المسد 111:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/603'},
  {topic:'ayahs',q:'ما الذي ألهاهم بحسب هذه الآية؟',passage:'أَلْهَىٰكُمُ ٱلتَّكَاثُرُ',options:['التكاثر','الطعام','النوم','اللعب'],answer:'التكاثر',explanation:'تفتتح السورة بالإخبار بأن التكاثر ألهى الناس.',source:'القرآن الكريم — التكاثر 102:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/600'},
  {topic:'ayahs',q:'من الذين ذكرتهم هذه الآية؟',passage:'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَـٰبِ ٱلْفِيلِ',options:['أصحاب الفيل','أصحاب الكهف','قوم نوح','قوم عاد'],answer:'أصحاب الفيل',explanation:'تفتتح سورة الفيل بالسؤال عن فعل الله بأصحاب الفيل.',source:'القرآن الكريم — الفيل 105:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/601'},
  {topic:'ayahs',q:'من الذي تصفه الآية بتكذيب الدين؟',passage:'أَرَءَيْتَ ٱلَّذِى يُكَذِّبُ بِٱلدِّينِ',options:['الذي يكذّب بالدين','الذي يكثر الصدقة','الذي يصلي بالليل','الذي يقرأ القرآن'],answer:'الذي يكذّب بالدين',explanation:'تفتتح سورة الماعون بالاستفهام عن الذي يكذّب بالدين.',source:'القرآن الكريم — الماعون 107:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/602'},
  {topic:'ayahs',q:'بمن يستعيذ المؤمن في هذه الآية؟',passage:'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',options:['برب الناس','برب الفلق','بالمؤمنين','بالمساجد'],answer:'برب الناس',explanation:'هي أول آية من سورة الناس، والأمر فيها بالاستعاذة برب الناس.',source:'القرآن الكريم — الناس 114:1',sourceUrl:'https://chat.dalail.ai/mushaf/page/604'},
  {topic:'ayahs',q:'بماذا بشّر الله نبيه ﷺ في هذه الآية؟',passage:'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',options:['بأن مع العسر يسراً','بأن المال يكثر','بأن الأعداء يهلكون','بأن السفر قصير'],answer:'بأن مع العسر يسراً',explanation:'تبشّر الآية بأن مع العسر يسراً.',source:'القرآن الكريم — الشرح 94:6',sourceUrl:'https://chat.dalail.ai/mushaf/page/596'},
  {topic:'ayahs',q:'ماذا تكفّل الله به في هذه الآية؟',passage:'إِنَّا نَحْنُ نَزَّلْنَا ٱلذِّكْرَ وَإِنَّا لَهُۥ لَحَـٰفِظُونَ',options:['حفظ الذكر الذي أنزله','إهلاك الأعداء','تيسير الرزق','تسخير الرياح'],answer:'حفظ الذكر الذي أنزله',explanation:'تخبر الآية أن الله نزّل الذكر وتكفّل بحفظه.',source:'القرآن الكريم — الحجر 15:9',sourceUrl:'https://chat.dalail.ai/mushaf/page/262'},
  {topic:'ayahs',q:'ما الغاية من خلق الجن والإنس بحسب هذه الآية؟',passage:'وَمَا خَلَقْتُ ٱلْجِنَّ وَٱلْإِنسَ إِلَّا لِيَعْبُدُونِ',options:['عبادة الله','التباري في المال','السفر في الأرض','التكاثر في الناس'],answer:'عبادة الله',explanation:'تبيّن الآية أن الغاية من خلق الجن والإنس هي عبادة الله.',source:'القرآن الكريم — الذاريات 51:56',sourceUrl:'https://chat.dalail.ai/mushaf/page/523'},
  {topic:'ayahs',q:'ما الدعاء الذي أمر الله نبيه ﷺ أن يقوله في هذه الآية؟',passage:'وَقُل رَّبِّ زِدْنِى عِلْمًا',options:['رب زدني علماً','رب ارزقني مالاً','رب اهدني طريقاً','رب اغفر لي ذنبي'],answer:'رب زدني علماً',explanation:'تختم الآية بالأمر بطلب الزيادة من العلم.',source:'القرآن الكريم — طه 20:114',sourceUrl:'https://chat.dalail.ai/mushaf/page/320'},
  {topic:'ayahs',q:'ما الجزاء الذي وعد الله به من يتقه في هذه الآية؟',passage:'وَمَن يَتَّقِ ٱللَّهَ يَجْعَل لَّهُۥ مَخْرَجًا',options:['أن يجعل له مخرجاً','أن يزيده مالاً','أن يطيل عمره','أن يرزقه الأولاد'],answer:'أن يجعل له مخرجاً',explanation:'تعد الآية من يتق الله بأن يجعل له مخرجاً.',source:'القرآن الكريم — الطلاق 65:2',sourceUrl:'https://chat.dalail.ai/mushaf/page/558'},
  {topic:'stories',q:'من النبي الذي التقمه الحوت بحسب هذه الآية؟',passage:'فَٱلْتَقَمَهُ ٱلْحُوتُ وَهُوَ مُلِيمٌ',options:['يونس عليه السلام','موسى عليه السلام','صالح عليه السلام','هود عليه السلام'],answer:'يونس عليه السلام',explanation:'هذه الآية من قصة يونس عليه السلام حين التقمه الحوت.',source:'القرآن الكريم — الصافات 37:142',sourceUrl:'https://chat.dalail.ai/mushaf/page/451'},
  {topic:'stories',q:'ما العلم الذي ذكره سليمان عليه السلام في هذه الآية؟',passage:'وَوَرِثَ سُلَيْمَـٰنُ دَاوُۥدَ ۖ وَقَالَ يَـٰٓأَيُّهَا ٱلنَّاسُ عُلِّمْنَا مَنطِقَ ٱلطَّيْرِ وَأُوتِينَا مِن كُلِّ شَىْءٍ ۖ إِنَّ هَـٰذَا لَهُوَ ٱلْفَضْلُ ٱلْمُبِينُ',options:['عُلِّمنا منطق الطير','عُلِّمنا صنعة السفن','عُلِّمنا تأويل الأحلام','عُلِّمنا لغة الجن'],answer:'عُلِّمنا منطق الطير',explanation:'يذكر سليمان عليه السلام أن الله علّمه منطق الطير وأوتي من كل شيء.',source:'القرآن الكريم — النمل 27:16',sourceUrl:'https://chat.dalail.ai/mushaf/page/378'},
  {topic:'stories',q:'بماذا نادى أيوب ربه في هذه الآية؟',passage:'وَأَيُّوبَ إِذْ نَادَىٰ رَبَّهُۥٓ أَنِّى مَسَّنِىَ ٱلضُّرُّ وَأَنتَ أَرْحَمُ ٱلرَّٰحِمِينَ',options:['أني مسني الضر وأنت أرحم الراحمين','رب إني وضعت الكتاب','رب ابن لي بيتاً','رب اشرح لي صدري'],answer:'أني مسني الضر وأنت أرحم الراحمين',explanation:'يحكي الله دعاء أيوب عليه السلام حين مسّه الضر.',source:'القرآن الكريم — الأنبياء 21:83',sourceUrl:'https://chat.dalail.ai/mushaf/page/329'},
  {topic:'stories',q:'ماذا طلب زكريا عليه السلام من ربه؟',passage:'هُنَالِكَ دَعَا زَكَرِيَّا رَبَّهُۥ ۖ قَالَ رَبِّ هَبْ لِى مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ ٱلدُّعَآءِ',options:['ذرية طيبة','مالاً كثيراً','ملكاً واسعاً','عمراً طويلاً'],answer:'ذرية طيبة',explanation:'دعا زكريا ربه أن يهب له من لدنه ذرية طيبة.',source:'القرآن الكريم — آل عمران 3:38',sourceUrl:'https://chat.dalail.ai/mushaf/page/55'},
  {topic:'stories',q:'من الذي قتل جالوت بحسب هذه الآية؟',passage:'فَهَزَمُوهُم بِإِذْنِ ٱللَّهِ وَقَتَلَ دَاوُۥدُ جَالُوتَ وَءَاتَىٰهُ ٱللَّهُ ٱلْمُلْكَ وَٱلْحِكْمَةَ وَعَلَّمَهُۥ مِمَّا يَشَآءُ',options:['داود عليه السلام','سليمان عليه السلام','موسى عليه السلام','طالوت'],answer:'داود عليه السلام',explanation:'تذكر الآية أن داود قتل جالوت وآتاه الله الملك والحكمة.',source:'القرآن الكريم — البقرة 2:251',sourceUrl:'https://chat.dalail.ai/mushaf/page/41'},
  {topic:'stories',q:'ماذا صارت عصا موسى حين ألقاها؟',passage:'فَأَلْقَىٰ عَصَاهُ فَإِذَا هِىَ ثُعْبَانٌ مُّبِينٌ',options:['ثعباناً مبيناً','ناراً','طيراً','ماءً'],answer:'ثعباناً مبيناً',explanation:'تذكر الآية أن العصا صارت ثعباناً مبيناً حين ألقاها موسى.',source:'القرآن الكريم — الشعراء 26:32',sourceUrl:'https://chat.dalail.ai/mushaf/page/368'},
  {topic:'stories',q:'بماذا أُمرت مريم في هذه الآية؟',passage:'وَهُزِّىٓ إِلَيْكِ بِجِذْعِ ٱلنَّخْلَةِ تُسَـٰقِطْ عَلَيْكِ رُطَبًا جَنِيًّا',options:['أن تهزّ إليها جذع النخلة','أن تخرج من القرية','أن تصعد إلى الجبل','أن تسقي الحديقة'],answer:'أن تهزّ إليها جذع النخلة',explanation:'أُمرت مريم بهز جذع النخلة ليساقط عليها رطباً جنياً.',source:'القرآن الكريم — مريم 19:25',sourceUrl:'https://chat.dalail.ai/mushaf/page/306'},
  {topic:'stories',q:'من قوم من كان قارون بحسب هذه الآية؟',passage:'إِنَّ قَـٰرُونَ كَانَ مِن قَوْمِ مُوسَىٰ فَبَغَىٰ عَلَيْهِمْ ۖ وَءَاتَيْنَـٰهُ مِنَ ٱلْكُنُوزِ مَآ إِنَّ مَفَاتِحَهُۥ لَتَنُوٓأُ بِٱلْعُصْبَةِ أُو۟لِى ٱلْقُوَّةِ',options:['قوم موسى','قوم نوح','قوم صالح','قوم إبراهيم'],answer:'قوم موسى',explanation:'تذكر الآية أن قارون كان من قوم موسى فبغى عليهم.',source:'القرآن الكريم — القصص 28:76',sourceUrl:'https://chat.dalail.ai/mushaf/page/394'},
  {topic:'stories',q:'إلى أي قوم أُرسل صالح عليه السلام بحسب هذه الآية؟',passage:'وَإِلَىٰ ثَمُودَ أَخَاهُمْ صَـٰلِحًا ۗ قَالَ يَـٰقَوْمِ ٱعْبُدُوا۟ ٱللَّهَ مَا لَكُم مِّنْ إِلَـٰهٍ غَيْرُهُۥ ۖ قَدْ جَآءَتْكُم بَيِّنَةٌ مِّن رَّبِّكُمْ ۖ هَـٰذِهِۦ نَاقَةُ ٱللَّهِ لَكُمْ ءَايَةً ۖ فَذَرُوهَا تَأْكُلْ فِىٓ أَرْضِ ٱللَّهِ ۖ وَلَا تَمَسُّوهَا بِسُوٓءٍ فَيَأْخُذَكُمْ عَذَابٌ أَلِيمٌ',options:['ثمود','عاد','مدين','سبأ'],answer:'ثمود',explanation:'تذكر الآية أن صالحاً أُرسل إلى ثمود وأن الناقة آية لهم.',source:'القرآن الكريم — الأعراف 7:73',sourceUrl:'https://chat.dalail.ai/mushaf/page/159'},
  {topic:'stories',q:'من اللذان يرفعان القواعد من البيت في هذه الآية؟',passage:'وَإِذْ يَرْفَعُ إِبْرَٰهِـۧمُ ٱلْقَوَاعِدَ مِنَ ٱلْبَيْتِ وَإِسْمَـٰعِيلُ رَبَّنَا تَقَبَّلْ مِنَّآ ۖ إِنَّكَ أَنتَ ٱلسَّمِيعُ ٱلْعَلِيمُ',options:['إبراهيم وإسماعيل','موسى وهارون','داود وسليمان','زكريا ويحيى'],answer:'إبراهيم وإسماعيل',explanation:'تذكر الآية إبراهيم وإسماعيل عليهما السلام وهما يرفعان قواعد البيت ويدعوان الله بالقبول.',source:'القرآن الكريم — البقرة 2:127',sourceUrl:'https://chat.dalail.ai/mushaf/page/20'},
  {topic:'hadith',q:'بماذا وصف النبي ﷺ الطهور في هذا الحديث؟',passage:'الطُّهُورُ شَطْرُ الْإِيمَانِ',options:['أنه شطر الإيمان','أنه خير الأعمال','أنه مفتاح الصلاة فقط','أنه واجب على المسافر'],answer:'أنه شطر الإيمان',explanation:'يبيّن الحديث أن الطهور شطر الإيمان، وأن الحمد لله تملأ الميزان.',source:'صحيح مسلم (223، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/140?page_id=623'},
  {topic:'hadith',q:'ماذا يوجب الحديث على من كان يؤمن بالله واليوم الآخر؟',passage:'مَنْ كَانَ يُؤْمِنُ بِاللهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',options:['أن يقول خيراً أو ليصمت','أن يكثر الكلام','أن يترك إكرام الجار','أن يكثر الضحك'],answer:'أن يقول خيراً أو ليصمت',explanation:'يأمر الحديث بقول الخير أو الصمت، ثم بإكرام الجار والضيف.',source:'صحيح مسلم (47، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/49?page_id=180'},
  {topic:'hadith',q:'كم عدد الذين يظلهم الله في ظله يوم لا ظل إلا ظله بحسب الحديث؟',passage:'سَبْعَةٌ يُظِلُّهُمُ اللَّهُ فِي ظِلِّهِ يَوْمَ لَا ظِلَّ إِلَّا ظِلُّهُ: الْإِمَامُ الْعَادِلُ، وَشَابٌّ نَشَأَ فِي عِبَادَةِ رَبِّهِ، وَرَجُلٌ قَلْبُهُ مُعَلَّقٌ فِي الْمَسَاجِدِ',options:['سبعة','خمسة','عشرة','ثلاثة'],answer:'سبعة',explanation:'يذكر الحديث سبعة أصناف أولهم الإمام العادل، ومنهم شاب نشأ في عبادة ربه.',source:'صحيح البخاري (629، ترقيم البغا)؛ صحيح مسلم (1031، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/234?page_id=1086'},
  {topic:'hadith',q:'ما جزاء من سلك طريقاً يلتمس فيه علماً بحسب الحديث؟',passage:'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',options:['أن يسهّل الله له طريقاً إلى الجنة','أن يزيد الله في ماله','أن يعطيه ملكاً في الدنيا','أن يرفع اسمه في الناس'],answer:'أن يسهّل الله له طريقاً إلى الجنة',explanation:'يربط الحديث طلب العلم بتسهيل الطريق إلى الجنة.',source:'صحيح مسلم (2699، التركية)؛ سنن الترمذي (2945، ت شاكر)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/71?page_id=8207'},
  {topic:'hadith',q:'في أي حال يكون العبد أقرب ما يكون من ربه بحسب هذا الحديث؟',passage:'أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ فَأَكْثِرُوا الدُّعَاءَ',options:['وهو ساجد','وهو قائم يتحدث','وهو نائم','وهو يمشي في السوق'],answer:'وهو ساجد',explanation:'يبيّن الحديث أن أقرب ما يكون العبد من ربه وهو ساجد، ولذلك أُمر بالإكثار من الدعاء فيه.',source:'صحيح مسلم (482، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/49?page_id=1289'},
  {topic:'hadith',q:'بماذا زاد الله العبد الذي يعفو بحسب الحديث؟',passage:'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ، وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلَّا عِزًّا، وَمَا تَوَاضَعَ أَحَدٌ لِلَّهِ إِلَّا رَفَعَهُ اللَّهُ',options:['عزّاً','مالاً','ولداً','عمراً'],answer:'عزّاً',explanation:'يذكر الحديث أن الصدقة لا تنقص المال، وأن العفو يزيد صاحبه عزاً، وأن التواضع يرفع الله به صاحبه.',source:'صحيح مسلم (2588، التركية)؛ سنن الترمذي (2029، ت شاكر)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/21?page_id=7876'},
  {topic:'hadith',q:'بماذا أمر الحديث عند الذبح؟',passage:'إِنَّ اللَّهَ كَتَبَ الْإِحْسَانَ عَلَى كُلِّ شَيْءٍ، فَإِذَا قَتَلْتُمْ فَأَحْسِنُوا الْقِتْلَةَ، وَإِذَا ذَبَحْتُمْ فَأَحْسِنُوا الذَّبْحَ، وَلْيُحِدَّ أَحَدُكُمْ شَفْرَتَهُ، فَلْيُرِحْ ذَبِيحَتَهُ',options:['بإحسان الذبح وإراحة الذبيحة','بتأخير الذبح إلى الليل','بالذبح بآلة كاسدة','بالذبح دون نية'],answer:'بإحسان الذبح وإراحة الذبيحة',explanation:'يبين الحديث أن الله كتب الإحسان على كل شيء، ومنه إحسان الذبح وإراحة الذبيحة.',source:'صحيح مسلم (1955، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/72?page_id=6033'},
  {topic:'hadith',q:'كم عدد الكلمات التي ذكرها الحديث أنها أحب الكلام إلى الله؟',passage:'أَحَبُّ الْكَلَامِ إِلَى اللَّهِ أَرْبَعٌ: سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، لَا يَضُرُّكَ بِأَيِّهِنَّ بَدَأْتَ',options:['أربع','ثلاث','خمس','اثنتان'],answer:'أربع',explanation:'يذكر الحديث أربع كلمات: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر، ولا يضر المرء بأيها بدأ.',source:'صحيح مسلم (2137، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/172?page_id=6669'},
  {topic:'hadith',q:'ما المقصود بالبردين في الحديث؟',passage:'مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ',options:['صلاة الفجر وصلاة العصر','صلاة الظهر وصلاة العشاء','صلاة المغرب وصلاة الفجر','صلاة الظهر وصلاة العصر'],answer:'صلاة الفجر وصلاة العصر',explanation:'البردين هما صلاة الفجر وصلاة العصر؛ سميا بذلك لأنهما يفعلان في بردي النهار.',source:'صحيح البخاري (548، ترقيم البغا)؛ صحيح مسلم (635، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/210?page_id=949'},
  {topic:'hadith',q:'أي عمل يجعله الحديث صدقة في هذه الفقرة؟',passage:'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',options:['تبسّمك في وجه أخيك','كثرة الكلام','المشي في السوق','النوم في المسجد'],answer:'تبسّمك في وجه أخيك',explanation:'يعدّ الحديث التبسم في وجه الأخ صدقة، وكذلك الأمر بالمعروف وإماطة الأذى عن الطريق.',source:'سنن الترمذي (1956، ت شاكر)',sourceUrl:'https://chat.dalail.ai/library/sh/1435/page/339?page_id=3384'},
  {topic:'hadith',q:'بماذا فسّر النبي ﷺ الكبر في هذا الحديث؟',passage:'لَا يَدْخُلُ الْجَنَّةَ مَنْ كَانَ فِي قَلْبِهِ مِثْقَالُ ذَرَّةٍ مِنْ كِبْرٍ',options:['بطر الحق وغمط الناس','كثرة المال','لبس الجديد','الضعف في البدن'],answer:'بطر الحق وغمط الناس',explanation:'فسّر النبي ﷺ الكبر بأنه بطر الحق وغمط الناس، وقال: إن الله جميل يحب الجمال.',source:'صحيح مسلم (91، التركية)؛ سنن الترمذي (1999، ت شاكر)',sourceUrl:'https://chat.dalail.ai/library/sh/711/page/65?page_id=291'},
  {topic:'hadith',q:'بماذا شبّه النبي ﷺ المؤمنين في تراحمهم وتوادهم وتعاطفهم؟',passage:'تَرَى الْمُؤْمِنِينَ فِي تَرَاحُمِهِمْ وَتَوَادِّهِمْ وَتَعَاطُفِهِمْ كَمَثَلِ الْجَسَدِ إِذَا اشْتَكَى عُضْوًا تَدَاعَى لَهُ سَائِرُ جَسَدِهِ بِالسَّهَرِ وَالْحُمَّى',options:['كمثل الجسد إذا اشتكى منه عضو تداعى له سائره','كمثل الحجر الصلب لا يتأثر','كمثل الأرض إذا أجدبت','كمثل الريح تهب على الأشجار'],answer:'كمثل الجسد إذا اشتكى منه عضو تداعى له سائره',explanation:'شبّه النبي ﷺ تراحم المؤمنين وتوادهم وتعاطفهم بالجسد إذا اشتكى عضو منه تداعى له سائر جسده.',source:'صحيح البخاري (6011، ط السلطانية)',sourceUrl:'https://chat.dalail.ai/library/sh/1681/page/10?page_id=9006'},
  {topic:'hadith',q:'ماذا يفعل الله بمن يريد به خيراً بحسب الحديث؟',passage:'مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ',options:['يفقّهه في الدين','يمدّ في عمره','يزيده في ماله','يرزقه ولداً صالحاً'],answer:'يفقّهه في الدين',explanation:'يبيّن الحديث أن من علامة إرادة الله بالعبد خيراً أن يفقّهه في الدين.',source:'صحيح البخاري (71، ترقيم البغا)؛ صحيح مسلم (1037، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/39?page_id=140'},
  {topic:'hadith',q:'بماذا شبّه النبي ﷺ المؤمن الذي يقرأ القرآن؟',passage:'مَثَلُ الْمُؤْمِنِ الَّذِي يَقْرَأُ الْقُرْآنَ كَمَثَلِ الْأُتْرُجَّةِ، رِيحُهَا طَيِّبٌ وَطَعْمُهَا طَيِّبٌ',options:['بالأترجة ريحها طيب وطعمها طيب','بالتمرة لا ريح لها','بالحنظلة طعمها مر','بالريحانة ريحها طيب وطعمها مر'],answer:'بالأترجة ريحها طيب وطعمها طيب',explanation:'شبّه النبي ﷺ المؤمن القارئ للقرآن بالأترجة التي طاب ريحها وطعمها.',source:'صحيح البخاري (5111، ترقيم البغا)؛ صحيح مسلم (797، التركية)',sourceUrl:'https://chat.dalail.ai/library/sh/735/page/2070?page_id=8203'}
];

function buildQuizJuzSelect(){ renderQuizJuzPicker(); }
function renderQuizJuzPicker(){
  const j=selectedQuizJuz; const r=pagesForJuz(j);
  const v=document.getElementById('quizJuzValue'); if(v) v.textContent='الجزء ' + j;
  const sub=document.getElementById('quizJuzSub'); if(sub) sub.textContent = JUZ_NAMES[j-1] + ' — ص ' + r.start + '-' + r.end;
  const grid=document.getElementById('quizJuzGrid');
  if(grid){ grid.innerHTML=''; for(let i=1;i<=30;i++){ const b=document.createElement('button'); b.type='button'; b.className='juz-cell'+(i===j?' active':''); b.textContent=i; b.onclick=()=>setQuizJuz(i); grid.appendChild(b); } }
}
function setQuizJuz(j, keepGrid){
  selectedQuizJuz=Math.max(1, Math.min(30, parseInt(j,10)||1));
  renderQuizJuzPicker();
  if(!keepGrid){ const g=document.getElementById('quizJuzGrid'); if(g) g.classList.remove('open'); const t=document.getElementById('quizJuzGridToggle'); if(t) t.textContent='اختيار جزء آخر ▾'; }
}
function stepQuizJuz(delta){ setQuizJuz(selectedQuizJuz + delta); }
function toggleQuizJuzGrid(){ const g=document.getElementById('quizJuzGrid'); const t=document.getElementById('quizJuzGridToggle'); if(!g) return; const open=g.classList.toggle('open'); if(t) t.textContent = open ? 'إغلاق القائمة ▴' : 'اختيار جزء آخر ▾'; }
function updateQuizStartLabel(){
  const count=document.getElementById('quizQuestionCount');
  const button=document.getElementById('quizStartBtn');
  if(!count || !button) return;
  const requested=boundedInt(count.value,5,5,15);
  const topic=document.getElementById('quizTopic');
  const available=selectedQuizMode==='general'
    ? GENERAL_QUIZ.filter(item=>!topic || topic.value==='all' || item.topic===topic.value).length
    : requested;
  const actual=Math.min(requested,available);
  button.textContent='ابدأ الاختبار — '+actual+(actual===15?' سؤالاً':' أسئلة');
}
function setQuizMode(mode){
  selectedQuizMode=mode;
  document.querySelectorAll('[data-qmode]').forEach(el=>{
    const on = el.dataset.qmode===mode;
    el.classList.toggle('active', on);
  });
  document.getElementById('quizJuzField').style.display = (mode==='juz') ? 'block' : 'none';
  document.getElementById('quizTopicField').style.display = (mode==='general') ? 'block' : 'none';
  updateQuizStartLabel();
}
function toggleQuizJuz(){ setQuizMode(selectedQuizMode); }
function shuffle(arr){ for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; } return arr; }
function pickDifferent(correct, pool, n){
  const out=[]; const used=new Set([String(correct)]);
  const shuffled=shuffle(pool.slice());
  for(const item of shuffled){ const k=String(item); if(used.has(k)) continue; used.add(k); out.push(item); if(out.length>=n) break; }
  return out;
}
let quizState={questions:[],index:0,score:0,answered:false};
function startQuiz(){
  const scope=selectedQuizMode;
  const questions=[];
  const requestedCount=boundedInt(document.getElementById('quizQuestionCount').value,5,5,15);
  if(scope==='general'){
    const topic=document.getElementById('quizTopic').value;
    const pool = shuffle(GENERAL_QUIZ.filter(item=>topic==='all'||item.topic===topic));
    for(let i=0;i<Math.min(requestedCount,pool.length);i++){
      const it=pool[i];
      questions.push({...it, options:shuffle(it.options.slice()), showImage:false, p:null});
    }
  } else {
    let start=1,end=604;
    if(scope==='today'){
      const p = nextUnmarked('h') || parseInt(state.settings.startPage||1,10);
      const j=juzForPage(p); const r=pagesForJuz(j); start=r.start; end=r.end;
    } else if(scope==='juz'){
      const j=selectedQuizJuz; const r=pagesForJuz(j); start=r.start; end=r.end;
    }
    const pool=[]; for(let p=start;p<=end;p++) pool.push(p);
    const usedPages=new Set();
    function pickPage(){ const avail=pool.filter(p=>!usedPages.has(p)); const list=avail.length?avail:pool; const p=list[Math.floor(Math.random()*list.length)]; usedPages.add(p); return p; }
    const types=['surah','juz','next','prev','surah'];
    for(let i=0;i<Math.min(requestedCount,pool.length);i++){
      const p=pickPage();
      const type=types[i%types.length];
      let q='', options=[], answer='', showImage=false;
      if(type==='surah'){
        q=`هذه الصفحة (${p}) من أي سورة؟`; answer=surahForPage(p);
        const surahPool = Array.from(new Set(pool.map(x=>surahForPage(x))));
        options = shuffle([answer, ...pickDifferent(answer, surahPool.length>=4?surahPool:SURAHS.map(s=>s[1]), 3)]);
        showImage=true;
      } else if(type==='juz'){
        q=`صفحة ${p} تقع في أي جزء؟`; answer=`الجزء ${juzForPage(p)}`;
        const juzPool = Array.from(new Set(pool.map(x=>`الجزء ${juzForPage(x)}`)));
        const allJuz = Array.from({length:30},(_,k)=>`الجزء ${k+1}`);
        options = shuffle([answer, ...pickDifferent(answer, juzPool.length>=4?juzPool:allJuz, 3)]);
      } else if(type==='next' && p<604){
        const ans = p+1; q=`ما رقم الصفحة التي تأتي مباشرة بعد صفحة ${p}؟`; answer=String(ans);
        const nums=[ans, p+2, p-1, p+5, p-3, p+10, p-7].filter(n=>n>=1&&n<=604);
        options = shuffle([answer, ...pickDifferent(answer, nums.map(String), 3)]);
      } else {
        const pp = p>1 ? p : 2;
        const ans = pp-1; q=`ما رقم الصفحة التي تأتي مباشرة قبل صفحة ${pp}؟`; answer=String(ans);
        const nums=[ans, pp+1, pp-2, pp+10, pp+3, pp-5, pp+7].filter(n=>n>=1&&n<=604);
        options = shuffle([answer, ...pickDifferent(answer, nums.map(String), 3)]);
      }
      questions.push({p,q,options,answer,showImage});
    }
  }
  quizState={questions,index:0,score:0,answered:false};
  document.getElementById('quizCard').style.display='block';
  renderQuizQuestion();
  scrollToQuizQuestion();
}
function scrollToQuizQuestion(){
  // v102 : après « ابدأ الاختبار » (et à chaque question suivante), descendre
  // automatiquement vers la question, en tenant compte de la nav du bas.
  const card=document.getElementById('quizCard');
  if(!card) return;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(()=>{
    const y = card.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
  });
}
function renderQuizQuestion(){
  const qs=quizState.questions; const i=quizState.index; const q=qs[i];
  document.getElementById('quizProgress').textContent = `سؤال ${i+1} / ${qs.length}`;
  document.getElementById('quizScore').textContent = `النتيجة: ${quizState.score}`;
  const passage=document.getElementById('quizPassage');
  passage.textContent=q.passage
    ? (q.topic==='hadith' ? `قال رسول الله صلى الله عليه وسلم: «${q.passage}»` : `«${q.passage}»`)
    : '';
  passage.hidden=!q.passage;
  const qq=document.getElementById('quizQuestion'); if(qq.setAttribute) qq.setAttribute('data-no-i18n',''); qq.textContent = q.q;
  const imgWrap=document.getElementById('quizImageWrap');
  const img=document.getElementById('quizImg');
  if(q.showImage){ imgWrap.style.display='block'; img.src=pageFile(q.p); img.alt='صفحة '+q.p; } else { imgWrap.style.display='none'; img.removeAttribute('src'); }
  const opts=document.getElementById('quizOptions'); opts.innerHTML='';
  q.options.forEach(opt=>{
    const b=document.createElement('button'); b.className='quiz-opt'; b.textContent=opt; b.onclick=()=>answerQuiz(opt,b); opts.appendChild(b);
  });
  const fb=document.getElementById('quizFeedback'); fb.style.display='none'; fb.textContent='';
  document.getElementById('quizNextBtn').style.display='none';
  quizState.answered=false;
}
function answerQuiz(opt, btn){
  if(quizState.answered) return; quizState.answered=true;
  const q=quizState.questions[quizState.index];
  const buttons=[...document.querySelectorAll('.quiz-opt')];
  buttons.forEach(b=>{ b.disabled=true; if(b.textContent===q.answer) b.classList.add('good'); });
  const fb=document.getElementById('quizFeedback'); fb.style.display='block';
  fb.textContent=opt===q.answer ? 'إجابة صحيحة! أحسنت 🌿' : `إجابة غير صحيحة. الجواب الصحيح: ${q.answer}`;
  if(opt===q.answer){ quizState.score++; showToast('إجابة صحيحة 🌿'); }
  if(q.explanation){
    const explanation=document.createElement('p');
    explanation.style.margin='8px 0 0'; if(explanation.setAttribute){ explanation.setAttribute('data-no-i18n',''); explanation.setAttribute('lang','ar'); }
    explanation.textContent=q.explanation;
    fb.appendChild(explanation);
  }
  if(q.sourceUrl && q.source){
    const source=document.createElement('a');
    source.href=q.sourceUrl;
    source.target='_blank';
    source.rel='noopener noreferrer';
    source.textContent='المصدر: '+q.source;
    source.style.display='inline-block';
    source.style.marginTop='8px';
    fb.appendChild(source);
  }
  if(opt!==q.answer) btn.classList.add('bad');
  document.getElementById('quizScore').textContent = `النتيجة: ${quizState.score}`;
  const next=document.getElementById('quizNextBtn');
  next.style.display='block';
  next.textContent = (quizState.index === quizState.questions.length-1) ? 'إنهاء الاختبار' : 'السؤال التالي';
}
function nextQuizQuestion(){
  if(quizState.index < quizState.questions.length-1){ quizState.index++; renderQuizQuestion(); scrollToQuizQuestion(); }
  else {
    const total=quizState.questions.length; const score=quizState.score;
    { const qq=document.getElementById('quizQuestion'); if(qq.removeAttribute) qq.removeAttribute('data-no-i18n'); qq.textContent = `انتهى الاختبار. نتيجتك: ${score} من ${total}`; }
    document.getElementById('quizImageWrap').style.display='none';
    document.getElementById('quizOptions').innerHTML='';
    document.getElementById('quizFeedback').style.display='block';
    const percentScore=total?Math.round(score/total*100):0;
    document.getElementById('quizFeedback').textContent = percentScore>=80 ? 'ما شاء الله! أداء ممتاز 🌿' : (percentScore>=50 ? 'نتيجة جيدة، واصل المراجعة.' : 'يمكنك إعادة الاختبار ومراجعة المصادر.');
    document.getElementById('quizNextBtn').style.display='none';
  }
}

/* v120/v133 : installation Android façon Google (prompt natif Chrome).
   Feuille du bas qui glisse vers le haut comme les apps Google, seulement Android Chrome non installé,
   jamais iPhone, jamais app native Capacitor, jamais standalone.
   Refus mémorisé 14 jours pour ne pas harceler. */
let deferredInstallPrompt = null;
let nxInstallBannerTimer = null;
const NX_INSTALL_DISMISS_MS = 14 * 24 * 60 * 60 * 1000;
function nxInstallShouldShow(env){
  if(!env || !env.hasPrompt) return false;
  if(!env.android || !env.chrome) return false;
  if(env.standalone || env.native || env.installed) return false;
  if(env.dismissedAt && (env.now - env.dismissedAt) < NX_INSTALL_DISMISS_MS) return false;
  return true;
}
function nxInstallEnv(){
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  let native = false;
  try{
    const C = window.Capacitor;
    if(C){
      const platform = typeof C.getPlatform === 'function' ? C.getPlatform() : C.platform;
      native = platform === 'android' || platform === 'ios' || (typeof C.isNativePlatform === 'function' && C.isNativePlatform());
    }
  }catch(e){}
  let dismissedAt = 0, installed = false;
  try{
    dismissedAt = parseInt(localStorage.getItem('qurani_install_dismissed') || '0', 10) || 0;
    installed = localStorage.getItem('qurani_installed') === '1';
  }catch(e){}
  return {
    hasPrompt: !!deferredInstallPrompt,
    android: /Android/i.test(ua),
    chrome: /Chrome\//.test(ua) && !/Edg\/|OPR\/|SamsungBrowser/i.test(ua),
    standalone: (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,
    native: native,
    installed: installed,
    dismissedAt: dismissedAt,
    now: Date.now()
  };
}
function nxInstallHideBanner(){
  const el = document.getElementById('nxInstallBanner');
  if(el) el.remove();
}
function nxInstallDismiss(){
  try{ localStorage.setItem('qurani_install_dismissed', String(Date.now())); }catch(e){}
  nxInstallHideBanner();
}
async function nxInstallIsRealApp(){
  // Vraie installation WebAPK confirmée par Chrome, ou null si l'API
  // de contrôle n'existe pas sur ce navigateur.
  try{
    if(!navigator.getInstalledRelatedApps) return null;
    const apps = await navigator.getInstalledRelatedApps();
    return !!(apps && apps.length);
  }catch(e){ return null; }
}
function nxInstallShortcutFallback(){
  // Chrome a accepté mais n'a posé qu'un raccourci/widget (émulateur ou
  // appareil sans services Google Play : pas de WebAPK fabriquée, app
  // absente du tiroir). On le dit honnêtement et on propose l'APK,
  // qui lui s'installe comme une vraie app partout.
  try{ localStorage.removeItem('qurani_installed'); }catch(e){}
  if(typeof showToast === 'function') showToast('أُضيفت أيقونة فقط — للتثبيت الحقيقي حمّل APK', {
    actionLabel: 'تحميل APK',
    onAction: () => { window.location.href = 'downloads/coran-warsh.apk'; }
  });
}
async function nxInstallAccept(){
  if(!deferredInstallPrompt) return;
  const promptEvent = deferredInstallPrompt;
  deferredInstallPrompt = null;
  nxInstallHideBanner();
  promptEvent.prompt();
  try{
    const choice = await promptEvent.userChoice;
    if(choice && choice.outcome === 'accepted'){
      // Laisser Chrome fabriquer la WebAPK, puis vérifier qu'elle
      // existe vraiment avant de dire « installé ».
      setTimeout(async () => {
        const real = await nxInstallIsRealApp();
        if(real === true){
          try{ localStorage.setItem('qurani_installed', '1'); }catch(e){}
        }else if(real === false){
          nxInstallShortcutFallback();
        }
      }, 4000);
    }else{
      nxInstallDismiss();
    }
  }catch(e){}
}
function nxInstallShowBanner(){
  if(document.getElementById('nxInstallBanner')) return;
  if(!nxInstallShouldShow(nxInstallEnv())) return;
  const el = document.createElement('div');
  el.id = 'nxInstallBanner';
  el.className = 'nx-install-banner';
  el.setAttribute('role', 'dialog');
  el.innerHTML =
    '<span class="nx-install-handle" aria-hidden="true"></span>' +
    '<span class="nx-install-row">' +
    '<img class="nx-install-icon" src="icons/qurani-logo-192-v105.png" alt="" width="56" height="56">' +
    '<span class="nx-install-body"><span class="nx-install-title">قرآني</span>' +
    '<span class="nx-install-sub">تثبيت التطبيق على شاشتك الرئيسية</span></span></span>' +
    '<span class="nx-install-steps">تثبيت مباشر: نافذة Google، أيقونة على الشاشة الرئيسية دون ملف. أو تحميل APK: افتح الملف المحمّل، اسمح بالمصدر، ثم «تثبيت».</span>' +
    '<span class="nx-install-actions">' +
    '<button type="button" class="nx-install-later">لاحقاً</button>' +
    '<a class="nx-install-apk" href="downloads/coran-warsh.apk" download>تحميل APK</a>' +
    '<button type="button" class="nx-install-btn">تثبيت مباشر</button></span>';
  el.querySelector('.nx-install-btn').addEventListener('click', nxInstallAccept);
  el.querySelector('.nx-install-later').addEventListener('click', nxInstallDismiss);
  document.body.appendChild(el);
}

/* v128 : مشاركة التطبيق — feuille de partage native du téléphone,
   repli copie du lien (PC / navigateur sans partage natif). */
const NX_SHARE_URL = 'https://elhex-pixel.github.io/coran-warsh-app/';
function nxShareText(lang){
  if(lang === 'fr') return "Application Qur'ani : mushaf Warsh, horaires de prière, adhkar…";
  if(lang === 'en') return 'Qur\'ani app: Warsh mushaf, prayer times, adhkar…';
  return 'تطبيق قرآني : المصحف برواية ورش، مواقيت الصلاة، الأذكار…';
}
async function nxShareCopyLink(env){
  const nav = (env && env.navigator) || navigator;
  try{
    if(nav.clipboard && nav.clipboard.writeText){ await nav.clipboard.writeText(NX_SHARE_URL); return true; }
    throw new Error('no-clipboard');
  }catch(e){
    try{
      const doc = (env && env.document) || document;
      const ta = doc.createElement('textarea');
      ta.value = NX_SHARE_URL; ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      const ok = doc.execCommand('copy'); ta.remove();
      return !!ok;
    }catch(e2){ return false; }
  }
}
async function nxShareApp(env){
  const nav = (env && env.navigator) || navigator;
  const lang = (typeof nxLang !== 'undefined' && nxLang) || 'ar';
  const data = { title: 'قرآني', text: nxShareText(lang), url: NX_SHARE_URL };
  if(nav.share){
    try{ await nav.share(data); if(typeof showToast === 'function') showToast('تمت المشاركة ✓'); return 'shared'; }
    catch(e){ if(e && e.name === 'AbortError'){ if(typeof showToast === 'function') showToast('أُلغيت المشاركة'); return 'cancelled'; } }
  }
  const copied = await nxShareCopyLink(env);
  if(typeof showToast === 'function') showToast(copied ? 'تم نسخ الرابط ✓' : 'تعذر النسخ');
  return copied ? 'copied' : 'failed';
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  // v161 : si Chrome repropose l'installation, l'app n'est PAS installée
  // (raccourci/widget Chrome != vraie installation) : effacer le faux drapeau.
  try{ localStorage.removeItem('qurani_installed'); }catch(e){}
  if(nxInstallBannerTimer) clearTimeout(nxInstallBannerTimer);
  nxInstallBannerTimer = setTimeout(nxInstallShowBanner, 5000);
});
window.addEventListener('appinstalled', async () => {
  deferredInstallPrompt = null;
  nxInstallHideBanner();
  // v161/v163 : ne dire « installé » que si la vraie WebAPK est
  // confirmée ; un raccourci/widget Chrome seul ne suffit pas et
  // déclenche la proposition APK honnête.
  const real = await nxInstallIsRealApp();
  if(real === true){
    try{ localStorage.setItem('qurani_installed', '1'); }catch(e){}
    showToast('تم تثبيت التطبيق ✓');
  }else if(real === false){
    nxInstallShortcutFallback();
  }else{
    showToast('أُضيفت الأيقونة — افتح قرآني من الشاشة الرئيسية');
  }
});
window.addEventListener('online', updateOfflineIndicator);
window.addEventListener('offline', updateOfflineIndicator);

function init(){
  applyTheme();
  if(typeof nxInit==='function') nxInit();
  buildJuzSelect();
  buildQuizJuzSelect();
  selectedQuizJuz = juzForPage(parseInt(state.settings.startPage||1,10));
  renderQuizJuzPicker();
  currentPage = Math.max(1, Math.min(604, parseInt(state.currentPage||state.lastPage||state.settings.startPage||1,10)));
  selectedJuz = juzForPage(currentPage);
  buildJuzSelect();
  fillMushafSurahSelect();
  fillMushafJuzSelect();
  renderMushafJumpSelects();
  syncMushafUI();
  refreshAll();
  renderTodayPlan();
  renderReviewPlan();
  renderMushaf();
  initMushafGestures();
  renderJuzMap();
  if ('serviceWorker' in navigator) {
    watchSwController();
    // v163 : réutiliser l'enregistrement précoce du <head> s'il existe.
    (window.__quraniSwRegistration || navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})).then((reg) => {
      if(!reg) return;
      swRegistration=reg;
      watchForAppUpdate(reg);
      reg.update().then(checkForAppUpdate).catch((error) => {
        if(navigator.onLine) console.error('تعذر التحقق من تحديث التطبيق:', error);
      });
    }).catch((error) => console.error('تعذر تفعيل العمل دون إنترنت:', error));
  }
  setTimeout(checkForAppUpdate,1500);
  window.addEventListener('online',checkForAppUpdate);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') wakeAppUpdateCheck(); });
  window.addEventListener('pageshow',(e)=>{ if(e.persisted) wakeAppUpdateCheck(); });
  setInterval(checkReminder, 30000);
  setTimeout(checkReminder, 1500);
}
init();
