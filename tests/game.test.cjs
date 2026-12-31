/* Tests رحلة الأجزاء : jeu, badges, statistiques (v101 : rangés par domaine, assertions inchangées). */
const { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer } = require('./helpers.cjs');

test('v96: رحلة الأجزاء — voyage des 30 juz dérivé de la progression réelle', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(html.includes("const APP_BUILD='quran-program-v115';"));
  // écran + carte d'entrée accueil, barre basse inchangée (4 onglets)
  assert.match(html, /<section class="section" id="journey" aria-label="رحلة الأجزاء">/);
  assert.match(html, /id="homeJourneyEntry" onclick="nxOpenJourney\(\)"/);
  assert.equal((html.match(/class="tab[ "]/g) || []).length, 5); // v103 : الرئيسية/وردي/الرحلة/المحتوى/القائمة
  assert.match(html, /if\(target==='journey' && typeof nxRenderJourney==='function'\) nxRenderJourney\(\);/);
  // v97 : toucher un juz ouvre ses pages DANS le jeu (plus de redirection mushaf)
  assert.match(app, /function nxJourneyOpen\(juz\)\{[\s\S]*?nxGameRenderJuz/);
  assert.match(app, /id === 'journey'\) return 'journey';/); // v101
  // style serpentin + reduced motion + sombre
  assert.match(css, /\.nx-journey-path::before/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\{\s*\.nx-journey-step\{animation:none\}/);
  assert.match(css, /body\.nx\.dark \.nx-journey-path/);

  const ctx = loadPrayerContext();
  assert.deepEqual([...ctx.__journeyBadges], [5, 10, 15, 20, 25, 30]);
  // faux mushaf : 30 juz de 20 pages (1..600), progression factice par page
  const pagesForJuz = j => ({ start: (j - 1) * 20 + 1, end: j * 20 });
  const names = Array.from({ length: 30 }, (_, i) => 'جزء' + (i + 1));
  const mk = spec => p => {
    const j = Math.ceil(p / 20);
    const s = spec[j] || {};
    return { t: s.t ? 1 : 0, h: s.h ? 1 : 0, n: s.n ? 1 : 0, f: s.f ? 1 : 0 };
  };
  // juz 1: حفظ+مراجعة complets (3 étoiles) ; 2: حفظ complet (2) ; 3: تلاوة complète (1) ;
  // 4: moitié حفظ (en cours) ; reste vierge. Pages du juz 4 : 61..80, 10 حفظ.
  const getPage = p => {
    const j = Math.ceil(p / 20);
    if (j === 1) return { t: 1, h: 1, n: 1, f: 1 };
    if (j === 2) return { t: 1, h: 1, n: 0, f: 0 };
    if (j === 3) return { t: 1, h: 0, n: 0, f: 0 };
    if (j === 4) return p <= 70 ? { t: 1, h: 1, n: 0, f: 0 } : { t: 0, h: 0, n: 0, f: 0 };
    return { t: 0, h: 0, n: 0, f: 0 };
  };
  const data = ctx.__journeyData(getPage, pagesForJuz, names, 4);
  assert.equal(data.steps.length, 30);
  assert.equal(data.doneCount, 2);
  assert.equal(data.starsTotal, 3 + 2 + 1);
  assert.equal(data.current, 3); // premier juz non حفظ complet
  assert.equal(data.steps[0].status, 'done'); assert.equal(data.steps[0].stars, 3);
  assert.equal(data.steps[1].stars, 2);
  assert.equal(data.steps[2].status, 'current'); assert.equal(data.steps[2].stars, 1);
  assert.equal(data.steps[3].status, 'todo'); assert.equal(data.steps[3].pct, 50); assert.equal(data.steps[3].started, true);
  assert.equal(data.steps[4].started, false); assert.equal(data.steps[4].stars, 0);
  assert.equal(data.steps[29].start, 581); // navigation : première page du juz 30
  assert.ok(data.badges.every(b => !b.unlocked)); // 2 juz < seuil 5
  assert.equal(data.streak, 4);
  // badges : 5 juz حفظ complets débloquent le premier, 30 débloquent la ختمة
  const five = ctx.__journeyData(mk({ 1: { h: 1 }, 2: { h: 1 }, 3: { h: 1 }, 4: { h: 1 }, 5: { h: 1 } }), pagesForJuz, names, 0);
  assert.equal(five.doneCount, 5);
  assert.equal(five.badges[0].unlocked, true);
  assert.equal(five.badges[1].unlocked, false);
  const all = ctx.__journeyData(() => ({ t: 1, h: 1, n: 1, f: 1 }), pagesForJuz, names, 0);
  assert.equal(all.doneCount, 30); assert.equal(all.starsTotal, 90); assert.equal(all.current, 0);
  assert.ok(all.badges.every(b => b.unlocked));
  assert.equal(all.badges[5].khatma, true);
  // série de jours depuis activityDays existant (aujourd'hui ou hier, sans trou)
  const days = { '2026-12-27': true, '2026-12-28': true, '2026-12-29': true };
  assert.equal(ctx.__journeyStreak(days, '2026-12-29'), 3);
  assert.equal(ctx.__journeyStreak(days, '2026-12-30'), 3); // pas encore actif aujourd'hui
  assert.equal(ctx.__journeyStreak(days, '2026-12-31'), 0);
  assert.equal(ctx.__journeyStreak({}, '2026-12-29'), 0);
});

