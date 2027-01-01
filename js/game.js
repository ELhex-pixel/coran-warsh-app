/* ==========================================================================
   js/game.js — رحلة الأجزاء : jeu du désert/oasis (pages, mini-défis, نور, coffres, badges, défi quiz du jour), statistiques, gestionnaire hors-ligne.
   v101 : module extrait d'app-new.js (découpage par domaine, ordre de
   chargement inchangé : voir index.html). Scripts classiques, portée
   globale partagée entre modules comme avant le découpage.
   ========================================================================== */
'use strict';

/* ---------- Initialisation ---------- */

/* ---------- v96/v97 : رحلة الأجزاء — Voyage des 30 juz, le jeu du désert ----------
   v96 : récompense la progression RÉELLE du suivi existant (state.pages : t تلاوة / h حفظ /
   n مراجعة قريبة / f مراجعة بعيدة, par page 1..604). Un juz est « terminé » quand toutes
   ses pages sont marquées حفظ. Étoiles : 1 = تلاوة complète, 2 = حفظ complet,
   3 = حفظ + مراجعة قريبة وبعيدة complètes. Série de jours : state.activityDays existant.
   v97 : vrai jeu (choix de YASS : carte du désert avec oasis, petit voyageur, mini-défi
   à chaque page, points de lumière نور et coffres, chaque juz divisé en pages).
   TOUT se passe DANS le jeu : la page du mushaf s'affiche dans la leçon (texte Warsh
   réel depuis warsh/data/warshData_v10.json, champ page de chaque آية), aucune
   redirection vers les écrans mushaf existants. Points : leçon validée +10 نور
   (une seule fois par page), mini-défi réussi du premier coup +5, حفظ confirmé
   explicitement par l'utilisateur +5, quête du jour +15 (une fois par jour),
   coffre de fin de juz +30 (grandes étapes 5/10/15/20/25 : +50, الختمة : +100),
   chaque coffre ouvert une seule fois. Aucun point rétroactif fabriqué : les
   étapes affichent la progression existante, les نور ne comptent que les actions
   de jeu (les coffres des juz déjà حفظ complets restent ouvrables). */
const NX_JOURNEY_BADGES = [5, 10, 15, 20, 25, 30];
function nxJourneyStreak(activityDays, todayKey){
  const days = activityDays || {};
  const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let d = new Date(todayKey + 'T00:00:00');
  if(isNaN(d.getTime())) d = new Date();
  let key = keyOf(d);
  if(!days[key]){ d.setDate(d.getDate() - 1); key = keyOf(d); }
  let count = 0;
  while(days[key]){ count++; d.setDate(d.getDate() - 1); key = keyOf(d); }
  return count;
}
function nxJourneyData(getPageFn, pagesForJuzFn, names, streak){
  const steps = [];
  let doneCount = 0, starsTotal = 0, current = 0;
  for(let j = 1; j <= 30; j++){
    const r = pagesForJuzFn(j);
    const total = r.end - r.start + 1;
    let t = 0, h = 0, near = 0, far = 0;
    for(let p = r.start; p <= r.end; p++){
      const s = getPageFn(p) || {};
      if(s.t) t++; if(s.h) h++; if(s.n) near++; if(s.f) far++;
    }
    const done = h === total;
    const stars = done ? ((near === total && far === total) ? 3 : 2) : (t === total ? 1 : 0);
    if(done) doneCount++;
    else if(!current) current = j;
    starsTotal += stars;
    steps.push({
      juz: j, name: (names && names[j - 1]) || '', start: r.start, end: r.end, total,
      t, h, near, far, done, stars,
      pct: total ? Math.round(h / total * 100) : 0,
      started: (t + h + near + far) > 0,
      badge: NX_JOURNEY_BADGES.includes(j)
    });
  }
  steps.forEach(s => { s.status = s.done ? 'done' : (s.juz === current ? 'current' : 'todo'); });
  const badges = NX_JOURNEY_BADGES.map(j => ({ juz: j, unlocked: doneCount >= j, khatma: j === 30 }));
  return { steps, doneCount, starsTotal, current, badges, streak: streak || 0 };
}
function nxJourneyStarsHtml(stars){
  let out = '';
  for(let i = 1; i <= 3; i++) out += '<span class="nx-journey-star' + (i <= stars ? ' on' : '') + '" aria-hidden="true">★</span>';
  return '<span class="nx-journey-stars" role="img" aria-label="' + n(stars) + ' من 3 نجوم">' + out + '</span>';
}

/* ---------- v97/v98/v99 : état du jeu (state.nx.game, local uniquement) ---------- */
/* v99 : collection de badges de pages. Conditions honnêtes : pages = leçons
   validées dans le jeu (donePages), hifz/juz/série dérivés de la progression
   réelle existante, défis premier coup et quêtes comptés à partir de la v99
   (aucun historique fabriqué). */
const NX_GAME_BADGES = [
  { id: 'page1',   icon: '🌱', name: 'أول خطوة',        desc: 'أكمل أول صفحة في اللعبة',            metric: 'pages',    goal: 1 },
  { id: 'page5',   icon: '🏮', name: 'نور البداية',     desc: 'أكمل ٥ صفحات في اللعبة',             metric: 'pages',    goal: 5 },
  { id: 'page10',  icon: '🌴', name: 'واحة القارئ',     desc: 'أكمل ١٠ صفحات في اللعبة',            metric: 'pages',    goal: 10 },
  { id: 'page25',  icon: '🐪', name: 'رحّالة الصفحات',  desc: 'أكمل ٢٥ صفحة في اللعبة',             metric: 'pages',    goal: 25 },
  { id: 'page50',  icon: '⭐', name: 'نجم الصفحات',     desc: 'أكمل ٥٠ صفحة في اللعبة',             metric: 'pages',    goal: 50 },
  { id: 'page100', icon: '🌙', name: 'رفيق الليل',      desc: 'أكمل ١٠٠ صفحة في اللعبة',            metric: 'pages',    goal: 100 },
  { id: 'page604', icon: '👑', name: 'ختمة الصفحات',    desc: 'أكمل صفحات المصحف كلها في اللعبة',    metric: 'pages',    goal: 604 },
  { id: 'hifz1',   icon: '🧠', name: 'أول حفظ',         desc: 'احفظ أول صفحة',                      metric: 'hifz',     goal: 1 },
  { id: 'hifz10',  icon: '📿', name: 'حافظ مجتهد',      desc: 'احفظ ١٠ صفحات',                      metric: 'hifz',     goal: 10 },
  { id: 'hifz30',  icon: '💎', name: 'جوهرة الحفظ',     desc: 'احفظ ٣٠ صفحة',                       metric: 'hifz',     goal: 30 },
  { id: 'try1',    icon: '🎯', name: 'عين صقر',         desc: 'أجب عن تحدي من أول محاولة',           metric: 'firstTry', goal: 1 },
  { id: 'try5',    icon: '🏹', name: 'رامي التحدي',     desc: '٥ تحديات من أول محاولة',              metric: 'firstTry', goal: 5 },
  { id: 'try25',   icon: '🔥', name: 'بطل التحدي',      desc: '٢٥ تحدياً من أول محاولة',             metric: 'firstTry', goal: 25 },
  { id: 'streak3', icon: '🔥', name: 'ثلاثة أيام',      desc: 'واظب ٣ أيام متتالية',                 metric: 'streak',   goal: 3 },
  { id: 'streak7', icon: '🌅', name: 'أسبوع النور',     desc: 'واظب ٧ أيام متتالية',                 metric: 'streak',   goal: 7 },
  { id: 'streak30',icon: '🗓️', name: 'شهر الهمة',       desc: 'واظب ٣٠ يوماً متتالية',               metric: 'streak',   goal: 30 },
  { id: 'quest1',  icon: '🎯', name: 'صياد المهام',     desc: 'أكمل مهمة اليوم مرة',                 metric: 'quests',   goal: 1 },
  { id: 'quest7',  icon: '🏅', name: 'المواظب',         desc: 'أكمل مهمة اليوم ٧ مرات',              metric: 'quests',   goal: 7 },
  { id: 'juz5',    icon: '🕌', name: 'خمسة أجزاء',      desc: 'احفظ ٥ أجزاء كاملة',                  metric: 'juz',      goal: 5 },
  { id: 'juz30',   icon: '🏆', name: 'الختمة',          desc: 'احفظ الأجزاء الثلاثين كلها',          metric: 'juz',      goal: 30 }
];
function nxGameDefault(){
  return { noor: 0, donePages: {}, chests: {}, questDay: '', questDone: false, muted: false, fontSize: 26, repeat: 3, rate: 1,
    badgesSeen: {}, badgesUnlocked: {}, badgesInit: false, firstTryCount: 0, questCount: 0, lastPraise: -1,
    quizDay: '', quizDone: false, quizCount: 0, quizStreak: 0, quizLastDay: '', review: {} };
}
/* v98 : réglages hifd du mushaf du jeu — répétitions (0 = ∞) et vitesse d'écoute */
function nxGameNormalizeRepeat(v){
  const x = Math.floor(Number(v));
  return [3, 5, 10, 0].includes(x) ? x : 3;
}
function nxGameNormalizeRate(v){
  const x = Number(v);
  return [0.75, 1, 1.25].includes(x) ? x : 1;
}
function nxGameRateNext(rate){
  const rates = [0.75, 1, 1.25];
  const i = rates.indexOf(nxGameNormalizeRate(rate));
  return rates[(i + 1) % rates.length];
}
/* Compteur de répétition : left = lectures restantes (0 = ∞, jamais épuisé).
   Une lecture vient de se terminer -> faut-il rejouer, et que reste-t-il ? */
function nxGameRepeatStep(left){
  if(left === 0) return { left: 0, again: true };
  const rest = Math.max(0, Math.floor(Number(left) || 0) - 1);
  return { left: rest, again: rest > 0 };
}
/* Segment audio d'une āyah dans le timing réel mp3quran (jamais deviné).
   Retourne {start, end} en secondes, ou null si le timing ne couvre pas l'āyah. */
function nxGameAyaSegment(timing, ayaNo){
  if(!Array.isArray(timing) || !timing.length) return null;
  const i = timing.findIndex(x => Number(x.a) === Number(ayaNo));
  if(i < 0) return null;
  const start = Number(timing[i].s);
  let end = Number(timing[i].e);
  if(!(end > start) && timing[i + 1]) end = Number(timing[i + 1].s);
  if(!isFinite(start) || !(end > start)) return null;
  return { start, end };
}
function nxGameClampSel(i, len){
  const n = Math.max(0, Math.floor(Number(len) || 0));
  if(!n) return 0;
  return Math.max(0, Math.min(n - 1, Math.floor(Number(i) || 0)));
}
function nxGameNormalize(g){
  const out = nxGameDefault();
  if(!g || typeof g !== 'object') return out;
  out.noor = Math.max(0, Math.floor(Number(g.noor) || 0));
  if(g.donePages && typeof g.donePages === 'object'){
    for(const k of Object.keys(g.donePages)){
      const p = parseInt(k, 10);
      if(p >= 1 && p <= 604 && g.donePages[k]) out.donePages[p] = 1;
    }
  }
  if(g.chests && typeof g.chests === 'object'){
    for(const k of Object.keys(g.chests)){
      const j = parseInt(k, 10);
      if(j >= 1 && j <= 30 && g.chests[k]) out.chests[j] = 1;
    }
  }
  out.questDay = typeof g.questDay === 'string' ? g.questDay.slice(0, 10) : '';
  out.questDone = g.questDone === true;
  out.muted = g.muted === true;
  out.fontSize = Math.max(20, Math.min(36, Math.floor(Number(g.fontSize) || 26)));
  out.repeat = nxGameNormalizeRepeat(g.repeat);
  out.rate = nxGameNormalizeRate(g.rate);
  // v99 : badges + compteurs (sauvegardes v97/v98 : valeurs par défaut douces)
  if(g.badgesSeen && typeof g.badgesSeen === 'object'){
    const valid = new Set(NX_GAME_BADGES.map(b => b.id));
    for(const k of Object.keys(g.badgesSeen)){
      if(valid.has(k) && g.badgesSeen[k]) out.badgesSeen[k] = 1;
    }
  }
  // v100 : badges débloqués pour toujours (jamais re-verrouillés)
  if(g.badgesUnlocked && typeof g.badgesUnlocked === 'object'){
    const valid = new Set(NX_GAME_BADGES.map(b => b.id));
    for(const k of Object.keys(g.badgesUnlocked)){
      if(valid.has(k) && g.badgesUnlocked[k]) out.badgesUnlocked[k] = 1;
    }
  }
  // migration douce : un badge déjà vu (v99) était forcément débloqué
  for(const k of Object.keys(out.badgesSeen)) out.badgesUnlocked[k] = 1;
  out.badgesInit = g.badgesInit === true;
  out.quizDay = typeof g.quizDay === 'string' ? g.quizDay.slice(0, 10) : '';
  out.quizDone = g.quizDone === true;
  out.quizCount = Math.max(0, Math.min(100000, Math.floor(Number(g.quizCount) || 0)));
  out.quizStreak = Math.max(0, Math.min(100000, Math.floor(Number(g.quizStreak) || 0)));
  out.quizLastDay = typeof g.quizLastDay === 'string' ? g.quizLastDay.slice(0, 10) : '';
  out.firstTryCount = Math.max(0, Math.min(100000, Math.floor(Number(g.firstTryCount) || 0)));
  out.questCount = Math.max(0, Math.min(100000, Math.floor(Number(g.questCount) || 0)));
  // v148 : مراجعة simple couleurs (vert/orange/rouge), délais espacés
  if(g.review && typeof g.review === 'object'){
    for(const k of Object.keys(g.review)){
      const p = parseInt(k, 10), e = g.review[k] || {};
      const at = Number(e.at), due = Number(e.due);
      if(p >= 1 && p <= 604 && isFinite(at) && at > 0 && isFinite(due) && due > 0){
        out.review[p] = { at, due, step: Math.max(0, Math.min(4, Math.floor(Number(e.step) || 0))) };
      }
    }
  }
  const lp = Math.floor(Number(g.lastPraise));
  out.lastPraise = isFinite(lp) ? Math.max(-1, Math.min(999, lp)) : -1;
  return out;
}
function nxGameState(){
  if(!state.nx.game || typeof state.nx.game !== 'object') state.nx.game = nxGameNormalize(state.nx.game);
  return state.nx.game;
}
/* Étoiles d'une page, même esprit que le juz : 1 تلاوة, 2 حفظ, 3 حفظ+مراجعة */
function nxGamePageStars(s){
  s = s || {};
  if(s.h && s.n && s.f) return 3;
  if(s.h) return 2;
  if(s.t) return 1;
  return 0;
}
/* Découpage d'un juz en pages-étapes. Une page est « franchie » pour le jeu si elle
   est حفظ ou si sa leçon a déjà été validée ; la page en cours est la première non
   franchie. Aucun blocage : toutes les pages restent touchables. */
