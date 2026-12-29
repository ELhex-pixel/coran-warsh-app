/* ==========================================================================
   js/reader-image.js — Lecteur des مصاحف en images (الأصبهاني/الشاطبية/التجويد الملون) : surlignage des آيات sur la page et تلاوة suivie.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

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
