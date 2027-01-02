/* ==========================================================================
   js/content.js — المحتوى : الأذكار، الأدعية، الرقية، الجمعة، السبحة، المكتبة, filtres du menu, الأذان (choix par prière, pont natif Capacitor).
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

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
    if(typeof nxFavFirst === 'function') items = nxFavFirst(items.slice(), it=>it.id); // v101 : المفضلة أولاً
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
      `<div class="nx-live-wrap"><div class="nx-live-grid">${nxLiveCardsHtml()}</div>` +
      nxOwnChannelsHtml() + `</div>` +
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
  if(typeof nxFavToggle === 'function'){ nxFavToggle(id); return; } // v101 : favoris unifiés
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
  document.querySelectorAll('#nxMenuGrid .nx-menu-group').forEach(g=>{ let el=g.nextElementSibling, any=false; while(el && !el.classList.contains('nx-menu-group')){ if(el.classList.contains('nx-menu-card') && !el.classList.contains('nx-hidden')) any=true; el=el.nextElementSibling; } g.classList.toggle('nx-hidden', !any); });
}

/* ---------- الأذان : 15 مقطعاً + اختيار صوت / اهتزاز / صامت لكل صلاة ---------- */
let nxAdhanAudio = null;
let nxAudioCtx = null;
let nxAudioUnlocked = false;
let nxAdhanPending = null;
/* v167 : iPhone/Android PWA — a l'heure exacte, play() arrive hors geste
   utilisateur. Un NOUVEL element Audio cree a ce moment est refuse par iOS
   (NotAllowedError, toast « تعذر تشغيل الأذان » vu par YASS a Dhuhr).
   Correctif : UN seul element persistant, debloque au premier toucher dans
   l'app (lecture muette sur CE element), precharge avec l'adhan choisi,
   puis reutilise a l'heure de la priere. Si le telephone refuse quand meme
   (app rouverte sans toucher), le premier toucher suivant lance l'adhan. */