function nxGameJuzPages(getPageFn, range, donePages){
  const pages = [];
  let current = 0, cleared = 0;
  for(let p = range.start; p <= range.end; p++){
    const s = getPageFn(p) || {};
    const lessonDone = !!(donePages && donePages[p]);
    const isCleared = !!s.h || lessonDone;
    if(isCleared) cleared++;
    else if(!current) current = p;
    pages.push({ page: p, stars: nxGamePageStars(s), h: !!s.h, t: !!s.t, lessonDone, cleared: isCleared, status: 'todo' });
  }
  pages.forEach(pg => { pg.status = pg.cleared ? 'done' : (pg.page === current ? 'current' : 'todo'); });
  return { pages, current, cleared, total: pages.length };
}
/* Mini-défi « أكمل الآية » : un mot masqué dans un verset RÉEL de la page
   (texte Warsh des données internes, jamais retapé), 3 distracteurs tirés des
   autres versets de la même page. Déterministe par graine (page + jour). */
function nxGameWords(text){
  return String(text || '').replace(/\s*[٠-٩0-9]+\s*$/, '').trim().split(/\s+/).filter(Boolean);
}
function nxGameNormWord(w){
  return String(w || '').replace(/[ً-ٰٟۖ-ۭۡۜ]/g, '');
}
function nxGameHash(seed){
  let h = 2166136261;
  const s = String(seed);
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function nxGameChallengeCount(juz){
  const j = Math.max(1, Math.min(30, parseInt(juz, 10) || 1));
  return j <= 10 ? 3 : (j <= 20 ? 4 : 5);
}
function nxGameWordSim(a, b){
  const x = nxGameNormWord(a), y = nxGameNormWord(b);
  let score = -Math.abs(x.length - y.length) * 2;
  const ys = new Set(y.split(''));
  for(const ch of new Set(x.split(''))) if(ys.has(ch)) score += 2;
  if(x[0] && x[0] === y[0]) score += 3;
  if(x[x.length - 1] && x[x.length - 1] === y[y.length - 1]) score += 2;
  return score;
}
function nxGameChallenge(ayat, seed, opts){
  opts = opts || {};
  const level = Math.max(0, opts.level || 0);
  const exclude = opts.exclude || new Set();
  const excludeWords = opts.excludeWords || new Set();
  // v148 : jamais la même ayah deux fois dans un défi (ni même texte
  // répété dans les données), jamais le même mot réponse.
  const seenAya = new Set();
  const minWords = opts.allowShort ? 3 : 5;
  let list = (ayat || []).filter(v => {
    if(nxGameWords(v && v.aya_text).length < minWords) return false;
    const key = v.sura_no + ':' + v.aya_no;
    const textKey = nxGameNormWord(String(v.aya_text || '').replace(/\s+/g, ' '));
    if(seenAya.has(key) || seenAya.has(textKey)) return false;
    seenAya.add(key); seenAya.add(textKey);
    return !exclude.has(key) && !exclude.has(textKey);
  });
  if(!list.length) return null;
  const h = nxGameHash(seed);
  const v = list[h % list.length];
  const words = nxGameWords(v.aya_text);
  const maskCount = level >= 3 ? 2 : 1;
  let cand = [];
  for(let i = 1; i < words.length - maskCount; i++){
    const seg = words.slice(i, i + maskCount);
    if(seg.every(w => nxGameNormWord(w).length >= 3) &&
       !excludeWords.has(nxGameNormWord(seg.join(' ')))) cand.push(i);
  }
  if(!cand.length) for(let i = 1; i < words.length - maskCount; i++) cand.push(i);
  if(!cand.length) return null;
  // plus le niveau monte, plus on vise des mots longs (plus durs)
  cand.sort((a, b) => nxGameNormWord(words[b]).length - nxGameNormWord(words[a]).length);
  const top = cand.slice(0, Math.max(1, cand.length - level));
  const wi = top[Math.floor(h / 8) % top.length];
  const answer = words.slice(wi, wi + maskCount).join(' ');
  const answerNorm = nxGameNormWord(answer);
  const pool = [];
  const seen = new Set([answerNorm]);
  for(const a of (ayat || [])){
    const aw = nxGameWords(a && a.aya_text);
    for(let i = 0; i + maskCount <= aw.length; i++){
      const seg = aw.slice(i, i + maskCount).join(' ');
      const nw = nxGameNormWord(seg);
      if(seg.split(' ').every(w => nxGameNormWord(w).length >= (opts.allowShort ? 2 : 3)) && !seen.has(nw)){ seen.add(nw); pool.push(seg); }
    }
  }
  if(pool.length < 3) return null;
  // choix de plus en plus proches de la réponse quand le niveau monte
  let ordered = pool.slice();
  if(level >= 1) ordered.sort((a, b) => nxGameWordSim(b, answer) - nxGameWordSim(a, answer));
  const windowSize = level === 0 ? ordered.length : Math.min(ordered.length, Math.max(6, 12 - level * 2));
  const distractors = [];
  let idx = Math.floor(h / 32) % Math.max(1, windowSize);
  const usedIdx = new Set();
  while(distractors.length < 3){
    while(usedIdx.has(idx % windowSize)) idx += 1;
    usedIdx.add(idx % windowSize);
    distractors.push(ordered[idx % windowSize]);
    idx += 1;
  }
  const choices = [answer].concat(distractors);
  let x = h || 1;
  const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return x / 4294967296; };
  for(let i = choices.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1));
    const tmp = choices[i]; choices[i] = choices[j]; choices[j] = tmp;
  }
  const masked = words.map((w, i) => (i >= wi && i < wi + maskCount) ? '……' : w)
    .filter((w, i, arr) => !(w === '……' && arr[i - 1] === '……')).join(' ');
  return {
    sura_no: Number(v.sura_no), sura_name: String(v.sura_name_ar || '').trim(),
    aya_no: Number(v.aya_no), masked, answer, choices, maskCount, level,
    hint: level === 0 ? nxGameNormWord(words[wi]).charAt(0) : '',
    correctIndex: choices.indexOf(answer)
  };
}
/* Défi de page : minimum 3 questions, jusqu'à 5 dans les ajzā' avancés,
   chaque question plus dure (mots longs, choix proches, moins d'aide,
   deux mots masqués sur les dernières). Réponses = texte Warsh réel. */
function nxGameChallenges(ayat, seed, juz){
  /* v153 (YASS) : questions UNIQUEMENT des ayat de cette page apprise
     (Fatiha = Fatiha, page Baqara = cette page), jamais pages voisines.
     Ayat différentes d'abord ; page très courte : même ayah, mot différent,
     en dernier recours, mais jamais hors page. */
  const count = nxGameChallengeCount(juz);
  const out = [], exclude = new Set(), excludeWords = new Set();
  const push = (c) => {
    exclude.add(c.sura_no + ':' + c.aya_no);
    const src = (ayat || []).find(v =>
      Number(v.sura_no) === c.sura_no && Number(v.aya_no) === c.aya_no);
    if(src) exclude.add(nxGameNormWord(String(src.aya_text || '').replace(/\s+/g, ' ')));
    excludeWords.add(nxGameNormWord(c.answer));
    out.push(c);
  };
  for(let q = 0; q < count; q++){
    const level = q + (juz > 20 ? 1 : 0);
    const c = nxGameChallenge(ayat, seed + ':q' + q, { level, exclude, excludeWords })
      || nxGameChallenge(ayat, seed + ':q' + q + ':court', { level, exclude, excludeWords, allowShort: true });
    if(!c) break;
    push(c);
  }
  let guard = 0;
  while(out.length < count && guard++ < count * 4){
    const q = out.length;
    const level = q + (juz > 20 ? 1 : 0);
    const c = nxGameChallenge(ayat, seed + ':rep' + guard, { level, exclude: new Set(), excludeWords, allowShort: true });
    if(!c) break;
    excludeWords.add(nxGameNormWord(c.answer));
    out.push(c);
  }
  return out;
}
/* Validation d'une leçon : points une seule fois par page, quête du jour une fois
   par jour (même en rejouant une page, pour l'habitude quotidienne). */
function nxGameAward(game, page, todayKey, opts){
  opts = opts || {};
  let gained = 0, first = false, quest = false;
  if(!game.donePages[page]){
    game.donePages[page] = 1;
    first = true;
    gained += 10;
    if(opts.firstTry){ gained += 5; game.firstTryCount = (game.firstTryCount || 0) + 1; }
    if(opts.hifz) gained += 5;
  }
  if(game.questDay !== todayKey){ game.questDay = todayKey; game.questDone = false; }
  if(!game.questDone){ game.questDone = true; quest = true; gained += 15; game.questCount = (game.questCount || 0) + 1; }
  game.noor += gained;
  return { gained, first, quest };
}

/* ---------- v148 : مراجعة simple, couleurs comme un feu (demande YASS) ----------
   Vert = page apprise/révisée réussie, fraîche. Orange = à réviser
   (24 h après la première réussite, puis à l'échéance espacée).
   Rouge = en retard (3 jours après la première réussite, soit
   2 jours après l'échéance). Réussite -> verte, délai suivant
   1, 3, 7, 14 puis 30 jours. Échec -> orange dès le lendemain. */
const NX_REVIEW_DAYS = [1, 3, 7, 14, 30];
const NX_REVIEW_DAY_MS = 86400000;
function nxReviewStatus(entry, nowMs){
  if(!entry || !isFinite(Number(entry.due))) return 'none';
  const now = isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  if(now >= Number(entry.due) + 2 * NX_REVIEW_DAY_MS) return 'red';
  if(now >= Number(entry.due)) return 'orange';
  return 'green';
}
function nxReviewRecord(game, page, success, nowMs){
  if(!game.review || typeof game.review !== 'object') game.review = {};
  const now = isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const prev = game.review[page];
  let step = 0;
  if(success){
    if(prev && now - Number(prev.at) < 12 * 3600000){
      step = Math.max(0, Math.min(4, Math.floor(Number(prev.step) || 0)));
    } else if(prev){
      step = Math.min(4, Math.max(0, Math.floor(Number(prev.step) || 0)) + 1);
    }
  }
  const entry = { at: now, step, due: now + NX_REVIEW_DAYS[step] * NX_REVIEW_DAY_MS };
  game.review[page] = entry;
  return entry;
}
/* Migration douce : pages déjà réussies (jeu ou حفظ) sans entrée مراجعة.
   Date réelle state.pages[].d si elle existe, sinon aujourd'hui (verte),
   aucune progression perdue ni historique fabriqué. */
function nxReviewMigrate(game, getPageFn, nowMs){
  if(!game.review || typeof game.review !== 'object') game.review = {};
  const now = isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  let changed = false;
  for(let p = 1; p <= 604; p++){
    if(game.review[p]) continue;
    const s = getPageFn ? (getPageFn(p) || {}) : {};
    if(!game.donePages[p] && !s.h) continue;
    let at = now;
    if(s.d && /^\d{4}-\d{2}-\d{2}$/.test(s.d)){
      const t = new Date(s.d + 'T12:00:00').getTime();
      if(isFinite(t) && t <= now) at = t;
    }
    const step = s.f ? 2 : (s.n ? 1 : 0);
    game.review[p] = { at, step, due: at + NX_REVIEW_DAYS[step] * NX_REVIEW_DAY_MS };
    changed = true;
  }
  return changed;
}
/* Pages à réviser maintenant : rouges d'abord, puis orange, échéance croissante. */
function nxReviewDueList(game, nowMs){
  const now = isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const out = [];
  const review = (game && game.review) || {};
  for(const k of Object.keys(review)){
    const page = parseInt(k, 10);
    const status = nxReviewStatus(review[k], now);
    if(status === 'orange' || status === 'red') out.push({ page, status, due: Number(review[k].due) });
  }
  out.sort((a, b) => (a.status === b.status ? a.due - b.due : (a.status === 'red' ? -1 : 1)));
  return out;
}

/* v149 : belles notifications مراجعة (demande YASS).
   Orange (24 h) = invitation douce. Rouge (3 jours) = motivante,
   jamais culpabilisante. Une seule notification le matin : si des
   pages rouges existent, c'est le message rouge qui part (pas de
   doublon orange + rouge le même jour). */
function nxReviewPagesText(count, lang){
  if(lang === 'fr') return count + (count > 1 ? ' pages' : ' page');
  if(lang === 'en') return count + (count > 1 ? ' pages' : ' page');
  return count === 1 ? 'صفحة واحدة' : count === 2 ? 'صفحتان' : count + ' صفحات';
}
function nxReviewNotification(due, lang){
  const list = Array.isArray(due) ? due : [];
  const red = list.filter(d => d && d.status === 'red').length;
  const orange = list.filter(d => d && d.status === 'orange').length;
  const total = red + orange;
  if(!total) return null;
  const l = ['ar','fr','en'].includes(lang) ? lang : 'ar';
  if(red){
    const pages = nxReviewPagesText(total, l);
    return { status:'red', total, red, orange,
      title: l === 'fr' ? '🔴 Des pages t’attendent' : l === 'en' ? '🔴 Pages are waiting for you' : '🔴 صفحات تنتظرك',
      body: l === 'fr'
        ? pages + ' à réviser t’attendent depuis 3 jours. Pas de souci : commence par une seule, à ton rythme 🌿'
        : l === 'en'
        ? pages + ' to review have been waiting for 3 days. No worries: start with just one, at your own pace 🌿'
        : 'عندك ' + pages + ' للمراجعة تنتظرك منذ ٣ أيام. لا بأس، ابدأ بصفحة واحدة على مهلك 🌿' };
  }
  const pages = nxReviewPagesText(orange, l);
  return { status:'orange', total, red, orange,
    title: l === 'fr' ? '🟠 C’est l’heure de réviser' : l === 'en' ? '🟠 Time to review' : '🟠 حان وقت المراجعة',
    body: l === 'fr'
      ? 'Tu as ' + pages + ' à réviser aujourd’hui. Quelques minutes douces pour garder ta mémorisation solide 🌿'
      : l === 'en'
      ? 'You have ' + pages + ' to review today. A few gentle minutes to keep your memorization strong 🌿'
      : 'عندك ' + pages + ' للمراجعة اليوم. دقائق قليلة بهدوء تثبّت حفظك 🌿' };
}
function nxReviewLabel(status){
  return status === 'red' ? '🔴 مراجعة متأخرة' : status === 'orange' ? '🟠 للمراجعة اليوم' : status === 'green' ? '🟢 جديدة' : '';
}
function nxReviewLegendHtml(){
  return '<div class="nx-review-legend" aria-label="ألوان المراجعة">' +
    '<span><i class="is-green"></i>🟢 جديدة</span>' +
    '<span><i class="is-orange"></i>🟠 بعد ٢٤ ساعة: راجِع</span>' +
    '<span><i class="is-red"></i>🔴 بعد ٣ أيام: متأخرة</span></div>';
}
function nxGameOpenReview(){
  const g = nxGameState();
  if(typeof getPage === 'function' && nxReviewMigrate(g, getPage)) saveState();
  const due = nxReviewDueList(g);
  if(!due.length){ showToast('لا مراجعة اليوم ✓'); return; }
  nxGameOpenPage(due[0].page);
}

