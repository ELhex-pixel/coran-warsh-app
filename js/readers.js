/* ==========================================================================
   js/readers.js — Lecteurs de texte des مصاحف (ورش وحفص et profils الأصبهاني/الشاطبية/التجويد) : texte, فهرس, تلاوة avec توقيت الآيات, تكرار أ–ب et تكرار كل آية.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

/* Données des lecteurs : URLs, أحزاب et listes de récitateurs (inchangées). */
const NX_WARSH_DATA_URL = 'warsh/data/warshData_v10.json';
const NX_WARSH_HIZB = [[1,1],[2,13],[2,141],[2,201],[2,251],[3,15],[3,91],[3,171],[4,24],[4,86],[4,147],[5,25],[5,84],[6,37],[6,112],[7,4],[7,59],[7,171],[8,41],[9,34],[9,94],[10,26],[11,6],[11,83],[12,53],[13,21],[15,1],[16,51],[17,1],[17,99],[18,74],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,58],[28,51],[29,46],[31,21],[33,31],[34,24],[36,27],[37,145],[39,31],[40,41],[41,46],[43,23],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
const NX_HAFS_DATA_URL = 'hafs/data/hafsData_v18.json';
const NX_HAFS_HIZB = [[1,1],[2,75],[2,142],[2,203],[2,253],[3,15],[3,93],[3,171],[4,24],[4,88],[4,148],[5,27],[5,82],[6,36],[6,111],[7,1],[7,88],[7,171],[8,41],[9,34],[9,93],[10,26],[11,6],[11,84],[12,53],[13,19],[15,1],[16,51],[17,1],[17,99],[18,75],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,56],[28,51],[29,46],[31,22],[33,31],[34,24],[36,28],[37,145],[39,32],[40,41],[41,47],[43,24],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
const NX_READER_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';
const NX_WARSH_TIMING_API = NX_READER_TIMING_API;
const NX_HAFS_TIMING_API = NX_READER_TIMING_API;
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
];/* ---------- v101 : lecteur de texte unique, piloté par profil ----------
   Factorisation des anciens lecteurs clones Warsh / Hafs (~87 + 82
   fonctions quasi identiques) : UNE seule implémentation, instanciée pour
   ورش (avec ses profils الأصبهاني/الشاطبية/التجويد) et pour حفص.
   Une correction audio/texte se fait ici, une seule fois.
   cfg : key/dom/css (préfixes DOM et classes), dataUrl, hizb, reads,
   fSura/fName (champs des données), clés state.nx (font/read/sura/hifz),
   profiles (null pour حفص), profile par défaut, reciterSub, stopOther
   (arrête l'autre lecteur), onAudioChange (grille des شيوخ حفص).
   Les anciens noms globaux (préfixes Warsh/Hafs) restent exposés en alias fins
   (onclick du HTML, bus audio, jeu) : comportement inchangé. */
