/* ==========================================================================
   js/reciters.js — تلاوات الشيوخ : listes de récitateurs par mushaf et mini-lecteur intégré.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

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
  const ordered = (typeof nxFavFirst === 'function')
    ? nxFavFirst(NX_QURAN_RECITERS.map((r, i)=>({ r, i })), x=>'reciter:warsh:' + x.r.id)
    : NX_QURAN_RECITERS.map((r, i)=>({ r, i }));
  box.innerHTML = ordered.map(({ r, i })=>{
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