function nxGameChestValue(juz){ return juz === 30 ? 100 : (juz % 5 === 0 ? 50 : 30); }
function nxGameClaimChest(game, juz, juzDone){
  if(!juzDone || game.chests[juz]) return 0;
  game.chests[juz] = 1;
  const v = nxGameChestValue(juz);
  game.noor += v;
  return v;
}
function nxGameQuestDone(game, todayKey){
  return game.questDay === todayKey && game.questDone === true;
}

/* ---------- v99 : badges de pages + félicitations ----------
   Statistiques honnêtes : pages validées dans le jeu, pages حفظ réelles du
   suivi, juz حفظ complets, série existante, compteurs v99 (défis/quêtes). */
function nxGameBadgeStats(game, getPageFn, juzDone, streak){
  let hifz = 0;
  if(getPageFn){
    for(let p = 1; p <= 604; p++){ if((getPageFn(p) || {}).h) hifz++; }
  }
  return {
    pages: Object.keys((game && game.donePages) || {}).length,
    hifz,
    firstTry: (game && game.firstTryCount) || 0,
    quests: (game && game.questCount) || 0,
    streak: streak || 0,
    juz: juzDone || 0
  };
}
function nxGameBadgesEval(stats, game){
  stats = stats || {};
  return NX_GAME_BADGES.map(b => {
    const value = Math.max(0, Math.floor(Number(stats[b.metric]) || 0));
    // v100 : un badge débloqué le reste pour toujours, même si la série casse
    // ou si une page حفظ est décochée ensuite.
    const persisted = !!(game && ((game.badgesUnlocked && game.badgesUnlocked[b.id]) || (game.badgesSeen && game.badgesSeen[b.id])));
    const unlocked = value >= b.goal || persisted;
    return { id: b.id, icon: b.icon, name: b.name, desc: b.desc, metric: b.metric, goal: b.goal,
      value, unlocked,
      remaining: unlocked ? 0 : Math.max(0, b.goal - value),
      pct: unlocked ? 100 : Math.min(100, Math.round(value / b.goal * 100)) };
  });
}
/* Enregistre les badges actuellement mérités comme débloqués définitifs.
   Retourne true si l'état a changé (à sauvegarder). */
function nxGameBadgesSync(game, stats){
  if(!game) return false;
  if(!game.badgesUnlocked || typeof game.badgesUnlocked !== 'object') game.badgesUnlocked = {};
  let changed = false;
  nxGameBadgesEval(stats).forEach(b => {
    if(b.unlocked && !game.badgesUnlocked[b.id]){ game.badgesUnlocked[b.id] = 1; changed = true; }
  });
  return changed;
}
/* Première ouverture v99 : les badges déjà mérités par la progression réelle
   sont marqués vus SILENCIEUSEMENT (pas de spam d'animations). */
function nxGameBadgesInitSilent(game, stats){
  if(game.badgesInit) return false;
  game.badgesInit = true;
  if(!game.badgesSeen || typeof game.badgesSeen !== 'object') game.badgesSeen = {};
  nxGameBadgesSync(game, stats);
  nxGameBadgesEval(stats, game).forEach(b => { if(b.unlocked) game.badgesSeen[b.id] = 1; });
  return true;
}
/* Badges nouvellement franchis (à célébrer) : débloqués et pas encore vus.
   Les marque vus au passage. Avant l'init silencieuse, ne célèbre rien. */
function nxGameBadgesCollect(game, stats){
  if(!game.badgesInit){ nxGameBadgesInitSilent(game, stats); return []; }
  if(!game.badgesSeen || typeof game.badgesSeen !== 'object') game.badgesSeen = {};
  nxGameBadgesSync(game, stats);
  const fresh = nxGameBadgesEval(stats, game).filter(b => b.unlocked && !game.badgesSeen[b.id]);
  fresh.forEach(b => { game.badgesSeen[b.id] = 1; game.badgesUnlocked[b.id] = 1; });
  return fresh;
}
/* Prochain badge le plus proche : plus fort pourcentage, puis plus petit reste. */
function nxGameNextBadge(evalList){
  const locked = (evalList || []).filter(b => !b.unlocked);
  if(!locked.length) return null;
  return locked.slice().sort((a, b) => (b.pct - a.pct) || (a.remaining - b.remaining))[0];
}

/* ---------- v100 : défi quiz du jour dans le jeu ----------
   Une question « حديث » par jour, tirée de la banque GENERAL_QUIZ déjà
   vérifiée de l'app (84 questions sourcées Dalail, dont 24 hadith avec
   passage, explication et source affichées). Aucun texte ni degré inventé :
   la source de la banque est montrée telle quelle. Rotation déterministe
   par jour, sans répétition avant épuisement du set hadith. +10 نور une
   seule fois par jour (bonne réponse), série de jours de quiz. */
function nxGameQuizPool(){
  const bank = (typeof GENERAL_QUIZ !== 'undefined' && Array.isArray(GENERAL_QUIZ)) ? GENERAL_QUIZ : [];
  return bank.filter(q => q && q.topic === 'hadith' && q.q && Array.isArray(q.options) && q.options.length >= 2 && q.answer && q.source);
}
function nxGameQuizIndex(dayKey, poolLength){
  const len = Math.max(0, Math.floor(Number(poolLength) || 0));
  if(!len) return -1;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
  const dayNum = m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : 0;
  return ((dayNum % len) + len) % len;
}
function nxGameQuizOfDay(dayKey){
  const pool = nxGameQuizPool();
  const ix = nxGameQuizIndex(dayKey, pool.length);
  return ix >= 0 ? pool[ix] : null;
}
function nxGameQuizDone(game, todayKey){
  return !!game && game.quizDay === todayKey && game.quizDone === true;
}
/* Réponse au quiz du jour : +10 نور une seule fois par jour si correct,
   série incrémentée si hier (ou premier jour), sinon repart à 1. */
function nxGameQuizAnswer(game, todayKey, correct){
  if(!game || nxGameQuizDone(game, todayKey)) return { gained: 0, already: true, streak: (game && game.quizStreak) || 0 };
  game.quizDay = todayKey;
  game.quizDone = true;
  game.quizCount = (game.quizCount || 0) + 1;
  const yesterday = addDaysStr(todayKey, -1);
  game.quizStreak = (game.quizLastDay === yesterday) ? (game.quizStreak || 0) + 1 : 1;
  game.quizLastDay = todayKey;
  const gained = correct ? 10 : 0;
  game.noor += gained;
  return { gained, already: false, streak: game.quizStreak };
}
let nxGameQuizPicked = null;
function nxGameOpenQuizDay(){
  nxGameStopAudio();
  nxGameQuizPicked = null;
  nxJourneyView = { mode: 'quizday', juz: 0, page: 0 };
  nxGameRenderQuizDay();
}
function nxGameQuizDayCardHtml(){
  const g = nxGameState();
  const done = nxGameQuizDone(g, todayStr());
  return '<button type="button" class="nx-game-day-card" onclick="nxGameOpenQuizDay()" aria-label="تحدي حديث اليوم">' +
    '<span class="nx-game-day-icon" aria-hidden="true">❓</span>' +
    '<span class="nx-game-day-copy"><b>تحدي حديث اليوم</b><small>' +
    (done ? 'أنجزتَ تحدي اليوم ✓ — سلسلة ' + n(g.quizStreak) + ' يوم 🔥' : 'سؤال حديث واحد كل يوم · +10 نور ✨') +
    '</small></span><span class="nx-game-day-go" aria-hidden="true">›</span></button>';
}
function nxGameRenderQuizDay(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'quizday', juz: 0, page: 0 };
  const g = nxGameState();
  const today = todayStr();
  const q = nxGameQuizOfDay(today);
  const done = nxGameQuizDone(g, today);
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">❓ تحدي حديث اليوم</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '</div>';
  if(!q){
    box.innerHTML = head + '<p class="nx-game-next-badge">لا سؤال متاحاً اليوم.</p>';
    return;
  }
  const picked = nxGameQuizPicked;
  const answered = done || picked !== null;
  const passage = q.passage ? '<p class="nx-game-quiz-passage">قال رسول الله ﷺ: «' + nxEsc(q.passage) + '»</p>' : '';
  const choices = q.options.map((opt, i) => {
    let cls = 'nx-game-quiz-choice';
    if(answered && opt === q.answer) cls += ' is-right';
    else if(answered && picked === i) cls += ' is-wrong';
    return '<button type="button" class="' + cls + '" ' + (answered ? 'disabled' : 'onclick="nxGameQuizPick(' + i + ')"') +
      ' aria-label="اختيار: ' + nxEsc(opt) + '">' + nxEsc(opt) + (answered && opt === q.answer ? ' ✓' : '') + '</button>';
  }).join('');
  let feedback = '';
  if(answered){
    const wasRight = picked !== null ? q.options[picked] === q.answer : null;
    feedback =
      '<div class="nx-game-quiz-feedback">' +
        '<p class="nx-game-quiz-verdict">' + (wasRight === null ? '✅ أنجزتَ تحدي اليوم' : (wasRight ? '🎉 أحسنت يا بطل! +10 نور ✨' : '🌱 لا بأس، تعلّمتَ اليوم شيئاً جديداً')) + '</p>' +
        (q.explanation ? '<p class="nx-game-quiz-explain">' + nxEsc(q.explanation) + '</p>' : '') +
        '<p class="nx-game-quiz-source">📚 المصدر: ' + nxEsc(q.source) +
          (nxSafeHttpsUrl(q.sourceUrl) ? ' · <a href="' + nxEsc(nxSafeHttpsUrl(q.sourceUrl)) + '" target="_blank" rel="noopener noreferrer">رابط المصدر</a>' : '') + '</p>' +
        '<p class="nx-game-quiz-streak">🔥 سلسلة التحدي: ' + n(g.quizStreak) + ' يوم · أجبتَ عن ' + n(g.quizCount) + ' تحدياً</p>' +
        '<button type="button" class="nx-game-quiz-back" onclick="nxGameBackToMap()">عودة إلى الرحلة 🏜️</button>' +
      '</div>';
  }
  box.innerHTML = head +
    '<div class="nx-game-quiz-card">' + nxGameTravelerSvg('nx-game-traveler is-quiz') +
      passage +
      '<p class="nx-game-quiz-q">' + nxEsc(q.q) + '</p>' +
      '<div class="nx-game-quiz-choices">' + choices + '</div>' +
      feedback +
    '</div>';
}
function nxGameQuizPick(i){
  const g = nxGameState();
  const today = todayStr();
  if(nxGameQuizDone(g, today) || nxGameQuizPicked !== null) return;
  const q = nxGameQuizOfDay(today);
  if(!q || !q.options[i]) return;
  nxGameQuizPicked = i;
  const correct = q.options[i] === q.answer;
  const res = nxGameQuizAnswer(g, today, correct);
  if(typeof markActivity === 'function') markActivity();
  saveState();
  nxGameSound(correct ? 'win' : 'tap');
  nxGameVibrate(correct ? [25, 50, 25] : 30);
  if(res.gained) showToast('أحسنت! +' + n(res.gained) + ' نور ✨');
  nxGameRenderQuizDay();
}

/* ---------- v100 : statistiques visuelles (données réelles uniquement) ----------
   Heatmap d'activité depuis activityDays, pages حفظ par semaine depuis les
   dates de page (champ d) quand elles existent, meilleure série, totaux.
   Rien n'est fabriqué : une série sans dates reste vide et le dit. */
