/* ==========================================================================
   js/screens.js — organisation des écrans (v101) : recherche globale et
   favoris. Chargé après les lecteurs, avant js/app-core.js.
   Recherche : sourates (nom/numéro), récitateurs ورش/حفص, textes existants
   (أذكار/أدعية/رقية/جمعة/أسباب النزول/فوائد) et mot dans le texte ورش
   (données locales du lecteur, aucun texte inventé).
   Favoris : state.nx.favs existant (ids de contenu) étendu avec
   'surah:N', 'reciter:warsh:ID', 'reciter:hafs:ID'. Aucun favori par
   défaut ; migration douce (le champ existait déjà, filtré en chaînes).
   ========================================================================== */
'use strict';

/* Normalisation arabe pour la recherche : diacritiques et tatweel retirés,
   formes de ا/ى/ة unifiées. Ne modifie jamais le texte affiché. */
function nxNormAr(s){
  return String(s == null ? '' : s)
    .replace(/[ـً-ٰٟۖ-ۭ]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/* ---------- Favoris ---------- */
function nxFavHas(id){
  return !!(state && state.nx && Array.isArray(state.nx.favs) && state.nx.favs.includes(id));
}
function nxFavToggle(id){
  if(!state.nx || !Array.isArray(state.nx.favs)) state.nx.favs = [];
  const i = state.nx.favs.indexOf(id);
  if(i >= 0) state.nx.favs.splice(i, 1); else state.nx.favs.push(id);
  saveState();
  showToast(i >= 0 ? 'تمت الإزالة من المفضلة' : 'أُضيف إلى المفضلة ⭐');
  nxRenderHomeFavs();
  if(typeof nxRecitersRender === 'function') nxRecitersRender();
  if(typeof nxHafsRecitersRender === 'function') nxHafsRecitersRender();
  if(document.getElementById('content')?.classList.contains('active') && typeof nxRenderContent === 'function') nxRenderContent(true);
  const q = document.getElementById('nxSearchInput');
  if(q && document.getElementById('search')?.classList.contains('active')) nxSearchRun(q.value);
  nxFavPaintReaders();
}
function nxFavStarHtml(id, label){
  const on = nxFavHas(id);
  return '<button type="button" class="nx-fav-star' + (on ? ' is-on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') +
    '" aria-label="' + (on ? 'إزالة من المفضلة: ' : 'إضافة إلى المفضلة: ') + nxEsc(label || '') +
    '" onclick="event.stopPropagation();nxFavToggle(\'' + nxEsc(id) + '\')">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg></button>';
}
/* Favoris d'abord, ordre d'origine conservé ensuite (tri stable). */
function nxFavFirst(items, idOf){
  if(!state.nx || !Array.isArray(state.nx.favs) || !state.nx.favs.length) return items;
  const favs = [], rest = [];
  for(const it of items){ (nxFavHas(idOf(it)) ? favs : rest).push(it); }
  return favs.concat(rest);
}
function nxSurahNamePlain(no){
  if(typeof SURAHS !== 'undefined' && SURAHS[no - 1]) return SURAHS[no - 1][1];
  const list = (typeof NX_WARSH_READER !== 'undefined') ? NX_WARSH_READER.S.list : null;
  const s = list ? list.find(x=>x.no === Number(no)) : null;
  return s ? s.name : 'سورة ' + no;
}
function nxFavLabel(id){
  if(id.startsWith('surah:')){
    const no = Number(id.slice(6));
    return { icon: '📖', title: 'سورة ' + nxSurahNamePlain(no), sub: 'المصحف النصي — ورش', act: 'nxWarshOpen(' + no + ')' };
  }
  if(id.startsWith('reciter:warsh:')){
    const r = (typeof NX_WARSH_AUDIO_READS !== 'undefined') ? NX_WARSH_AUDIO_READS.find(x=>x.id === Number(id.slice(14))) : null;
    return r ? { icon: '🎙️', title: r.name, sub: r.riwaya || 'ورش عن نافع', act: 'nxFavOpenReciter(\'warsh\',' + r.id + ')' } : null;
  }
  if(id.startsWith('reciter:hafs:')){
    const r = (typeof NX_HAFS_AUDIO_READS !== 'undefined') ? NX_HAFS_AUDIO_READS.find(x=>x.id === Number(id.slice(13))) : null;
    return r ? { icon: '🎙️', title: r.name, sub: r.riwaya || 'حفص عن عاصم', act: 'nxFavOpenReciter(\'hafs\',' + r.id + ')' } : null;
  }
  const it = (typeof NX_CONTENT_INDEX !== 'undefined') ? NX_CONTENT_INDEX[id] : null;
  if(it) return { icon: '⭐', title: it.title || it.cat || 'نص محفوظ', sub: it.cat || '', act: 'nxSearchGoContent(\'' + nxEsc(id) + '\')' };
  return null;
}
function nxFavOpenReciter(kind, id){
  if(kind === 'hafs'){ nxHafsOpenRec(id); return; }
  state.nx.warshRead = id;
  if(!state.nx.warshReads || typeof state.nx.warshReads !== 'object') state.nx.warshReads = {};
  state.nx.warshReads.warsh = id;
  saveState();
  nxWarshOpen();
}
function nxRenderHomeFavs(){
  const box = document.getElementById('homeFavs');
  if(!box) return;
  const favs = (state.nx && Array.isArray(state.nx.favs)) ? state.nx.favs : [];
  const rows = favs.map(id=>{
    const f = nxFavLabel(id);
    if(!f) return '';
    return '<div class="nx-fav-row"><button type="button" class="nx-fav-main" onclick="' + f.act + '">' +
      '<span class="nx-fav-ic" aria-hidden="true">' + f.icon + '</span>' +
      '<span class="nx-fav-copy"><span class="nx-fav-title">' + nxEsc(f.title) + '</span>' +
      (f.sub ? '<span class="nx-fav-sub">' + nxEsc(f.sub) + '</span>' : '') + '</span></button>' +
      nxFavStarHtml(id, f.title) + '</div>';
  }).filter(Boolean);
  if(!rows.length){ box.innerHTML = ''; box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML = '<div class="nx-fav-head"><h2>⭐ المفضلة</h2></div>' + rows.join('');
}
/* Étoile de la sourate courante dans les lecteurs texte. */
function nxFavPaintReaders(){
  [['nxWarshFav', NX_WARSH_READER], ['nxHafsFav', NX_HAFS_READER]].forEach(([btnId, reader])=>{
    const btn = document.getElementById(btnId);
    if(!btn || typeof reader === 'undefined') return;
    const cur = reader.S.cur;
    const on = cur > 0 && nxFavHas('surah:' + cur);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'إزالة السورة من المفضلة' : 'إضافة السورة إلى المفضلة');
  });
}
function nxFavToggleReaderSurah(kind){
  const reader = kind === 'hafs' ? NX_HAFS_READER : NX_WARSH_READER;
  if(reader.S.cur > 0) nxFavToggle('surah:' + reader.S.cur);
}

/* ---------- Recherche globale ---------- */
function nxOpenSearch(){
  showTab('search');
  if(typeof NX_CONTENT !== 'undefined' && !NX_CONTENT && typeof nxLoadContent === 'function') nxLoadContent().then(()=>nxSearchRun(document.getElementById('nxSearchInput')?.value || ''));
  const input = document.getElementById('nxSearchInput');
  if(input) setTimeout(()=>{ try{ input.focus(); }catch(e){} }, 60);
  nxSearchRun(input ? input.value : '');
}
function nxSearchSurahs(q){
  const out = [];
  const num = /^\d+$/.test(q) ? Number(q) : 0;
  for(let no = 1; no <= 114; no++){
    const name = nxSurahNamePlain(no);
    if(num === no || (q && nxNormAr(name).includes(q)) || (q && nxNormAr('سورة ' + name).includes(q))){
      out.push({ no, name });
    }
  }
  return out.slice(0, 20);
}
function nxSearchReciters(q){
  const out = [];
  const scan = (reads, kind)=>{
    (reads || []).forEach(r=>{
      if(nxNormAr(r.name).includes(q)) out.push({ kind, id: r.id, name: r.name, riwaya: r.riwaya || '' });
    });
  };
  if(typeof NX_WARSH_AUDIO_READS !== 'undefined') scan(NX_WARSH_AUDIO_READS, 'warsh');
  if(typeof NX_HAFS_AUDIO_READS !== 'undefined') scan(NX_HAFS_AUDIO_READS, 'hafs');
  return out.slice(0, 20);
}
function nxContentViewOf(id){
  if(typeof NX_CONTENT === 'undefined' || !NX_CONTENT || !NX_CONTENT.sections) return null;
  for(const [view, sec] of Object.entries(NX_CONTENT.sections)){
    const list = view === 'adhkar' && sec.categories ? sec.categories.flatMap(c=>c.items) : (Array.isArray(sec) ? sec : []);
    if(list.some(it=>it && it.id === id)) return view;
  }
  return null;
}
function nxSearchContent(q){
  const out = [];
  if(typeof NX_CONTENT_INDEX === 'undefined') return out;
  for(const it of Object.values(NX_CONTENT_INDEX)){
    if(!it || !it.id) continue;
    const hay = nxNormAr([it.title, it.text, it.cat, it.ref].filter(Boolean).join(' '));
    if(hay.includes(q)) out.push(it);
    if(out.length >= 20) break;
  }
  return out;
}
/* Mot dans le texte ورش : données locales du lecteur (chargées à la demande). */
function nxSearchWarshText(q){
  const reader = (typeof NX_WARSH_READER !== 'undefined') ? NX_WARSH_READER : null;
  if(!reader || !reader.S.ayat) return null; // pas encore chargé
  const out = [];
  for(const v of reader.S.ayat){
    if(nxNormAr(v.aya_text).includes(q)){
      out.push({ sura: Number(v.sura_no), aya: Number(v.aya_no), text: v.aya_text });
      if(out.length >= 20) break;
    }
  }
  return out;
}
function nxSearchRow(main, sub, act, starId, starLabel){
  return '<div class="nx-fav-row"><button type="button" class="nx-fav-main" onclick="' + act + '">' +
    '<span class="nx-fav-copy"><span class="nx-fav-title">' + main + '</span>' +
    (sub ? '<span class="nx-fav-sub">' + sub + '</span>' : '') + '</span></button>' +
    (starId ? nxFavStarHtml(starId, starLabel) : '') + '</div>';
}
function nxSearchRun(raw){
  const box = document.getElementById('nxSearchResults');
  if(!box) return;
  const q = nxNormAr(raw || '');
  if(q.length < 2){
    box.innerHTML = '<p class="nx-search-hint">ابحث عن سورة (بالاسم أو الرقم)، قارئ، ذكر أو دعاء، أو كلمة في نص المصحف برواية ورش.</p>';
    return;
  }
  let html = '';
  const surahs = nxSearchSurahs(q);
  if(surahs.length){
    html += '<h3 class="nx-search-group">📖 السور</h3>' + surahs.map(s=>
      nxSearchRow(nxEsc(s.no + ' — سورة ' + s.name), 'فتح في المصحف النصي (ورش)', 'nxWarshOpen(' + s.no + ')', 'surah:' + s.no, 'سورة ' + s.name)
    ).join('');
  }
  const reciters = nxSearchReciters(q);
  if(reciters.length){
    html += '<h3 class="nx-search-group">🎙️ القرّاء</h3>' + reciters.map(r=>
      nxSearchRow(nxEsc(r.name), nxEsc(r.riwaya), 'nxFavOpenReciter(\'' + r.kind + '\',' + r.id + ')', 'reciter:' + r.kind + ':' + r.id, r.name)
    ).join('');
  }
  const content = nxSearchContent(q);
  if(content.length){
    html += '<h3 class="nx-search-group">🤲 الأذكار والأدعية</h3>' + content.map(it=>
      nxSearchRow(nxEsc(it.title || it.cat || 'نص'), nxEsc((it.cat || '') + (it.ref ? ' • ' + it.ref : '')),
        'nxSearchGoContent(\'' + nxEsc(it.id) + '\')', it.id, it.title || it.cat || '')
    ).join('');
  } else if(typeof NX_CONTENT !== 'undefined' && !NX_CONTENT){
    html += '<p class="nx-search-hint">جارٍ تحميل الأذكار والأدعية…</p>';
  }
  const ayat = nxSearchWarshText(q);
  if(ayat === null){
    html += '<h3 class="nx-search-group">🔎 في نص المصحف (ورش)</h3><p class="nx-search-hint">جارٍ تحميل نص المصحف للبحث فيه…</p>';
    if(typeof nxWarshLoad === 'function'){
      nxWarshLoad().then(()=>{
        const input = document.getElementById('nxSearchInput');
        if(input && nxNormAr(input.value) === q) nxSearchRun(input.value);
      }).catch(()=>{});
    }
  } else if(ayat.length){
    html += '<h3 class="nx-search-group">🔎 في نص المصحف (ورش)</h3>' + ayat.map(v=>
      nxSearchRow(nxEsc('سورة ' + nxSurahNamePlain(v.sura) + ' — الآية ' + v.aya),
        '<span lang="ar" dir="rtl" data-no-i18n>' + nxEsc(String(v.text).slice(0, 110) + '…') + '</span>',
        'nxSearchGoAyah(' + v.sura + ',' + v.aya + ')', 'surah:' + v.sura, 'سورة ' + nxSurahNamePlain(v.sura))
    ).join('');
  }
  box.innerHTML = html || '<p class="nx-search-hint">لا نتائج لـ «' + nxEsc(raw) + '». جرّب كلمة أخرى.</p>';
}
function nxSearchGoAyah(sura, aya){
  nxWarshOpen(sura).then(()=>{ if(typeof nxWarshPick === 'function') nxWarshPick(aya); });
}
function nxSearchGoContent(id){
  const view = nxContentViewOf(id) || 'adhkar';
  if(view === 'adhkar' && NX_CONTENT && NX_CONTENT.sections && NX_CONTENT.sections.adhkar){
    const cat = (NX_CONTENT.sections.adhkar.categories || []).find(c=>(c.items || []).some(it=>it.id === id));
    if(cat) state.nx.adhkarCat = cat.key;
  }
  state.nx.contentView = view;
  saveState();
  showTab('content');
  if(typeof nxRenderContent === 'function') nxRenderContent(true);
  setTimeout(()=>{
    const card = document.querySelector('#nxContentItems .nx-dua-card[data-id="' + id + '"]');
    if(card){
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('nx-search-flash');
      setTimeout(()=>card.classList.remove('nx-search-flash'), 2200);
    }
  }, 80);
}
