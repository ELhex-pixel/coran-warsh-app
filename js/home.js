/* ==========================================================================
   js/home.js — Accueil : carte تقدم الحفظ (anneau, barres, pastilles du jour).
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

/* ---------- v59 : carte تقدم الحفظ de l'accueil (anneau doré, 4 barres, pastilles du jour) ---------- */
function nxRenderHomeProgress(){
  if(typeof nxRenderHomeFavs === 'function') nxRenderHomeFavs(); // v101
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
  if(typeof nxPushWarmRegistration==='function') nxPushWarmRegistration();
  nxSyncSchedules(true);
  if(typeof nxMaybeShowNotifPanel==='function') setTimeout(nxMaybeShowNotifPanel, 1400);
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