function nxStatsBestStreak(activityDays){
  const days = Object.keys(activityDays || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  let best = 0, run = 0, prev = null;
  for(const day of days){
    run = (prev && addDaysStr(prev, 1) === day) ? run + 1 : 1;
    if(run > best) best = run;
    prev = day;
  }
  return best;
}
function nxStatsHeatmap(activityDays, todayKey, weeks){
  const totalWeeks = Math.max(1, Math.min(53, Math.floor(Number(weeks) || 26)));
  const cells = [];
  const end = new Date(todayKey + 'T00:00:00');
  const dow = (end.getDay() + 6) % 7; // lundi = 0
  const start = new Date(end); start.setDate(end.getDate() - dow - (totalWeeks - 1) * 7);
  for(let i = 0; i < totalWeeks * 7; i++){
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    cells.push({ day: key, active: !!(activityDays && activityDays[key]), future: key > todayKey });
  }
  return cells;
}
function nxStatsHifzByWeek(pages, todayKey, weeks){
  const totalWeeks = Math.max(1, Math.min(26, Math.floor(Number(weeks) || 12)));
  const buckets = new Array(totalWeeks).fill(0);
  let dated = 0;
  const end = new Date(todayKey + 'T00:00:00');
  for(const v of Object.values(pages || {})){
    if(!v || !v.h || !/^\d{4}-\d{2}-\d{2}$/.test(String(v.d || ''))) continue;
    dated++;
    const diffDays = Math.floor((end - new Date(v.d + 'T00:00:00')) / 86400000);
    const ix = totalWeeks - 1 - Math.floor(diffDays / 7);
    if(ix >= 0 && ix < totalWeeks) buckets[ix]++;
  }
  return { buckets, dated };
}
function nxGameOpenStats(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'stats', juz: 0, page: 0 };
  nxGameRenderStats();
}
function nxGameRenderStats(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'stats', juz: 0, page: 0 };
  const g = nxGameState();
  const today = todayStr();
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  let read = 0, hifz = 0, review = 0;
  for(let p = 1; p <= 604; p++){
    const s = getPage(p) || {};
    if(s.t) read++;
    if(s.h) hifz++;
    if(s.n && s.f) review++;
  }
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  const badgesGot = nxGameBadgesEval(stats, g).filter(b => b.unlocked).length;
  const best = nxStatsBestStreak(state.activityDays);
  const activeDays = Object.keys(state.activityDays || {}).length;
  const heat = nxStatsHeatmap(state.activityDays, today, 26);
  const heatHtml = '<div class="nx-stats-heat" role="img" aria-label="خريطة نشاط آخر ستة أشهر: ' + n(activeDays) + ' يوم نشاط">' +
    heat.map(c => '<i class="' + (c.future ? 'is-future' : (c.active ? 'is-on' : '')) + '" title="' + c.day + '"></i>').join('') + '</div>';
  const wk = nxStatsHifzByWeek(state.pages, today, 12);
  const maxWk = Math.max(1, ...wk.buckets);
  const barsHtml = wk.dated
    ? '<div class="nx-stats-bars" role="img" aria-label="صفحات الحفظ في آخر اثني عشر أسبوعاً">' +
        wk.buckets.map(v => '<span class="nx-stats-bar"><i style="height:' + Math.round(v / maxWk * 100) + '%"></i><small>' + n(v) + '</small></span>').join('') +
      '</div><p class="nx-stats-note">كل عمود أسبوع، والأخير هو الأسبوع الحالي.</p>'
    : '<p class="nx-stats-note">ستظهر هنا صفحات حفظك أسبوعاً بعد أسبوع كلما سجّلتَ حفظاً جديداً.</p>';
  box.innerHTML =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">📊 إحصائياتي</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '</div>' +
    '<div class="nx-stats-grid">' +
      '<div class="nx-stats-card"><b>' + n(read) + '<small>/604</small></b><span>صفحة تلاوة</span></div>' +
      '<div class="nx-stats-card"><b>' + n(hifz) + '<small>/604</small></b><span>صفحة حفظ 🧠</span></div>' +
      '<div class="nx-stats-card"><b>' + n(review) + '</b><span>صفحة مراجعة كاملة</span></div>' +
      '<div class="nx-stats-card"><b>' + n(data.doneCount) + '<small>/30</small></b><span>جزءاً محفوظاً</span></div>' +
      '<div class="nx-stats-card"><b>🔥 ' + n(data.streak) + '</b><span>سلسلة حالية (يوم)</span></div>' +
      '<div class="nx-stats-card"><b>🏆 ' + n(best) + '</b><span>أفضل سلسلة (يوم)</span></div>' +
      '<div class="nx-stats-card"><b>🏅 ' + n(badgesGot) + '<small>/' + n(NX_GAME_BADGES.length) + '</small></b><span>شارة</span></div>' +
      '<div class="nx-stats-card"><b>❓ ' + n(g.quizCount) + '</b><span>تحدي حديث أُنجز</span></div>' +
    '</div>' +
    '<div class="nx-stats-section"><h3>🌴 نشاطي في آخر ستة أشهر</h3>' + heatHtml +
      '<p class="nx-stats-note">' + n(activeDays) + ' يوم نشاط مسجّل — كل مربع مضيء يوم واظبتَ فيه.</p></div>' +
    '<div class="nx-stats-section"><h3>🧠 حفظي أسبوعاً بعد أسبوع</h3>' + barsHtml + '</div>';
}

/* ---------- v100 : gestionnaire hors-ligne léger ----------
   Liste les caches par catégorie avec tailles approximatives, suppression
   par catégorie avec confirmation. Ne touche JAMAIS à la progression
   (localStorage), seulement aux fichiers mis en cache. */
const NX_OFFLINE_CATS = [
  { key: 'audio', icon: '🎧', label: 'الصوتيات المحفوظة', hint: 'أذكار ورقية وأدعية استمعتَ إليها', caches: ['quran-content-audio-v2', 'quran-adhan-audio'] },
  { key: 'pages', icon: '📖', label: 'صفحات المصحف', hint: 'صور الصفحات المحمّلة للتصفح دون اتصال', caches: ['quran-mushaf-pages'] },
  { key: 'texts', icon: '📚', label: 'نصوص المصاحف وخطوطها', hint: 'بيانات ورش وحفص والأصبهاني والشاطبية', caches: ['quran-warsh-v1', 'quran-hafs-v1', 'quran-asbahani-v2', 'quran-shatibiyya-v1'] },
  { key: 'app', icon: '📱', label: 'ملفات التطبيق', hint: 'واجهة التطبيق والأيقونات وصور الشيوخ', caches: [], prefix: ['quran-program-', 'quran-islamicons-', 'quran-reciters-'] }
];
function nxOfflineCatForCache(name){
  for(const cat of NX_OFFLINE_CATS){
    if(cat.caches.includes(name)) return cat.key;
    if(cat.prefix && cat.prefix.some(p => name.startsWith(p))) return cat.key;
  }
  return 'app';
}
function nxFmtBytes(bytes){
  const b = Math.max(0, Number(bytes) || 0);
  if(b < 1024) return n(Math.round(b)) + ' بايت';
  if(b < 1024 * 1024) return n(Math.round(b / 1024)) + ' كيلوبايت';
  return n(Math.round(b / (1024 * 1024) * 10) / 10) + ' ميغابايت';
}
async function nxOfflineSizes(){
  const sizes = {};
  for(const cat of NX_OFFLINE_CATS) sizes[cat.key] = { bytes: 0, files: 0, names: [] };
  if(!('caches' in window)) return sizes;
  const names = await caches.keys();
  for(const name of names){
    const cat = sizes[nxOfflineCatForCache(name)];
    cat.names.push(name);
    try{
      const cache = await caches.open(name);
      const reqs = await cache.keys();
      cat.files += reqs.length;
      for(const req of reqs){
        try{
          const res = await cache.match(req);
          if(res){
            const len = Number(res.headers.get('content-length'));
            if(Number.isFinite(len) && len > 0) cat.bytes += len;
            else { const buf = await res.clone().arrayBuffer(); cat.bytes += buf.byteLength; }
          }
        }catch(e){}
      }
    }catch(e){}
  }
  return sizes;
}
async function nxRenderOfflineManager(){
  const box = document.getElementById('nxOfflineManager');
  if(!box) return;
  if(!('caches' in window)){
    box.innerHTML = '<p class="muted">المتصفح لا يدعم التخزين دون إنترنت هنا.</p>';
    return;
  }
  box.innerHTML = '<p class="muted">جاري الحساب…</p>';
  try{
    const sizes = await nxOfflineSizes();
    let total = 0;
    for(const cat of NX_OFFLINE_CATS) total += sizes[cat.key].bytes;
    let estimate = '';
    try{
      if(navigator.storage && navigator.storage.estimate){
        const est = await navigator.storage.estimate();
        if(est && Number.isFinite(est.usage)) estimate = '<p class="muted">المساحة المستعملة تقريباً: <b>' + nxFmtBytes(est.usage) + '</b></p>';
      }
    }catch(e){}
    box.innerHTML = estimate +
      NX_OFFLINE_CATS.map(cat => {
        const s = sizes[cat.key];
        return '<div class="nx-offline-row">' +
          '<span class="nx-offline-icon" aria-hidden="true">' + cat.icon + '</span>' +
          '<span class="nx-offline-copy"><b>' + cat.label + '</b><small>' + cat.hint + '</small>' +
          '<small class="nx-offline-size">' + (s.files ? nxFmtBytes(s.bytes) + ' · ' + n(s.files) + ' ملفاً' : 'لا شيء محفوظ بعد') + '</small></span>' +
          (s.files ? '<button type="button" class="nx-offline-del" onclick="nxOfflineDelete(\'' + cat.key + '\')" aria-label="حذف ' + cat.label + '">حذف</button>' : '') +
        '</div>';
      }).join('') +
      '<p class="muted">المجموع التقريبي: <b>' + nxFmtBytes(total) + '</b> — تقدّمك وبياناتك لا تُمسّ أبداً.</p>';
  }catch(e){
    box.innerHTML = '<p class="muted">تعذّر حساب المساحة الآن.</p>';
  }
}
async function nxOfflineDelete(key){
  const cat = NX_OFFLINE_CATS.find(c => c.key === key);
  if(!cat || !('caches' in window)) return;
  if(!confirm('حذف «' + cat.label + '» من هذا الجهاز؟\nلن يتأثر تقدّمك، وسيُعاد تحميل ما تحتاجه عند الاتصال.')) return;
  try{
    const names = await caches.keys();
    for(const name of names){
      if(nxOfflineCatForCache(name) === key) await caches.delete(name);
    }
    showToast('تم الحذف ✓');
  }catch(e){
    showToast('تعذّر الحذف الآن');
  }
  nxRenderOfflineManager();
}

/* Félicitations variées, adaptées au contexte, jamais deux fois la même de
   suite (lastIx mémorisé dans l'état du jeu). */
const NX_GAME_PRAISES = {
  chest: [
    { title: '🎁 أكملتَ جزءاً كاملاً!', sub: 'صندوق النور ينتظرك في صفحات الجزء، ما شاء الله!' },
    { title: '🏆 إنجاز عظيم يا بطل!', sub: 'جزء كامل تم — واصل الرحلة نحو الواحة 🌴' }
  ],
  firstPage: [
    { title: '🌱 أول صفحة… أول خطوة!', sub: 'بدأت الرحلة، وكل صفحة بعدها نور على نور ✨' },
    { title: '🏮 أضأتَ أول فانوس!', sub: 'بارك الله فيك، واصل صفحة بعد صفحة' }
  ],
  hifzTry: [
    { title: '💎 حفظ وتحدي من أول مرة!', sub: 'ما شاء الله، همة عالية وذاكرة قوية 🧠' },
    { title: '⭐ نجمة الحفظ تلمع!', sub: 'حفظتَ وأجبتَ من أول محاولة، أحسنت!' }
  ],
  hifz: [
    { title: '🧠 صفحة جديدة في صدرك!', sub: 'بارك الله فيك، الحفظ كنز لا يضيع' },
    { title: '📿 أحسنت يا حافظ!', sub: 'كل صفحة تحفظها تقرّبك من الختمة 🌴' }
  ],
  quest: [
    { title: '🎯 مهمة اليوم تمت!', sub: 'أحسنت يا بطل، عادة يومية تصنع الختمة 🔥' },
    { title: '🌅 نور اليوم اكتمل!', sub: 'صفحة اليوم في جيبك، بارك الله فيك' }
  ],
  firstTry: [
    { title: '🎯 عين صقر!', sub: 'أجبتَ من أول محاولة، ما شاء الله!' },
    { title: '🏹 إصابة من أول مرة!', sub: 'تركيز عالٍ، واصل يا بطل 💪' }
  ],
  review: [
    { title: '🌴 مراجعة موفقة!', sub: 'المراجعة تثبّت الحفظ، بارك الله فيك' },
    { title: '🏮 نورك يزداد ثباتاً!', sub: 'كل مراجعة خطوة نحو الإتقان ✨' }
  ],
  generic: [
    { title: '🎉 أحسنت يا بطل!', sub: 'خطوة نور جديدة في رحلتك ✨' },
    { title: '🌟 بارك الله فيك!', sub: 'واصل، أنت تقترب من الواحة 🌴' },
    { title: '🏮 ما شاء الله، همة عالية!', sub: 'صفحة أخرى أضاءت طريقك' },
    { title: '🐪 الرحلة تتقدم!', sub: 'كل صفحة تقرّبك من الختمة، أحسنت' },
    { title: '✨ نور على نور!', sub: 'استمر، فالقليل الدائم خير من الكثير المنقطع' },
    { title: '🌙 أحسنت، يا رفيق القرآن!', sub: 'صفحة تمت، والواحة أقرب مما تظن 🌴' }
  ]
};
function nxGamePraise(opts, lastIx){
  opts = opts || {};
  const cat = opts.chestHint ? 'chest'
    : opts.firstPage ? 'firstPage'
    : (opts.hifz && opts.firstTry) ? 'hifzTry'
    : opts.hifz ? 'hifz'
    : opts.quest ? 'quest'
    : opts.firstTry ? 'firstTry'
    : opts.review ? 'review'
    : 'generic';
  const list = NX_GAME_PRAISES[cat];
  const cats = Object.keys(NX_GAME_PRAISES);
  let pick = nxGameHash(String(opts.seed || cat)) % list.length;
  let ix = cats.indexOf(cat) * 10 + pick;
  if(ix === lastIx && list.length > 1){
    pick = (pick + 1) % list.length;
    ix = cats.indexOf(cat) * 10 + pick;
  }
  return { title: list[pick].title, sub: list[pick].sub, ix, cat };
}

/* ---------- v97 : décor désert/oasis + voyageur (SVG original, sans visage) ---------- */
function nxGameTravelerSvg(cls){
  return '<svg class="' + (cls || 'nx-game-traveler') + '" viewBox="0 0 64 64" aria-hidden="true">' +
    '<ellipse cx="32" cy="58" rx="14" ry="3.5" fill="rgba(90,60,20,.25)"/>' +
    '<path d="M32 14c7 0 11 6 12 14l3 26c0 2-2 3-4 3H21c-2 0-4-1-4-3l3-26c1-8 5-14 12-14z" fill="#2E6E5E"/>' +
    '<path d="M32 14c7 0 11 6 12 14l1 8H19l1-8c1-8 5-14 12-14z" fill="#35806C"/>' +
    '<circle cx="32" cy="12" r="8" fill="#F3E3C2"/>' +
    '<path d="M24 12a8 8 0 0 1 16 0l1 4H23z" fill="#E8A93D"/>' +
    '<rect x="44" y="26" width="3" height="26" rx="1.5" fill="#8A5A2B" transform="rotate(8 45 39)"/>' +
    '<g class="nx-game-lantern"><rect x="13" y="34" width="9" height="12" rx="2" fill="#F7C948"/><rect x="15.5" y="37" width="4" height="6" rx="1" fill="#FFF3C4"/><path d="M15 34c0-3 5-3 5 0" fill="none" stroke="#8A5A2B" stroke-width="1.6"/></g>' +
  '</svg>';
}
function nxGameDesertSvg(){
  return '<svg class="nx-game-desert" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
    '<circle cx="332" cy="34" r="20" fill="#F7C948" opacity=".9"/>' +
    '<circle cx="332" cy="34" r="30" fill="#F7C948" opacity=".18"/>' +
    '<path d="M0 96 Q90 58 190 88 T400 80 V150 H0 Z" fill="#EFD9A7"/>' +
    '<path d="M0 118 Q120 84 240 110 T400 104 V150 H0 Z" fill="#E3C078"/>' +
    '<path d="M0 140 Q140 112 280 132 T400 128 V150 H0 Z" fill="#D9AC55"/>' +
    '<g stroke="#2E6E5E" stroke-width="4" fill="none" stroke-linecap="round">' +
      '<path d="M52 118 q3-26 -4-40"/><path d="M48 78 q-16-12-28-8"/><path d="M48 78 q-4-18 6-26"/><path d="M48 78 q14-14 26-10"/><path d="M48 78 q16-4 24 6"/>' +
      '<path d="M348 122 q3-24 -3-36"/><path d="M345 86 q-14-11-25-7"/><path d="M345 86 q-3-16 6-23"/><path d="M345 86 q13-12 23-9"/>' +
    '</g>' +
    '<ellipse cx="86" cy="128" rx="34" ry="7" fill="#7FC8BC" opacity=".85"/>' +
    '<ellipse cx="86" cy="126" rx="24" ry="4.5" fill="#A8DDD2"/>' +
  '</svg>';
}
function nxGamePalmHtml(side){
  return '<span class="nx-game-palm ' + side + '" aria-hidden="true"><svg viewBox="0 0 60 80">' +
    '<path d="M30 78 q3-34 -3-52" stroke="#8A5A2B" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<g stroke="#2E7D5B" stroke-width="4.5" fill="none" stroke-linecap="round">' +
    '<path d="M27 26 q-18-14-27-8"/><path d="M27 26 q-5-20 5-27"/><path d="M27 26 q15-16 27-11"/><path d="M27 26 q18-4 26 8"/><path d="M27 26 q-14 2-20 12"/></g>' +
    '<circle cx="24" cy="30" r="3.4" fill="#D48F2A"/><circle cx="31" cy="32" r="3.4" fill="#D48F2A"/></svg></span>';
}