test('v97: رحلة الأجزاء — jeu du désert (pages, mini-défi, نور, coffres, quête)', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(html.includes("const APP_BUILD='quran-program-v115';"));
  // carte désert / voyageur / HUD / leçon dans le jeu, AUCUNE redirection mushaf
  assert.match(app, /nxGameDesertSvg/);
  assert.match(app, /nxGameTravelerSvg/);
  assert.match(app, /نقاط النور/);
  assert.match(app, /أكمل صفحة اليوم/);
  assert.match(app, /function nxJourneyOpen\(juz\)\{[\s\S]*?nxGameRenderJuz/);
  const journeyBlock = app.slice(app.indexOf('v96/v97 : رحلة الأجزاء'), app.indexOf('v59 : carte تقدم الحفظ'));
  assert.ok(!journeyBlock.includes('goPage('), 'le jeu ne redirige pas vers le mushaf images');
  assert.ok(!journeyBlock.includes('nxWarshOpen('), 'le jeu ne redirige pas vers le mushaf textuel');
  assert.match(journeyBlock, /nxGameLoadAyat/); // texte de la page affiché DANS la leçon
  assert.match(journeyBlock, /الصفحة التالية/); // enchaînement dans le jeu
  assert.match(css, /\.nx-game-hero\{/);
  assert.match(css, /\.nx-game-traveler\.is-node/);
  assert.match(css, /body\.nx\.dark \.nx-game-hero/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\{\s*\.nx-game-traveler/);
  // carte d'entrée accueil attractive
  assert.match(html, /id="homeJourneyNoor"/);
  assert.match(html, /id="homeJourneyQuest"/);
  assert.match(css, /\.nx-journey-entry\{background:linear-gradient/);
  // mushaf unique du jeu : carte crème, titre sourate, ligne dorée, taille de texte
  assert.match(app, /nx-game-mushaf-card/);
  assert.match(app, /nx-game-mushaf-title/);
  assert.match(app, /nxGameStepFont/);
  assert.match(css, /\.nx-game-mushaf-card\{background:linear-gradient\(180deg,#FFFDF6/);


  const ctx = loadPrayerContext();
  // découpage juz -> pages + états dérivés de la progression réelle
  const getPage = p => p <= 3 ? { t: 1, h: 1, n: 1, f: 1 } : (p === 4 ? { t: 1, h: 0, n: 0, f: 0 } : { t: 0, h: 0, n: 0, f: 0 });
  const jp = ctx.__gameJuzPages(getPage, { start: 1, end: 20 }, { 4: 1 });
  assert.equal(jp.total, 20);
  assert.equal(jp.pages[0].stars, 3);
  assert.equal(jp.pages[3].stars, 1); // تلاوة seulement
  assert.equal(jp.pages[3].status, 'done'); // leçon validée = franchie
  assert.equal(jp.current, 5);
  assert.equal(jp.cleared, 4);
  // mini-défi sur données Warsh réelles (page 50) : mot masqué, 4 choix uniques
  const warsh = JSON.parse(fs.readFileSync(require.resolve('../warsh/data/warshData_v10.json'), 'utf8'));
  const page50 = warsh.filter(v => Number(v.page) === 50);
  assert.ok(page50.length >= 3);
  const c = ctx.__gameChallenge(page50, '50:2026-12-29');
  assert.ok(c, 'défi généré pour la page 50');
  assert.ok(c.masked.includes('……'));
  assert.equal(c.choices.length, 4);
  assert.equal(new Set(c.choices.map(w => ctx.__gameNormWord(w))).size, 4);
  assert.equal(c.choices[c.correctIndex], c.answer);
  const verseWords = ctx.__gameWords(page50.find(v => Number(v.aya_no) === c.aya_no && Number(v.sura_no) === c.sura_no).aya_text);
  assert.ok(verseWords.includes(c.answer), 'le mot masqué vient bien du verset réel');
  assert.equal(c.masked.replace('……', c.answer), verseWords.join(' '));
  // déterministe : même graine, même défi
  assert.deepEqual(ctx.__gameChallenge(page50, '50:2026-12-29'), c);
  // points : une seule fois par page, quête une fois par jour
  const game = ctx.__gameNormalize(null);
  let r = ctx.__gameAward(game, 50, '2026-12-29', { firstTry: true, hifz: true });
  assert.equal(r.gained, 10 + 5 + 5 + 15);
  assert.equal(r.first, true); assert.equal(r.quest, true);
  r = ctx.__gameAward(game, 50, '2026-12-29', { firstTry: true, hifz: true });
  assert.equal(r.gained, 0); // rejouer la même page le même jour ne rapporte rien
  r = ctx.__gameAward(game, 50, '2026-12-30', {});
  assert.equal(r.gained, 15); // quête du lendemain, même en révisant
  assert.equal(game.noor, 35 + 15);
  assert.equal(ctx.__gameQuestDone(game, '2026-12-30'), true);
  assert.equal(ctx.__gameQuestDone(game, '2026-12-31'), false);
  // coffres : seuils, une seule fois, seulement si juz terminé
  assert.equal(ctx.__gameChestValue(3), 30);
  assert.equal(ctx.__gameChestValue(5), 50);
  assert.equal(ctx.__gameChestValue(30), 100);
  assert.equal(ctx.__gameClaimChest(game, 5, false), 0);
  assert.equal(ctx.__gameClaimChest(game, 5, true), 50);
  assert.equal(ctx.__gameClaimChest(game, 5, true), 0);
  assert.equal(game.noor, 50 + 50);
  // normalisation douce d'un état corrompu / ancien
  assert.equal(ctx.__gameNormalize({ fontSize: 99 }).fontSize, 36);
  assert.equal(ctx.__gameNormalize({}).fontSize, 26);
  const g2 = ctx.__gameNormalize({ noor: -5, donePages: { 12: 1, 9999: 1, x: 1 }, chests: { 5: 1, 99: 1 }, muted: true });
  assert.equal(g2.noor, 0);
  assert.deepEqual(Object.keys(g2.donePages), ['12']);
  assert.deepEqual(Object.keys(g2.chests), ['5']);
  assert.equal(g2.muted, true);
});

test('v98: mushaf du jeu animé + hifd (suivi coloré, تكرار, إخفاء, vitesse)', () => {
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const journeyBlock = app.slice(app.indexOf('v96/v97 : رحلة الأجزاء'), app.indexOf('v59 : carte تقدم الحفظ'));
  // toujours aucune redirection vers les mushafs existants
  assert.ok(!journeyBlock.includes('goPage('), 'le jeu ne redirige pas vers le mushaf images');
  assert.ok(!journeyBlock.includes('nxWarshOpen('), 'le jeu ne redirige pas vers le mushaf textuel');
  // suivi coloré : āyah touchable/sélectionnée, timing réel réutilisé, prev/next
  assert.match(journeyBlock, /nxGameSelectAya/);
  assert.match(journeyBlock, /nxGameStepAya/);
  assert.match(journeyBlock, /nxWarshTiming\(read\.id/);
  assert.match(journeyBlock, /nxWarshTimingAyah\(timing/);
  assert.match(css, /\.nx-game-aya\.is-sel\{/);
  // outils hifd présents dans la carte
  for (const label of ['تكرار الآية', 'تكرار الصفحة', 'إخفاء الصفحة', 'إخفاء الآية', 'الآية التالية', 'الآية السابقة', 'عدد التكرار']) {
    assert.ok(journeyBlock.includes(label), 'outil hifd présent : ' + label);
  }
  assert.match(journeyBlock, /nxGameRepeatAya/);
  assert.match(journeyBlock, /nxGameRepeatPage/);
  assert.match(journeyBlock, /nxGameToggleHide/);
  assert.match(journeyBlock, /nxGameCycleRate/);
  assert.match(journeyBlock, /nxGameSetRepeat/);
  // arrêt propre : timer de répétition nettoyé dans nxGameStopAudio
  assert.match(journeyBlock, /function nxGameStopAudio\(\)\{[\s\S]*?clearTimeout\(nxGamePlay\.timer\)/);
  // animations : cascade āyāt, lueur, scintillement, lanterne, reduced-motion
  assert.match(css, /@keyframes nxGameAyaIn/);
  assert.match(css, /@keyframes nxGameGlow/);
  assert.match(css, /@keyframes nxGameShimmer/);
  assert.match(css, /@keyframes nxGameTwinkle/);
  assert.match(css, /@keyframes nxGameLantern/);
  assert.match(css, /\.nx-game-page-text\.hide-all \.nx-game-aya\{filter:blur/);
  assert.match(css, /\.nx-game-aya\.is-masked\{filter:blur/);
  // v115 : bouton page = TOUTES les ayat cachées, animation neutralisée,
  // toucher une ayah ne la révèle pas ; bouton ayah = sélectionnée seulement
  assert.match(css, /\.nx-game-page-text\.hide-all \.nx-game-aya\{filter:blur\(14px\);opacity:\.45;animation:none\}/);
  assert.doesNotMatch(css, /hide-all \.nx-game-aya\.is-revealed/);
  assert.doesNotMatch(journeyBlock, /L\.revealed\[L\.sel\] = !L\.revealed/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\{\s*\.nx-game-mushaf-card/);

  const ctx = loadPrayerContext();
  // compteur de répétition : ×3 épuisé en 3 lectures, ∞ jamais
  assert.deepEqual({ ...ctx.__gameRepeatStep(3) }, { left: 2, again: true });
  assert.deepEqual({ ...ctx.__gameRepeatStep(1) }, { left: 0, again: false });
  assert.deepEqual({ ...ctx.__gameRepeatStep(0) }, { left: 0, again: true });
  // segment d'āyah depuis un timing réel (forme mp3quran normalisée)
  const timing = [{ a: 1, s: 0, e: 4.2 }, { a: 2, s: 4.2, e: 9.5 }, { a: 3, s: 9.5, e: 9.5 }, { a: 4, s: 15, e: 20 }];
  assert.deepEqual({ ...ctx.__gameAyaSegment(timing, 2) }, { start: 4.2, end: 9.5 });
  assert.deepEqual({ ...ctx.__gameAyaSegment(timing, 3) }, { start: 9.5, end: 15 }); // fin = début suivant
  assert.equal(ctx.__gameAyaSegment(timing, 99), null);
  assert.equal(ctx.__gameAyaSegment([], 1), null);
  assert.equal(ctx.__gameAyaSegment(null, 1), null);
  // sélection bornée + cycle de vitesse
  assert.equal(ctx.__gameClampSel(-2, 7), 0);
  assert.equal(ctx.__gameClampSel(99, 7), 6);
  assert.equal(ctx.__gameClampSel(3, 0), 0);
  assert.equal(ctx.__gameRateNext(0.75), 1);
  assert.equal(ctx.__gameRateNext(1), 1.25);
  assert.equal(ctx.__gameRateNext(1.25), 0.75);
  assert.equal(ctx.__gameRateNext(2), 1.25); // valeur inconnue -> normalisée à 1, puis cycle
  // normalisation des nouveaux réglages, sauvegardes v97 intactes
  const old = ctx.__gameNormalize({ noor: 40, fontSize: 26, donePages: { 1: 1 } });
  assert.equal(old.noor, 40);
  assert.equal(old.repeat, 3);
  assert.equal(old.rate, 1);
  assert.equal(ctx.__gameNormalize({ repeat: 0 }).repeat, 0);
  assert.equal(ctx.__gameNormalize({ repeat: 7 }).repeat, 3);
  assert.equal(ctx.__gameNormalize({ rate: 0.75 }).rate, 0.75);
  assert.equal(ctx.__gameNormalize({ rate: 3 }).rate, 1);
});

test('v99: badges de pages + félicitations (galerie, déblocage, compteurs honnêtes)', () => {
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const journeyBlock = app.slice(app.indexOf('v96/v97 : رحلة الأجزاء'), app.indexOf('v59 : carte تقدم الحفظ'));
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  // toujours aucune redirection vers les mushafs existants
  assert.ok(!journeyBlock.includes('goPage('), 'le jeu ne redirige pas vers le mushaf images');
  assert.ok(!journeyBlock.includes('nxWarshOpen('), 'le jeu ne redirige pas vers le mushaf textuel');
  // galerie + HUD + félicitations présentes
  for (const label of ['شاراتي', 'شارة جديدة', 'الشارة التالية', 'أحسنت يا بطل', 'nxGameOpenBadges', 'nxGameRenderBadges', 'nxGameAnimateNoor']) {
    assert.ok(journeyBlock.includes(label), 'présent : ' + label);
  }
  assert.match(css, /\.nx-game-badges-grid\{/);
  assert.match(css, /\.nx-game-badge-card\.is-locked\{/);
  assert.match(css, /@keyframes nxGameStarFall/);
  assert.match(css, /@keyframes nxGameBadgePop/);
  assert.match(css, /@keyframes nxGameRingSpin/);
  assert.match(css, /@keyframes nxGameStarPop/);
  assert.match(css, /body\.nx\.dark \.nx-game-new-badge\{/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\{[\s\S]*?\.nx-game-star-rain\{display:none\}/);

  const ctx = loadPrayerContext();
  assert.equal(ctx.__gameBadges.length, 20);
  assert.equal(new Set(ctx.__gameBadges.map(b => b.id)).size, 20);
  // stats honnêtes : pages validées du jeu, حفظ réel, compteurs v99
  const game = ctx.__gameNormalize({ noor: 40, donePages: { 1: 1, 2: 1 }, fontSize: 26, repeat: 5, rate: 0.75 });
  assert.equal(game.noor, 40); assert.equal(game.repeat, 5); assert.equal(game.rate, 0.75); // sauvegarde v98 intacte
  assert.equal(game.badgesInit, false); assert.equal(game.firstTryCount, 0); assert.equal(game.questCount, 0);
  const getPage = p => ({ t: 1, h: p <= 12 ? 1 : 0, n: 0, f: 0 });
  const stats = ctx.__gameBadgeStats(game, getPage, 0, 3);
  assert.deepEqual({ ...stats }, { pages: 2, hifz: 12, firstTry: 0, quests: 0, streak: 3, juz: 0 });
  const ev = ctx.__gameBadgesEval(stats);
  const byId = id => ev.find(b => b.id === id);
  assert.equal(byId('page1').unlocked, true);
  assert.equal(byId('page5').unlocked, false); assert.equal(byId('page5').remaining, 3); assert.equal(byId('page5').pct, 40);
  assert.equal(byId('hifz10').unlocked, true);
  assert.equal(byId('streak3').unlocked, true);
  assert.equal(byId('try1').unlocked, false);
  // première ouverture v99 : déjà mérités marqués vus EN SILENCE, aucune célébration
  assert.equal(ctx.__gameBadgesInitSilent(game, stats), true);
  assert.equal(game.badgesInit, true);
  assert.equal(game.badgesSeen.page1, 1); assert.equal(game.badgesSeen.hifz10, 1);
  assert.deepEqual([...ctx.__gameBadgesCollect(game, stats)], []);
  // franchissement nouveau pendant la session : célébré une seule fois
  const stats2 = { ...stats, pages: 5, firstTry: 1, quests: 1 };
  const fresh = ctx.__gameBadgesCollect(game, stats2).map(b => b.id).sort();
  assert.deepEqual([...fresh], ['page5', 'quest1', 'try1']);
  assert.deepEqual([...ctx.__gameBadgesCollect(game, stats2)], []);
  // collect avant init = init silencieuse, rien à célébrer
  const gFresh = ctx.__gameNormalize(null);
  assert.deepEqual([...ctx.__gameBadgesCollect(gFresh, { pages: 10, hifz: 0, firstTry: 0, quests: 0, streak: 0, juz: 0 })], []);
  assert.equal(gFresh.badgesSeen.page10, 1);
  // prochain badge : plus fort pourcentage
  const next = ctx.__gameNextBadge(ctx.__gameBadgesEval({ pages: 4, hifz: 0, firstTry: 0, quests: 0, streak: 0, juz: 0 }));
  assert.equal(next.id, 'page5'); assert.equal(next.remaining, 1);
  assert.equal(ctx.__gameNextBadge(ctx.__gameBadgesEval({ pages: 604, hifz: 604, firstTry: 99, quests: 99, streak: 99, juz: 30 })), null);
  // compteurs : défi premier coup + quête comptés dans l'attribution, une fois
  const g2 = ctx.__gameNormalize(null);
  ctx.__gameBadgesInitSilent(g2, ctx.__gameBadgeStats(g2, () => ({}), 0, 0));
  let r = ctx.__gameAward(g2, 7, '2026-12-29', { firstTry: true, hifz: false });
  assert.equal(r.first, true); assert.equal(g2.firstTryCount, 1); assert.equal(g2.questCount, 1);
  r = ctx.__gameAward(g2, 7, '2026-12-29', { firstTry: true });
  assert.equal(g2.firstTryCount, 1); assert.equal(g2.questCount, 1); // rejouer ne recompte pas
  const fresh2 = ctx.__gameBadgesCollect(g2, ctx.__gameBadgeStats(g2, () => ({}), 0, 0)).map(b => b.id).sort();
  assert.deepEqual([...fresh2], ['page1', 'quest1', 'try1']);
  // normalisation des champs v99 corrompus
  const g3 = ctx.__gameNormalize({ badgesSeen: { page1: 1, nope: 1 }, badgesInit: true, firstTryCount: -3, questCount: 2.9, lastPraise: 12 });
  assert.deepEqual(Object.keys(g3.badgesSeen), ['page1']);
  assert.equal(g3.firstTryCount, 0); assert.equal(g3.questCount, 2); assert.equal(g3.lastPraise, 12);
  // félicitations : contexte + jamais deux fois la même de suite
  assert.equal(ctx.__gamePraise({ firstPage: true, seed: '1' }, -1).cat, 'firstPage');
  assert.equal(ctx.__gamePraise({ chestHint: true, hifz: true, seed: '1' }, -1).cat, 'chest');
  assert.equal(ctx.__gamePraise({ hifz: true, firstTry: true, seed: '1' }, -1).cat, 'hifzTry');
  assert.equal(ctx.__gamePraise({ review: true, seed: '1' }, -1).cat, 'review');
  const p1 = ctx.__gamePraise({ seed: '42:10' }, -1);
  const p2 = ctx.__gamePraise({ seed: '42:10' }, p1.ix);
  assert.notEqual(p2.ix, p1.ix);
  assert.ok(p1.title.length > 3 && p1.sub.length > 3);
});