function nxAdhanElement(){
  if(!nxAdhanAudio){
    nxAdhanAudio = new Audio();
    nxAdhanAudio.preload = 'auto';
    try{ nxAdhanAudio.setAttribute('playsinline',''); }catch(e){}
    nxAdhanAudio.addEventListener('ended', ()=>nxMediaSessionClear('adhan'));
  }
  return nxAdhanAudio;
}
function nxAdhanPreload(i){
  if(!(i > 0)) return;
  try{
    const a = nxAdhanElement();
    if(!a.paused && !a.ended) return; // ne jamais couper un adhan en cours
    const url = new URL(nxAdhanUrl(i), location.href).href;
    if(a.src !== url){ a.src = url; a.load(); }
  }catch(e){}
}
function nxUnlockAudio(){
  try{
    const AC = window.AudioContext || window.webkitAudioContext;
    if(AC){
      nxAudioCtx = nxAudioCtx || new AC();
      if(nxAudioCtx.state === 'suspended') nxAudioCtx.resume().catch(()=>{});
    }
  }catch(e){}
  if(nxAdhanPending){
    const pend = nxAdhanPending; nxAdhanPending = null;
    nxPlayAdhan(pend.num, pend.mode);
    return;
  }
  if(nxAudioUnlocked) return;
  try{
    const a = nxAdhanElement();
    if(!a.paused && !a.ended){ nxAudioUnlocked = true; return; }
    const wanted = (typeof state !== 'undefined' && state.nx && state.nx.adhan > 0) ? state.nx.adhan : 1;
    const url = new URL(nxAdhanUrl(wanted), location.href).href;
    if(a.src !== url) a.src = url;
    a.muted = true;
    const p = a.play();
    const done = ()=>{ try{ a.pause(); a.currentTime = 0; }catch(e){} a.muted = false; nxAudioUnlocked = true; nxAdhanPreload(wanted); };
    if(p && typeof p.then === 'function') p.then(done).catch(()=>{ a.muted = false; });
    else done();
  }catch(e){}
}
try{
  ['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev, nxUnlockAudio, { capture:true, passive:true }));
}catch(e){}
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
/* v102 : noms des muezzins — UNIQUEMENT si prouvés par la source.
   Vérification du 2026-12-29 : les 15 fichiers « Adhan mp3/azanN.mp3 » ne
   portent aucun nom de muezzin (ID3 : azan1/2/9/10/11 = « www.islamcan.com »,
   les autres = encodeur Lavf ou rien ; README et code sans noms). Aucun nom
   n'est donc affiché plutôt qu'un nom deviné à l'oreille. Si YASS fournit la
   source d'une voix, remplir le nom ici et il s'affichera partout. */
const NX_ADHAN_MUEZZINS = ['', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
function nxAdhanMuezzin(idx){
  const name = NX_ADHAN_MUEZZINS[idx - 1];
  return (typeof name === 'string' && name.trim()) ? name.trim() : '';
}
function nxAdhanName(idx){
  if(idx <= 0) return 'بدون صوت';
  const muezzin = nxAdhanMuezzin(idx);
  return muezzin ? `الأذان ${n(idx)} — ${muezzin}` : `الأذان ${n(idx)}`;
}
function nxWarmAdhan(i){
  nxAdhanPreload(i);
  if(i > 0 && 'caches' in window){
    const url = nxAdhanUrl(i);
    fetch(url).then(r=>{ if(r.ok) return caches.open('quran-adhan-audio-v2').then(c=>c.put(url, r.clone())); }).catch(()=>{});
  }
}
let nxAdhanIsPreview = false;
function nxStopAdhan(){
  nxAdhanIsPreview = false;
  if(nxAdhanAudio){ try{ nxAdhanAudio.pause(); nxAdhanAudio.currentTime = 0; }catch(e){} }
  nxMediaSessionClear('adhan');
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
        const a = nxAdhanElement();
        const url = new URL(nxAdhanUrl(idx), location.href).href;
        if(a.src !== url) a.src = url;
        a.muted = false;
        a.volume = 1;
        try{ a.currentTime = 0; }catch(e){}
        nxMediaSessionSet('adhan',
          { title: nxAdhanName(idx), artist: 'الأذان', album: 'قرآني' },
          { play: ()=>{ a.play().catch(()=>{}); },
            pause: ()=>{ a.pause(); },
            stop: ()=>nxStopAdhan() },
          a);
        try{ if(nxAudioCtx && nxAudioCtx.state === 'suspended') nxAudioCtx.resume().catch(()=>{}); }catch(e){}
        const fail = (err)=>{
          if(err && err.name === 'NotAllowedError'){
            nxAdhanPending = { num: idx, mode: m };
            showToast('حان وقت الأذان — اضغط الشاشة لتشغيله');
            return;
          }
          showToast('تعذر تشغيل الأذان. تحقق من إعدادات الصوت أو اتصالك بالإنترنت.');
        };
        const p = a.play();
        if(p && typeof p.catch === 'function') p.catch((err)=>{
          if(err && err.name === 'NotAllowedError'){ fail(err); return; }
          try{ a.load(); const p2 = a.play(); if(p2 && p2.catch) p2.catch(fail); }catch(e2){ fail(e2); }
        });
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
  nxAdhanIsPreview = true;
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
      <button type="button" class="nx-list-btn ${cur===i?'active':''}" onclick="${clickAttr(i)}" style="flex:1;border:0;background:transparent"><span>${nxEsc(nxAdhanName(i))}</span><span class="nx-muted">${cur===i?'مختار':'اختيار'}</span></button>
      <button type="button" class="nx-adhan-play" onclick="nxPreviewAdhan(${i})" aria-label="استماع الأذان ${n(i)}"><span class="ic ic-adhan ic-sm" aria-hidden="true"></span></button>
    </div>`;
  }
  return rows;
}
/* الأذان الافتراضي لجميع الصلوات التي لم تُخصَّص */
function nxOpenAdhan(){
  const rows = nxAdhanRows(state.nx.adhan, i => `nxChooseAdhan(${i})`)
    + `<p class="nx-source-box">أسماء المؤذّنين غير مذكورة في ملفات الصوت الأصلية، لذلك تُعرض الأصوات بأرقامها دون أسماء مُخمَّنة.</p>`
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
/* v102 : doua du jour — rotation déterministe dans les douas déjà présentes
   et vérifiées de l'app (content_v84, section dua), aucun texte inventé. */
function nxDuaOfDay(date, list){
  const items = (Array.isArray(list) ? list : ((NX_CONTENT && NX_CONTENT.sections && NX_CONTENT.sections.dua) || []))
    .filter(it=>it && it.text)
    .slice()
    .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(!items.length) return null;
  const d = date instanceof Date ? date : new Date(date || Date.now());
  const dayNumber = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return items[((dayNumber % items.length) + items.length) % items.length];
}
/* v113 : دعاء بعد كل صلاة — 10 à 15 minutes après chacune des 5 prières,
   décalage déterministe par prière, rotation dans les douas vérifiées. */
const NX_DUA_PRAYERS = ['fajr','dhuhr','asr','maghrib','isha'];
const NX_DUA_DELAY_MIN = { fajr:12, dhuhr:11, asr:13, maghrib:10, isha:14 };
function nxDuaDelayMin(key){ return NX_DUA_DELAY_MIN[key] || 12; }
function nxDuaIndexFor(dayNumber, prayerIndex, count){
  if(!count) return 0;
  const v = dayNumber * 5 + prayerIndex;
  return ((v % count) + count) % count;
}
function nxDuaForPrayer(date, prayerKey, list){
  const items = (Array.isArray(list) ? list : ((NX_CONTENT && NX_CONTENT.sections && NX_CONTENT.sections.dua) || []))
    .filter(it=>it && it.text)
    .slice()
    .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(!items.length) return null;
  const d = date instanceof Date ? date : new Date(date || Date.now());
  const dayNumber = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const idx = Math.max(0, NX_DUA_PRAYERS.indexOf(prayerKey));
  return items[nxDuaIndexFor(dayNumber, idx, items.length)];
}
function nxDuaNotifText(dua){
  if(!dua) return '';
  const text = String(dua.text || '').trim();
  const short = text.length > 220 ? text.slice(0, 220).trim() + '…' : text;
  return dua.ref ? short + ' — ' + dua.ref : short;
}
/* v154 : notifications petites organisées pour vrai iPhone/Android.
   Titre clair localisé, قرآني affiché par le téléphone, texte dessous.
   Le texte religieux de la doua reste inchangé, seul le titre est localisé. */
function nxNotifPrayerName(key, fallback, lang){
  const names = {
    fajr:{ar:'الفجر',fr:'Fajr',en:'Fajr'}, dhuhr:{ar:'الظهر',fr:'Dhuhr',en:'Dhuhr'},
    asr:{ar:'العصر',fr:'Asr',en:'Asr'}, maghrib:{ar:'المغرب',fr:'Maghrib',en:'Maghrib'},
    isha:{ar:'العشاء',fr:'Isha',en:'Isha'}
  };
  const l=['ar','fr','en'].includes(lang)?lang:'ar';
  return (names[key] && names[key][l]) || fallback || '';
}
function nxNotifPrayerText(key, fallback, lang){
  const l=['ar','fr','en'].includes(lang)?lang:'ar';
  const name=nxNotifPrayerName(key, fallback, l);
  if(l==='fr') return {title:'L’heure de '+name+' approche', body:'Plus que 5 minutes avant l’adhan de '+name+' — prépare-toi pour la prière'};
  if(l==='en') return {title:name+' prayer is approaching', body:'5 minutes left before the '+name+' adhan — get ready for prayer'};
  return {title:'اقترب وقت صلاة '+name, body:'بقيت ٥ دقائق على أذان '+name+' — استعدّ للصلاة'};
}
function nxNotifAdhanText(key, fallback, lang){
  const l=['ar','fr','en'].includes(lang)?lang:'ar';
  const name=nxNotifPrayerName(key, fallback, l);
  if(l==='fr') return {title:'C’est l’heure de '+name, body:'L’adhan de '+name+' — c’est l’heure de la prière'};
  if(l==='en') return {title:'It is time for '+name, body:'The '+name+' adhan — it is time for prayer'};
  return {title:'حان وقت صلاة '+name, body:'أذان '+name+' — حان وقت الصلاة'};
}
function nxNotifDuaTitle(lang){
  return lang==='fr' ? 'Doua après la prière' : lang==='en' ? 'Dua after prayer' : 'دعاء بعد الصلاة';
}
function nxNotifTestText(lang){
  if(lang==='fr') return {title:'قرآني', body:'Ceci est une notification de test de Qur’ani ✓'};
  if(lang==='en') return {title:'قرآني', body:'This is a test notification from Qur’ani ✓'};
  return {title:'قرآني', body:'هذا إشعار تجريبي من قرآني ✓'};
}
function nxBuildNativeSchedule(now, days){
  const nx = state.nx;
  const from = now || new Date();
  const horizon = days || 8;
  const items = QuranInteraction.buildAdhanSchedule({
    now: from,
    days: horizon,
    prayers: NX_PRAYERS,
    calcDay: (day)=> nxCalcPrayers(day, nx, { calendarDate:true }),
    enabled: (key)=> !!nx.alerts[key],
    mode: (key)=> nx.modes[key] || 'silent',
    track: (key)=> nxPrayerAdhan(key)
  }).map(it=>Object.assign({ kind: 'adhan' }, it));
  const notifs = nx.notifs || {};
  if(notifs.preAdhan){
    // Rappel 5 minutes avant chaque adhan (hors الشروق), mêmes horaires calculés.
    const pre = QuranInteraction.buildAdhanSchedule({
      now: new Date(from.getTime() - 5 * 60000),
      days: horizon,
      prayers: NX_PRAYERS,
      calcDay: (day)=> nxCalcPrayers(day, nx, { calendarDate:true }),
      enabled: (key)=> key !== 'sunrise',
      mode: ()=> 'silent',
      track: ()=> 0
    });
    for(const it of pre){
      const at = it.at - 5 * 60000;
      if(at <= from.getTime()) continue;
      items.push({
        kind: 'pre', key: 'pre:' + it.key, name: it.name, at, mode: 'silent', track: 0,
        title: nxNotifPrayerText(it.key, it.name, nxPushLang()).title,
        body: nxNotifPrayerText(it.key, it.name, nxPushLang()).body
      });
    }
  }
  if(notifs.dua){
    // v113 : une doua 10-15 min après chacune des 5 prières (mêmes horaires
    // calculés que l'écran prière), clés uniques dua:<prière>.
    const duaItems = QuranInteraction.buildAdhanSchedule({
      now: new Date(from.getTime() - 15 * 60000),
      days: horizon,
      prayers: NX_PRAYERS,
      calcDay: (day)=> nxCalcPrayers(day, nx, { calendarDate:true }),
      enabled: (key)=> NX_DUA_PRAYERS.includes(key),
      mode: ()=> 'silent',
      track: ()=> 0
    });
    for(const it of duaItems){
      const at = it.at + nxDuaDelayMin(it.key) * 60000;
      if(at <= from.getTime()) continue;
      const dua = nxDuaForPrayer(new Date(at), it.key);
      if(!dua) break;
      items.push({
        kind: 'dua', key: 'dua:' + it.key, name: 'دعاء بعد كل صلاة', at, mode: 'silent', track: 0,
        title: nxNotifDuaTitle(nxPushLang()),
        body: nxDuaNotifText(dua)
      });
    }
  }
  if(notifs.review && typeof nxGameState === 'function' && typeof nxReviewDueList === 'function'){
    // v148 : notification مراجعة du matin (8 h), nombre de pages dues ce
    // matin-là, projeté sur l'horizon ; replanifié à chaque révision.
    try{
      const g = nxGameState();
      if(typeof getPage === 'function' && typeof nxReviewMigrate === 'function') nxReviewMigrate(g, getPage, from.getTime());
      for(let d = 0; d < horizon; d++){
        const at = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d, 8, 0, 0, 0).getTime();
        if(at <= from.getTime()) continue;
        const notif = (typeof nxReviewNotification === 'function')
          ? nxReviewNotification(nxReviewDueList(g, at), (typeof nxPushLang === 'function' ? nxPushLang() : 'ar'))
          : null;
        if(!notif) continue;
        items.push({
          kind: 'review', key: 'review:' + nxPushDayKey(at), name: 'مراجعة', at, mode: 'silent', track: 0,
          title: notif.title,
          body: notif.body
        });
      }
    }catch(e){}
  }
  items.sort((a,b)=>a.at - b.at);
  return items;
}
function nxSyncNativeSchedule(force){
  const plugin = nxNativePlugin();
  if(!plugin || !state.nx) return;
  if(state.nx.notifs && state.nx.notifs.dua && !NX_CONTENT && typeof nxLoadContent === 'function'){
    nxLoadContent().then(()=>nxSyncNativeSchedule(true)).catch(()=>{});
  }
  try{
    const items = nxBuildNativeSchedule(new Date(), 8);
    const sig = JSON.stringify(items);
    if(!force && sig === nxNativeLastSig) return;
    nxNativeLastSig = sig;
    Promise.resolve(plugin.schedule({ items })).catch(()=>{});
  }catch(e){}
}
/* ---------- Web Push iPhone : notifications même app fermée ----------
   PWA installée sur l'écran d'accueil + serveur séparé (Cloudflare).
   Serveur déployé le 2026-12-31 (Cloudflare gratuit). Si l'URL était vide, aucun appel réseau,
   aucun abonnement, comportement v113 inchangé (local app ouverte ;
   Android natif inchangé). Au déploiement du serveur, remplir l'URL
   ci-dessous (https, sans slash final) : c'est le SEUL endroit à toucher
   côté client. Jamais de Web Push quand le plugin natif Android existe
   (AlarmManager couvre déjà l'app fermée, aucun doublon).
   id + secret aléatoires générés côté client (crypto.getRandomValues),
   stockés dans un localStorage dédié, hors progression et hors export,
   jamais journalisés. */
const NX_PUSH_SERVER_URL = 'https://qurani-push-server.yassinaous.workers.dev';
/* Clé publique VAPID du serveur (publique, sans danger dans le client).
   v116 : embarquée pour appeler pushManager.subscribe() IMMÉDIATEMENT
   dans le geste de l'utilisateur — sur iPhone, attendre un fetch réseau
   (clé) + le chargement des douas avant subscribe() consommait
   l'activation transitoire WebKit et l'abonnement échouait
   (NotAllowedError), alors que la permission était déjà accordée.
   Si la clé serveur tourne, mettre à jour cette constante en même temps. */
const NX_PUSH_VAPID_PUBLIC_KEY = 'BO4cZa5sLCZ-OLQC4-W48ztmmOyTG-V-bXfsvj-4wB7oIfaHFPg7MqvczmM0jBxM4IhQ-wxAoiTl3WNFF5lD8FI';
const NX_PUSH_STORE_KEY = 'qurani_push_v1';
let nxPushLastSyncAt = 0;
let nxPushLastAttemptAt = 0;
let nxPushLastSig = '';
let nxPushLastError = false;
let nxPushLastErrorCode = '';
let nxPushRegistration = null;
let nxPushInFlight = null;
function nxPushBase(deps){
  const raw = (deps && deps.base !== undefined) ? deps.base : NX_PUSH_SERVER_URL;
  return String(raw || '').trim().replace(/\/+$/, '');
}
function nxPushPrefs(){
  const nt = (typeof state !== 'undefined' && state && state.nx && state.nx.notifs) || {};
  return { preAdhan: nt.preAdhan === true, dua: nt.dua === true, review: nt.review === true };
}
function nxPushSupported(){
  try{
    return typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      && typeof window !== 'undefined' && 'Notification' in window
      && ('PushManager' in window || !!window.pushManager);
  }catch(e){ return false; }
}
function nxPushDefaultStorage(){
  try{ return (typeof localStorage !== 'undefined') ? localStorage : null; }catch(e){ return null; }
}
function nxPushDefaultRegistration(){
  if(nxPushRegistration) return Promise.resolve(nxPushRegistration);
  if(typeof navigator === 'undefined' || !('serviceWorker' in navigator)){
    return Promise.reject(new Error('service worker indisponible'));
  }
  return navigator.serviceWorker.ready.then(reg=>{ nxPushRegistration = reg; return reg; });
}
/* Démarre l'abonnement push tout de suite (à appeler dans le geste :
   clic تفعيل الإشعارات / sauvegarde), sans aucun fetch avant subscribe().
   Retourne une promesse d'abonnement, ou null si le contexte ne s'y
   prête pas. Un ancien abonnement lié à une autre clé VAPID
   (InvalidStateError) est coupé puis recréé une fois. */

/* v124 : diagnostic SANS données personnelles envoyé au serveur gratuit
   (POST /debug) : étape, nom + message exacts de l'erreur navigateur,
   booléens de contexte. Trois échecs réels sur iPhone sans qu'on voie
   l'erreur : fini de deviner, on la lira en base. Aucun endpoint, aucun
   secret, aucune coordonnée, aucun titre. Fire-and-forget. */
function nxPushErrorDetail(e){
  if(!e) return '';
  return ((e.name || 'Error') + (e.status ? ' HTTP ' + e.status : '')
    + (e.message ? ': ' + String(e.message).slice(0, 90) : ''));
}
function nxPushDebug(stage, form, err, deps){
  try{
    const env = nxPushEnv(deps);
    if(!env.base || !env.fetchFn) return;
    let keyBytes = null;
    try{ keyBytes = nxPushUrlBase64ToUint8Array(NX_PUSH_VAPID_PUBLIC_KEY); }catch(e){}
    const reg = nxPushRegistration;
    const body = {
      stage: stage, form: form || '',
      name: err ? String(err.name || 'Error').slice(0, 64) : '',
      message: err ? String(err.message || '').slice(0, 200) : '',
      appVersion: (typeof APP_BUILD !== 'undefined' ? APP_BUILD : ''),
      standalone: !!env.standalone,
      permission: env.permission || '',
      hasPushManager: (typeof window !== 'undefined' && 'PushManager' in window),
      hasWindowPushManager: (typeof window !== 'undefined' && !!window.pushManager),
      regActive: !!(reg && reg.active),
      regWaiting: !!(reg && reg.waiting),
      hasController: (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        && !!navigator.serviceWorker.controller),
      keyLen: keyBytes ? keyBytes.length : 0,
      keyFirstByte: keyBytes && keyBytes.length ? keyBytes[0] : 0
    };
    Promise.resolve(env.fetchFn(env.base + '/debug', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })).catch(()=>{});
  }catch(e){}
}
function nxPushWarmRegistration(){
  /* Pré-charge la registration dès l'ouverture / l'affichage des réglages,
     pour que le clic تفعيل الإشعارات puisse appeler subscribe()
     SYNCHRONEMENT, sans aucun await avant (WebKit iOS refuse sinon). */
  try{
    nxPushDefaultRegistration().then(reg=>{
      if(reg && reg.waiting){ try{ reg.waiting.postMessage({ type: 'SKIP_WAITING' }); }catch(e){} }
    }).catch(()=>{});
  }catch(e){}
}
function nxPushStartSubscribe(deps){
  const env = nxPushEnv(deps);
  if(env.native || !env.base || !env.supported || !env.standalone || env.permission !== 'granted') return null;
  const prefs = nxPushPrefs();
  if(!prefs.preAdhan && !prefs.dua && !prefs.review) return null;
  /* v124 : toutes les formes acceptées par WebKit, initiées dans le geste.
     Leçon v122 : si subscribe() REJETTE la forme de clé en levant
     SYNCHRONEMENT (TypeError WebIDL), un .catch() chaîné après
     Promise.resolve(...) ne voit jamais l'erreur et le repli ne part
     pas. Ici chaque tentative est dans un try/catch synchrone + catch
     asynchrone, et on enchaîne la forme suivante immédiatement.
     Ordre : chaîne base64url, Uint8Array, ArrayBuffer, puis
     window.pushManager déclaratif (iOS 18.4+) en Uint8Array puis chaîne.
     On ne continue que sur erreur de format/service (TypeError,
     InvalidAccessError, InvalidCharacterError, NotSupportedError,
     AbortError) ; NotAllowedError (refus) arrête tout. */
  const keyBytes = nxPushUrlBase64ToUint8Array(NX_PUSH_VAPID_PUBLIC_KEY);
  const attemptsFor = (reg)=>{
    const list = [];
    if(reg && reg.pushManager){
      list.push({ form: 'reg-string', pm: reg.pushManager, key: NX_PUSH_VAPID_PUBLIC_KEY });
      list.push({ form: 'reg-uint8', pm: reg.pushManager, key: keyBytes });
      list.push({ form: 'reg-buffer', pm: reg.pushManager, key: keyBytes.buffer.slice(0) });
    }
    const wpm = (typeof window !== 'undefined') ? window.pushManager : null;
    if(wpm && typeof wpm.subscribe === 'function' && (!reg || wpm !== reg.pushManager)){
      list.push({ form: 'window-uint8', pm: wpm, key: keyBytes });
      list.push({ form: 'window-string', pm: wpm, key: NX_PUSH_VAPID_PUBLIC_KEY });
    }
    return list;
  };
  const retryable = (e)=> !!e && ['TypeError', 'InvalidAccessError',
    'InvalidCharacterError', 'NotSupportedError', 'AbortError'].includes(e.name);
  const runAttempts = (reg, index, firstError)=>{
    const attempts = attemptsFor(reg);
    if(index >= attempts.length){
      nxPushDebug('subscribe-error', attempts.length ? attempts[attempts.length - 1].form : 'none', firstError, deps);
      return Promise.reject(firstError || new Error('pushManager indisponible'));
    }
    const att = attempts[index];
    let result;
    try{
      result = att.pm.subscribe({ userVisibleOnly: true, applicationServerKey: att.key });
    }catch(e){
      /* Levée synchrone (format refusé) : forme suivante tout de suite,
         toujours dans le geste. */
      if(retryable(e)) return runAttempts(reg, index + 1, firstError || e);
      nxPushDebug('subscribe-error', att.form, e, deps);
      return Promise.reject(e);
    }
    return Promise.resolve(result).then(sub=>{
      nxPushDebug('subscribe-ok', att.form, null, deps);
      return sub;
    }).catch(e=>{
      if(e && e.name === 'InvalidStateError' && reg && reg.pushManager){
        /* Ancien abonnement lié à une autre clé : le couper, réessayer. */
        return reg.pushManager.getSubscription().then(stale=>{
          nxPushDebug('unsubscribe-stale', att.form, e, deps);
          return stale ? stale.unsubscribe() : true;
        }).then(()=>runAttempts(reg, 0, null));
      }
      if(retryable(e)) return runAttempts(reg, index + 1, firstError || e);
      nxPushDebug('subscribe-error', att.form, e, deps);
      throw e;
    });
  };
  const cached = env.registration || nxPushRegistration;
  if(cached && (cached.pushManager || (typeof window !== 'undefined' && window.pushManager))){
    return runAttempts(cached, 0, null);
  }
  if(typeof window !== 'undefined' && window.pushManager){
    return runAttempts(null, 0, null);
  }
  nxPushWarmRegistration();
  return env.getRegistration().then(reg=>{
    if(!reg || !reg.pushManager){
      const e = new Error('pushManager indisponible');
      nxPushDebug('no-registration', 'none', e, deps);
      throw e;
    }
    return runAttempts(reg, 0, null);
  });
}
/* deps injectables pour les tests ; en production tout vient de l'app. */
function nxPushEnv(deps){
  deps = deps || {};
  return {
    base: nxPushBase(deps),
    native: deps.native !== undefined ? !!deps.native : !!nxNativePlugin(),
    standalone: deps.standalone !== undefined ? !!deps.standalone : nxNotifStandalone(),
    supported: deps.supported !== undefined ? !!deps.supported : nxPushSupported(),
    permission: deps.permission !== undefined ? deps.permission
      : ((typeof window !== 'undefined' && 'Notification' in window) ? Notification.permission : ''),
    /* v125 : fetch DOIT rester lié à window. Extrait tel quel puis
       appelé env.fetchFn(...), Safari lève « Can only call
       Window.fetch on instances of Window » (capture YASS 17:44) :
       subscribe réussissait, le sync serveur mourait, D1 restait à 0. */
    fetchFn: deps.fetchFn || ((typeof window !== 'undefined' && typeof window.fetch === 'function')
      ? window.fetch.bind(window) : null),
    storage: deps.storage !== undefined ? deps.storage : nxPushDefaultStorage(),
    getRegistration: deps.getRegistration || nxPushDefaultRegistration,
    registration: deps.registration || null,
    cryptoObj: deps.cryptoObj || (typeof crypto !== 'undefined' ? crypto : null),
    allowCreate: deps.allowCreate === true,
    subscriptionPromise: deps.subscriptionPromise || null,
    force: deps.force === true,
    now: typeof deps.now === 'number' ? deps.now : Date.now()
  };
}
function nxPushLoadCreds(storage){
  try{
    if(!storage) return null;
    const raw = storage.getItem(NX_PUSH_STORE_KEY);
    if(!raw) return null;
    const c = JSON.parse(raw);
    if(c && typeof c.id === 'string' && c.id && typeof c.secret === 'string' && c.secret) return c;
  }catch(e){}
  return null;
}
function nxPushSaveCreds(storage, creds){
  try{ if(storage) storage.setItem(NX_PUSH_STORE_KEY, JSON.stringify(creds)); }catch(e){}
}
function nxPushClearCreds(storage){
  try{ if(storage) storage.removeItem(NX_PUSH_STORE_KEY); }catch(e){}
}
function nxPushRandomHex(cryptoObj, bytes){
  if(!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') return '';
  const buf = new Uint8Array(bytes);
  cryptoObj.getRandomValues(buf);
  return Array.from(buf, b=>b.toString(16).padStart(2, '0')).join('');
}
function nxPushDayKey(atMs){
  const d = new Date(atMs);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/* id stable et unique jour+type+prière, partagé planning push / tag local. */
function nxPushNotifId(kind, prayerKey, atMs){
  return nxPushDayKey(atMs) + ':' + kind + ':' + prayerKey;
}
/* v159 anti-spam : UNE notification regroupée par prière. Rappel avant,
   adhan et doua de la même prière partagent le même tag court : chacune
   remplace la précédente au lieu de s'empiler (Chrome marquait le site
   « Possible spam »). Tag court sans ':' = Topic push valide (<=32,
   [A-Za-z0-9_-]) : le serveur regroupe aussi les envois en attente. */
function nxNotifGroupTag(kind, prayerKey, atMs){
  const d = new Date(atMs);
  const day = String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  /* v168 : tag distinct par type — la doua ne remplace plus la
     notification adhan (disparue du volet), rappel/adhan/doua restent
     chacun visibles. Tag court sans ':' = Topic push valide. */
  const k = String(kind || 'prayer').replace(/[^A-Za-z0-9_-]/g, '');
  const key = kind === 'review' ? 'review' : kind === 'wird' ? 'wird'
    : k + '-' + String(prayerKey || 'prayer').replace(/[^A-Za-z0-9_-]/g, '');
  return 'q' + day + '-' + key;
}
/* Planning push 7 jours : même source que le natif Android
   (nxBuildNativeSchedule, mêmes horaires calculés, mêmes titres/corps)
   pre + adhan (notification à l'heure exacte) + dua + review.
   iOS ne joue pas l'audio adhan app fermée via Web Push : la
   notification arrive avec le son système, clic = ouvrir l'app. */
function nxBuildPushSchedule(now, days){
  const from = now || new Date();
  return nxBuildNativeSchedule(from, days || 7)
    .filter(it=>it.kind === 'pre' || it.kind === 'adhan' || it.kind === 'dua' || it.kind === 'review')
    .map(it=>{
      const prayerKey = it.kind === 'review' ? 'today' : it.kind === 'adhan' ? String(it.key || '') : (String(it.key || '').split(':')[1] || '');
      const id = nxPushNotifId(it.kind, prayerKey, it.at);
      const kind = (it.kind === 'pre' || it.kind === 'adhan') ? 'prayer' : it.kind;
      const adhanText = it.kind === 'adhan' ? nxNotifAdhanText(prayerKey, it.name, nxPushLang()) : null;
      return { id, at: it.at, title: adhanText ? adhanText.title : (it.title || 'قرآني'), body: adhanText ? adhanText.body : (it.body || ''), url: './?open=' + kind, tag: nxNotifGroupTag(it.kind, prayerKey, it.at), kind, lang: nxPushLang() };
    });
}
/* Signature des entrées qui déterminent le planning. Coordonnées arrondies
   à 3 décimales (~100 m) : le GPS qui bouge de quelques mètres ne change
   pas les horaires et ne doit pas déclencher de sync. */
function nxPushInputSig(endpoint){
  const nx = (typeof state !== 'undefined' && state && state.nx) || {};
  const round = (v)=>Number.isFinite(Number(v)) ? Math.round(Number(v) * 1000) / 1000 : null;
  return JSON.stringify({
    lat: round(nx.lat), lon: round(nx.lon), tz: nx.tzName || '',
    method: nx.method || '', auto: nx.autoMethod !== false, asr: nx.asr || '',
    adjust: nx.adjust || {}, mosque: nx.mosque ? [nx.mosque.name, round(nx.mosque.lat), round(nx.mosque.lon)] : null,
    prefs: nxPushPrefs(), lang: nxPushLang(), endpoint: endpoint || '', alerts: nx.alerts || {}, modes: nx.modes || {}, appVersion: (typeof APP_BUILD !== 'undefined' ? APP_BUILD : ''),
    /* Un sync fait avant le chargement des douas (planning sans dua) ne
       doit pas bloquer le re-sync complet via le throttle signature. */
    duaContent: nxPushPrefs().dua ? ((typeof NX_CONTENT !== 'undefined' && NX_CONTENT) ? 1 : 0) : 1,
    reviewDue: (typeof nxGameState === 'function' && typeof nxReviewDueList === 'function')
      ? nxReviewDueList(nxGameState(), Date.now() + 8 * 86400000).length + ':' +
        Object.keys((nxGameState().review || {})).length : ''
  });
}
function nxPushLang(){
  try{ return (typeof nxLang !== 'undefined' && ['ar', 'fr', 'en'].includes(nxLang)) ? nxLang : 'ar'; }catch(e){ return 'ar'; }
}
function nxPushPayload(creds, subscription, notifications){
  const sub = (subscription && typeof subscription.toJSON === 'function') ? subscription.toJSON() : (subscription || {});
  const keys = sub.keys || {};
  return {
    id: creds.id,
    subscription: { endpoint: sub.endpoint || '', keys: { p256dh: keys.p256dh || '', auth: keys.auth || '' } },
    lang: nxPushLang(),
    prefs: nxPushPrefs(),
    notifications: notifications || []
  };
}
async function nxPushFetch(env, path, opts){
  opts = opts || {};
  if(!env.fetchFn) throw new Error('fetch indisponible');
  const headers = {};
  if(opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if(opts.secret) headers.Authorization = 'Bearer ' + opts.secret;
  const res = await env.fetchFn(env.base + path, {
    method: opts.method || 'POST',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  });
  if(!res || !res.ok){
    const err = new Error('serveur push: ' + (res ? res.status : 'pas de réponse'));
    err.status = res ? res.status : 0;
    throw err;
  }
  try{ return await res.json(); }catch(e){ return {}; }
}
function nxPushUrlBase64ToUint8Array(base64String){
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for(let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
/* Push serveur réellement actif (abonnement synchronisé au moins une fois).
   Sert au statut honnête et à la déduplication du check local. */
function nxPushIsActive(deps){
  const env = nxPushEnv(deps);
  if(env.native || !env.base || env.permission !== 'granted') return false;
  const prefs = nxPushPrefs();
  const nx=(typeof state!=='undefined'&&state&&state.nx)||{}; const adhanOn=Object.values(nx.alerts||{}).some(Boolean);
  if(!prefs.preAdhan && !prefs.dua && !prefs.review && !adhanOn) return false;
  const creds = nxPushLoadCreds(env.storage);
  return !!(creds && creds.active === true);
}
const NX_PUSH_STATUS = {
  'active': 'إشعارات التطبيق المغلق: مفعّلة ✓ (تصل حتى والتطبيق مغلق)',
  'pending-server': 'إشعارات التطبيق المغلق: غير مفعّلة بعد — تعمل الإشعارات الآن والتطبيق مفتوح فقط',
  'waiting': 'إشعارات التطبيق المغلق: لم تُفعَّل بعد — اضغط «تفعيل الإشعارات» مرة واحدة',
  'off': 'إشعارات التطبيق المغلق: متوقفة — فعّل منبّه قبل الأذان أو دعاء بعد كل صلاة ثم احفظ',
  'unavailable': 'إشعارات التطبيق المغلق: غير متاحة هنا — تعمل الإشعارات والتطبيق مفتوح فقط',
  'error': 'إشعارات التطبيق المغلق: لم تُفعَّل بعد — اضغط «تفعيل الإشعارات» مرة واحدة'
};
function nxPushStatusKind(env){
  env = env || {};
  if(env.native) return 'hidden';
  if(!env.prefsOn) return 'off';
  if(!env.base) return 'pending-server';
  if(env.active) return 'active';
  if(!env.supported || !env.standalone) return 'unavailable';
  if(env.permission === 'denied') return 'hidden';
  if(env.lastError) return 'error';
  return 'waiting';
}
/* Synchronise l'abonnement + le planning 8 jours avec le serveur.
   Création d'abonnement seulement sur geste explicite (allowCreate :
   تفعيل الإشعارات / sauvegarde des réglages) ; démarrage et refresh ne
   font que re-synchroniser un abonnement existant, avec throttle.
   N'échoue jamais bruyamment : les notifications locales app ouverte
   continuent dans tous les cas. */
async function nxPushSyncNow(deps){
  const env = nxPushEnv(deps);
  if(env.native) return { status: 'native' };
  if(!env.base) return { status: 'no-server' };
  const prefs = nxPushPrefs();
  if(!prefs.preAdhan && !prefs.dua && !prefs.review){
    if(env.force || nxPushLoadCreds(env.storage)) return nxPushUnsubscribe(deps);
    return { status: 'off' };
  }
  if(!env.supported || !env.standalone || env.permission !== 'granted'){
    return { status: 'unavailable' };
  }
  if(nxPushInFlight){
    /* v124 : un sync de démarrage (sans création) en vol ne doit pas
       avaler le geste d'activation : on enchaîne après lui. */
    if(env.subscriptionPromise || env.allowCreate){
      return nxPushInFlight.catch(()=>{}).then(()=>nxPushSyncNow(deps));
    }
    return nxPushInFlight;
  }
  /* Throttle des refresh (30 s) : sauf si les entrées du planning ont
     changé (ville, méthode, langue…) — un changement part tout de suite. */
  if(!env.force && nxPushLastAttemptAt && (env.now - nxPushLastAttemptAt) < 30 * 60000){
    const creds0 = nxPushLoadCreds(env.storage);
    if(creds0 && creds0.active === true && creds0.sig === nxPushInputSig(creds0.endpoint || '')){
      return { status: 'skipped' };
    }
  }
  nxPushLastAttemptAt = env.now;
  nxPushInFlight = (async ()=>{
    try{
      const reg = await env.getRegistration();
      let subscription = env.subscriptionPromise
        ? await env.subscriptionPromise
        : await reg.pushManager.getSubscription();
      if(!subscription && !env.allowCreate) return { status: 'waiting' };
      const notifications = nxBuildPushSchedule(new Date(env.now), 8);
      /* Budget gratuit multi-utilisateurs : pas de sync à chaque ouverture.
         Signature des ENTRÉES du planning (ville/méthode/prefs/langue/
         endpoint, GPS arrondi pour éviter le jitter) + dernier sync
         persistés dans l'enregistrement local. Si rien n'a changé et
         qu'il reste plus de 48 h de planning côté serveur (horizon 8 j),
         aucun appel réseau. Resync si changement ou horizon < 48 h :
         en usage régulier, environ 1 sync par utilisateur tous les 6 j. */
      const inputSig = nxPushInputSig(subscription ? subscription.endpoint : '');
      const existingCreds = nxPushLoadCreds(env.storage);
      /* Horizon restant côté serveur = fin du planning du DERNIER sync
         (persistée), pas celle du planning reconstruit (toujours ~8 j). */
      const remainingMs = (existingCreds && existingCreds.horizonEnd)
        ? existingCreds.horizonEnd - env.now : 0;
      if(subscription && existingCreds && existingCreds.active === true
          && existingCreds.sig === inputSig && remainingMs > 48 * 3600000){
        nxPushLastSyncAt = Math.max(nxPushLastSyncAt, existingCreds.lastSyncAt || 0);
        nxPushLastSig = inputSig;
        return { status: 'active', skipped: true };
      }
      let created = !!env.subscriptionPromise;
      if(!subscription){
        /* Repli hors geste (refresh) : clé embarquée d'abord, fetch seulement
           si elle était vide. */
        let publicKey = NX_PUSH_VAPID_PUBLIC_KEY;
        if(!publicKey){
          const vapid = await nxPushFetch(env, '/vapid-public-key', { method: 'GET' });
          publicKey = vapid && vapid.publicKey;
        }
        if(!publicKey) throw new Error('clé VAPID manquante');
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: nxPushUrlBase64ToUint8Array(publicKey)
        });
        created = true;
      }
      let creds = nxPushLoadCreds(env.storage);
      if(!creds){
        const id = nxPushRandomHex(env.cryptoObj, 16);
        const secret = nxPushRandomHex(env.cryptoObj, 32);
        if(!id || !secret) throw new Error('crypto indisponible');
        creds = { id, secret, active: false };
        /* Sauvegardé avant le POST : un échec réseau réessaiera avec la
           même identité au lieu de créer des enregistrements orphelins. */
        nxPushSaveCreds(env.storage, creds);
      }
      const payload = nxPushPayload(creds, subscription, notifications);
      if(!payload.subscription.endpoint || !payload.subscription.keys.p256dh || !payload.subscription.keys.auth){
        throw new Error('abonnement incomplet');
      }
      try{
        await nxPushFetch(env, created ? '/subscribe' : '/sync', { secret: creds.secret, body: payload });
      }catch(err){
        if(!created && err && err.status === 404){
          /* Le serveur a perdu l'enregistrement : ré-abonner une fois. */
          await nxPushFetch(env, '/subscribe', { secret: creds.secret, body: payload });
        }else throw err;
      }
      creds.active = true;
      creds.endpoint = subscription.endpoint || '';
      creds.sig = nxPushInputSig(subscription.endpoint);
      creds.lastSyncAt = env.now;
      creds.horizonEnd = notifications.length ? notifications[notifications.length - 1].at : env.now;
      nxPushSaveCreds(env.storage, creds);
      nxPushLastSyncAt = env.now;
      nxPushLastSig = creds.sig;
      nxPushLastError = false;
      nxPushLastErrorCode = '';
      nxPushDebug('sync-ok', created ? 'subscribe' : 'sync', null, deps);
      return { status: 'active' };
    }catch(e){
      nxPushLastError = true;
      nxPushLastErrorCode = nxPushErrorDetail(e);
      nxPushDebug('sync-error', '', e, deps);
      return { status: 'error', code: nxPushLastErrorCode };
    }finally{
      nxPushInFlight = null;
    }
  })();
  return nxPushInFlight;
}
/* Les deux interrupteurs coupés (ou désactivation) : prévenir le serveur,
   couper l'abonnement local, effacer id+secret. Best effort côté serveur :
   l'intention de l'utilisateur prime, l'enregistrement orphelin sera purgé
   par le serveur quand l'envoi vers l'abonnement mort échouera. */
async function nxPushUnsubscribe(deps){
  const env = nxPushEnv(deps);
  if(env.native) return { status: 'native' };
  /* Ne jamais laisser un sync en vol recréer l'abonnement après coupure. */
  if(nxPushInFlight){ try{ await nxPushInFlight; }catch(e){} }
  const creds = nxPushLoadCreds(env.storage);
  let subscription = null;
  try{
    const reg = await env.getRegistration();
    subscription = (reg && reg.pushManager) ? await reg.pushManager.getSubscription() : null;
  }catch(e){}
  if(env.base && creds){
    try{ await nxPushFetch(env, '/unsubscribe', { secret: creds.secret, body: { id: creds.id } }); }catch(e){}
  }
  try{ if(subscription) await subscription.unsubscribe(); }catch(e){}
  nxPushClearCreds(env.storage);
  nxPushLastSig = '';
  nxPushLastSyncAt = 0;
  nxPushLastError = false;
  nxPushLastErrorCode = '';
  return { status: 'off' };
}
async function nxPushSendTest(deps){
  const env = nxPushEnv(deps);
  if(env.native || !env.base) return false;
  const creds = nxPushLoadCreds(env.storage);
  if(!creds || creds.active !== true) return false;
  try{
    await nxPushFetch(env, '/test', { secret: creds.secret, body: { id: creds.id } });
    return true;
  }catch(e){
    /* Enregistrement perdu côté serveur : marquer inactif pour que le
       statut redevienne honnête et que la prochaine activation re-sync
       (sinon le throttle signature+horizon empêcherait la réparation). */
    if(e && e.status === 404){
      creds.active = false;
      nxPushSaveCreds(env.storage, creds);
    }
    return false;
  }
}
/* Point d'entrée commun de tous les re-plannings (démarrage, ville,
   méthode, mosquée, langue, réglages, refresh) : natif Android OU Web
   Push selon le contexte, jamais les deux. */
function nxSyncSchedules(force, opts){
  if(typeof state === 'undefined' || !state || !state.nx) return Promise.resolve({ status: 'off' });
  if(nxNativePlugin()){
    if(state.nx.notifs && state.nx.notifs.dua && !NX_CONTENT && typeof nxLoadContent === 'function'){
      nxLoadContent().then(()=>nxSyncNativeSchedule(true)).catch(()=>{});
    }
    nxSyncNativeSchedule(force);
    return Promise.resolve({ status: 'native' });
  }
  const syncOpts = Object.assign({}, opts || {}, { force: !!force });
  /* Push : attendre les douas avant de synchroniser, sinon le planning
     partirait sans dua et le throttle signature bloquerait la correction. */
  if(state.nx.notifs && state.nx.notifs.dua && !NX_CONTENT && typeof nxLoadContent === 'function'){
    return nxLoadContent()
      .then(()=>nxPushSyncNow(syncOpts))
      .catch(()=>nxPushSyncNow(syncOpts));
  }
  return nxPushSyncNow(syncOpts);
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
    nxSyncSchedules(true);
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
/* v154 : belles notifications PETITES et compactes, corrigées sur vrai
   téléphone : logo officiel 512 entier, grand et net à gauche, sans le
   rognage de l'ancien artwork livre ; titre clair, قرآني, texte dessous.
   iOS affiche l'icône de l'app installée ; Android utilise cette icône. */
const NX_NOTIF_ICON = 'icons/qurani-logo-512-v105.png';
function nxNotifModern(kind, lang){
  const l = ['ar','fr','en'].includes(lang) ? lang : 'ar';
  const open = {
    review: l==='fr' ? 'Ouvrir la révision' : l==='en' ? 'Open review' : 'افتح المراجعة',
    prayer: l==='fr' ? 'Ouvrir la prière' : l==='en' ? 'Open prayer' : 'افتح الصلاة',
    dua: l==='fr' ? 'Ouvrir le doua' : l==='en' ? 'Open dua' : 'افتح الدعاء',
    wird: l==='fr' ? 'Ouvrir mon wird' : l==='en' ? 'Open my wird' : 'افتح وردي',
    test: l==='fr' ? 'Ouvrir قرآني' : l==='en' ? 'Open Qur\'ani' : 'افتح قرآني'
  }[kind] || (l==='fr' ? 'Ouvrir' : l==='en' ? 'Open' : 'افتح');
  const later = l==='fr' ? 'Plus tard' : l==='en' ? 'Later' : 'لاحقاً';
  return {
    /* v166 demande YASS : vibration ET son sur toutes les notifications locales/test */
    vibrate: [200,100,200], silent: false,
    icon: new URL(NX_NOTIF_ICON, location.href).href,
    dir: l === 'ar' ? 'rtl' : 'ltr', lang: l,
    data: { url: './?open=' + (kind || 'home'), kind: kind || 'home' }
  };
}
function nxNotifCleanText(value){
  return String(value || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|dev|app|fr)(?:\/\S*)?/gi, '')
    .replace(/\s{2,}/g, ' ').trim();
}
function nxShowWebNotification(title, body, tag, kind, extra){
  if(!('Notification' in window) || Notification.permission !== 'granted') return;
  extra = extra || {};
  /* v159 anti-doublon onglet Chrome / app installée : la notification
     locale ne part que depuis l'app installée (standalone), style
     capture YASS (logo قرآني à gauche, titre, texte dessous, sans
     Chrome ni lien). Dans un onglet Chrome, Android affiche « Chrome »
     + l'adresse et doublait celle de l'app installée : toast seulement
     (géré par l'appelant). Le bouton test explicite force l'envoi. */
  if(!extra.force && typeof nxNotifStandalone === 'function' && !nxNotifStandalone()) return;
  /* Verrou anti-doublon entre contextes même origine (onglet + app) :
     premier arrivé affiche, les autres se taisent 10 minutes. */
  if(extra.claim){
    try{
      const k = 'qurani-notif-claim:' + extra.claim;
      const prev = Number(localStorage.getItem(k) || 0);
      if(prev && Date.now() - prev < 10 * 60000) return;
      localStorage.setItem(k, String(Date.now()));
    }catch(e){}
  }
  const lang = (typeof nxPushLang === 'function' ? nxPushLang() : 'ar');
  const opts = Object.assign({ body: nxNotifCleanText(body) }, nxNotifModern(kind, lang));
  title = nxNotifCleanText(title) || 'قرآني';
  if(tag){ opts.tag = tag; opts.renotify = extra.renotify !== false; }
  try{
    navigator.serviceWorker.ready.then(reg=>reg.showNotification(title, opts)).catch(()=>new Notification(title, opts));
  }catch(e){ try{ new Notification(title, opts); }catch(_){} }
}
function nxCheckNotifReminders(now, prayers){
  // Web/PWA uniquement (le natif Android planifie via AlarmManager) :
  // rappel 5 min avant l'adhan + doua du jour, app ouverte.
  const nx = state.nx;
  const notifs = nx.notifs || {};
  if(nxNativePlugin()) return;
  /* Déduplication push/local : si le push serveur est actif, le serveur
     envoie le même pre/dua app fermée ou ouverte. Le check local garde
     donc le même tag (id jour+type+prière) avec renotify:false — la
     seconde notification remplace la première au lieu de doubler — et
     n'affiche pas de toast en plus. Filet de sécurité : si le push est
     retardé (hors ligne), l'app ouverte montre quand même le rappel. */
  const pushActive = nxPushIsActive();
  const today = todayStr();
  const fireOnce = (key)=>{
    if(nx.fired[key]) return false;
    nx.fired[key] = true;
    if(Object.keys(nx.fired).length > 60) nx.fired = { [key]: true };
    saveState();
    return true;
  };
  if(notifs.preAdhan){
    for(const p of NX_PRAYERS){
      if(p.key === 'sunrise') continue;
      const t = prayers[p.key];
      if(!t || !Number.isFinite(t.ts)) continue;
      const dueAt = t.ts - 5 * 60000;
      if(now.getTime() < dueAt || now.getTime() > dueAt + 2 * 60000) continue;
      if(!fireOnce(today + ':pre:' + p.key)) continue;
      const prayerText = nxNotifPrayerText(p.key, p.name, nxPushLang());
      const msg = prayerText.body;
      if(!pushActive) nxShowWebNotification(prayerText.title, msg, nxNotifGroupTag('pre', p.key, dueAt), 'prayer', { claim: nxPushNotifId('pre', p.key, dueAt) });
      if(!pushActive) showToast(msg);
    }
  }
  if(notifs.review && typeof nxGameState === 'function' && typeof nxReviewDueList === 'function'){
    const dueAt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0, 0).getTime();
    if(now.getTime() >= dueAt && now.getTime() <= dueAt + 2 * 60000){
      const notif = (typeof nxReviewNotification === 'function')
        ? nxReviewNotification(nxReviewDueList(nxGameState(), now.getTime()), nxPushLang())
        : null;
      if(notif && fireOnce(today + ':review:today')){
        if(!pushActive) nxShowWebNotification(notif.title, notif.body, nxNotifGroupTag('review', 'today', dueAt), 'review', { claim: nxPushNotifId('review', 'today', dueAt) });
        if(!pushActive) showToast(notif.title + ' — ' + notif.body);
      }
    }
  }
  if(notifs.dua){
    // v113 : doua 10-15 min après chaque prière, fenêtre de 2 min seulement
    // (aucun rattrapage en rafale à la réouverture), clé jour+prière.
    for(const p of NX_PRAYERS){
      if(!NX_DUA_PRAYERS.includes(p.key)) continue;
      const t = prayers[p.key];
      if(!t || !Number.isFinite(t.ts)) continue;
      const dueAt = t.ts + nxDuaDelayMin(p.key) * 60000;
      if(now.getTime() < dueAt || now.getTime() > dueAt + 2 * 60000) continue;
      const show = ()=>{
        const dua = nxDuaForPrayer(now, p.key);
        if(!dua) return;
        if(!fireOnce(today + ':dua:' + p.key)) return;
        if(!pushActive) nxShowWebNotification(nxNotifDuaTitle(nxPushLang()), nxDuaNotifText(dua), nxNotifGroupTag('dua', p.key, dueAt), 'dua', { claim: nxPushNotifId('dua', p.key, dueAt) });
        if(!pushActive) showToast(nxNotifDuaTitle(nxPushLang()));
      };
      if(NX_CONTENT) show();
      else if(typeof nxLoadContent === 'function') nxLoadContent().then(show).catch(()=>{});
    }
  }
}
/* v110 : état réel des notifications, visible dans les réglages.
   iPhone : l'entrée قرآني n'apparaît dans Réglages > Notifications
   qu'après une première demande depuis l'app installée sur l'écran
   d'accueil (PWA standalone) ; dans Safari, Notification est absent. */
function nxNotifIsIOS(){
  try{
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }catch(e){ return false; }
}
function nxNotifStandalone(){
  try{
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }catch(e){ return false; }
}
function nxNotifStatusKind(env){
  env = env || {};
  if(env.native) return env.nativePermission === 'granted' ? 'native-granted' : 'native-prompt';
  if(!env.supported) return env.ios && !env.standalone ? 'ios-safari' : 'unsupported';
  if(env.permission === 'granted') return 'granted';
  if(env.permission === 'denied') return 'denied';
  return 'default';
}
function nxNotifEnv(nativePermission){
  return {
    native: !!nxNativePlugin(),
    nativePermission: nativePermission || '',
    supported: 'Notification' in window,
    permission: ('Notification' in window) ? Notification.permission : '',
    ios: nxNotifIsIOS(),
    standalone: nxNotifStandalone()
  };
}
const NX_NOTIF_STATUS = {
  'granted': 'إذن الإشعارات من الهاتف: مفعّلة ✓',
  'default': 'حالة الإشعارات: لم تُطلب بعد — اضغط «تفعيل الإشعارات»',
  'denied': 'حالة الإشعارات: مرفوضة — فعّلها من إعدادات الهاتف > الإشعارات > قرآني',
  'ios-safari': 'الإشعارات غير متاحة هنا: أضف التطبيق إلى الشاشة الرئيسية ثم افتحه من أيقونته، وبعدها فعّل الإشعارات من هنا.',
  'unsupported': 'الإشعارات غير متاحة في هذا المتصفح.',
  'native-granted': 'حالة الإشعارات: مفعّلة في تطبيق أندرويد ✓',
  'native-prompt': 'حالة الإشعارات: لم تُفعَّل بعد في تطبيق أندرويد — اضغط «تفعيل الإشعارات»'
};
function nxRefreshNotifStatus(nativePermission){
  nxPushWarmRegistration();
  const statusEl = document.getElementById('nxNotifStatus');
  const testBtn = document.getElementById('nxNotifTestBtn');
  const helpEl = document.getElementById('nxNotifHelp');
  if(!statusEl) return;
  const plugin = nxNativePlugin();
  if(plugin && nativePermission === undefined && typeof plugin.getStatus === 'function'){
    Promise.resolve(plugin.getStatus()).then(st=>nxRefreshNotifStatus((st && st.notifications) || 'prompt')).catch(()=>nxRefreshNotifStatus('prompt'));
    return;
  }
  const kind = nxNotifStatusKind(nxNotifEnv(nativePermission));
  statusEl.textContent = NX_NOTIF_STATUS[kind] || '';
  if(testBtn) testBtn.style.display = (kind === 'granted' || kind === 'native-granted') ? '' : 'none';
  /* Ligne push honnête : local app ouverte vs app fermée actif / en
     attente serveur / en attente d'activation. Cachée en natif Android
     (déjà couvert app fermée) et quand la permission est refusée. */
  const pushEl = document.getElementById('nxPushStatus');
  const prefs = nxPushPrefs();
  const pushKind = nxPushStatusKind({
    native: !!plugin,
    base: nxPushBase(),
    prefsOn: prefs.preAdhan || prefs.dua || prefs.review,
    active: nxPushIsActive(),
    supported: nxPushSupported(),
    standalone: nxNotifStandalone(),
    permission: ('Notification' in window) ? Notification.permission : '',
    lastError: nxPushLastError
  });
  if(pushEl){
    pushEl.textContent = (NX_PUSH_STATUS[pushKind] || '')
      + (pushKind === 'error' && nxPushLastErrorCode ? ' (' + nxPushLastErrorCode + ')' : '');
    pushEl.style.display = pushKind === 'hidden' ? 'none' : '';
  }
  const scopeEl = document.getElementById('nxNotifScopeHelp');
  if(scopeEl){
    scopeEl.textContent = 'تصل الإشعارات والتطبيق مغلق أيضاً: في أندرويد، وفي آيفون بعد إضافة التطبيق إلى الشاشة الرئيسية وتفعيل الإشعارات. الأدعية من أدعية التطبيق الموثقة بمصدرها.';
  }
  if(helpEl){
    helpEl.textContent = (kind === 'denied' || kind === 'ios-safari')
      ? 'لا يظهر قرآني في إعدادات الإشعارات إلا بعد أول طلب من داخل التطبيق المثبّت على الشاشة الرئيسية.'
      : '';
    helpEl.style.display = helpEl.textContent ? '' : 'none';
  }
  return kind;
}
async function nxEnableNotifications(){
  const plugin = nxNativePlugin();
  if(plugin && typeof plugin.requestNotificationPermission === 'function'){
    try{ await plugin.requestNotificationPermission(); }catch(e){}
    setTimeout(()=>nxRefreshNotifStatus(), 600);
    return;
  }
  const kind = nxNotifStatusKind(nxNotifEnv());
  if(kind === 'ios-safari' || kind === 'unsupported'){
    nxRefreshNotifStatus();
    showToast(NX_NOTIF_STATUS[kind]);
    return;
  }
  if(kind === 'denied'){
    nxRefreshNotifStatus();
    showToast('الإشعارات مرفوضة — فعّلها من إعدادات الهاتف > الإشعارات > قرآني');
    return;
  }
  /* v121 : subscribe() part EN PREMIER, synchronement dans le geste.
     Il demande lui-même la permission si elle n'est pas encore donnée ;
     appeler requestPermission() avant consommait l'activation WebKit et
     faisait échouer l'inscription app fermée. */
  const prefs = nxPushPrefs();
  let subscriptionPromise = null;
  if(prefs.preAdhan || prefs.dua || prefs.review){
    subscriptionPromise = nxPushStartSubscribe({ permission: 'granted' });
  }
  let perm = Notification.permission;
  if(subscriptionPromise){
    await nxSyncSchedules(true, { allowCreate: true, subscriptionPromise }).catch(()=>{});
    perm = Notification.permission;
  }else if(perm === 'default'){
    try{ perm = await Notification.requestPermission(); }catch(e){}
  }
  nxRefreshNotifStatus();
  const pushPartial = perm === 'granted' && (prefs.preAdhan || prefs.dua || prefs.review)
    && !!nxPushBase() && !nxPushIsActive();
  showToast(perm === 'granted'
    ? (pushPartial ? 'إشعارات التطبيق المغلق لم تُفعَّل بعد — أعد المحاولة' + (nxPushLastErrorCode ? ' (' + nxPushLastErrorCode + ')' : '') : 'تم تفعيل الإشعارات ✓')
    : perm === 'denied' ? 'الإشعارات مرفوضة — فعّلها من إعدادات الهاتف > الإشعارات > قرآني'
    : 'لم تُفعَّل الإشعارات بعد');
}
async function nxSendTestNotification(){
  const plugin = nxNativePlugin();
  if(plugin && typeof plugin.testAdhan === 'function'){
    try{ await plugin.testAdhan({}); showToast('سيُشغَّل الأذان التجريبي'); }catch(e){}
    return;
  }
  if(!('Notification' in window) || Notification.permission !== 'granted'){
    nxRefreshNotifStatus();
    showToast('لم تُفعَّل الإشعارات بعد');
    return;
  }
  /* v121 : si l'abonnement app fermée n'existe pas encore, ce bouton le
     crée d'abord (subscribe synchrone dans le geste) puis envoie le test
     par le serveur : c'est la preuve app fermée, pas un test local. */
  const prefs = nxPushPrefs();
  if(!nxPushIsActive() && (prefs.preAdhan || prefs.dua || prefs.review) && nxPushBase()){
    const subscriptionPromise = nxPushStartSubscribe();
    await nxSyncSchedules(true, { allowCreate: true, subscriptionPromise }).catch(()=>{});
    nxRefreshNotifStatus();
    if(!nxPushIsActive()){
      showToast('إشعارات التطبيق المغلق لم تُفعَّل بعد — أعد المحاولة' + (nxPushLastErrorCode ? ' (' + nxPushLastErrorCode + ')' : ''));
      return;
    }
  }
  let serverFailed = false;
  if(nxPushIsActive()){
    if(await nxPushSendTest()){ showToast('تم إرسال الإشعار التجريبي ✓'); nxRefreshNotifStatus(); return; }
    serverFailed = true;
  }
  const testText = nxNotifTestText(nxPushLang());
  const opts = Object.assign({ body:testText.body, tag:'q-test', renotify:true }, nxNotifModern('test', nxPushLang()));
  try{
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(testText.title, opts);
  }catch(e){
    try{ new Notification(testText.title, opts); }catch(_){}
  }
  showToast(serverFailed ? 'تعذّر الإرسال عبر الخادم — أُرسل إشعار محلي بدلاً منه' : 'تم إرسال الإشعار التجريبي ✓');
  if(serverFailed) nxRefreshNotifStatus();
}
/* v123 : les interrupteurs verts SONT l'activation (demande YASS).
   Allumer منبّه قبل الأذان / دعاء بعد كل صلاة = autorisation +
   abonnement app fermée + sync, immédiatement dans le geste, sans
   bouton valider. Éteindre les deux = désabonnement. */
function nxNotifToggleChanged(){
  if(!state.nx) return;
  const pre = document.getElementById('nxNotifPreAdhan');
  const dua = document.getElementById('nxNotifDua');
  const rev = document.getElementById('nxNotifReview');
  state.nx.notifs = { preAdhan: !!(pre && pre.checked), dua: !!(dua && dua.checked), review: !!(rev && rev.checked) };
  saveState();
  const enabling = state.nx.notifs.preAdhan || state.nx.notifs.dua || state.nx.notifs.review;
  if(!enabling){
    nxSyncSchedules(true, { allowCreate: false }).catch(()=>{});
    showToast('تم إيقاف هذه الإشعارات');
    nxRefreshNotifStatus();
    return;
  }
  nxActivateNotificationsFromGesture();
}
/* Activation complète dans le geste courant : subscribe() synchrone
   d'abord (il demande la permission lui-même), puis sync serveur. */
function nxActivateNotificationsFromGesture(){
  const plugin = nxNativePlugin();
  if(plugin){
    if(typeof plugin.requestNotificationPermission === 'function'){
      Promise.resolve(plugin.requestNotificationPermission()).catch(()=>{});
    }
    nxSyncSchedules(true);
    setTimeout(()=>nxRefreshNotifStatus(), 600);
    showToast('تم تفعيل الإشعارات ✓');
    return;
  }
  const kind = nxNotifStatusKind(nxNotifEnv());
  if(kind === 'ios-safari' || kind === 'unsupported' || kind === 'denied'){
    nxRefreshNotifStatus();
    showToast(NX_NOTIF_STATUS[kind]);
    return;
  }
  const subscriptionPromise = nxPushStartSubscribe({ permission: 'granted' });
  if(!subscriptionPromise && typeof nxEnableNotifications === 'function'){
    // Navigateur non installé : pas de push fermé, mais la fenêtre
    // native d'autorisation doit quand même s'afficher (notifications locales).
    nxEnableNotifications().then(()=>nxRefreshNotifStatus()).catch(()=>{});
    return;
  }
  nxSyncSchedules(true, { allowCreate: true, subscriptionPromise }).catch(()=>{}).then(()=>{
    nxRefreshNotifStatus();
    const perm = ('Notification' in window) ? Notification.permission : '';
    showToast(perm === 'granted' && nxPushIsActive() ? 'تم تفعيل الإشعارات ✓'
      : perm === 'denied' ? 'الإشعارات مرفوضة — فعّلها من إعدادات الهاتف > الإشعارات > قرآني'
      : 'إشعارات التطبيق المغلق لم تُفعَّل بعد — أعد المحاولة' + (nxPushLastErrorCode ? ' (' + nxPushLastErrorCode + ')' : ''));
  });
}
/* v126 : autorisation NATIVE du téléphone, comme les vraies apps
   (demande YASS : « comme l'origine du téléphone »). Plus aucun panneau
   personnalisé : au premier appui de la personne dans l'app installée,
   subscribe() part directement et c'est la fenêtre système
   « Autorisez-vous قرآني à vous envoyer des notifications ?
   Refuser / Autoriser » qui s'affiche. Apple/Android exigent un geste,
   donc on arme un écouteur de clic unique, en capture passive : on ne
   bloque rien (aucun preventDefault/stopPropagation), la navigation et
   les boutons du premier appui fonctionnent normalement, la fenêtre
   native arrive en parallèle. Interrupteurs منبّه/دعاء allumés par
   défaut (core.js). Refus ou fenêtre écartée = mémorisé, aucun
   harcèlement ; réactivation ensuite via les boutons verts des
   paramètres. Jamais en Safari non installé, ni natif Android (APK),
   ni si déjà abonné/refusé. Permission déjà accordée + abonnement
   navigateur présent = réparation automatique v125 sans fenêtre ;
   accordée sans abonnement = premier appui inscrit en silence. */
const NX_NOTIF_NATIVE_KEY = 'qurani_notif_panel_dismissed';
let nxNotifNativeArmed = false;
function nxNotifNativeShouldArm(env){
  env = env || {};
  if(env.native || !env.standalone || !env.supported || !env.base) return false;
  if(env.active || env.hasSubscription || env.permission === 'denied' || env.dismissed) return false;
  if(!env.prefsOn) return false;
  return env.permission === 'default' || env.permission === 'granted';
}
function nxNotifNativeEnv(){
  const prefs = nxPushPrefs();
  return {
    native: !!nxNativePlugin(), standalone: nxNotifStandalone(),
    supported: nxPushSupported(), base: nxPushBase(),
    active: nxPushIsActive(),
    permission: ('Notification' in window) ? Notification.permission : '',
    prefsOn: prefs.preAdhan || prefs.dua || prefs.review,
    dismissed: !!(nxPushDefaultStorage() && nxPushDefaultStorage().getItem(NX_NOTIF_NATIVE_KEY))
  };
}
function nxArmNativeNotifPrompt(){
  try{
    if(typeof document === 'undefined' || typeof window === 'undefined' || nxNotifNativeArmed) return;
    const env = nxNotifNativeEnv();
    if(!nxNotifNativeShouldArm(env)) return;
    nxPushWarmRegistration();
    if(env.permission === 'granted' && !env.active){
      /* v125 : abonnement navigateur déjà créé = sync serveur tout
         seul, aucune fenêtre. Sans abonnement, on arme le premier
         appui pour inscrire dans un geste (exigence WebKit). */
      nxPushDefaultRegistration()
        .then(reg=> (reg && reg.pushManager) ? reg.pushManager.getSubscription() : null)
        .then(sub=>{
          if(sub){ nxSyncSchedules(true).catch(()=>{}); return; }
          nxNotifNativeListen();
        })
        .catch(()=>nxNotifNativeListen());
      return;
    }
    nxNotifNativeListen();
  }catch(e){}
}
function nxNotifNativeListen(){
  if(nxNotifNativeArmed || typeof window === 'undefined') return;
  nxNotifNativeArmed = true;
  window.addEventListener('click', nxNativeNotifFirstGesture, { capture: true, passive: true });
}
function nxNativeNotifFirstGesture(ev){
  /* Les interrupteurs verts et les boutons des paramètres déclenchent
     déjà l'activation eux-mêmes : ne pas doubler, rester armé pour
     l'appui suivant si la personne éteint tout. */
  const t = ev && ev.target;
  if(t && typeof t.closest === 'function'
      && t.closest('#nxNotifPreAdhan, #nxNotifDua, #nxNotifReview, #nxNotifTestBtn, [onclick*="nxEnableNotifications"]')){
    return;
  }
  window.removeEventListener('click', nxNativeNotifFirstGesture, { capture: true });
  nxNotifNativeArmed = false;
  /* Une seule demande automatique, quel que soit le résultat :
     Autoriser = inscrit, Refuser/écarter = on ne redemande plus. */
  try{ const st = nxPushDefaultStorage(); if(st) st.setItem(NX_NOTIF_NATIVE_KEY, '1'); }catch(e){}
  if(!nxNotifNativeShouldArm(Object.assign(nxNotifNativeEnv(), { dismissed: false }))) return;
  nxActivateNotificationsFromGesture();
}
async function nxSaveNotifSettings(){
  if(!state.nx) return;
  const pre = document.getElementById('nxNotifPreAdhan');
  const dua = document.getElementById('nxNotifDua');
  const rev = document.getElementById('nxNotifReview');
  state.nx.notifs = {
    preAdhan: !!(pre && pre.checked),
    dua: !!(dua && dua.checked),
    review: !!(rev && rev.checked)
  };
  saveState();
  const enabling = state.nx.notifs.preAdhan || state.nx.notifs.dua || state.nx.notifs.review;
  /* v116 : subscribe() démarre dans le geste, avant tout réseau. */
  const subscriptionPromise = enabling ? nxPushStartSubscribe() : null;
  /* Geste explicite : natif Android ou création/sync push selon contexte ;
     les deux interrupteurs coupés désabonnent le push (serveur + local). */
  const syncPromise = nxSyncSchedules(true, { allowCreate: enabling, subscriptionPromise });
  if(!enabling){
    await syncPromise.catch(()=>{});
    showToast('تم إيقاف هذه الإشعارات');
    nxRefreshNotifStatus();
    return;
  }
  /* v110 : ne jamais annoncer « activées » sans permission réelle. */
  const plugin = nxNativePlugin();
  if(plugin){
    if(typeof plugin.requestNotificationPermission === 'function'){
      Promise.resolve(plugin.requestNotificationPermission()).catch(()=>{});
    }
    setTimeout(()=>nxRefreshNotifStatus(), 600);
    showToast('تم حفظ إعدادات الإشعارات ✓');
    return;
  }
  const kind = nxNotifStatusKind(nxNotifEnv());
  if(kind === 'granted'){
    await syncPromise.catch(()=>{});
    nxRefreshNotifStatus();
    showToast(!!nxPushBase() && !nxPushIsActive()
      ? 'إشعارات التطبيق المغلق لم تُفعَّل بعد — اضغط «تفعيل الإشعارات» مرة أخرى'
      : 'تم تفعيل الإشعارات ✓');
    return;
  }
  if(kind === 'default'){ nxEnableNotifications(); return; }
  nxRefreshNotifStatus();
  showToast(NX_NOTIF_STATUS[kind]);
}
function nxCheckPrayerAlerts(){
  if(!state.nx) return;
  const nx = state.nx;
  const now = new Date();
  const today = todayStr();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prayers = nxCalcPrayers(now, nx);
  nxCheckNotifReminders(now, prayers);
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
      nxSyncSchedules(true);
      continue;
    }
    /* v168 : notification adhan locale toujours app ouverte, même push actif
       (planning serveur périmé = adhan absent) ; claim anti-doublon local. */
    if('Notification' in window && Notification.permission === 'granted'){
      nxShowWebNotification('🕌 حان وقت صلاة ' + p.name, msg, nxNotifGroupTag('adhan', p.key, now.getTime()), 'prayer', { renotify: true, claim: today + ':adhan:' + p.key });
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