/* ---------- v97 : vues du jeu (carte / pages du juz / leçon) ---------- */
let nxJourneyView = { mode: 'map', juz: 0, page: 0 };
let nxGameLesson = null;      // { page, juz, step, ayat, challenge, tries, firstTry, sel, hide, revealed, timings }
let nxGameAyat = null;
let nxGameAyatP = null;
let nxGameAudio = null;
let nxGamePlay = null;        // v98 : { mode:'sura'|'aya'|'page', segs:[{sura,start,end}], segIx, left, timer }
function nxGameLoadAyat(){
  if(nxGameAyat) return Promise.resolve(nxGameAyat);
  if(!nxGameAyatP){
    nxGameAyatP = fetch(NX_WARSH_DATA_URL)
      .then(res => { if(!res.ok) throw new Error('warsh ' + res.status); return res.json(); })
      .then(data => { if(!Array.isArray(data)) throw new Error('warsh data'); nxGameAyat = data; return data; })
      .catch(err => { nxGameAyatP = null; throw err; });
  }
  return nxGameAyatP;
}
function nxGameSound(kind){
  try{
    const g = nxGameState();
    if(g.muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    const ctx = nxGameSound.ctx || (nxGameSound.ctx = new AC());
    if(ctx.state === 'suspended') ctx.resume();
    const notes = kind === 'win' ? [659.25, 783.99, 1046.5] : (kind === 'chest' ? [523.25, 659.25, 783.99, 1046.5] : [440]);
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.11;
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
      o.connect(gn); gn.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.4);
    });
  }catch(e){}
}
function nxGameVibrate(ms){
  try{ if(navigator.vibrate) navigator.vibrate(ms || 30); }catch(e){}
}
function nxGameHudHtml(data){
  const g = nxGameState();
  const quest = nxGameQuestDone(g, todayStr());
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  const got = nxGameBadgesEval(stats, g).filter(b => b.unlocked).length;
  return '<div class="nx-game-hud">' +
    '<span class="nx-game-chip is-noor" aria-label="نقاط النور">✨ <b>' + n(g.noor) + '</b> نور</span>' +
    '<span class="nx-game-chip is-streak" aria-label="أيام المواظبة">🔥 <b>' + n(data.streak) + '</b> يوم</span>' +
    '<span class="nx-game-chip is-quest' + (quest ? ' done' : '') + '" aria-label="مهمة اليوم">' + (quest ? '✅ مهمة اليوم تمت' : '🎯 أكمل صفحة اليوم <b>+15</b>') + '</span>' +
    '<button type="button" class="nx-game-chip nx-game-badges-btn" onclick="nxGameOpenBadges()" aria-label="افتح معرض الشارات">🏅 شاراتي <b>' + n(got) + '/' + n(NX_GAME_BADGES.length) + '</b></button>' +
    '<button type="button" class="nx-game-mute" onclick="nxGameToggleMute()" aria-label="' + (g.muted ? 'تشغيل أصوات اللعبة' : 'كتم أصوات اللعبة') + '">' + (g.muted ? '🔇' : '🔊') + '</button>' +
  '</div>';
}
function nxGameToggleMute(){
  const g = nxGameState();
  g.muted = !g.muted;
  saveState();
  nxRenderJourney();
}
function nxGameStepFont(d){
  const g = nxGameState();
  g.fontSize = Math.max(20, Math.min(36, (g.fontSize || 26) + d));
  saveState();
  if(nxJourneyView.mode === 'lesson') nxGameRenderLesson();
}
function nxRenderJourney(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  if(nxJourneyView.mode === 'badges') return nxGameRenderBadges();
  if(nxJourneyView.mode === 'quizday') return nxGameRenderQuizDay();
  if(nxJourneyView.mode === 'stats') return nxGameRenderStats();
  if(nxJourneyView.mode === 'juz') return nxGameRenderJuz(nxJourneyView.juz);
  if(nxJourneyView.mode === 'lesson' && nxGameLesson) return nxGameRenderLesson();
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const g = nxGameState();
  // v99 : première ouverture, badges déjà mérités marqués vus en silence
  // v100 : les badges mérités sont enregistrés débloqués pour toujours
  const badgeStats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  if(nxGameBadgesInitSilent(g, badgeStats) || nxGameBadgesSync(g, badgeStats)) saveState();
  const hero =
    '<div class="nx-game-hero">' + nxGameDesertSvg() +
      '<div class="nx-game-hero-copy">' +
        '<div class="nx-game-hero-title">🏜️ رحلة الأجزاء</div>' +
        '<div class="nx-game-hero-sub">' + (data.current
          ? 'أنت في الجزء ' + n(data.current) + ' — أكمل صفحة اليوم وواصل السفر 🌴'
          : 'ختمة كاملة، ما شاء الله! 🏆') + '</div>' +
      '</div>' + nxGameTravelerSvg('nx-game-traveler is-hero') +
    '</div>' + nxGameHudHtml(data);
  const summary =
    '<div class="nx-journey-summary">' +
      '<div class="nx-journey-stat"><b>' + n(data.doneCount) + '<small>/30</small></b><span>جزءاً محفوظاً</span></div>' +
      '<div class="nx-journey-stat"><b>' + n(data.starsTotal) + '<small>/90</small></b><span>نجمة</span></div>' +
      '<div class="nx-journey-stat"><b>' + n(g.noor) + '</b><span>نقطة نور ✨</span></div>' +
    '</div>' +
    '<div class="nx-journey-badges" aria-label="الأوسمة">' + data.badges.map(b =>
      '<span class="nx-journey-badge' + (b.unlocked ? ' on' : '') + '" aria-label="وسام ' + (b.khatma ? 'الختمة' : 'الجزء ' + n(b.juz)) + (b.unlocked ? ' — مفتوح' : ' — لم يُفتح بعد') + '">' +
      '<span aria-hidden="true">' + (b.khatma ? '🏆' : '🏅') + '</span><small>' + (b.khatma ? 'الختمة' : n(b.juz)) + '</small></span>'
    ).join('') + '</div>';
  const path = '<div class="nx-journey-path nx-game-map">' + data.steps.map((s, i) => {
    const side = i % 2 === 0 ? 'side-a' : 'side-b';
    const statusText = s.done ? 'تم الحفظ ✓' : (s.status === 'current' ? 'أنت هنا — ' + n(s.pct) + '٪' : (s.started ? n(s.pct) + '٪' : 'قادم'));
    const nodeInner = s.done ? '✓' : n(s.juz);
    const ring = s.status === 'current' ? ' style="background:conic-gradient(#D48F2A ' + s.pct + '%, var(--nx-journey-track) 0)"' : '';
    const chestReady = s.done && !g.chests[s.juz];
    let juzReview = '';
    for(let p = s.start; p <= s.end; p++){
      const st = nxReviewStatus(g.review && g.review[p]);
      if(st === 'red'){ juzReview = 'red'; break; }
      if(st === 'orange') juzReview = 'orange';
      else if(st === 'green' && !juzReview) juzReview = 'green';
    }
    return '<div class="nx-game-map-row">' +
      (s.badge ? nxGamePalmHtml(side === 'side-a' ? 'is-end' : 'is-start') : '') +
      '<button type="button" class="nx-journey-step ' + side + ' is-' + s.status + (s.badge ? ' is-badge' : '') + '" style="animation-delay:' + Math.min(i * 35, 700) + 'ms" onclick="nxJourneyOpen(' + s.juz + ')" aria-label="الجزء ' + n(s.juz) + ' ' + s.name + ' — ' + statusText + '، افتح صفحات الجزء">' +
      '<span class="nx-journey-node-wrap">' +
        (s.status === 'current' ? nxGameTravelerSvg('nx-game-traveler is-node') : '') +
        '<span class="nx-journey-node"' + ring + '><span class="nx-journey-node-core">' + nodeInner + '</span></span>' +
        (juzReview ? '<span class="nx-review-dot is-' + juzReview + '" aria-hidden="true"></span>' : '') +
        (chestReady ? '<span class="nx-journey-node-badge nx-game-chest-pulse" aria-hidden="true">🎁</span>'
          : (s.badge ? '<span class="nx-journey-node-badge" aria-hidden="true">' + (s.juz === 30 ? '🏆' : '🏅') + '</span>' : '')) +
      '</span>' +
      '<span class="nx-journey-card">' +
        '<span class="nx-journey-card-title">الجزء ' + n(s.juz) + ' <small>' + s.name + '</small></span>' +
        nxJourneyStarsHtml(s.stars) +
        '<span class="nx-journey-card-sub">' + statusText + ' · صفحة ' + n(s.start) + '–' + n(s.end) + (chestReady ? ' · 🎁 صندوق ينتظرك' : '') + '</span>' +
      '</span></button></div>';
  }).join('') + '</div>';
  if(nxReviewMigrate(g, getPage)) saveState();
  const reviewDue = nxReviewDueList(g);
  const reviewCard = '<button type="button" class="nx-game-day-card nx-review-card' + (reviewDue.length ? ' has-due' : '') + '" onclick="nxGameOpenReview()" aria-label="مراجعة اليوم">' +
    '<span class="nx-game-day-icon" aria-hidden="true">🔁</span>' +
    '<span class="nx-game-day-copy"><b>مراجعة اليوم' + (reviewDue.length ? ' <span class="nx-review-count">' + n(reviewDue.length) + '</span>' : '') + '</b>' +
    '<small>' + (reviewDue.length ? 'عندك صفحات للمراجعة اليوم' : 'لا مراجعة اليوم ✓') + '</small></span>' +
    '<span class="nx-game-day-go" aria-hidden="true">›</span></button>' + nxReviewLegendHtml();
  const dayCards = '<div class="nx-game-day-cards">' + reviewCard + nxGameQuizDayCardHtml() +
    '<button type="button" class="nx-game-day-card" onclick="nxGameOpenStats()" aria-label="افتح إحصائياتي">' +
    '<span class="nx-game-day-icon" aria-hidden="true">📊</span>' +
    '<span class="nx-game-day-copy"><b>إحصائياتي</b><small>نشاطك وحفظك وسلاسلك في لمحة 🌴</small></span>' +
    '<span class="nx-game-day-go" aria-hidden="true">›</span></button></div>';
  box.innerHTML = hero + summary + dayCards + path;
  const cur = box.querySelector('.nx-journey-step.is-current');
  if(cur && typeof cur.scrollIntoView === 'function'){
    setTimeout(() => { try{ cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }catch(e){} }, 350);
  }
}
function nxOpenJourney(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'map', juz: 0, page: 0 };
  showTab('journey');
}
/* Toucher un juz ouvre SES PAGES dans le jeu (jamais le mushaf existant). */
function nxJourneyOpen(juz){
  nxGameStopAudio();
  nxJourneyView = { mode: 'juz', juz: Math.max(1, Math.min(30, parseInt(juz, 10) || 1)), page: 0 };
  nxGameRenderJuz(nxJourneyView.juz);
}
function nxGameBackToMap(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'map', juz: 0, page: 0 };
  nxRenderJourney();
}
/* ---------- v99 : galerie « 🏅 شاراتي » ---------- */
function nxGameOpenBadges(){
  nxGameStopAudio();
  nxJourneyView = { mode: 'badges', juz: 0, page: 0 };
  nxGameRenderBadges();
}
function nxGameNextBadgeHtml(next){
  if(!next) return '<p class="nx-game-next-badge">👑 جمعتَ الشارات كلها، ما شاء الله!</p>';
  return '<p class="nx-game-next-badge">🏅 الشارة التالية: <b>' + next.icon + ' ' + nxEsc(next.name) + '</b>' +
    ' — تبقّى <b>' + n(next.remaining) + '</b> (' + n(next.value) + '/' + n(next.goal) + ')</p>' +
    '<div class="nx-game-progress nx-game-next-progress" role="progressbar" aria-valuenow="' + n(next.pct) +
    '" aria-valuemin="0" aria-valuemax="100" aria-label="التقدم نحو الشارة التالية"><i style="width:' + n(next.pct) + '%"></i></div>';
}
function nxGameRenderBadges(){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'badges', juz: 0, page: 0 };
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const g = nxGameState();
  const stats = nxGameBadgeStats(g, getPage, data.doneCount, data.streak);
  if(nxGameBadgesInitSilent(g, stats) || nxGameBadgesSync(g, stats)) saveState();
  const list = nxGameBadgesEval(stats, g);
  const got = list.filter(b => b.unlocked).length;
  const next = nxGameNextBadge(list);
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">🏅 شاراتي</div>' +
      '<span class="nx-game-chip is-noor"><b>' + n(got) + '/' + n(list.length) + '</b> شارة</span>' +
    '</div>' +
    '<div class="nx-game-badges-hero">' + nxGameTravelerSvg('nx-game-traveler is-badges') +
      '<p class="nx-game-badges-hero-txt">' + (got
        ? 'جمعتَ <b>' + n(got) + '</b> شارة في رحلتك، واصل يا بطل 🌴'
        : 'أكمل أول صفحة لتربح أول شارة 🌱') + '</p>' +
    '</div>' +
    nxGameNextBadgeHtml(next);
  const grid = '<div class="nx-game-badges-grid">' + list.map((b, i) =>
    '<div class="nx-game-badge-card' + (b.unlocked ? ' is-on' : ' is-locked') + '" style="animation-delay:' + Math.min(i * 45, 800) + 'ms"' +
      ' role="img" aria-label="شارة ' + nxEsc(b.name) + ' — ' + (b.unlocked ? 'مفتوحة' : 'مقفلة') + '، ' + nxEsc(b.desc) + '">' +
      '<span class="nx-game-badge-icon" aria-hidden="true">' + b.icon + (b.unlocked ? '' : '<i class="nx-game-badge-lock">🔒</i>') + '</span>' +
      '<span class="nx-game-badge-name">' + nxEsc(b.name) + '</span>' +
      '<span class="nx-game-badge-desc">' + nxEsc(b.desc) + '</span>' +
      '<span class="nx-game-badge-bar" aria-hidden="true"><i style="width:' + n(b.pct) + '%"></i></span>' +
      '<span class="nx-game-badge-count">' + (b.unlocked ? 'تمت ✓' : n(b.value) + '/' + n(b.goal)) + '</span>' +
    '</div>'
  ).join('') + '</div>';
  box.innerHTML = head + grid;
  const sec = document.getElementById('journey');
  if(sec && typeof sec.scrollIntoView === 'function'){
    try{ sec.scrollIntoView({ block: 'start' }); }catch(e){}
  }
}
function nxGameRenderJuz(juz){
  const box = document.getElementById('journeyBody');
  if(!box) return;
  nxJourneyView = { mode: 'juz', juz, page: 0 };
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const step = data.steps[juz - 1];
  const g = nxGameState();
  if(nxReviewMigrate(g, getPage)) saveState();
  const jp = nxGameJuzPages(getPage, { start: step.start, end: step.end }, g.donePages);
  const chestReady = step.done && !g.chests[juz];
  const head =
    '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxGameBackToMap()" aria-label="عودة إلى خريطة الرحلة">› الخريطة</button>' +
      '<div class="nx-game-subtitle">الجزء ' + n(juz) + ' <small>' + step.name + '</small></div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b></span>' +
    '</div>' +
    '<div class="nx-game-progress" role="progressbar" aria-valuenow="' + n(jp.cleared) + '" aria-valuemin="0" aria-valuemax="' + n(jp.total) + '" aria-label="صفحات الجزء المنجزة">' +
      '<i style="width:' + Math.round(jp.cleared / jp.total * 100) + '%"></i>' +
    '</div>' +
    '<p class="nx-game-juz-sub">' + n(jp.cleared) + ' من ' + n(jp.total) + ' صفحة · ' +
      (jp.current ? 'صفحتك التالية: ' + n(jp.current) + ' 🏮' : 'الجزء مكتمل، أحسنت! 🌴') + '</p>' +
    (chestReady
      ? '<button type="button" class="nx-game-chest-btn" onclick="nxGameOpenChest(' + juz + ')" aria-label="افتح صندوق الجزء ' + n(juz) + '">🎁 افتح صندوق الجزء <b>+' + n(nxGameChestValue(juz)) + ' نور</b></button>'
      : (step.done ? '<p class="nx-game-chest-done">🎁 صندوق هذا الجزء فُتح — +' + n(nxGameChestValue(juz)) + ' نور</p>' : ''));
  const path = '<div class="nx-journey-path nx-game-pages">' + jp.pages.map((pg, i) => {
    const side = i % 2 === 0 ? 'side-a' : 'side-b';
    const revStatus = nxReviewStatus(g.review && g.review[pg.page]);
    const label = pg.status === 'done' ? 'تمت ✓' : (pg.status === 'current' ? 'ابدأ هنا 🏮' : 'قادمة');
    const revLabel = revStatus !== 'none' ? ' · ' + nxReviewLabel(revStatus) : '';
    return '<div class="nx-game-map-row">' +
      '<button type="button" class="nx-journey-step nx-game-page-step ' + side + ' is-' + pg.status + (revStatus !== 'none' ? ' is-review-' + revStatus : '') + '" style="animation-delay:' + Math.min(i * 30, 600) + 'ms" onclick="nxGameOpenPage(' + pg.page + ')" aria-label="صفحة ' + n(pg.page) + ' — ' + label + '، ابدأ الدرس">' +
      '<span class="nx-journey-node-wrap">' +
        (pg.status === 'current' ? nxGameTravelerSvg('nx-game-traveler is-node') : '') +
        '<span class="nx-journey-node"><span class="nx-journey-node-core">' + (pg.status === 'done' ? '✓' : n(pg.page)) + '</span></span>' +
      '</span>' +
      '<span class="nx-journey-card">' +
        '<span class="nx-journey-card-title">صفحة ' + n(pg.page) + '</span>' +
        nxJourneyStarsHtml(pg.stars) +
        '<span class="nx-journey-card-sub">' + label + revLabel + '</span>' +
      '</span></button></div>';
  }).join('') + '</div>';
  box.innerHTML = head + nxReviewLegendHtml() + path;
  const cur = box.querySelector('.nx-game-page-step.is-current');
  if(cur && typeof cur.scrollIntoView === 'function'){
    setTimeout(() => { try{ cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }catch(e){} }, 300);
  }
}
function nxGameOpenChest(juz){
  const data = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const step = data.steps[juz - 1];
  const g = nxGameState();
  const gained = nxGameClaimChest(g, juz, !!(step && step.done));
  if(gained > 0){
    saveState();
    nxGameSound('chest');
    nxGameVibrate([40, 60, 40]);
    showToast('🎁 صندوق الجزء ' + n(juz) + ' — +' + n(gained) + ' نقطة نور ✨');
  }
  nxGameRenderJuz(juz);
}
/* ---------- Leçon de page, entièrement dans le jeu ---------- */
function nxGameOpenPage(page){
  const p = Math.max(1, Math.min(604, parseInt(page, 10) || 1));
  nxGameStopAudio();
  nxGameLesson = { page: p, juz: juzForPage(p), step: 'read', ayat: null, challenge: null, challenges: [], qIndex: 0, tries: 0, qTries: 0, firstTry: false, error: false, sel: 0, hide: 'off', revealed: {}, timings: {} };
  nxJourneyView = { mode: 'lesson', juz: nxGameLesson.juz, page: p };
  nxGameRenderLesson();
  nxGameLoadAyat().then(all => {
    if(!nxGameLesson || nxGameLesson.page !== p) return;
    nxGameLesson.ayat = all.filter(v => {
      const parts = String(v.page).split('-').map(x => parseInt(x, 10));
      return p >= parts[0] && p <= (parts[1] || parts[0]);
    });
    nxGameLesson.challenges = nxGameChallenges(nxGameLesson.ayat, p + ':' + todayStr(), nxGameLesson.juz);
    nxGameLesson.qIndex = 0;
    nxGameLesson.challenge = nxGameLesson.challenges[0] || null;
    nxGameRenderLesson();
  }).catch(() => {
    if(!nxGameLesson || nxGameLesson.page !== p) return;
    nxGameLesson.error = true;
    nxGameRenderLesson();
  });
}
/* ---------- v98 : écoute du mushaf du jeu — suivi coloré + répétition hifd ----------
   Même read que v97 (premier NX_WARSH_AUDIO_READS, القارئ ياسين id 14) et timing
   RÉEL mp3quran via nxWarshTiming/nxWarshTimingScale/nxWarshTimingAyah.
   Aucun timing deviné : si l'API ne répond pas pour une sourate, on dégrade
   proprement (sélection manuelle au toucher, répétition de la sourate entière). */