function nxMakeTextReader(cfg){
  const S = {
    ayat: null, list: null, cur: 0, sel: 0, loadP: null, keyBound: false,
    ix: 'sura', ixData: null, profile: cfg.key, dataUrl: cfg.dataUrl,
    audio: null, A: { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null },
    rep: { a: 1, b: 1, n: 3 }, hifz: { n: 3, p: 2 }, hf: null,
    timingCache: new Map()
  };
  function FontSize(){
    const f = Number(state.nx[cfg.fontKey]);
    return (isFinite(f) && f >= 20 && f <= 44) ? f : 28;
  }
  function ApplyFont(){
    const art = document.getElementById(cfg.dom + 'Sura');
    if(art) art.style.setProperty('--' + cfg.css + '-fs', FontSize() + 'px');
    const lbl = document.getElementById(cfg.dom + 'FontVal');
    if(lbl) lbl.textContent = String(FontSize());
  }
  function StepFont(d){
    state.nx[cfg.fontKey] = Math.max(20, Math.min(44, FontSize() + d));
    saveState();
    ApplyFont();
  }
  function Load(){
    if(S.list) return Promise.resolve(S.list);
    if(S.loadP) return S.loadP;
    const dataUrl = Prof().data;
    S.loadP = fetch(dataUrl)
      .then(res=>{ if(!res.ok) throw new Error(cfg.key + ' ' + res.status); return res.json(); })
      .then(data=>{
        if(!Array.isArray(data)) throw new Error(cfg.key + ' data');
        if(Prof().data !== dataUrl){ S.loadP = null; return Load(); }
        S.dataUrl = dataUrl;
        S.ayat = data.slice();
        const map = new Map();
        for(const v of S.ayat){
          const no = Number(v[cfg.fSura]);
          let s = map.get(no);
          if(!s){ s = {no, name: String(v[cfg.fName] || '').trim(), ayat: []}; map.set(no, s); }
          s.ayat.push(v);
        }
        S.list = Array.from(map.values()).sort((a, b)=>a.no - b.no);
        for(const s of S.list){
          s.ayat.sort((a, b)=>Number(a.aya_no) - Number(b.aya_no));
          s.count = s.ayat.length;
          s.firstPage = String(s.ayat[0].page);
          s.lastPage = String(s.ayat[s.ayat.length - 1].page);
        }
        RenderIndex();
        return S.list;
      })
      .catch(err=>{ S.loadP = null; throw err; });
    return S.loadP;
  }
  function SuraByNo(no){ return S.list ? (S.list.find(s=>s.no === Number(no)) || null) : null; }
  function Meta(s){
    const pages = s.firstPage === s.lastPage ? 'صفحة ' + s.firstPage : 'صفحات ' + s.firstPage + '–' + s.lastPage;
    return s.count + ' آية • ' + pages;
  }
  function SetState(loading, msg){
    const box = document.getElementById(cfg.dom + 'State');
    if(!box) return;
    box.classList.remove('hidden');
    box.classList.toggle('is-loading', !!loading);
    const txt = document.getElementById(cfg.dom + 'StateTxt');
    if(txt) txt.textContent = msg || '';
    const retry = document.getElementById(cfg.dom + 'Retry');
    if(retry) retry.classList.toggle('hidden', !!loading);
    if(loading){
      const art = document.getElementById(cfg.dom + 'Sura');
      if(art) art.classList.add('hidden');
      const pn = document.getElementById(cfg.dom + 'Pn');
      if(pn) pn.classList.add('hidden');
      Bar(false);
    }
  }
  function Key(e){
    if(e.key !== 'Escape') return;
    const ov = document.getElementById(cfg.dom);
    if(!ov || ov.classList.contains('hidden')) return;
    const rd = document.getElementById(cfg.dom + 'Reads');
    if(rd && !rd.classList.contains('hidden')){ ReadsClose(); return; }
    const rp = document.getElementById(cfg.dom + 'Rep');
    if(rp && !rp.classList.contains('hidden')){ RepClose(); return; }
    const hz = document.getElementById(cfg.dom + 'Hifz');
    if(hz && !hz.classList.contains('hidden')){ HifzClose(); return; }
    const idx = document.getElementById(cfg.dom + 'Index');
    if(idx && !idx.classList.contains('hidden')) IndexClose();
    else Close();
  }
  async function Open(sura, opts){
    const ov = document.getElementById(cfg.dom);
    if(!ov) return;
    const wasOpen = !ov.classList.contains('hidden');
    SetProfile((opts && opts.profile) || (wasOpen ? S.profile : cfg.key));
    if(nxQCur && nxQAudio && !nxQAudio.paused) nxQuranStop();
    cfg.stopOther();
    if(!S.keyBound){ document.addEventListener('keydown', Key); S.keyBound = true; }
    ov.classList.remove('hidden');
    document.body.classList.add(cfg.css + '-open');
    IndexClose();
    ReadsClose();
    if(!S.list){
      const tt = document.getElementById(cfg.dom + 'Title');
      if(tt) tt.textContent = 'المصحف — ' + Prof().name;
      SetState(true, 'جارٍ تحميل نص المصحف…');
    }
    try{
      await Load();
    }catch(err){
      SetState(false, 'تعذّر تحميل نص المصحف. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.');
      return;
    }
    const wanted = Number(sura) || Number(state.nx[cfg.suraKey]) || 1;
    Show(SuraByNo(wanted) ? wanted : 1);
  }
  function Show(no, opts){
    const s = SuraByNo(no);
    if(!s) return;
    S.cur = s.no;
    S.sel = 0;
    state.nx[cfg.suraKey] = s.no;
    saveState();
    document.getElementById(cfg.dom + 'Title').textContent = 'سورة ' + s.name;
    document.getElementById(cfg.dom + 'Sub').textContent = Meta(s) + ' — ' + Prof().riwaya;
    const art = document.getElementById(cfg.dom + 'Sura');
    art.innerHTML =
      '<div class="' + cfg.css + '-sura-head">' +
        '<span class="' + cfg.css + '-sura-line" aria-hidden="true"></span>' +
        '<div class="' + cfg.css + '-sura-mid">' +
          '<h3 class="' + cfg.css + '-sura-name">سورة ' + nxEsc(s.name) + '</h3>' +
          '<p class="' + cfg.css + '-sura-meta">' + nxEsc(Meta(s)) + '</p>' +
          '<div class="' + cfg.css + '-font" role="group" aria-label="حجم خط المصحف">' +
            '<button type="button" class="' + cfg.css + '-font-btn" onclick="' + cfg.dom + 'StepFont(2)" aria-label="تكبير الخط">+</button>' +
            '<span class="' + cfg.css + '-font-val" id="' + cfg.dom + 'FontVal">' + FontSize() + '</span>' +
            '<button type="button" class="' + cfg.css + '-font-btn" onclick="' + cfg.dom + 'StepFont(-2)" aria-label="تصغير الخط">−</button>' +
          '</div>' +
        '</div>' +
        '<span class="' + cfg.css + '-sura-line" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="' + cfg.css + '-text" id="' + cfg.dom + 'Text" lang="ar" dir="rtl">' +
        s.ayat.map(v=>'<span role="button" tabindex="0" class="nx-ayah" data-aya="' + Number(v.aya_no) + '" aria-pressed="false" onclick="' + cfg.dom + 'Pick(' + Number(v.aya_no) + ')" onkeydown="' + cfg.dom + 'AyahKey(event,' + Number(v.aya_no) + ')">' + nxEsc(v.aya_text) + '</span>').join('\n') +
      '</div>';
    art.classList.remove('hidden');
    document.getElementById(cfg.dom + 'State').classList.add('hidden');
    document.getElementById(cfg.dom + 'Pn').classList.remove('hidden');
    ApplyFont();
    PaintNav();
    Bar(false);
    MarkIndex();
    const sc = document.getElementById(cfg.dom + 'Scroll');
    if(sc) sc.scrollTop = 0;
    AudioOnShow(s.no, opts);
    if(typeof nxFavPaintReaders === 'function') nxFavPaintReaders();
    AbPaint();
  }
  function Bar(show){
    const bar = document.getElementById(cfg.dom + 'Bar');
    const ov = document.getElementById(cfg.dom);
    if(bar) bar.classList.toggle('hidden', !show);
    if(ov) ov.classList.toggle(cfg.css + '-sel', !!show);
  }
  function Pick(ayaNo){
    const s = SuraByNo(S.cur);
    if(!s) return;
    const no = Number(ayaNo);
    const v = s.ayat.find(a=>Number(a.aya_no) === no);
    if(!v) return;
    S.sel = no;
    const box = document.getElementById(cfg.dom + 'Text');
    if(box){
      box.querySelectorAll('.nx-ayah').forEach(b=>{
        const on = Number(b.dataset.aya) === no;
        b.classList.toggle('is-sel', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    Bar(true);
    const ref = document.getElementById(cfg.dom + 'Ref');
    if(ref) ref.textContent = 'سورة ' + s.name + ' • الآية ' + no;
    const prev = document.getElementById(cfg.dom + 'AyaPrev');
    if(prev) prev.disabled = no <= Number(s.ayat[0].aya_no);
    const next = document.getElementById(cfg.dom + 'AyaNext');
    if(next) next.disabled = no >= Number(s.ayat[s.ayat.length - 1].aya_no);
    AudioFollow(no);
  }
  function AyahKey(e, ayaNo){
    if(e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    Pick(ayaNo);
  }
  function StepAya(d){
    const s = SuraByNo(S.cur);
    if(!s || !S.sel) return;
    const i = s.ayat.findIndex(a=>Number(a.aya_no) === S.sel);
    const t = s.ayat[i + d];
    if(!t) return;
    Pick(Number(t.aya_no));
    const el = document.querySelector('#' + cfg.dom + 'Text .nx-ayah[data-aya="' + Number(t.aya_no) + '"]');
    if(el && el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
  }
  function Copy(){
    const s = SuraByNo(S.cur);
    if(!s || !S.sel) return;
    const v = s.ayat.find(a=>Number(a.aya_no) === S.sel);
    if(!v) return;
    const text = v.aya_text;
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(()=>showToast('تم نسخ الآية ✓')).catch(()=>nxFallbackCopy(text));
    else nxFallbackCopy(text);
  }
  function Step(d){
    if(!S.list) return;
    const i = S.list.findIndex(s=>s.no === S.cur);
    const t = S.list[i + d];
    if(t) Show(t.no);
  }
  function PaintNav(){
    const i = S.list ? S.list.findIndex(s=>s.no === S.cur) : -1;
    const prev = i > 0 ? S.list[i - 1] : null;
    const next = S.list && i >= 0 ? (S.list[i + 1] || null) : null;
    const bp = document.getElementById(cfg.dom + 'Prev');
    const bn = document.getElementById(cfg.dom + 'Next');
    if(bp){ bp.disabled = !prev; bp.querySelector('.' + cfg.css + '-pn-name').textContent = prev ? 'سورة ' + prev.name : '—'; }
    if(bn){ bn.disabled = !next; bn.querySelector('.' + cfg.css + '-pn-name').textContent = next ? 'سورة ' + next.name : '—'; }
  }
  function IxBuild(){
    if(S.ixData || !S.ayat || !S.list) return S.ixData;
    const ord = S.ayat.slice().sort((a, b)=>(Number(a[cfg.fSura]) - Number(b[cfg.fSura])) || (Number(a.aya_no) - Number(b.aya_no)));
    const ref = v=>[Number(v[cfg.fSura]), Number(v.aya_no)];
    const pg = v=>{ const p = String(v.page).split('-'); return [parseInt(p[0], 10) || 1, parseInt(p[p.length - 1], 10) || 1]; };
    const label = r=>{ const s = SuraByNo(r[0]); return (s ? s.name : ('سورة ' + r[0])) + ' ' + r[1]; };
    const juz = [];
    for(let j=1;j<=30;j++){
      const first = ord.find(v=>Number(v.jozz) === j);
      if(!first) continue;
      let last = first;
      for(const v of ord){ if(Number(v.jozz) === j) last = v; }
      juz.push({n: j, ref: ref(first), s: label(ref(first)), e: label(ref(last))});
    }
    const hizb = [];
    for(let k=0;k<cfg.hizb.length;k++){
      const r = cfg.hizb[k];
      const i = ord.findIndex(v=>Number(v[cfg.fSura]) === r[0] && Number(v.aya_no) === r[1]);
      if(i < 0) continue;
      const nx = k + 1 < cfg.hizb.length ? cfg.hizb[k + 1] : null;
      let end = ref(ord[ord.length - 1]);
      if(nx){
        const j = ord.findIndex(v=>Number(v[cfg.fSura]) === nx[0] && Number(v.aya_no) === nx[1]);
        if(j > 0) end = ref(ord[j - 1]);
      }
      hizb.push({n: k + 1, ref: r.slice(), s: label(r), e: label(end)});
    }
    const pages = [];
    for(let p=1;p<=604;p++){
      const v = ord.find(x=>{ const q = pg(x); return q[0] <= p && q[1] >= p; });
      pages.push(v ? ref(v) : (pages.length ? pages[pages.length - 1] : [1, 1]));
    }
    S.ixData = {juz: juz, hizb: hizb, pages: pages};
    return S.ixData;
  }
  function IxRow(n, num, name, sub, act){
    return '<button type="button" class="' + cfg.css + '-su" data-n="' + n + '" onclick="' + act + '">' +
      '<span class="' + cfg.css + '-su-num">' + num + '</span>' +
      '<span class="' + cfg.css + '-su-main"><span class="' + cfg.css + '-su-name">' + nxEsc(name) + '</span><span class="' + cfg.css + '-su-sub">' + nxEsc(sub) + '</span></span>' +
      '<svg class="' + cfg.css + '-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
    '</button>';
  }
  function RenderIndex(){
    const list = document.getElementById(cfg.dom + 'IndexList');
    if(!list || !S.list) return;
    const tab = S.ix || 'sura';
    const p = document.getElementById(cfg.dom + 'Index');
    if(p) p.querySelectorAll('.nx-ix-tab').forEach(b=>{ const on = b.dataset.ix === tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const tot = document.getElementById(cfg.dom + 'IndexTotal');
    if(tab === 'sura'){
      list.innerHTML = ((typeof nxFavFirst === 'function') ? nxFavFirst(S.list.slice(), s=>'surah:' + s.no) : S.list).map(s=>
        '<button type="button" class="' + cfg.css + '-su" data-sura="' + s.no + '" onclick="' + cfg.dom + 'PickSura(' + s.no + ')">' +
          '<span class="' + cfg.css + '-su-num">' + s.no + '</span>' +
          '<span class="' + cfg.css + '-su-main"><span class="' + cfg.css + '-su-name">' + nxEsc(s.name) + '</span><span class="' + cfg.css + '-su-sub">' + nxEsc(Meta(s)) + '</span></span>' +
          '<svg class="' + cfg.css + '-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
        '</button>'
      ).join('');
      if(tot) tot.textContent = S.list.length + ' سورة • ' + S.ayat.length + ' آية';
      return;
    }
    const d = IxBuild();
    if(!d) return;
    if(tab === 'juz'){
      list.innerHTML = d.juz.map(j=>IxRow(j.n, j.n, 'الجزء ' + j.n, j.s + ' – ' + j.e, cfg.dom + 'PickIx(' + j.n + ')')).join('');
      if(tot) tot.textContent = d.juz.length + ' جزءاً';
    } else if(tab === 'hizb'){
      list.innerHTML = d.hizb.map(h=>IxRow(h.n, h.n, 'الحزب ' + h.n, h.s + ' – ' + h.e, cfg.dom + 'PickIx(' + h.n + ')')).join('');
      if(tot) tot.textContent = d.hizb.length + ' حزباً';
    } else {
      list.innerHTML = d.pages.map((r, i)=>IxRow(i + 1, i + 1, 'الصفحة ' + (i + 1), (SuraByNo(r[0]) ? SuraByNo(r[0]).name : ('سورة ' + r[0])) + ' • الآية ' + r[1], cfg.dom + 'PickIx(' + (i + 1) + ')')).join('');
      if(tot) tot.textContent = d.pages.length + ' صفحة';
    }
  }
  function MarkIndex(){
    const list = document.getElementById(cfg.dom + 'IndexList');
    if(!list) return;
    const tab = S.ix || 'sura';
    if(tab === 'sura'){
      list.querySelectorAll('.' + cfg.css + '-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.sura) === S.cur));
      return;
    }
    const d = IxBuild();
    if(!d) return;
    const aya = Number(S.sel) || ((S.A.loaded && S.A.surah === S.cur && S.A.cur) ? Number(S.A.cur) : 1);
    const k = S.cur * 1000 + aya;
    let cur = 0;
    if(tab === 'juz' || tab === 'hizb'){
      const arr = tab === 'juz' ? d.juz : d.hizb;
      for(const x of arr){ if(x.ref[0] * 1000 + x.ref[1] <= k) cur = x.n; else break; }
    } else if(tab === 'page'){
      const s = SuraByNo(S.cur);
      const v = s ? s.ayat.find(x=>Number(x.aya_no) === aya) : null;
      if(v) cur = Math.max(1, Math.min(604, parseInt(String(v.page).split('-')[0], 10) || 1));
    }
    list.querySelectorAll('.' + cfg.css + '-su').forEach(b=>b.classList.toggle('is-cur', Number(b.dataset.n) === cur));
  }
  function IxTab(tab){
    if(tab !== 'sura' && tab !== 'juz' && tab !== 'hizb' && tab !== 'page') return;
    S.ix = tab;
    RenderIndex();
    MarkIndex();
    const sc = document.getElementById(cfg.dom + 'IndexList');
    if(sc){
      sc.scrollTop = 0;
      const cur = sc.querySelector('.is-cur');
      if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
    }
  }
  function PickIx(n){
    const no = Number(n);
    const d = IxBuild();
    if(!d) return;
    const tab = S.ix || 'sura';
    let r = null;
    if(tab === 'juz'){ const x = d.juz.find(v=>v.n === no); if(x) r = x.ref; }
    else if(tab === 'hizb'){ const x = d.hizb.find(v=>v.n === no); if(x) r = x.ref; }
    else if(tab === 'page'){ r = d.pages[no - 1] || null; }
    if(!r) return;
    Jump(r[0], r[1]);
  }
  function Jump(sura, aya){
    const no = Number(sura), a = Number(aya);
    if(!SuraByNo(no)) return;
    IndexClose();
    if(S.cur !== no) Show(no);
    S.sel = a;
    requestAnimationFrame(()=>{
      const box = document.getElementById(cfg.dom + 'Text');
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
  function IndexToggle(){
    const p = document.getElementById(cfg.dom + 'Index');
    if(!p || !S.list) return;
    if(p.classList.contains('hidden')){
      ReadsClose();
      RepClose();
      HifzClose();
      MarkIndex();
      p.classList.remove('hidden');
      const cur = p.querySelector('.' + cfg.css + '-su.is-cur');
      if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
    } else p.classList.add('hidden');
  }
  function IndexClose(){
    const p = document.getElementById(cfg.dom + 'Index');
    if(p) p.classList.add('hidden');
  }
  function PickSura(no){
    IndexClose();
    Show(no);
  }
  function Close(){
    const ov = document.getElementById(cfg.dom);
    if(!ov) return;
    ov.classList.add('hidden');
    ov.classList.remove(cfg.css + '-sel');
    document.body.classList.remove(cfg.css + '-open');
    HifzClose();
    S.sel = 0;
    AudioStop();
    ReadsClose();
    RepClose();
  }
  function Prof(){ return (cfg.profiles && (cfg.profiles[S.profile] || cfg.profiles[cfg.key])) || cfg.profile; }
  function ProfReads(){ return Prof().reads; }
  function SetProfile(kind){
    if(!cfg.profiles || !cfg.profiles[kind]) kind = cfg.key;
    if(S.profile === kind) return;
    AudioStop();
    S.profile = kind;
    const p = Prof();
    const ov = document.getElementById(cfg.dom);
    if(ov){
      Object.keys(cfg.profiles || {}).forEach(k=>{ if(cfg.profiles[k].font) ov.classList.remove(cfg.profiles[k].font); });
      if(p.font) ov.classList.add(p.font);
    }
    if(S.dataUrl !== p.data){
      S.ayat = null; S.list = null; S.ixData = null; S.loadP = null; S.cur = 0; S.sel = 0;
    }
    ReadsClose();
    if(S.list) RenderIndex();
    if(kind === 'asbahani' && typeof nxAsbLoadKind === 'function') nxAsbLoadKind('asbahani').catch(()=>{});
  }

  function ReadById(id){ return ProfReads().find(r=>r.id === Number(id)) || null; }
  function ReadId(){
    const reads = ProfReads();
    const map = cfg.profiles ? state.nx.warshReads : null;
    const saved = Number((map && typeof map === 'object' ? map[S.profile] : 0) || (S.profile === cfg.key ? state.nx[cfg.readKey] : 0));
    return ReadById(saved) ? saved : reads[0].id;
  }
  function ReadHasSurah(r, no){ return !!r && (!r.surahs || r.surahs.indexOf(Number(no)) >= 0); }
  function ReadNextSurah(r, no){
    const n = Number(no);
    if(!r) return null;
    if(!r.surahs) return n < 114 ? n + 1 : null;
    for(const s of r.surahs){ if(s > n) return s; }
    return null;
  }
  function SuraName(no){
    const s = SuraByNo(no);
    return s ? s.name : ('سورة ' + no);
  }
  function ReadUrl(r, no){
    if(r && r.khzai) return nxAsbKhouzaiUrl(no);
    return r.server + String(no).padStart(3, '0') + '.mp3';
  }
  function TimingKey(r, surah){ return ((r && r.az) ? 'az:' + r.az : (r && r.id)) + ':' + surah; }
  function Timing(readId, surah){
    const r = ReadById(readId);
    if(r && r.noTiming) return Promise.resolve([]);
    const key = TimingKey(r, surah);
    if(S.timingCache.has(key)) return Promise.resolve(S.timingCache.get(key));
    if(r && r.khzai){
      let list = [];
      try{ list = nxAsbKhouzaiBase(surah).map(x=>({a: x.a, s: x.s, e: x.e})); }catch(e){ list = []; }
      if(list.length) S.timingCache.set(key, list);
      return Promise.resolve(list);
    }
    /* ---------- v82 : توقيت الآيات من az_quran.db (durées par آية) pour les récitateurs tariq azraq ---------- */
    if(r && r.az){
      const ready = (typeof nxAsbLoadKind === 'function') ? nxAsbLoadKind('shatibiyya').catch(()=>null) : Promise.resolve(null);
      return ready.then(()=>{
        let list = [];
        try{ list = nxAsbAzBase(r.az, surah).map(x=>({a: x.a, s: x.s, e: x.e})); }catch(e){ list = []; }
        if(list.length) S.timingCache.set(key, list);
        return list;
      });
    }
    const url = NX_READER_TIMING_API + '?surah=' + Number(surah) + '&read=' + Number(readId);
    return fetch(url)
      .then(res=>{ if(!res.ok) throw new Error('timing ' + res.status); return res.json(); })
      .then(data=>{
        const list = (Array.isArray(data) ? data : [])
          .map(x=>({a: Number(x && x.ayah), s: Number(x && x.start_time) / 1000, e: Number(x && x.end_time) / 1000}))
          .filter(x=>x.a >= 1 && isFinite(x.s) && isFinite(x.e))
          .sort((p, q)=>p.a - q.a);
        S.timingCache.set(key, list);
        return list;
      })
      .catch(()=>[]);
  }
  function TimingAyah(list, t){
    if(!list || !list.length || t < list[0].s) return 0;
    let lo = 0, hi = list.length - 1, ans = 0;
    while(lo <= hi){
      const m = (lo + hi) >> 1;
      if(list[m].s <= t){ ans = m; lo = m + 1; }
      else hi = m - 1;
    }
    return list[ans].a;
  }
  function AudioEl(){
    if(S.audio) return S.audio;
    const a = new Audio();
    a.preload = 'metadata';
    a.addEventListener('timeupdate', AudioTick);
    a.addEventListener('durationchange', ()=>{ ScaleTiming(); AudioPaintTime(); });
    a.addEventListener('loadedmetadata', AudioMeta);
    a.addEventListener('play', AudioPaintState);
    a.addEventListener('pause', AudioPaintState);
    a.addEventListener('playing', ()=>{ S.A.loading = false; AudioPaintState(); });
    a.addEventListener('waiting', ()=>{ if(S.A.loaded){ S.A.loading = true; AudioPaintState(); } });
    a.addEventListener('canplay', ()=>{ S.A.loading = false; AudioPaintState(); });
    a.addEventListener('ended', AudioEnded);
    a.addEventListener('loadedmetadata', ()=>nxAudioApplyRate(a));
    a.addEventListener('play', ()=>nxAudioApplyRate(a));
    a.addEventListener('error', ()=>{
      if(!S.A.loaded) return;
      AudioStop();
      showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
    });
    MediaSession();
    S.audio = a;
    return a;
  }
  function AudioSeekTo(sec){
    const a = S.audio;
    if(!a || !S.A.loaded) return;
    const s = Math.max(0, Number(sec) || 0);
    if(a.readyState >= 1){ try{ a.currentTime = s; }catch(e){} S.A.pendingSeek = null; }
    else S.A.pendingSeek = s;
    AudioPaintTime();
  }
  function TimingScale(r, list){
    if(!r || (!r.khzai && !r.az) || !list || !list.length) return list;
    const a = S.audio;
    const tot = list[list.length - 1].e;
    const d = a && isFinite(a.duration) && a.duration > 0 ? a.duration : 0;
    if(!d || !tot) return list;
    const k = r.az ? Math.max(0.5, Math.min(2, d / tot)) : Math.max(0.9, Math.min(1.1, d / tot));
    if(Math.abs(k - 1) < 0.002) return list;
    return list.map(x=>({a: x.a, s: x.s * k, e: x.e * k}));
  }
  function ScaleTiming(){
    const a = S.audio;
    if(!a || !S.A.loaded || !S.A.read || !S.A.surah) return;
    const r = ReadById(S.A.read);
    if(!r || (!r.khzai && !r.az)) return;
    const base = S.timingCache.get(TimingKey(r, S.A.surah));
    if(!base || !base.length) return;
    S.A.timing = TimingScale(r, base);
    if(S.A.startAya){
      const hit = S.A.timing.find(x=>x.a === S.A.startAya);
      if(hit) S.A.pendingSeek = hit.s;
      S.A.startAya = 0;
    }
  }
  function AudioMeta(){
    const a = S.audio;
    ScaleTiming();
    if(a && S.A.pendingSeek != null){ try{ a.currentTime = S.A.pendingSeek; }catch(e){} S.A.pendingSeek = null; }
    AudioPaintTime();
  }
  function AudioPaintTime(){
    const a = S.audio;
    const on = !!(a && S.A.loaded);
    const t = on ? a.currentTime : 0;
    const d = on && isFinite(a.duration) ? a.duration : 0;
    const pct = d ? Math.max(0, Math.min(100, t / d * 100)) : 0;
    const fill = document.getElementById(cfg.dom + 'ApFill');
    if(fill) fill.style.width = pct.toFixed(2) + '%';
    const tm = document.getElementById(cfg.dom + 'ApTime');
    if(tm) tm.textContent = d ? (nxFmtTime(t) + ' / ' + nxFmtTime(d)) : '0:00';
    const pr = document.getElementById(cfg.dom + 'ApProg');
    if(pr) pr.setAttribute('aria-valuenow', String(Math.round(pct)));
  }
  function AudioPaintState(){
    nxAudioPaintRates();
    const a = S.audio;
    const playing = !!(a && S.A.loaded && a.src && !a.paused && !a.ended);
    const bar = document.getElementById(cfg.dom + 'Ap');
    if(bar) bar.classList.toggle('is-loading', !!(S.A.loaded && S.A.loading));
    const btn = document.getElementById(cfg.dom + 'ApPlay');
    if(btn){
      btn.innerHTML = playing ? NX_Q_SVG_PAUSE : NX_Q_SVG_PLAY;
      btn.setAttribute('aria-label', playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة');
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    }
    const nm = document.getElementById(cfg.dom + 'ApRecName');
    if(nm){ const r = ReadById(S.A.read || ReadId()); if(r) nm.textContent = r.name; }
    if('mediaSession' in navigator && S.A.loaded){ try{ navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }catch(e){} }
  }
  function RecAyah(no){
    const box = document.getElementById(cfg.dom + 'Text');
    const next = Number(no) || 0;
    if(box && next !== S.A.cur){ const p = box.querySelector('.nx-ayah.is-rec'); if(p) p.classList.remove('is-rec'); }
    S.A.cur = next;
    if(!box || !next) return;
    const el = box.querySelector('.nx-ayah[data-aya="' + next + '"]');
    if(el && !el.classList.contains('is-rec')){
      el.classList.add('is-rec');
      if(el.scrollIntoView) el.scrollIntoView({block: 'center', behavior: 'smooth'});
    }
  }
  function AudioTick(){
    const a = S.audio;
    if(!a || !S.A.loaded) return;
    AudioPaintTime();
    if(S.A.timing && S.A.timing.length){
      const cur = TimingAyah(S.A.timing, a.currentTime);
      if(cur !== S.A.cur) RecAyah(cur);
      if(S.A.ab) AbTick(a);
      else if(S.hf) HifzTick(a);
    }
  }
  function AudioLoad(readId, surah, autoplay, startAya){
    const r = ReadById(readId);
    const no = Number(surah);
    if(!r) return false;
    if(!ReadHasSurah(r, no)){ showToast('سورة ' + SuraName(no) + ' غير متوفرة لدى ' + r.name); return false; }
    if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return false; }
    if(r.khzai && typeof nxAsbReady === 'function' && !nxAsbReady('asbahani') && typeof nxAsbLoadKind === 'function' && typeof nxAsbKhouzaiUrl === 'function'){
      nxAsbLoadKind('asbahani').then(()=>{ AudioLoad(readId, surah, autoplay, startAya); }).catch(()=>showToast('تعذّر تحميل تلاوة ' + r.name));
      return true;
    }
    nxAudioBusStopAll(cfg.key);
    const a = AudioEl();
    S.A.read = r.id; S.A.surah = no; S.A.loaded = true; S.A.loading = true; S.A.timing = null; S.A.pendingSeek = null;
    S.A.startAya = Number(startAya) > 0 ? Number(startAya) : 0;
    S.A.ab = null;
    S.hf = null;
    state.nx[cfg.readKey] = r.id;
    if(cfg.profiles){
      if(!state.nx.warshReads || typeof state.nx.warshReads !== 'object') state.nx.warshReads = {};
      state.nx.warshReads[S.profile] = r.id;
    }
    saveState();
    RecAyah(0);
    AbPaint();
    HifzPaint();
    try{ a.pause(); }catch(e){}
    a.src = ReadUrl(r, no);
    nxAudioApplyRate(a);
    MediaSet(r, no);
    if(cfg.onAudioChange) cfg.onAudioChange();
    AudioPaintState();
    AudioPaintTime();
    Timing(r.id, no).then(list=>{
      if(!S.A.loaded || S.A.read !== r.id || S.A.surah !== no) return;
      S.A.timing = TimingScale(r, list);
      if(S.A.startAya){
        const want = S.A.startAya;
        if(r.khzai && a.readyState < 1) return;
        S.A.startAya = 0;
        const hit = S.A.timing.find(x=>x.a === want);
        if(hit) AudioSeekTo(hit.s);
        else if(!list.length && want > 1) showToast(r.noTiming ? 'تلاوة ' + r.name + ' بدون توقيت للآيات — التشغيل من بداية السورة' : 'توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
      }
      AudioTick();
    });
    if(autoplay){
      const p = a.play();
      if(p && typeof p.catch === 'function') p.catch(err=>{
        if(err && err.name === 'AbortError') return;
        if(S.A.read === r.id && S.A.surah === no){ S.A.loading = false; AudioPaintState(); showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت'); }
      });
    } else {
      S.A.loading = false;
      AudioPaintState();
    }
    return true;
  }
  function AudioToggle(){
    if(S.A.loading) return;
    const readId = ReadId();
    const surah = S.cur || 1;
    const a = AudioEl();
    if(!S.A.loaded || S.A.surah !== surah || S.A.read !== readId){
      AudioLoad(readId, surah, true, S.sel);
      return;
    }
    if(a.paused || a.ended){
      nxAudioBusStopAll(cfg.key);
      if(a.ended) AudioSeekTo(0);
      HifzPlay();
      AudioResume();
    } else {
      a.pause();
    }
  }
  function AudioStop(){
    S.A.loaded = false; S.A.loading = false; S.A.timing = null; S.A.pendingSeek = null; S.A.startAya = 0; S.A.surah = 0; S.A.read = 0; S.A.ab = null;
    S.hf = null;
    const a = S.audio;
    if(a){ try{ a.pause(); a.removeAttribute('src'); a.load(); }catch(e){} }
    RecAyah(0);
    AbPaint();
    HifzPaint();
    if(cfg.onAudioChange) cfg.onAudioChange();
    AudioPaintState();
    AudioPaintTime();
    if('mediaSession' in navigator){ try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){} }
  }
  function AudioEnded(){
    if(!S.A.loaded) return;
    if(S.A.ab){ S.A.ab = null; AbPaint(); }
    if(S.hf){ S.hf = null; HifzPaint(); showToast('تمّ حفظ السورة ✓'); AudioPaintState(); AudioPaintTime(); return; }
    const r = ReadById(S.A.read);
    const next = ReadNextSurah(r, S.A.surah);
    if(next){ Show(next, {autoplay: true}); return; }
    AudioPaintState();
    AudioPaintTime();
  }
  function AudioOnShow(no, opts){
    const wasPlaying = !!(S.audio && S.A.loaded && !S.audio.paused && !S.audio.ended);
    if(!S.A.loaded){ AudioPaintState(); return; }
    if(S.A.surah === no) return;
    const readId = S.A.read || ReadId();
    const wantPlay = wasPlaying || !!(opts && opts.autoplay);
    if(!AudioLoad(readId, no, wantPlay, 0)) AudioStop();
  }
  function AudioFollow(ayaNo){
    const no = Number(ayaNo);
    const surah = S.cur || 1;
    const readId = ReadId();
    if(!S.A.loaded || S.A.surah !== surah || S.A.read !== readId){
      if(!AudioLoad(readId, surah, true, no)) AudioStop();
      return;
    }
    if(S.A.ab && (no < S.A.ab.a || no > S.A.ab.b)){ S.A.ab = null; AbPaint(); }
    if(S.hf) HifzReset(no);
    if(S.A.timing){
      const hit = S.A.timing.find(x=>x.a === no);
      if(hit){ AudioSeekTo(hit.s); AudioTick(); }
      else if(!S.A.timing.length && no > 1){
        const r = ReadById(readId);
        if(r && r.noTiming){
          const paused = !S.audio || S.audio.paused || S.audio.ended;
          if(paused) showToast('تلاوة ' + r.name + ' بدون توقيت للآيات — التشغيل من بداية السورة');
        } else showToast('توقيت هذه السورة غير متوفر — التشغيل من بداية السورة');
      }
    } else {
      S.A.startAya = no;
    }
    AudioResume();
  }
  function AudioSeekEv(e){
    const a = S.audio;
    if(!a || !S.A.loaded || !isFinite(a.duration) || a.duration <= 0) return;
    const tr = document.getElementById(cfg.dom + 'ApProg');
    if(!tr) return;
    const rect = tr.getBoundingClientRect();
    if(!(rect.width > 0)) return;
    const x = e && typeof e.clientX === 'number' ? e.clientX : 0;
    const ratio = Math.max(0, Math.min(1, (rect.right - x) / rect.width));
    AudioSeekTo(ratio * a.duration);
    if(S.hf) HifzSeek();
    AudioTick();
  }
  function ReadsRender(){
    const list = document.getElementById(cfg.dom + 'ReadsList');
    if(!list) return;
    const cur = ReadId();
    const reads = ProfReads();
    list.innerHTML = reads.map((r, i)=>{
      const on = r.id === cur;
      const na = !ReadHasSurah(r, S.cur);
      return '<button type="button" class="' + cfg.css + '-su ' + cfg.css + '-rd' + (on ? ' is-cur' : '') + (na ? ' is-na' : '') + '" data-read="' + r.id + '" onclick="' + cfg.dom + 'PickRead(' + r.id + ')">' +
        '<span class="' + cfg.css + '-su-num">' + (i + 1) + '</span>' +
        '<span class="' + cfg.css + '-su-main"><span class="' + cfg.css + '-su-name">' + nxEsc(r.name) + '</span><span class="' + cfg.css + '-su-sub">' + nxEsc(cfg.reciterSub(r) + (r.noTiming ? ' • بدون توقيت الآيات' : '')) + '</span></span>' +
        (na ? '<span class="' + cfg.css + '-na">غير متاحة</span>' : '') +
        '<svg class="' + cfg.css + '-su-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>';
    }).join('');
    const tot = document.getElementById(cfg.dom + 'ReadsTotal');
    if(tot){
      const timed = reads.filter(r=>!r.noTiming).length;
      tot.textContent = reads.length + ' قارئاً' + (timed === reads.length ? ' • مع توقيت الآيات' : (timed ? ' • توقيت الآيات لـ ' + timed + ' منهم' : ''));
    }
  }
  function ReadsOpen(){
    const p = document.getElementById(cfg.dom + 'Reads');
    if(!p) return;
    IndexClose();
    RepClose();
    HifzClose();
    ReadsRender();
    p.classList.remove('hidden');
    const cur = p.querySelector('.' + cfg.css + '-rd.is-cur');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block: 'center'});
  }
  function ReadsClose(){
    const p = document.getElementById(cfg.dom + 'Reads');
    if(p) p.classList.add('hidden');
  }
  function PickRead(id){
    const r = ReadById(id);
    if(!r) return;
    ReadsClose();
    const surah = S.cur || 1;
    if(!ReadHasSurah(r, surah)){ showToast('سورة ' + SuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
    if(S.A.read === r.id && S.A.loaded && S.A.surah === surah) return;
    AudioLoad(r.id, surah, true, S.sel);
  }
  function MediaSet(r, surah){
    if(!('mediaSession' in navigator)) return;
    try{
      if(typeof MediaMetadata === 'function'){
        navigator.mediaSession.metadata = new MediaMetadata({
          title: 'سورة ' + SuraName(surah),
          artist: r.name,
          album: Prof().album
        });
      }
    }catch(e){}
  }
  function MediaSession(){
    if(!('mediaSession' in navigator)) return;
    const set = (k, fn)=>{ try{ navigator.mediaSession.setActionHandler(k, fn); }catch(e){} };
    set('play', ()=>{ if(S.A.loaded && S.audio){ const p = S.audio.play(); if(p && typeof p.catch === 'function') p.catch(()=>{}); } });
    set('pause', ()=>{ if(S.audio) S.audio.pause(); });
    set('stop', ()=>{ AudioStop(); });
    set('previoustrack', ()=>{ if(S.A.loaded) Step(-1); });
    set('nexttrack', ()=>{ if(S.A.loaded) Step(1); });
    set('seekto', ev=>{ if(ev && ev.seekTime != null) AudioSeekTo(ev.seekTime); });
  }

  /* ---------- v71 : suivi du verset en cours, appui = lecture à cet endroit, répétition أ–ب ---------- */
  function AudioResume(){
    const a = S.audio;
    if(!a || !S.A.loaded) return;
    if(!a.paused && !a.ended) return;
    const p = a.play();
    if(p && typeof p.catch === 'function') p.catch(err=>{
      if(err && err.name === 'AbortError') return;
      AudioPaintState();
      showToast('تعذّر تشغيل التلاوة — تحقق من اتصالك بالإنترنت');
    });
  }
  function AbTick(a){
    const ab = S.A.ab;
    const list = S.A.timing || [];
    const x = list.find(v=>v.a === ab.a);
    const y = list.find(v=>v.a === ab.b);
    if(!x || !y){ S.A.ab = null; AbPaint(); return; }
    if(a.currentTime < y.e) return;
    if(ab.done + 1 < ab.max){
      ab.done++;
      AudioSeekTo(x.s);
      RecAyah(ab.a);
      AbPaint();
    } else {
      S.A.ab = null;
      AbPaint();
      showToast('انتهى تكرار المقطع ✓');
    }
  }
  function AbMark(){
    const box = document.getElementById(cfg.dom + 'Text');
    if(!box) return;
    const ab = S.A.loaded ? S.A.ab : null;
    const same = !!(ab && S.A.surah === S.cur);
    box.querySelectorAll('.nx-ayah.is-ab').forEach(el=>el.classList.remove('is-ab'));
    if(!same) return;
    box.querySelectorAll('.nx-ayah').forEach(el=>{
      const n = Number(el.dataset.aya);
      if(n >= ab.a && n <= ab.b) el.classList.add('is-ab');
    });
  }
  function AbPaint(){
    const ab = S.A.ab;
    const on = !!(ab && S.A.loaded);
    const btn = document.getElementById(cfg.dom + 'ApRep');
    if(btn){ btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    const chip = document.getElementById(cfg.dom + 'ApAb');
    if(chip){
      if(on){ chip.textContent = (ab.done + 1) + '/' + ab.max; chip.classList.remove('hidden'); }
      else chip.classList.add('hidden');
    }
    AbMark();
    RepPaint();
  }
  function RepBounds(s){
    const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
    S.rep.n = Math.max(1, Math.min(20, Math.round(Number(S.rep.n) || 3)));
    S.rep.a = Math.max(lo, Math.min(hi, Math.round(Number(S.rep.a) || lo)));
    S.rep.b = Math.max(S.rep.a, Math.min(hi, Math.round(Number(S.rep.b) || S.rep.a)));
    return {lo: lo, hi: hi};
  }
  function RepPaint(){
    const s = SuraByNo(S.cur);
    const su = document.getElementById(cfg.dom + 'RepSura');
    if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
    const aEl = document.getElementById(cfg.dom + 'RepA'), bEl = document.getElementById(cfg.dom + 'RepB'), nEl = document.getElementById(cfg.dom + 'RepN');
    if(aEl) aEl.textContent = String(S.rep.a);
    if(bEl) bEl.textContent = String(S.rep.b);
    if(nEl) nEl.textContent = String(S.rep.n);
    const info = document.getElementById(cfg.dom + 'RepInfo');
    if(info){
      if(S.A.ab) info.textContent = 'التكرار جارٍ: من الآية ' + S.A.ab.a + ' إلى ' + S.A.ab.b + ' — ' + (S.A.ab.done + 1) + '/' + S.A.ab.max;
      else if(S.rep.b === S.rep.a) info.textContent = 'اختر آية النهاية (ب) بعد آية البداية (أ)';
      else info.textContent = 'يُعاد المقطع ' + S.rep.n + ' مرة ثم تستمر التلاوة';
    }
    const go = document.getElementById(cfg.dom + 'RepGo');
    if(go){ go.textContent = S.A.ab ? 'إيقاف التكرار' : 'ابدأ التكرار'; go.classList.toggle('is-stop', !!S.A.ab); }
  }
  function RepOpen(){
    const s = SuraByNo(S.cur);
    if(!s) return;
    IndexClose();
    ReadsClose();
    HifzClose();
    if(S.A.ab){
      S.rep = { a: S.A.ab.a, b: S.A.ab.b, n: S.A.ab.max };
    } else {
      const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
      let a = Number(S.sel || S.A.cur) || lo;
      a = Math.max(lo, Math.min(hi, a));
      let b = Math.min(hi, a + 1);
      if(b < a) b = a;
      S.rep = { a: a, b: b, n: S.rep.n || 3 };
    }
    RepPaint();
    const p = document.getElementById(cfg.dom + 'Rep');
    if(p) p.classList.remove('hidden');
  }
  function RepClose(){
    const p = document.getElementById(cfg.dom + 'Rep');
    if(p) p.classList.add('hidden');
  }
  function RepStep(which, d){
    const s = SuraByNo(S.cur);
    if(!s) return;
    const bd = RepBounds(s);
    if(which === 'n') S.rep.n = Math.max(1, Math.min(20, S.rep.n + d));
    else if(which === 'a'){ S.rep.a = Math.max(bd.lo, Math.min(bd.hi, S.rep.a + d)); if(S.rep.b < S.rep.a) S.rep.b = S.rep.a; }
    else if(which === 'b') S.rep.b = Math.max(S.rep.a, Math.min(bd.hi, S.rep.b + d));
    if(S.A.ab){ S.A.ab.a = S.rep.a; S.A.ab.b = S.rep.b; S.A.ab.max = S.rep.n; AbPaint(); }
    RepPaint();
  }
  function RepStart(){
    const s = SuraByNo(S.cur);
    if(!s) return;
    if(S.hf){ S.hf = null; HifzPaint(); }
    RepBounds(s);
    const rep = { a: S.rep.a, b: S.rep.b, n: S.rep.n };
    const surah = s.no;
    const readId = ReadId();
    const r = ReadById(readId);
    if(!r) return;
    if(!ReadHasSurah(r, surah)){ showToast('سورة ' + SuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
    if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
    Timing(readId, surah).then(list=>{
      if(S.cur !== surah) return;
      if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — التكرار يحتاج التوقيت'); return; }
      const x = list.find(v=>v.a === rep.a);
      const y = list.find(v=>v.a === rep.b);
      if(!x || !y) return;
      if(S.A.loaded && S.A.surah === surah && S.A.read === readId && S.A.timing && S.A.timing.length){
        S.A.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
        AudioSeekTo(x.s);
        RecAyah(rep.a);
        AbPaint();
        AudioResume();
      } else {
        if(!AudioLoad(readId, surah, true, rep.a)) return;
        S.A.ab = { a: rep.a, b: rep.b, max: rep.n, done: 0 };
        AbPaint();
      }
      RepClose();
    });
  }
  function RepToggle(){
    if(S.A.ab){ S.A.ab = null; AbPaint(); return; }
    RepStart();
  }

  /* ---------- v73 : تكرار كل آية للحفظ (تلاوة السورة آية بآية مع تكرار كل آية) ---------- */
  function HifzCfg(){
    const c = state.nx[cfg.hifzKey];
    if(c && typeof c === 'object'){
      const n = Math.round(Number(c.n)), p = Math.round(Number(c.p));
      if(isFinite(n) && n >= 1 && n <= 10) S.hifz.n = n;
      if(isFinite(p) && p >= 0 && p <= 10) S.hifz.p = p;
    }
    return S.hifz;
  }
  function HifzSave(){
    state.nx[cfg.hifzKey] = { n: S.hifz.n, p: S.hifz.p };
    saveState();
  }
  function HifzPaint(){
    const hf = S.hf;
    const btn = document.getElementById(cfg.dom + 'ApHifz');
    if(btn){ btn.classList.toggle('is-on', !!hf); btn.setAttribute('aria-pressed', hf ? 'true' : 'false'); }
    const chip = document.getElementById(cfg.dom + 'ApHf');
    if(chip){
      if(hf && S.A.loaded && S.A.surah === S.cur){ chip.textContent = Math.min(hf.done + 1, hf.n) + '/' + hf.n; chip.classList.remove('hidden'); }
      else chip.classList.add('hidden');
    }
    const s = SuraByNo(S.cur);
    const su = document.getElementById(cfg.dom + 'HifzSura');
    if(su) su.textContent = s ? ('سورة ' + s.name + ' • ' + s.count + ' آية') : '';
    const nEl = document.getElementById(cfg.dom + 'HifzN'), pEl = document.getElementById(cfg.dom + 'HifzP');
    if(nEl) nEl.textContent = String(S.hifz.n);
    if(pEl) pEl.textContent = String(S.hifz.p);
    const info = document.getElementById(cfg.dom + 'HifzInfo');
    if(info){
      if(hf){
        if(hf.wait) info.textContent = 'توقف قصير…';
        else info.textContent = 'الآية ' + hf.aya + ' — التكرار ' + Math.min(hf.done + 1, hf.n) + '/' + hf.n + (hf.p ? ' — توقف ' + hf.p + ' ثانية' : '');
      } else {
        info.textContent = 'تُعاد كل آية ' + S.hifz.n + ' مرات' + (S.hifz.p ? ' مع توقف ' + S.hifz.p + ' ثانية قبل الانتقال إلى الآية التالية' : ' ثم تُقرأ الآية التالية مباشرة');
      }
    }
    const go = document.getElementById(cfg.dom + 'HifzGo');
    if(go){ go.textContent = hf ? 'إيقاف الحفظ' : 'ابدأ الحفظ'; go.classList.toggle('is-stop', !!hf); }
  }
  function HifzOpen(){
    const s = SuraByNo(S.cur);
    if(!s) return;
    IndexClose();
    ReadsClose();
    RepClose();
    HifzCfg();
    HifzPaint();
    const p = document.getElementById(cfg.dom + 'Hifz');
    if(p) p.classList.remove('hidden');
  }
  function HifzClose(){
    const p = document.getElementById(cfg.dom + 'Hifz');
    if(p) p.classList.add('hidden');
  }
  function HifzStep(which, d){
    HifzCfg();
    if(which === 'n') S.hifz.n = Math.max(1, Math.min(10, S.hifz.n + d));
    else if(which === 'p') S.hifz.p = Math.max(0, Math.min(10, S.hifz.p + d));
    if(S.hf){ S.hf.n = S.hifz.n; S.hf.p = S.hifz.p; }
    HifzSave();
    HifzPaint();
  }
  function HifzReset(aya){
    const hf = S.hf;
    if(!hf) return;
    hf.tok = (hf.tok || 0) + 1;
    hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
    if(aya) hf.aya = Number(aya);
    HifzPaint();
  }
  function HifzSeek(){
    const hf = S.hf;
    if(!hf) return;
    hf.tok = (hf.tok || 0) + 1;
    hf.wait = false; hf.done = 0; hf.fin = 0; hf.hold = 0;
    const cur = TimingAyah(S.A.timing, S.audio ? S.audio.currentTime : 0);
    if(cur) hf.aya = cur;
    HifzPaint();
  }
  function HifzPlay(){
    const hf = S.hf;
    if(!hf || !hf.wait) return;
    hf.tok = (hf.tok || 0) + 1;
    hf.wait = false; hf.fin = 0;
    const x = (S.A.timing || []).find(v=>v.a === hf.aya);
    if(x){ AudioSeekTo(x.s); hf.hold = Date.now() + 900; }
    HifzPaint();
  }
  function HifzWait(seekTo, aya, pause, resetDone){
    const hf = S.hf;
    if(!hf) return;
    const tok = hf.tok = (hf.tok || 0) + 1;
    hf.wait = true;
    const a = S.audio;
    if(a) a.pause();
    HifzPaint();
    setTimeout(()=>{
      if(S.hf !== hf || hf.tok !== tok || !S.A.loaded) return;
      hf.wait = false;
      if(resetDone) hf.done = 0;
      hf.aya = Number(aya); hf.fin = 0;
      if(seekTo != null){ AudioSeekTo(seekTo); hf.hold = Date.now() + 900; }
      RecAyah(hf.aya);
      HifzPaint();
      AudioResume();
    }, Math.max(0, Number(pause) || 0) * 1000);
  }
  function HifzTick(a){
    const hf = S.hf, list = S.A.timing;
    if(!hf || hf.wait || !list || !list.length) return;
    if(hf.hold && Date.now() < hf.hold) return;
    const idx = list.findIndex(v=>v.a === hf.aya);
    if(idx < 0){
      const cur = TimingAyah(list, a.currentTime);
      if(cur){ hf.aya = cur; hf.done = 0; hf.fin = 0; HifzPaint(); }
      return;
    }
    const x = list[idx];
    if(a.currentTime < x.e - 0.05) return;
    if(hf.fin !== x.a){ hf.fin = x.a; hf.done++; HifzPaint(); }
    if(hf.done < hf.n){ HifzWait(x.s, x.a, hf.p, false); return; }
    if(idx >= list.length - 1){
      S.hf = null;
      HifzPaint();
      showToast('تمّ حفظ السورة ✓');
      AudioPaintState();
      return;
    }
    const nxt = list[idx + 1];
    HifzWait(nxt.s, nxt.a, hf.p, true);
  }
  function HifzStart(){
    const s = SuraByNo(S.cur);
    if(!s) return;
    HifzCfg();
    const surah = s.no;
    const readId = ReadId();
    const r = ReadById(readId);
    if(!r) return;
    if(!ReadHasSurah(r, surah)){ showToast('سورة ' + SuraName(surah) + ' غير متوفرة لدى ' + r.name); return; }
    if(navigator.onLine === false){ showToast('التلاوة تحتاج اتصالاً بالإنترنت'); return; }
    const lo = Number(s.ayat[0].aya_no), hi = Number(s.ayat[s.ayat.length - 1].aya_no);
    const start = Math.max(lo, Math.min(hi, Number(S.sel || S.A.cur) || lo));
    Timing(readId, surah).then(list=>{
      if(S.cur !== surah || !S.list) return;
      if(!list.length){ showToast('توقيت هذه السورة غير متوفر لهذا القارئ — الحفظ يحتاج التوقيت'); return; }
      const hit = list.find(v=>v.a === start) || list[0];
      const st = { n: S.hifz.n, p: S.hifz.p, done: 0, aya: hit.a, fin: 0, wait: false, tok: 0, hold: 0 };
      if(S.A.loaded && S.A.surah === surah && S.A.read === readId && S.A.timing && S.A.timing.length){
        if(S.A.ab){ S.A.ab = null; AbPaint(); }
        S.hf = st;
        AudioSeekTo(hit.s);
        RecAyah(hit.a);
        st.hold = Date.now() + 900;
        HifzPaint();
        AudioResume();
      } else {
        if(!AudioLoad(readId, surah, true, hit.a)) return;
        S.hf = st;
        st.hold = Date.now() + 1200;
        HifzPaint();
      }
      HifzClose();
    });
  }
  function HifzToggle(){
    if(S.hf){ S.hf = null; HifzPaint(); AudioPaintState(); return; }
    HifzStart();
  }

  /* ---------- v72 : المصحف النصي برواية حفص عن عاصم + تلاوة الشيوخ (clone du lecteur ورش v69-v71) ---------- */
  return { cfg, S, FontSize, ApplyFont, StepFont, Load, SuraByNo, Meta, SetState, Key, Open, Show, Bar, Pick, AyahKey, StepAya, Copy, Step, PaintNav, IxBuild, IxRow, RenderIndex, MarkIndex, IxTab, PickIx, Jump, IndexToggle, IndexClose, PickSura, Close, Prof, ProfReads, SetProfile, ReadById, ReadId, ReadHasSurah, ReadNextSurah, SuraName, ReadUrl, TimingKey, Timing, TimingAyah, AudioEl, AudioSeekTo, TimingScale, ScaleTiming, AudioMeta, AudioPaintTime, AudioPaintState, RecAyah, AudioTick, AudioLoad, AudioToggle, AudioStop, AudioEnded, AudioOnShow, AudioFollow, AudioSeekEv, ReadsRender, ReadsOpen, ReadsClose, PickRead, MediaSet, MediaSession, AudioResume, AbTick, AbMark, AbPaint, RepBounds, RepPaint, RepOpen, RepClose, RepStep, RepStart, RepToggle, HifzCfg, HifzSave, HifzPaint, HifzOpen, HifzClose, HifzStep, HifzReset, HifzSeek, HifzPlay, HifzWait, HifzTick, HifzStart, HifzToggle };
}
/* ---------- Instances : ورش (profils) et حفص ---------- */
const NX_WARSH_READER = nxMakeTextReader({
  key: 'warsh', dom: 'nxWarsh', css: 'nx-warsh',
  dataUrl: NX_WARSH_DATA_URL, hizb: NX_WARSH_HIZB, reads: NX_WARSH_AUDIO_READS,
  fSura: 'sura_no', fName: 'sura_name_ar',
  fontKey: 'warshFont', readKey: 'warshRead', suraKey: 'warshSura', hifzKey: 'warshHifz',
  profiles: NX_READER_PROFILES, profile: NX_READER_PROFILES.warsh,
  reciterSub: (r)=>nxReciterSub(r),
  stopOther: ()=>{ if(NX_HAFS_READER.S.A.loaded) NX_HAFS_READER.AudioStop(); },
  onAudioChange: null
});
const NX_HAFS_READER = nxMakeTextReader({
  key: 'hafs', dom: 'nxHafs', css: 'nx-hafs',
  dataUrl: NX_HAFS_DATA_URL, hizb: NX_HAFS_HIZB, reads: NX_HAFS_AUDIO_READS,
  fSura: 'sora', fName: 'sora_name_ar',
  fontKey: 'hafsFont', readKey: 'hafsRead', suraKey: 'hafsSura', hifzKey: 'hafsHifz',
  profiles: null,
  profile: { name: 'حفص', data: NX_HAFS_DATA_URL, riwaya: 'رواية حفص عن عاصم', album: 'القرآن الكريم — رواية حفص عن عاصم', reads: NX_HAFS_AUDIO_READS, font: '' },
  reciterSub: (r)=>nxHafsReciterSub(r),
  stopOther: ()=>{ if(NX_WARSH_READER.S.A.loaded) NX_WARSH_READER.AudioStop(); },
  onAudioChange: ()=>nxHafsRecitersRender()
});
const NX_TEXT_READERS = { warsh: NX_WARSH_READER, hafs: NX_HAFS_READER };

/* Alias fins : anciens noms globaux (onclick HTML, bus audio, jeu, tests).
   Chaque alias délègue au lecteur unique ci-dessus. */
function nxWarshFontSize(...a){ return NX_WARSH_READER.FontSize(...a); }
function nxHafsFontSize(...a){ return NX_HAFS_READER.FontSize(...a); }
function nxWarshApplyFont(...a){ return NX_WARSH_READER.ApplyFont(...a); }
function nxHafsApplyFont(...a){ return NX_HAFS_READER.ApplyFont(...a); }
function nxWarshStepFont(...a){ return NX_WARSH_READER.StepFont(...a); }
function nxHafsStepFont(...a){ return NX_HAFS_READER.StepFont(...a); }
function nxWarshLoad(...a){ return NX_WARSH_READER.Load(...a); }
function nxHafsLoad(...a){ return NX_HAFS_READER.Load(...a); }
function nxWarshSuraByNo(...a){ return NX_WARSH_READER.SuraByNo(...a); }
function nxHafsSuraByNo(...a){ return NX_HAFS_READER.SuraByNo(...a); }
function nxWarshMeta(...a){ return NX_WARSH_READER.Meta(...a); }
function nxHafsMeta(...a){ return NX_HAFS_READER.Meta(...a); }
function nxWarshSetState(...a){ return NX_WARSH_READER.SetState(...a); }
function nxHafsSetState(...a){ return NX_HAFS_READER.SetState(...a); }
function nxWarshKey(...a){ return NX_WARSH_READER.Key(...a); }
function nxHafsKey(...a){ return NX_HAFS_READER.Key(...a); }
function nxWarshOpen(...a){ return NX_WARSH_READER.Open(...a); }
function nxHafsOpen(...a){ return NX_HAFS_READER.Open(...a); }
function nxWarshShow(...a){ return NX_WARSH_READER.Show(...a); }
function nxHafsShow(...a){ return NX_HAFS_READER.Show(...a); }
function nxWarshBar(...a){ return NX_WARSH_READER.Bar(...a); }
function nxHafsBar(...a){ return NX_HAFS_READER.Bar(...a); }
function nxWarshPick(...a){ return NX_WARSH_READER.Pick(...a); }
function nxHafsPick(...a){ return NX_HAFS_READER.Pick(...a); }
function nxWarshAyahKey(...a){ return NX_WARSH_READER.AyahKey(...a); }
function nxHafsAyahKey(...a){ return NX_HAFS_READER.AyahKey(...a); }
function nxWarshStepAya(...a){ return NX_WARSH_READER.StepAya(...a); }
function nxHafsStepAya(...a){ return NX_HAFS_READER.StepAya(...a); }
function nxWarshCopy(...a){ return NX_WARSH_READER.Copy(...a); }
function nxHafsCopy(...a){ return NX_HAFS_READER.Copy(...a); }
function nxWarshStep(...a){ return NX_WARSH_READER.Step(...a); }
function nxHafsStep(...a){ return NX_HAFS_READER.Step(...a); }
function nxWarshPaintNav(...a){ return NX_WARSH_READER.PaintNav(...a); }
function nxHafsPaintNav(...a){ return NX_HAFS_READER.PaintNav(...a); }
function nxWarshIxBuild(...a){ return NX_WARSH_READER.IxBuild(...a); }
function nxHafsIxBuild(...a){ return NX_HAFS_READER.IxBuild(...a); }
function nxWarshIxRow(...a){ return NX_WARSH_READER.IxRow(...a); }
function nxHafsIxRow(...a){ return NX_HAFS_READER.IxRow(...a); }
function nxWarshRenderIndex(...a){ return NX_WARSH_READER.RenderIndex(...a); }
function nxHafsRenderIndex(...a){ return NX_HAFS_READER.RenderIndex(...a); }
function nxWarshMarkIndex(...a){ return NX_WARSH_READER.MarkIndex(...a); }
function nxHafsMarkIndex(...a){ return NX_HAFS_READER.MarkIndex(...a); }
function nxWarshIxTab(...a){ return NX_WARSH_READER.IxTab(...a); }
function nxHafsIxTab(...a){ return NX_HAFS_READER.IxTab(...a); }
function nxWarshPickIx(...a){ return NX_WARSH_READER.PickIx(...a); }
function nxHafsPickIx(...a){ return NX_HAFS_READER.PickIx(...a); }
function nxWarshJump(...a){ return NX_WARSH_READER.Jump(...a); }
function nxHafsJump(...a){ return NX_HAFS_READER.Jump(...a); }
function nxWarshIndexToggle(...a){ return NX_WARSH_READER.IndexToggle(...a); }
function nxHafsIndexToggle(...a){ return NX_HAFS_READER.IndexToggle(...a); }
function nxWarshIndexClose(...a){ return NX_WARSH_READER.IndexClose(...a); }
function nxHafsIndexClose(...a){ return NX_HAFS_READER.IndexClose(...a); }
function nxWarshPickSura(...a){ return NX_WARSH_READER.PickSura(...a); }
function nxHafsPickSura(...a){ return NX_HAFS_READER.PickSura(...a); }
function nxWarshClose(...a){ return NX_WARSH_READER.Close(...a); }
function nxHafsClose(...a){ return NX_HAFS_READER.Close(...a); }
function nxWarshProf(...a){ return NX_WARSH_READER.Prof(...a); }
function nxHafsProf(...a){ return NX_HAFS_READER.Prof(...a); }
function nxWarshProfReads(...a){ return NX_WARSH_READER.ProfReads(...a); }
function nxHafsProfReads(...a){ return NX_HAFS_READER.ProfReads(...a); }
function nxWarshSetProfile(...a){ return NX_WARSH_READER.SetProfile(...a); }
function nxHafsSetProfile(...a){ return NX_HAFS_READER.SetProfile(...a); }
function nxWarshReadById(...a){ return NX_WARSH_READER.ReadById(...a); }
function nxHafsReadById(...a){ return NX_HAFS_READER.ReadById(...a); }
function nxWarshReadId(...a){ return NX_WARSH_READER.ReadId(...a); }
function nxHafsReadId(...a){ return NX_HAFS_READER.ReadId(...a); }
function nxWarshReadHasSurah(...a){ return NX_WARSH_READER.ReadHasSurah(...a); }
function nxHafsReadHasSurah(...a){ return NX_HAFS_READER.ReadHasSurah(...a); }
function nxWarshReadNextSurah(...a){ return NX_WARSH_READER.ReadNextSurah(...a); }
function nxHafsReadNextSurah(...a){ return NX_HAFS_READER.ReadNextSurah(...a); }
function nxWarshSuraName(...a){ return NX_WARSH_READER.SuraName(...a); }
function nxHafsSuraName(...a){ return NX_HAFS_READER.SuraName(...a); }
function nxWarshReadUrl(...a){ return NX_WARSH_READER.ReadUrl(...a); }
function nxHafsReadUrl(...a){ return NX_HAFS_READER.ReadUrl(...a); }
function nxWarshTimingKey(...a){ return NX_WARSH_READER.TimingKey(...a); }
function nxHafsTimingKey(...a){ return NX_HAFS_READER.TimingKey(...a); }
function nxWarshTiming(...a){ return NX_WARSH_READER.Timing(...a); }
function nxHafsTiming(...a){ return NX_HAFS_READER.Timing(...a); }
function nxWarshTimingAyah(...a){ return NX_WARSH_READER.TimingAyah(...a); }
function nxHafsTimingAyah(...a){ return NX_HAFS_READER.TimingAyah(...a); }
function nxWarshAudioEl(...a){ return NX_WARSH_READER.AudioEl(...a); }
function nxHafsAudioEl(...a){ return NX_HAFS_READER.AudioEl(...a); }
function nxWarshAudioSeekTo(...a){ return NX_WARSH_READER.AudioSeekTo(...a); }
function nxHafsAudioSeekTo(...a){ return NX_HAFS_READER.AudioSeekTo(...a); }
function nxWarshTimingScale(...a){ return NX_WARSH_READER.TimingScale(...a); }
function nxHafsTimingScale(...a){ return NX_HAFS_READER.TimingScale(...a); }
function nxWarshScaleTiming(...a){ return NX_WARSH_READER.ScaleTiming(...a); }
function nxHafsScaleTiming(...a){ return NX_HAFS_READER.ScaleTiming(...a); }
function nxWarshAudioMeta(...a){ return NX_WARSH_READER.AudioMeta(...a); }
function nxHafsAudioMeta(...a){ return NX_HAFS_READER.AudioMeta(...a); }
function nxWarshAudioPaintTime(...a){ return NX_WARSH_READER.AudioPaintTime(...a); }
function nxHafsAudioPaintTime(...a){ return NX_HAFS_READER.AudioPaintTime(...a); }
function nxWarshAudioPaintState(...a){ return NX_WARSH_READER.AudioPaintState(...a); }
function nxHafsAudioPaintState(...a){ return NX_HAFS_READER.AudioPaintState(...a); }
function nxWarshRecAyah(...a){ return NX_WARSH_READER.RecAyah(...a); }
function nxHafsRecAyah(...a){ return NX_HAFS_READER.RecAyah(...a); }
function nxWarshAudioTick(...a){ return NX_WARSH_READER.AudioTick(...a); }
function nxHafsAudioTick(...a){ return NX_HAFS_READER.AudioTick(...a); }
function nxWarshAudioLoad(...a){ return NX_WARSH_READER.AudioLoad(...a); }
function nxHafsAudioLoad(...a){ return NX_HAFS_READER.AudioLoad(...a); }
function nxWarshAudioToggle(...a){ return NX_WARSH_READER.AudioToggle(...a); }
function nxHafsAudioToggle(...a){ return NX_HAFS_READER.AudioToggle(...a); }
function nxWarshAudioStop(...a){ return NX_WARSH_READER.AudioStop(...a); }
function nxHafsAudioStop(...a){ return NX_HAFS_READER.AudioStop(...a); }
function nxWarshAudioEnded(...a){ return NX_WARSH_READER.AudioEnded(...a); }
function nxHafsAudioEnded(...a){ return NX_HAFS_READER.AudioEnded(...a); }
function nxWarshAudioOnShow(...a){ return NX_WARSH_READER.AudioOnShow(...a); }
function nxHafsAudioOnShow(...a){ return NX_HAFS_READER.AudioOnShow(...a); }
function nxWarshAudioFollow(...a){ return NX_WARSH_READER.AudioFollow(...a); }
function nxHafsAudioFollow(...a){ return NX_HAFS_READER.AudioFollow(...a); }
function nxWarshAudioSeekEv(...a){ return NX_WARSH_READER.AudioSeekEv(...a); }
function nxHafsAudioSeekEv(...a){ return NX_HAFS_READER.AudioSeekEv(...a); }
function nxWarshReadsRender(...a){ return NX_WARSH_READER.ReadsRender(...a); }
function nxHafsReadsRender(...a){ return NX_HAFS_READER.ReadsRender(...a); }
function nxWarshReadsOpen(...a){ return NX_WARSH_READER.ReadsOpen(...a); }
function nxHafsReadsOpen(...a){ return NX_HAFS_READER.ReadsOpen(...a); }
function nxWarshReadsClose(...a){ return NX_WARSH_READER.ReadsClose(...a); }
function nxHafsReadsClose(...a){ return NX_HAFS_READER.ReadsClose(...a); }
function nxWarshPickRead(...a){ return NX_WARSH_READER.PickRead(...a); }
function nxHafsPickRead(...a){ return NX_HAFS_READER.PickRead(...a); }
function nxWarshMediaSet(...a){ return NX_WARSH_READER.MediaSet(...a); }
function nxHafsMediaSet(...a){ return NX_HAFS_READER.MediaSet(...a); }
function nxWarshMediaSession(...a){ return NX_WARSH_READER.MediaSession(...a); }
function nxHafsMediaSession(...a){ return NX_HAFS_READER.MediaSession(...a); }
function nxWarshAudioResume(...a){ return NX_WARSH_READER.AudioResume(...a); }
function nxHafsAudioResume(...a){ return NX_HAFS_READER.AudioResume(...a); }
function nxWarshAbTick(...a){ return NX_WARSH_READER.AbTick(...a); }
function nxHafsAbTick(...a){ return NX_HAFS_READER.AbTick(...a); }
function nxWarshAbMark(...a){ return NX_WARSH_READER.AbMark(...a); }
function nxHafsAbMark(...a){ return NX_HAFS_READER.AbMark(...a); }
function nxWarshAbPaint(...a){ return NX_WARSH_READER.AbPaint(...a); }
function nxHafsAbPaint(...a){ return NX_HAFS_READER.AbPaint(...a); }
function nxWarshRepBounds(...a){ return NX_WARSH_READER.RepBounds(...a); }
function nxHafsRepBounds(...a){ return NX_HAFS_READER.RepBounds(...a); }
function nxWarshRepPaint(...a){ return NX_WARSH_READER.RepPaint(...a); }
function nxHafsRepPaint(...a){ return NX_HAFS_READER.RepPaint(...a); }
function nxWarshRepOpen(...a){ return NX_WARSH_READER.RepOpen(...a); }
function nxHafsRepOpen(...a){ return NX_HAFS_READER.RepOpen(...a); }
function nxWarshRepClose(...a){ return NX_WARSH_READER.RepClose(...a); }
function nxHafsRepClose(...a){ return NX_HAFS_READER.RepClose(...a); }
function nxWarshRepStep(...a){ return NX_WARSH_READER.RepStep(...a); }
function nxHafsRepStep(...a){ return NX_HAFS_READER.RepStep(...a); }
function nxWarshRepStart(...a){ return NX_WARSH_READER.RepStart(...a); }
function nxHafsRepStart(...a){ return NX_HAFS_READER.RepStart(...a); }
function nxWarshRepToggle(...a){ return NX_WARSH_READER.RepToggle(...a); }
function nxHafsRepToggle(...a){ return NX_HAFS_READER.RepToggle(...a); }
function nxWarshHifzCfg(...a){ return NX_WARSH_READER.HifzCfg(...a); }
function nxHafsHifzCfg(...a){ return NX_HAFS_READER.HifzCfg(...a); }
function nxWarshHifzSave(...a){ return NX_WARSH_READER.HifzSave(...a); }
function nxHafsHifzSave(...a){ return NX_HAFS_READER.HifzSave(...a); }
function nxWarshHifzPaint(...a){ return NX_WARSH_READER.HifzPaint(...a); }
function nxHafsHifzPaint(...a){ return NX_HAFS_READER.HifzPaint(...a); }
function nxWarshHifzOpen(...a){ return NX_WARSH_READER.HifzOpen(...a); }
function nxHafsHifzOpen(...a){ return NX_HAFS_READER.HifzOpen(...a); }
function nxWarshHifzClose(...a){ return NX_WARSH_READER.HifzClose(...a); }
function nxHafsHifzClose(...a){ return NX_HAFS_READER.HifzClose(...a); }
function nxWarshHifzStep(...a){ return NX_WARSH_READER.HifzStep(...a); }
function nxHafsHifzStep(...a){ return NX_HAFS_READER.HifzStep(...a); }
function nxWarshHifzReset(...a){ return NX_WARSH_READER.HifzReset(...a); }
function nxHafsHifzReset(...a){ return NX_HAFS_READER.HifzReset(...a); }
function nxWarshHifzSeek(...a){ return NX_WARSH_READER.HifzSeek(...a); }
function nxHafsHifzSeek(...a){ return NX_HAFS_READER.HifzSeek(...a); }
function nxWarshHifzPlay(...a){ return NX_WARSH_READER.HifzPlay(...a); }
function nxHafsHifzPlay(...a){ return NX_HAFS_READER.HifzPlay(...a); }
function nxWarshHifzWait(...a){ return NX_WARSH_READER.HifzWait(...a); }
function nxHafsHifzWait(...a){ return NX_HAFS_READER.HifzWait(...a); }
function nxWarshHifzTick(...a){ return NX_WARSH_READER.HifzTick(...a); }
function nxHafsHifzTick(...a){ return NX_HAFS_READER.HifzTick(...a); }
function nxWarshHifzStart(...a){ return NX_WARSH_READER.HifzStart(...a); }
function nxHafsHifzStart(...a){ return NX_HAFS_READER.HifzStart(...a); }
function nxWarshHifzToggle(...a){ return NX_WARSH_READER.HifzToggle(...a); }
function nxHafsHifzToggle(...a){ return NX_HAFS_READER.HifzToggle(...a); }
function nxWarshOpenMushaf(){
  const k = (typeof currentMushafKey === 'function') ? currentMushafKey() : 'asbahani';
  if(typeof nxAsbPause === 'function') nxAsbPause();
  nxWarshOpen(0, {profile: k});
}
/* État exposé en lecture pour le bus audio et les anciens accès directs. */
Object.defineProperties(window, {
  nxWA: { get: ()=>NX_WARSH_READER.S.A },
  nxHA: { get: ()=>NX_HAFS_READER.S.A },
  nxWAudio: { get: ()=>NX_WARSH_READER.S.audio },
  nxHAudio: { get: ()=>NX_HAFS_READER.S.audio },
  nxWarshProfile: { get: ()=>NX_WARSH_READER.S.profile },
  nxWarshList: { get: ()=>NX_WARSH_READER.S.list },
  nxHafsList: { get: ()=>NX_HAFS_READER.S.list },
  nxWarshCur: { get: ()=>NX_WARSH_READER.S.cur },
  nxHafsCur: { get: ()=>NX_HAFS_READER.S.cur },
  nxWarshSel: { get: ()=>NX_WARSH_READER.S.sel },
  nxHafsSel: { get: ()=>NX_HAFS_READER.S.sel }
});

/* ---------- شيوخ حفص : grille des récitateurs (spécifique حفص) ---------- */
function nxHafsReciterSub(r){
  if(!r) return '';
  return r.riwaya || 'حفص عن عاصم';
}
function nxHafsRecitersRender(){
  const box = document.getElementById('nxHafsReciters');
  if(!box) return;
  const A = NX_HAFS_READER.S.A;
  box.innerHTML = ((typeof nxFavFirst === 'function') ? nxFavFirst(NX_HAFS_AUDIO_READS.slice(), r=>'reciter:hafs:' + r.id) : NX_HAFS_AUDIO_READS).map(r=>{
    const active = A.loaded && A.read === r.id ? ' active' : '';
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
    if(!NX_HAFS_READER.S.list) return;
    const surah = NX_HAFS_READER.S.cur || 1;
    const a = NX_HAFS_READER.S.audio;
    const A = NX_HAFS_READER.S.A;
    if(A.loaded && A.read === r.id && A.surah === surah){
      nxHafsRecitersRender();
      if(a && a.paused) nxHafsAudioResume();
      return;
    }
    if(!nxHafsAudioLoad(r.id, surah, true, NX_HAFS_READER.S.sel)) nxHafsAudioStop();
    nxHafsRecitersRender();
  });
}
