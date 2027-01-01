(function(root, factory){
  const api = factory();
  if(typeof module === 'object' && module.exports) module.exports = api;
  else root.QuranInteraction = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(){
  const PRAYER_KEYS = ['fajr','sunrise','dhuhr','asr','maghrib','isha'];
  const NEW_INSTALL_MODES = {
    fajr:'audio', sunrise:'silent', dhuhr:'audio', asr:'audio', maghrib:'audio', isha:'audio'
  };
  const LEGACY_MODES = {
    fajr:'audio', sunrise:'vibrate', dhuhr:'audio', asr:'audio', maghrib:'audio', isha:'audio'
  };
  const NEW_INSTALL_TRACKS = { fajr:1, isha:15 };

  function normalizePrayerPreferences(saved, useNewInstallDefaults){
    const defaults = useNewInstallDefaults ? NEW_INSTALL_MODES : LEGACY_MODES;
    const modes = {};
    const adhans = useNewInstallDefaults ? Object.assign({}, NEW_INSTALL_TRACKS) : {};
    for(const key of PRAYER_KEYS){
      const mode = saved && saved.modes && saved.modes[key];
      modes[key] = ['audio','vibrate','silent'].includes(mode) ? mode : defaults[key];
      const track = saved && saved.adhans && saved.adhans[key];
      if(track !== undefined && track !== null && track !== '' && track !== 'default'){
        const number = Number(track);
        if(Number.isFinite(number) && number >= 0 && number <= 15) adhans[key] = Math.floor(number);
      }
    }
    /* v163 : les anciennes installations avaient Dhuhr/Asr/Maghrib en
       silencieux par défaut (motif exact) : l'adhan ne sonnait pas.
       On migre ce motif précis vers audio ; un choix différent de
       l'utilisateur n'est jamais touché. */
    if(saved && saved.modes && modes.fajr==='audio' && modes.isha==='audio'
       && modes.dhuhr==='silent' && modes.asr==='silent' && modes.maghrib==='silent'){
      modes.dhuhr='audio'; modes.asr='audio'; modes.maghrib='audio';
    }
    return { modes, adhans };
  }

  function angularDifference(first, second){
    const delta = ((first - second + 540) % 360) - 180;
    return Math.abs(delta);
  }

  function compassHeadingFromEvent(event){
    if(!event || typeof event !== 'object') return null;
    if(Number.isFinite(event.webkitCompassHeading)){
      return ((event.webkitCompassHeading % 360) + 360) % 360;
    }
    if(event.absolute === true && Number.isFinite(event.alpha)){
      return ((360 - event.alpha) % 360 + 360) % 360;
    }
    return null;
  }

  function updateAlignmentHysteresis(armed, difference){
    const aligned = difference < 3; // ±3° autour de la Qibla
    const rearmed = difference > 8 ? true : armed;
    return {
      aligned,
      armed: aligned && rearmed ? false : rearmed,
      shouldVibrate: aligned && rearmed
    };
  }

  // Qibla sur l'arc de l'accueil : 0.5 = sommet (Kaaba), 0 = bout droit, 1 = bout gauche
  function qiblaArcProgress(heading, bearing){
    const raw = ((bearing - heading + 540) % 360) - 180;
    const deviation = Math.max(-90, Math.min(90, raw));
    return { progress: 0.5 - deviation / 180, deviation: raw, difference: Math.abs(raw) };
  }

  // Mode Qibla de l'arc : aligné à 5° près, réarmement au-delà de 10°, vibration une fois
  function updateHeroQiblaHysteresis(armed, difference){
    const aligned = difference <= 5;
    const rearmed = difference > 10 ? true : armed;
    return {
      aligned,
      armed: aligned && rearmed ? false : rearmed,
      shouldVibrate: aligned && rearmed
    };
  }

  function compassNeedsCalibration(accuracy){
    return Number.isFinite(accuracy) && (accuracy < 0 || accuracy > 15);
  }
  function pageFromSwipe(page, deltaX, scale, threshold){
    if(scale > 1.01 || Math.abs(deltaX) < (threshold || 48)) return null;
    return Math.max(1, Math.min(604, page + (deltaX > 0 ? 1 : -1)));
  }

  function pinchScale(startScale, startDistance, currentDistance){
    if(startDistance <= 0) return startScale;
    return Math.max(1, Math.min(4, startScale * currentDistance / startDistance));
  }

  function doubleTapScale(scale){
    return scale > 1.01 ? 1 : 2;
  }

  function buildTodayPlan(options){
    const config = options || {};
    const pageCount = Number.isInteger(config.pageCount) && config.pageCount > 0 ? config.pageCount : 604;
    const readPage = typeof config.getPage === 'function'
      ? config.getPage
      : page => Array.isArray(config.pages) ? (config.pages[page - 1] || {}) : {};
    const getMeta = typeof config.getReviewMeta === 'function' ? config.getReviewMeta : () => ({});
    const start = Math.max(1, Math.min(pageCount, Math.floor(Number(config.startPage) || 1)));
    const today = typeof config.today === 'string' ? config.today : '';
    const used = new Set();

    function count(value, fallback, max){
      const number = Number(value);
      return Number.isFinite(number) ? Math.max(0, Math.min(max, Math.floor(number))) : fallback;
    }

    function nextUnmarked(field){
      for(let i=0;i<pageCount;i++){
        const page=((start-1+i)%pageCount)+1;
        if(!used.has(page) && !readPage(page)[field]){
          used.add(page);
          return page;
        }
      }
      return null;
    }

    const hifdh=[];
    if(config.showHifdh!==false){
      for(let i=0;i<count(config.dailyHifdh,1,20);i++){
        const page=nextUnmarked('h');
        if(page===null) break;
        hifdh.push({type:'h',page});
      }
    }

    const items=[];
    if(config.showTilawa!==false){
      const matchingPage=hifdh.find(task=>!readPage(task.page).t);
      const page=matchingPage ? matchingPage.page : nextUnmarked('t');
      if(page!==null) items.push({type:'t',page});
    }
    items.push(...hifdh);

    function reviewPage(field, type){
      const saved=[];
      const due=[];
      for(let page=1;page<=pageCount;page++){
        const progress=readPage(page);
        if(!progress.h || used.has(page)) continue;
        const meta=getMeta(page) || {};
        const dueDate=type==='n' ? meta.nextNearDue : meta.nextFarDue;
        const score=(dueDate && dueDate<=today ? 100 : 0)
          +(meta.lastQuality==='hard' ? 30 : meta.lastQuality==='mid' ? 10 : 0);
        const candidate={page,score};
        saved.push(candidate);
        if(!progress[field]) due.push(candidate);
      }
      const candidates=due.length ? due : saved;
      candidates.sort((a,b)=>{
        if(due.length && b.score!==a.score) return b.score-a.score;
        return type==='n' ? b.page-a.page : a.page-b.page;
      });
      if(!candidates.length) return null;
      used.add(candidates[0].page);
      return candidates[0].page;
    }

    if(config.showNear!==false){
      for(let i=0;i<count(config.dailyNear,0,40);i++){
        const page=reviewPage('n','n');
        if(page===null) break;
        items.push({type:'n',page});
      }
    }
    if(config.showFar!==false){
      for(let i=0;i<count(config.dailyFar,0,40);i++){
        const page=reviewPage('f','f');
        if(page===null) break;
        items.push({type:'f',page});
      }
    }
    return items;
  }

  function buildAdhanSchedule(options){
    const config = options || {};
    const nowDate = config.now instanceof Date ? config.now : new Date(config.now === undefined ? Date.now() : Number(config.now));
    const now = nowDate.getTime();
    if(!Number.isFinite(now)) return [];
    const rawDays = Number(config.days);
    const horizon = Number.isFinite(rawDays) ? Math.max(1, Math.min(14, Math.floor(rawDays))) : 8;
    const prayers = Array.isArray(config.prayers) ? config.prayers : [];
    const calcDay = typeof config.calcDay === 'function' ? config.calcDay : () => ({});
    const enabled = typeof config.enabled === 'function' ? config.enabled : () => true;
    const mode = typeof config.mode === 'function' ? config.mode : () => 'audio';
    const track = typeof config.track === 'function' ? config.track : () => 0;
    const items = [];
    for(let d = 0; d < horizon; d++){
      const day = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + d, 12, 0, 0);
      const times = calcDay(day) || {};
      for(const p of prayers){
        if(!p || !p.key || !enabled(p.key)) continue;
        const t = times[p.key];
        if(!t || !Number.isFinite(t.h) || !Number.isFinite(t.m)) continue;
        // Instant absolu si fourni (fuseau d'une ville manuelle éloignée)
        const at = Number.isFinite(t.ts)
          ? t.ts
          : new Date(day.getFullYear(), day.getMonth(), day.getDate() + (t.day || 0), t.h, t.m, 0, 0).getTime();
        if(at <= now) continue;
        const rawTrack = Math.floor(Number(track(p.key)) || 0);
        items.push({
          key: p.key,
          name: p.name || p.key,
          at,
          mode: ['audio','vibrate','silent'].includes(mode(p.key)) ? mode(p.key) : 'silent',
          track: Math.max(0, Math.min(15, rawTrack))
        });
      }
    }
    items.sort((a, b) => a.at - b.at);
    return items;
  }

  function shouldNotifyAppUpdate(lastNotifiedVersion, currentVersion){
    return !!currentVersion && currentVersion !== lastNotifiedVersion;
  }

  function sectionForTab(tabKey){
    if(tabKey === 'home') return 'homeNew';
    if(tabKey === 'ward') return 'home';
    return tabKey;
  }

  return { normalizePrayerPreferences, angularDifference, compassHeadingFromEvent, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, pageFromSwipe, pinchScale, doubleTapScale, buildTodayPlan, buildAdhanSchedule, shouldNotifyAppUpdate, sectionForTab };
});