function nxGameRead(){
  return (typeof NX_WARSH_AUDIO_READS !== 'undefined' && NX_WARSH_AUDIO_READS[0]) || null;
}
function nxGameStopAudio(){
  if(nxGamePlay && nxGamePlay.timer){ clearTimeout(nxGamePlay.timer); }
  nxGamePlay = null;
  if(nxGameAudio){ try{ nxGameAudio.pause(); }catch(e){} }
  nxMediaSessionClear('game');
  nxGamePaintPlay();
}
function nxGameLoadTiming(sura){
  const L = nxGameLesson;
  const read = nxGameRead();
  if(!L || !read || typeof nxWarshTiming !== 'function') return Promise.resolve([]);
  const key = String(Number(sura));
  if(L.timings[key]) return Promise.resolve(L.timings[key]);
  return nxWarshTiming(read.id, Number(sura)).then(list => {
    const scaled = (typeof nxWarshTimingScale === 'function') ? nxWarshTimingScale(read, list || []) : (list || []);
    if(nxGameLesson === L) L.timings[key] = scaled;
    return scaled;
  }).catch(() => []);
}
function nxGameEnsureAudio(sura){
  const read = nxGameRead();
  if(!read) return null;
  const src = read.server + String(sura).padStart(3, '0') + '.mp3';
  if(!nxGameAudio){
    nxGameAudio = new Audio();
    nxGameAudio.preload = 'auto';
    nxGameAudio.addEventListener('timeupdate', nxGameAudioTick);
    nxGameAudio.addEventListener('ended', nxGameAudioEnded);
    nxGameAudio.addEventListener('error', () => {
      if(nxGamePlay){ nxGameStopAudio(); showToast('تعذّر تشغيل الصوت — تحقق من الاتصال'); }
    });
  }
  if(nxGameAudio.dataset.sura !== String(sura)){
    nxGameAudio.dataset.sura = String(sura);
    nxGameAudio.src = src;
    nxGameAudio.load();
  }
  nxGameAudio.playbackRate = nxGameNormalizeRate(nxGameState().rate);
  return nxGameAudio;
}
function nxGamePlaySeg(){
  const P = nxGamePlay;
  if(!P || !P.segs.length) return;
  const seg = P.segs[P.segIx % P.segs.length];
  const a = nxGameEnsureAudio(seg.sura);
  if(!a){ nxGameStopAudio(); return; }
  const startAt = Math.max(0, Number(seg.start) || 0);
  const go = () => {
    if(nxGamePlay !== P) return;
    try{ a.currentTime = startAt; }catch(e){}
    a.playbackRate = nxGameNormalizeRate(nxGameState().rate);
    a.play().catch(() => { showToast('تعذّر تشغيل الصوت — تحقق من الاتصال'); nxGameStopAudio(); });
    nxGamePaintPlay();
  };
  if(a.readyState >= 1) go();
  else a.addEventListener('loadedmetadata', go, { once: true });
  const read = nxGameRead();
  nxMediaSessionSet('game',
    { title: 'سورة ' + (typeof nxSurahName === 'function' ? nxSurahName(seg.sura) : seg.sura) + ' — رحلة الأجزاء',
      artist: read ? read.name : '', album: 'قرآني' },
    { play: ()=>{ if(nxGameAudio) nxGameAudio.play().catch(()=>{}); },
      pause: ()=>{ if(nxGameAudio) nxGameAudio.pause(); },
      stop: ()=>nxGameStopAudio(),
      prev: ()=>nxGameStepAya(-1), next: ()=>nxGameStepAya(1) },
    a);
  nxGamePaintPlay();
}
/* Une lecture du segment (ou de la file de segments) vient de se terminer. */
function nxGameSegDone(){
  const P = nxGamePlay;
  if(!P) return;
  if(P.segIx < P.segs.length - 1){ P.segIx++; nxGamePlaySeg(); return; }
  if(P.mode === 'sura'){ nxGameStopAudio(); return; }
  const step = nxGameRepeatStep(P.left);
  P.left = step.left;
  if(!step.again){
    nxGameStopAudio();
    nxGameSound('win');
    showToast('تم التكرار، أحسنت 🌟');
    return;
  }
  P.segIx = 0;
  nxGamePaintPlay();
  // petite pause entre répétitions, pour répéter à voix haute
  if(nxGameAudio){ try{ nxGameAudio.pause(); }catch(e){} }
  P.timer = setTimeout(() => { if(nxGamePlay === P){ P.timer = null; nxGamePlaySeg(); } }, 700);
}
function nxGameAudioEnded(){
  if(nxGamePlay) nxGameSegDone();
}
function nxGameAudioTick(){
  const P = nxGamePlay, L = nxGameLesson, a = nxGameAudio;
  if(!P || !L || !a || a.paused) return;
  const seg = P.segs[P.segIx % P.segs.length];
  if(seg && seg.end != null && a.currentTime >= seg.end - 0.05){ nxGameSegDone(); return; }
  // suivi coloré : l'āyah en cours selon le timing réel
  const timing = L.timings[String(seg.sura)];
  if(timing && timing.length && typeof nxWarshTimingAyah === 'function'){
    const ayaNo = nxWarshTimingAyah(timing, a.currentTime);
    if(ayaNo){
      const ix = (L.ayat || []).findIndex(v => Number(v.sura_no) === Number(seg.sura) && Number(v.aya_no) === ayaNo);
      if(ix >= 0 && ix !== L.sel){
        L.sel = ix;
        nxGamePaintSel(true);
      }
    }
  }
}
function nxGameStartPlay(mode, segs){
  if(!segs || !segs.length) return;
  nxAudioBusStopAll('game');
  if(nxGamePlay && nxGamePlay.timer) clearTimeout(nxGamePlay.timer);
  const g = nxGameState();
  nxGamePlay = { mode, segs, segIx: 0, left: mode === 'sura' ? 1 : nxGameNormalizeRepeat(g.repeat), timer: null };
  nxGamePlaySeg();
}
function nxGameSelAya(){
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return null;
  return L.ayat[nxGameClampSel(L.sel, L.ayat.length)];
}
/* Écoute de la sourate à partir de l'āyah sélectionnée (suivi coloré ensuite). */
function nxGameListen(){
  if(nxGamePlay){ nxGameStopAudio(); return; }
  const v = nxGameSelAya();
  if(!v) return;
  const sura = Number(v.sura_no);
  nxGameLoadTiming(sura).then(timing => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    const seg = nxGameAyaSegment(timing, v.aya_no);
    nxGameStartPlay('sura', [{ sura, start: seg ? seg.start : 0, end: null }]);
  });
}
/* 🔁 تكرار الآية : boucle le segment de l'āyah sélectionnée (×3/×5/×10/∞). */
function nxGameRepeatAya(){
  if(nxGamePlay && nxGamePlay.mode === 'aya'){ nxGameStopAudio(); return; }
  const v = nxGameSelAya();
  if(!v) return;
  const sura = Number(v.sura_no);
  nxGameLoadTiming(sura).then(timing => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    const seg = nxGameAyaSegment(timing, v.aya_no);
    if(!seg) showToast('توقيت الآيات غير متاح — سيُكرَّر صوت السورة كاملاً');
    nxGameStartPlay('aya', [{ sura, start: seg ? seg.start : 0, end: seg ? seg.end : null }]);
  });
}
/* تكرار الصفحة : boucle de la première à la dernière āyah de la page
   (file de segments si la page couvre deux sourates). */
function nxGameRepeatPage(){
  if(nxGamePlay && nxGamePlay.mode === 'page'){ nxGameStopAudio(); return; }
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return;
  const groups = [];
  for(const v of L.ayat){
    const sura = Number(v.sura_no);
    const last = groups[groups.length - 1];
    if(last && last.sura === sura) last.last = v; else groups.push({ sura, first: v, last: v });
  }
  Promise.all(groups.map(gr => nxGameLoadTiming(gr.sura))).then(timings => {
    if(!nxGameLesson || nxJourneyView.mode !== 'lesson') return;
    let degraded = false;
    const segs = groups.map((gr, i) => {
      const a = nxGameAyaSegment(timings[i], gr.first.aya_no);
      const b = nxGameAyaSegment(timings[i], gr.last.aya_no);
      if(!a || !b){ degraded = true; return { sura: gr.sura, start: 0, end: null }; }
      return { sura: gr.sura, start: a.start, end: b.end };
    });
    if(degraded) showToast('توقيت الآيات غير متاح — سيُكرَّر صوت السورة كاملاً');
    nxGameStartPlay('page', segs);
  });
}
function nxGameSetRepeat(v){
  const g = nxGameState();
  g.repeat = nxGameNormalizeRepeat(v);
  saveState();
  if(nxGamePlay && nxGamePlay.mode !== 'sura') nxGamePlay.left = g.repeat;
  nxGamePaintPlay();
}
function nxGameCycleRate(){
  const g = nxGameState();
  g.rate = nxGameRateNext(g.rate);
  saveState();
  if(nxGameAudio) nxGameAudio.playbackRate = g.rate;
  nxGamePaintPlay();
}
/* Sélection colorée d'une āyah (toucher, précédent/suivant, ou suivi audio). */
function nxGameSelectAya(i){
  const L = nxGameLesson;
  if(!L || !L.ayat || !L.ayat.length) return;
  L.sel = nxGameClampSel(i, L.ayat.length);
  /* Page cachée = TOUTES les ayat cachées : toucher une ayah la sélectionne
     (audio/répétition inchangés) mais ne la révèle jamais. Seul
     إظهار الصفحة réaffiche tout. */
  nxGamePaintSel(false);
  const v = nxGameSelAya();
  if(!v) return;
  if(nxGamePlay && nxGamePlay.mode === 'aya'){ nxGameStopAudio(); nxGameRepeatAya(); return; }
  if(nxGamePlay && nxGamePlay.mode === 'sura'){
    const sura = Number(v.sura_no);
    nxGameLoadTiming(sura).then(timing => {
      if(!nxGamePlay || nxGamePlay.mode !== 'sura') return;
      const seg = nxGameAyaSegment(timing, v.aya_no);
      nxGameStartPlay('sura', [{ sura, start: seg ? seg.start : 0, end: null }]);
    });
  }
}
function nxGameStepAya(d){
  const L = nxGameLesson;
  if(!L || !L.ayat) return;
  L.sel = nxGameClampSel((L.sel || 0) + d, L.ayat.length);
  nxGamePaintSel(true);
}
function nxGameAyaKey(ev, i){
  if(ev && (ev.key === 'Enter' || ev.key === ' ')){ ev.preventDefault(); nxGameSelectAya(i); }
}
/* إخفاء الصفحة / إخفاء الآية : flou pour tester la mémorisation. */
function nxGameToggleHide(mode){
  const L = nxGameLesson;
  if(!L) return;
  L.hide = L.hide === mode ? 'off' : mode;
  L.revealed = {};
  nxGamePaintSel(false);
  nxGamePaintPlay();
}
function nxGamePaintSel(scroll){
  const L = nxGameLesson;
  if(!L || !L.ayat) return;
  const spans = document.querySelectorAll('.nx-game-aya');
  spans.forEach((el, i) => {
    el.classList.toggle('is-sel', i === L.sel);
    el.classList.toggle('is-masked', L.hide === 'aya' && i === L.sel);
    el.classList.toggle('is-revealed', !!L.revealed[i]);
    el.setAttribute('aria-pressed', i === L.sel ? 'true' : 'false');
  });
  const text = document.getElementById('nxGamePageText');
  if(text) text.classList.toggle('hide-all', L.hide === 'all');
  const v = nxGameSelAya();
  const label = document.getElementById('nxGameSelLabel');
  if(label && v) label.textContent = 'الآية ' + n(v.aya_no) + ' من ' + n(L.ayat.length) + ' في الصفحة';
  if(scroll && spans[L.sel] && spans[L.sel].scrollIntoView){
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{ spans[L.sel].scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); }catch(e){}
  }
}
function nxGamePaintPlay(){
  const L = nxGameLesson;
  const g = nxGameState();
  const P = nxGamePlay;
  const playing = !!(P && nxGameAudio && !nxGameAudio.paused);
  const listenBtn = document.getElementById('nxGameListenBtn');
  if(listenBtn) listenBtn.innerHTML = P && P.mode === 'sura' ? '⏸ إيقاف الصوت' : '🔊 استمع إلى السورة';
  const repAyaBtn = document.getElementById('nxGameRepAyaBtn');
  if(repAyaBtn){
    repAyaBtn.classList.toggle('is-on', !!(P && P.mode === 'aya'));
    repAyaBtn.innerHTML = P && P.mode === 'aya' ? '⏹ إيقاف التكرار' : '🔁 تكرار الآية';
  }
  const repPageBtn = document.getElementById('nxGameRepPageBtn');
  if(repPageBtn){
    repPageBtn.classList.toggle('is-on', !!(P && P.mode === 'page'));
    repPageBtn.innerHTML = P && P.mode === 'page' ? '⏹ إيقاف التكرار' : '🔁 تكرار الصفحة';
  }
  const status = document.getElementById('nxGameRepStatus');
  if(status){
    if(P && P.mode !== 'sura'){
      status.hidden = false;
      status.innerHTML = '🔁 ' + (P.mode === 'aya' ? 'تكرار الآية' : 'تكرار الصفحة') +
        (P.left === 0 ? ' — بلا نهاية ∞' : ' — تبقّى ' + n(P.left)) +
        (playing ? '' : ' …');
    } else status.hidden = true;
  }
  document.querySelectorAll('.nx-game-rep-chip').forEach(chip => {
    const on = Number(chip.dataset.repeat) === nxGameNormalizeRepeat(g.repeat);
    chip.classList.toggle('is-on', on);
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const rateBtn = document.getElementById('nxGameRateBtn');
  if(rateBtn) rateBtn.innerHTML = '⏩ السرعة ' + String(nxGameNormalizeRate(g.rate)).replace('.', '٫') + '×';
  const hideAllBtn = document.getElementById('nxGameHideAllBtn');
  if(hideAllBtn){
    hideAllBtn.classList.toggle('is-on', !!(L && L.hide === 'all'));
    hideAllBtn.innerHTML = L && L.hide === 'all' ? '👁 إظهار الصفحة' : '🙈 إخفاء الصفحة';
  }
  const hideAyaBtn = document.getElementById('nxGameHideAyaBtn');
  if(hideAyaBtn){
    hideAyaBtn.classList.toggle('is-on', !!(L && L.hide === 'aya'));
    hideAyaBtn.innerHTML = L && L.hide === 'aya' ? '👁 إظهار الآية' : '🙈 إخفاء الآية';
  }
}
function nxGameLessonHeadHtml(){
  const L = nxGameLesson;
  const g = nxGameState();
  const steps = ['اقرأ واستمع', 'التحدي', 'أحسنت'];
  const cur = L.step === 'read' ? 0 : (L.step === 'challenge' ? 1 : 2);
  return '<div class="nx-game-subhead">' +
      '<button type="button" class="nx-game-back" onclick="nxJourneyOpen(' + L.juz + ')" aria-label="عودة إلى صفحات الجزء">› الجزء ' + n(L.juz) + '</button>' +
      '<div class="nx-game-subtitle">صفحة ' + n(L.page) + '</div>' +
      '<span class="nx-game-chip is-noor">✨ <b>' + n(g.noor) + '</b></span>' +
    '</div>' +
    '<div class="nx-game-steps" aria-label="خطوات الدرس">' + steps.map((s, i) =>
      '<span class="nx-game-step-dot' + (i < cur ? ' done' : (i === cur ? ' on' : '')) + '">' + (i < cur ? '✓' : n(i + 1)) + ' ' + s + '</span>'
    ).join('<i class="nx-game-step-line"></i>') + '</div>';
}
function nxGameRenderLesson(){
  const box = document.getElementById('journeyBody');
  const L = nxGameLesson;
  if(!box || !L) return;
  let body = '';
  if(L.step === 'read'){
    if(L.error){
      body = '<div class="nx-game-card"><p class="nx-game-msg">تعذّر تحميل نص الصفحة الآن. تحقق من الاتصال ثم أعد المحاولة.</p>' +
        '<button type="button" class="nx-game-btn" onclick="nxGameOpenPage(' + L.page + ')">إعادة المحاولة</button></div>';
    } else if(!L.ayat){
      body = '<div class="nx-game-card"><p class="nx-game-msg">جارٍ تجهيز الصفحة… 🏮</p></div>';
    } else if(!L.ayat.length){
      body = '<div class="nx-game-card"><p class="nx-game-msg">لا نص متاح لهذه الصفحة في بيانات المصحف.</p></div>';
    } else {
      const suraName = String(L.ayat[0].sura_name_ar || '').trim();
      const gfs = nxGameState().fontSize || 26;
      const g = nxGameState();
      L.sel = nxGameClampSel(L.sel, L.ayat.length);
      const selV = L.ayat[L.sel];
      const repChips = [3, 5, 10, 0].map(v =>
        '<button type="button" class="nx-game-rep-chip' + (nxGameNormalizeRepeat(g.repeat) === v ? ' is-on' : '') + '" data-repeat="' + v + '" onclick="nxGameSetRepeat(' + v + ')" aria-pressed="' + (nxGameNormalizeRepeat(g.repeat) === v) + '" aria-label="عدد مرات التكرار ' + (v === 0 ? 'بلا نهاية' : n(v)) + '">' + (v === 0 ? '∞' : '×' + n(v)) + '</button>'
      ).join('');
      body =
        '<div class="nx-game-card nx-game-mushaf-card">' +
          '<span class="nx-game-sparkle s1" aria-hidden="true">✦</span>' +
          '<span class="nx-game-sparkle s2" aria-hidden="true">✦</span>' +
          '<span class="nx-game-sparkle s3" aria-hidden="true">✦</span>' +
          '<span class="nx-game-lantern-badge" aria-hidden="true">🏮</span>' +
          '<div class="nx-game-mushaf-head">' +
            '<h3 class="nx-game-mushaf-title">سورة ' + nxEsc(suraName) + '</h3>' +
            '<div class="nx-game-mushaf-line" aria-hidden="true"><i></i></div>' +
            '<div class="nx-game-mushaf-meta">' + n(L.ayat.length) + ' آية في الصفحة • صفحة ' + n(L.page) + ' • رواية ورش</div>' +
            '<div class="nx-game-font" role="group" aria-label="حجم خط مصحف اللعبة">' +
              '<button type="button" class="nx-game-font-btn" onclick="nxGameStepFont(-2)" aria-label="تصغير الخط">−</button>' +
              '<span class="nx-game-font-val">' + n(gfs) + '</span>' +
              '<button type="button" class="nx-game-font-btn" onclick="nxGameStepFont(2)" aria-label="تكبير الخط">+</button>' +
            '</div>' +
          '</div>' +
          '<div class="nx-game-page-text' + (L.hide === 'all' ? ' hide-all' : '') + '" id="nxGamePageText" lang="ar" dir="rtl" style="font-size:' + gfs + 'px">' +
            L.ayat.map((v, i) =>
              '<span class="nx-game-aya' + (i === L.sel ? ' is-sel' : '') + (L.hide === 'aya' && i === L.sel ? ' is-masked' : '') + (L.revealed[i] ? ' is-revealed' : '') + '"' +
              ' role="button" tabindex="0" aria-pressed="' + (i === L.sel) + '" aria-label="آية ' + n(v.aya_no) + ' — اخترها للحفظ والتكرار"' +
              ' style="animation-delay:' + Math.min(i * 70, 900) + 'ms"' +
              ' onclick="nxGameSelectAya(' + i + ')" onkeydown="nxGameAyaKey(event,' + i + ')">' + nxEsc(v.aya_text) + '</span>'
            ).join(' ') +
          '</div>' +
          '<div class="nx-game-hifd" aria-label="أدوات الحفظ">' +
            '<div class="nx-game-hifd-row">' +
              '<button type="button" class="nx-game-tool-btn" onclick="nxGameStepAya(1)" aria-label="الآية التالية">الآية التالية ›</button>' +
              '<span class="nx-game-sel-label" id="nxGameSelLabel">الآية ' + n(selV.aya_no) + ' من ' + n(L.ayat.length) + ' في الصفحة</span>' +
              '<button type="button" class="nx-game-tool-btn" onclick="nxGameStepAya(-1)" aria-label="الآية السابقة">‹ الآية السابقة</button>' +
            '</div>' +
            '<div class="nx-game-hifd-row">' +
              '<span class="nx-game-hifd-label">عدد التكرار</span>' + repChips +
              '<button type="button" class="nx-game-tool-btn" id="nxGameRateBtn" onclick="nxGameCycleRate()" aria-label="سرعة الاستماع">⏩ السرعة ' + String(nxGameNormalizeRate(g.rate)).replace('.', '٫') + '×</button>' +
            '</div>' +
            '<div class="nx-game-hifd-grid">' +
              '<button type="button" class="nx-game-tool-btn is-main" id="nxGameRepAyaBtn" onclick="nxGameRepeatAya()" aria-label="تكرار الآية المختارة">🔁 تكرار الآية</button>' +
              '<button type="button" class="nx-game-tool-btn is-main" id="nxGameRepPageBtn" onclick="nxGameRepeatPage()" aria-label="تكرار الصفحة كاملة">🔁 تكرار الصفحة</button>' +
              '<button type="button" class="nx-game-tool-btn' + (L.hide === 'all' ? ' is-on' : '') + '" id="nxGameHideAllBtn" onclick="nxGameToggleHide(\'all\')" aria-label="إخفاء نص الصفحة لاختبار الحفظ">' + (L.hide === 'all' ? '👁 إظهار الصفحة' : '🙈 إخفاء الصفحة') + '</button>' +
              '<button type="button" class="nx-game-tool-btn' + (L.hide === 'aya' ? ' is-on' : '') + '" id="nxGameHideAyaBtn" onclick="nxGameToggleHide(\'aya\')" aria-label="إخفاء الآية المختارة فقط">' + (L.hide === 'aya' ? '👁 إظهار الآية' : '🙈 إخفاء الآية') + '</button>' +
            '</div>' +
            '<p class="nx-game-rep-status" id="nxGameRepStatus" hidden></p>' +
            '<p class="nx-game-hifd-hint">المس آية لاختيارها، وستتلوّن أثناء الاستماع 🌟</p>' +
          '</div>' +
          '<div class="nx-game-actions">' +
            '<button type="button" class="nx-game-btn is-soft" id="nxGameListenBtn" onclick="nxGameListen()" aria-label="استمع إلى سورة ' + nxEsc(suraName) + '">🔊 استمع إلى السورة</button>' +
            '<button type="button" class="nx-game-btn" onclick="nxGameReadDone()">قرأتُ الصفحة ✓ إلى التحدي</button>' +
          '</div>' +
        '</div>';
    }
  } else if(L.step === 'challenge'){
    const c = L.challenge;
    if(!c){
      body = '<div class="nx-game-card"><p class="nx-game-msg">لا تحدي لهذه الصفحة اليوم — أكمل مباشرة 🌴</p>' +
        '<div class="nx-game-actions"><button type="button" class="nx-game-btn" onclick="nxGameFinish(false)">إنهاء الصفحة ✓</button></div></div>';
    } else {
      body =
        '<div class="nx-game-card nx-game-mushaf-card">' +
          '<div class="nx-game-page-head">🧩 أكمل الآية — سورة ' + nxEsc(c.sura_name) + '، آية ' + n(c.aya_no) + '</div>' +
          '<div class="nx-game-qprogress"><span>السؤال ' + n(L.qIndex + 1) + ' من ' + n(L.challenges.length) + '</span>' +
          '<span class="nx-game-qbar"><i style="width:' + Math.round((L.qIndex + 1) / L.challenges.length * 100) + '%"></i></span></div>' +
          '<p class="nx-game-challenge-text" lang="ar" dir="rtl">' + nxEsc(c.masked) + '</p>' +
          '<p class="nx-game-msg" id="nxGameFeedback">' + (L.qTries ? 'قريب! جرّب مرة أخرى، أنت قادر 💪' : (c.maskCount > 1 ? 'ما الكلمتان الناقصتان؟' : 'ما الكلمة الناقصة؟') + (c.hint ? ' · تلميح: تبدأ بـ «' + nxEsc(c.hint) + '»' : '')) + '</p>' +
          '<div class="nx-game-choices">' + c.choices.map((ch, i) =>
            '<button type="button" class="nx-game-choice" onclick="nxGameAnswer(' + i + ')" aria-label="اختيار: ' + nxEsc(ch) + '">' + nxEsc(ch) + '</button>'
          ).join('') + '</div>' +
        '</div>';
    }
  } else if(L.step === 'done'){
    const r = L.result || { gained: 0, first: false, quest: false };
    const next = L.page < 604 ? L.page + 1 : 0;
    const praise = r.praise || { title: '🎉 أحسنت يا بطل!', sub: 'خطوة نور جديدة في رحلتك ✨' };
    const pageStars = Math.max(0, Math.min(3, r.pageStars || 0));
    const rain = Array.from({ length: 18 }, (_, i) => {
      const icons = ['✦', '⭐', '✨', '🏮'];
      return '<span style="inset-inline-start:' + ((i * 53) % 96) + '%;animation-delay:' + (i * 0.14).toFixed(2) +
        's;animation-duration:' + (2.4 + (i % 5) * 0.35).toFixed(2) + 's">' + icons[i % icons.length] + '</span>';
    }).join('');
    const starsHtml = [1, 2, 3].map(i =>
      '<span class="nx-game-page-star' + (i <= pageStars ? ' on' : '') + '" style="animation-delay:' + (0.25 + i * 0.28).toFixed(2) + 's" aria-hidden="true">★</span>'
    ).join('');
    const newBadges = (r.newBadges || []).map(b =>
      '<div class="nx-game-new-badge" role="status">' +
        '<span class="nx-game-new-badge-halo" aria-hidden="true"></span>' +
        '<span class="nx-game-new-badge-icon" aria-hidden="true">' + b.icon + '</span>' +
        '<span class="nx-game-new-badge-txt"><b>🏅 شارة جديدة! ' + nxEsc(b.name) + '</b><small>' + nxEsc(b.desc) + '</small></span>' +
      '</div>'
    ).join('');
    body =
      '<div class="nx-game-card nx-game-celebrate">' +
        '<div class="nx-game-star-rain" aria-hidden="true">' + rain + '</div>' +
        '<div class="nx-game-stars-burst" aria-hidden="true"><span>⭐</span><span>✨</span><span>🏮</span><span>✨</span><span>⭐</span></div>' +
        '<div class="nx-game-celebrate-stage"><span class="nx-game-light-ring" aria-hidden="true"></span>' +
          nxGameTravelerSvg('nx-game-traveler is-celebrate') + '</div>' +
        '<h3 class="nx-game-done-title">' + nxEsc(praise.title) + '</h3>' +
        '<p class="nx-game-praise-sub">' + nxEsc(praise.sub) + '</p>' +
        '<p class="nx-game-done-page">صفحة ' + n(L.page) + ' تمت 🎉</p>' +
        '<div class="nx-game-page-stars" role="img" aria-label="نجوم الصفحة ' + n(pageStars) + ' من ٣">' + starsHtml + '</div>' +
        '<p class="nx-game-msg">' +
          (r.gained > 0
            ? '+' + n(r.gained) + ' نقطة نور ✨ · مجموعك <b class="nx-game-noor-count" id="nxGameNoorCount" data-from="' +
              n(r.noorFrom || 0) + '" data-to="' + n(r.noorTo || 0) + '">' + n(r.noorTo || 0) + '</b> نور'
            : 'هذه الصفحة أنجزتها من قبل، أعدتها الآن للمراجعة ونجحت ✓') +
          '<br>' + (L.reviewClean ? '🟢 مراجعة قادمة بعد ' + n(L.reviewNextDays || 1) + ' يوم' : '🟠 ستعود للمراجعة غداً') +
          (r.quest ? '<br>🎯 مهمة اليوم تمت!' : '') +
          (L.chestHint ? '<br>🎁 أكملتَ الجزء! صندوق ينتظرك في صفحات الجزء' : '') +
        '</p>' +
        newBadges +
        nxGameNextBadgeHtml(r.nextBadge || null) +
        '<div class="nx-game-actions">' +
          (nxReviewDueList(nxGameState()).length ? '<button type="button" class="nx-game-btn is-gold" onclick="nxGameOpenReview()">🔁 مراجعة اليوم (' + n(nxReviewDueList(nxGameState()).length) + ')</button>' : '') +
          (next ? '<button type="button" class="nx-game-btn" onclick="nxGameOpenPage(' + next + ')">الصفحة التالية ' + n(next) + ' ←</button>' : '') +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxJourneyOpen(' + L.juz + ')">صفحات الجزء</button>' +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxGameOpenBadges()">🏅 شاراتي</button>' +
          '<button type="button" class="nx-game-btn is-soft" onclick="nxGameBackToMap()">🗺️ الخريطة</button>' +
        '</div>' +
      '</div>';
  }
  box.innerHTML = nxGameLessonHeadHtml() + body;
  nxGamePaintPlay();
  if(L.step === 'done') nxGameAnimateNoor();
  const sec = document.getElementById('journey');
  if(sec && typeof sec.scrollIntoView === 'function'){
    try{ sec.scrollIntoView({ block: 'start' }); }catch(e){}
  }
}
/* v99 : compteur نور qui défile jusqu'au nouveau total (reduced-motion : direct) */
function nxGameAnimateNoor(){
  const el = document.getElementById('nxGameNoorCount');
  if(!el) return;
  const from = Math.max(0, Math.floor(Number(el.dataset.from) || 0));
  const to = Math.max(0, Math.floor(Number(el.dataset.to) || 0));
  if(from === to || typeof requestAnimationFrame !== 'function' ||
     (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)){
    el.textContent = n(to);
    return;
  }
  const t0 = Date.now(), dur = 950;
  const tick = () => {
    const k = Math.min(1, (Date.now() - t0) / dur);
    const ease = 1 - Math.pow(1 - k, 3);
    el.textContent = n(Math.round(from + (to - from) * ease));
    if(k < 1) requestAnimationFrame(tick);
  };
  el.textContent = n(from);
  requestAnimationFrame(tick);
}
function nxGameReadDone(){
  if(!nxGameLesson) return;
  nxGameStopAudio();
  nxGameLesson.step = 'challenge';
  nxGameRenderLesson();
}
function nxGameAnswer(i){
  const L = nxGameLesson;
  if(!L || !L.challenge) return;
  if(i === L.challenge.correctIndex){
    if(L.qIndex === 0) L.firstTry = L.tries === 0;
    else if(L.qTries > 0) L.firstTry = false;
    const isLast = L.qIndex >= L.challenges.length - 1;
    nxGameSound('win');
    nxGameVibrate(30);
    // choix explicite : إنهاء بالتلاوة فقط، أو تأكيد الحفظ aussi
    const box = document.getElementById('journeyBody');
    if(box){
      box.innerHTML = nxGameLessonHeadHtml() +
        '<div class="nx-game-card nx-game-mushaf-card nx-game-celebrate">' +
          '<div class="nx-game-stars-burst" aria-hidden="true"><span>⭐</span><span>✨</span><span>⭐</span></div>' +
          '<h3 class="nx-game-done-title">إجابة صحيحة! 🎉</h3>' +
          '<p class="nx-game-challenge-text" lang="ar" dir="rtl">' + nxEsc(L.challenge.masked.replace('……', L.challenge.answer)) + '</p>' +
          '<p class="nx-game-msg">سورة ' + nxEsc(L.challenge.sura_name) + '، آية ' + n(L.challenge.aya_no) + '</p>' +
          '<p class="nx-game-msg">السؤال ' + n(L.qIndex + 1) + ' من ' + n(L.challenges.length) + ' ✓</p>' +
          '<div class="nx-game-actions">' +
            (isLast
              ? '<button type="button" class="nx-game-btn" onclick="nxGameFinish(false)">إنهاء الصفحة ✓</button>' +
                '<button type="button" class="nx-game-btn is-gold" onclick="nxGameFinish(true)">حفظتُها أيضاً 🌟</button>'
              : '<button type="button" class="nx-game-btn" onclick="nxGameNextQuestion()">السؤال التالي ←</button>') +
          '</div>' +
        '</div>';
    }
  } else {
    L.tries++; L.qTries++;
    nxGameVibrate(15);
    const btns = document.querySelectorAll('.nx-game-choice');
    if(btns[i]){ btns[i].classList.add('is-wrong'); btns[i].disabled = true; }
    const fb = document.getElementById('nxGameFeedback');
    if(fb) fb.textContent = 'قريب! جرّب مرة أخرى، أنت قادر 💪';
  }
}
function nxGameNextQuestion(){
  const L = nxGameLesson;
  if(!L || L.qIndex >= L.challenges.length - 1) return;
  L.qIndex++; L.qTries = 0;
  L.challenge = L.challenges[L.qIndex];
  nxGameRenderLesson();
}
function nxGameFinish(hifz){
  const L = nxGameLesson;
  if(!L) return;
  nxGameStopAudio();
  const before = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  const wasDone = before.steps[L.juz - 1] && before.steps[L.juz - 1].done;
  const g = nxGameState();
  const noorFrom = g.noor;
  // v99 : badges déjà mérités avant cette page = vus en silence, jamais célébrés
  nxGameBadgesInitSilent(g, nxGameBadgeStats(g, getPage, before.doneCount, before.streak));
  // progression réelle : تلاوة toujours, حفظ seulement si confirmé explicitement
  const patch = { t: 1 };
  if(hifz) patch.h = 1;
  setPage(L.page, patch);
  const result = nxGameAward(g, L.page, todayStr(), { firstTry: L.firstTry, hifz: !!hifz });
  // v148 : réussite sans faute = verte + délai espacé ; avec fautes =
  // orange dès le lendemain, pour refaire la page à froid.
  const reviewEntry = nxReviewRecord(g, L.page, !!L.firstTry);
  L.reviewNextDays = NX_REVIEW_DAYS[reviewEntry.step];
  L.reviewClean = !!L.firstTry;
  const after = nxJourneyData(getPage, pagesForJuz, JUZ_NAMES, calcStreak());
  L.chestHint = !wasDone && after.steps[L.juz - 1] && after.steps[L.juz - 1].done && !g.chests[L.juz];
  const statsAfter = nxGameBadgeStats(g, getPage, after.doneCount, after.streak);
  const newBadges = nxGameBadgesCollect(g, statsAfter);
  const praise = nxGamePraise({
    chestHint: !!L.chestHint,
    firstPage: result.first && statsAfter.pages === 1,
    hifz: !!hifz, firstTry: !!L.firstTry, quest: result.quest,
    review: !result.first,
    seed: L.page + ':' + statsAfter.pages + ':' + g.questCount + ':' + g.firstTryCount
  }, g.lastPraise);
  g.lastPraise = praise.ix;
  L.result = Object.assign({}, result, {
    newBadges,
    nextBadge: nxGameNextBadge(nxGameBadgesEval(statsAfter, g)),
    praise,
    pageStars: nxGamePageStars(getPage(L.page)),
    noorFrom, noorTo: g.noor
  });
  saveState();
  if(typeof nxSyncSchedules === 'function') nxSyncSchedules(true).catch(()=>{});
  L.step = 'done';
  if(newBadges.length){ nxGameSound('chest'); nxGameVibrate([40, 60, 40, 60, 80]); }
  else if(result.gained > 0){ nxGameSound('win'); nxGameVibrate([30, 50, 30]); }
  nxGameRenderLesson();
  if(typeof nxRenderHomeProgress === 'function') nxRenderHomeProgress();
}
