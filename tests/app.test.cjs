/* Tests App, accueil, navigation, وردي, mise à jour, v100 (v101 : rangés par domaine, assertions inchangées). */
const { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer } = require('./helpers.cjs');

test('daily learning starts reading and memorization together on page one without premature reviews', () => {
  const plan = buildTodayPlan({
    pageCount:6,
    startPage:1,
    dailyHifdh:1,
    dailyNear:2,
    dailyFar:2,
    showTilawa:true,
    showHifdh:true,
    showNear:true,
    showFar:true,
    pages:Array.from({length:6},()=>({}))
  });
  assert.deepEqual(plan, [{type:'t',page:1},{type:'h',page:1}]);
});

test('daily reviews only use pages that have actually been memorized', () => {
  const pages = Array.from({length:6},()=>({}));
  pages[0] = {t:true,h:true};
  pages[3] = {n:true};
  const plan = buildTodayPlan({
    pageCount:6,
    startPage:1,
    dailyHifdh:1,
    dailyNear:2,
    dailyFar:2,
    showTilawa:true,
    showHifdh:true,
    showNear:true,
    showFar:true,
    pages
  });
  assert.deepEqual(plan, [
    {type:'t',page:2},
    {type:'h',page:2},
    {type:'n',page:1}
  ]);
  assert.equal(plan.some(item=>item.page===4 && (item.type==='n'||item.type==='f')), false);
});

test('app update notification appears only once for each deployed version', () => {
  assert.equal(shouldNotifyAppUpdate('', 'deploy-1'), true);
  assert.equal(shouldNotifyAppUpdate('deploy-1', 'deploy-1'), false);
  assert.equal(shouldNotifyAppUpdate('deploy-1', 'deploy-2'), true);
  assert.equal(shouldNotifyAppUpdate('deploy-1', ''), false);
});

test('main navigation opens the dashboard and the Ward tab opens the daily plan', () => {
  assert.equal(sectionForTab('home'), 'homeNew');
  assert.equal(sectionForTab('ward'), 'home');
  assert.equal(sectionForTab('content'), 'content');
});

test('service worker core assets and icons exist on disk', () => {
  const path = require('path');
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const coreMatch = sw.match(/const CORE_ICONS = \[([\s\S]*?)\];/);
  assert.ok(coreMatch, 'CORE_ICONS should be defined in sw.js');
  const icons = [...coreMatch[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
  assert.ok(icons.length >= 30, 'expected core icons list');
  for (const rel of icons) {
    assert.ok(fs.existsSync(path.join(root, rel)), `missing icon asset: ${rel}`);
  }
  assert.match(sw, /const ICONS_CACHE = 'quran-islamicons-v1';/);
  assert.match(sw, /const isIconAsset = /);
});

test('home shows five shortcuts, the daily wird card, the progress bento (v59) and the live band', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const home = html.match(/<section class="section active" id="homeNew">[\s\S]*?<\/section>/)[0];
  const quick = home.match(/<div class="nx-quick"[\s\S]*?<\/div>/)[0];
  assert.equal((quick.match(/class="nx-quick-item"/g) || []).length, 5);
  ['المصحف', 'المواقيت', 'الأذكار', 'القبلة', 'السبحة'].forEach(label => assert.match(quick, new RegExp('>' + label + '<')));
  assert.match(home, /<h2 class="nx-wird-title">وردك الآن<\/h2>/);
  assert.match(home, /class="nx-wird-btn"[^>]*>افتح ورد اليوم<\/button>/);
  const wirdPos = home.indexOf('class="nx-wird-card"');
  const cardPos = home.indexOf('id="wardWarsh"');
  const progPos = home.indexOf('id="homeProgCard"');
  const livePos = home.indexOf('id="homeLiveBand"');
  assert.ok(wirdPos > 0 && cardPos > wirdPos && progPos > livePos && livePos > cardPos, 'home order wird -> carte المصحف -> live -> progress (v103 tout en bas): ' + [wirdPos, cardPos, progPos, livePos].join(','));
  assert.match(home, /<div class="nx-prog-card" id="homeProgCard" role="button" tabindex="0" onclick="showTab\('home'\)"/);
  assert.match(home, /<h2 class="nx-prog-title">تقدم الحفظ<\/h2>/);
  assert.match(home, /<span id="homeProgStreak">0 يوم مواظبة<\/span>/);
  for(const id of ['homeProgRingPct', 'homeProgRing', 'homeProgTilawaPct', 'homeProgTilawaBar', 'homeProgHifdhPct', 'homeProgHifdhBar', 'homeProgNearPct', 'homeProgNearBar', 'homeProgFarPct', 'homeProgFarBar', 'homeProgTodayH', 'homeProgTodayN', 'homeProgTodayF']){
    assert.ok(home.includes('id="' + id + '"'), 'progress element ' + id);
  }
  ['التلاوة', 'الحفظ', 'مراجعة قريبة', 'مراجعة بعيدة'].forEach(label => assert.ok(home.includes('<span>' + label + '</span>'), 'bar label ' + label));
  assert.match(home, /<div class="nx-liveband" id="homeLiveBand">/);
  assert.match(home, /<span class="nx-liveband-live" aria-hidden="true"><i><\/i>LIVE<\/span>/);
  assert.match(home, /<h2 class="nx-liveband-title">البث المباشر<\/h2>/);
  assert.match(home, /<span class="ic ic-kaaba"><\/span>/);
  assert.match(home, /<span class="ic ic-mosque"><\/span>/);
  assert.ok(home.includes('<strong>مكة المكرمة</strong>'));
  assert.ok(home.includes('<strong>المدينة المنورة</strong>'));
  assert.equal((home.match(/<a class="nx-liveband-btn" href="https:\/\/www\.youtube\.com\/@[^"]+\/live" target="_blank" rel="noopener noreferrer"/g) || []).length, 2);
  assert.ok(home.includes('href="https://www.youtube.com/@SaudiQuranTv/live"'));
  assert.ok(home.includes('href="https://www.youtube.com/@SaudiSunnahTv/live"'));
  assert.match(home, /<p class="nx-liveband-sub" data-live-status="home">🔴 مباشر الآن — على مدار الساعة ٢٤\/٢٤<\/p>/);
  assert.doesNotMatch(home, /nx-tiles|nx-live-section|nxHomeStreak|nxHomePlan|nxHomeBar|nxHomeTilawa|nxHomeHifdh|nxHomeNear|nxHomeFar|nxHomeLastPage/);
  assert.doesNotMatch(app, /nxHomeStreak|nxHomePlan|nxHomeBar|nxHomeTilawa|nxHomeHifdh|nxHomeNear|nxHomeFar|nxHomeLastPage|nxLiveSection/);
  assert.match(app, /function nxRenderHomeProgress\(\)\{\s*if\(typeof nxRenderHomeFavs === 'function'\) nxRenderHomeFavs\(\); \/\/ v101\s*if\(!document\.getElementById\('homeProgCard'\)\) return;/);
  assert.match(app, /homeProgStreak', n\(calcStreak\(\)\)\+' يوم مواظبة'\)/);
  assert.match(html, /renderReview\(\);\s*if\(typeof nxRenderHomeProgress==='function'\) nxRenderHomeProgress\(\);/);
  assert.match(css, /\.nx-prog-card\{/);
  assert.match(css, /\.nx-prog-ring-fill\{stroke-dasharray:314\.16;stroke-dashoffset:314\.16/);
  assert.match(css, /\.nx-liveband-live i\{[^}]*animation:nxLivePulse 1\.7s ease-out infinite\}/);
  assert.match(css, /@keyframes nxLivePulse\{/);
  assert.match(css, /body\.nx\.dark \.nx-prog-card\{--nx-track:#34343A/);
  assert.match(css, /v118 : refonte moderne/);
  assert.match(css, /\.nx-prog-card\{[^}]*linear-gradient\(150deg,#16294B/);
  assert.match(css, /body\.nx\.dark \.nx-prog-card\{[^}]*linear-gradient\(160deg,#242528/);
  assert.match(css, /\.nx-channel-btn svg\{[^}]*border-radius:50%/);
});

test('bottom navigation is a floating dark pill with a raised gold circle on the active tab', () => {
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const pill = css.match(/body\.nx \.tabs\{[^}]*\}/)[0];
  assert.match(pill, /border-radius:34px/);
  assert.match(pill, /linear-gradient\(160deg,#2E3D59 0%,#212D45 55%,#1A2338 100%\)/);
  assert.match(pill, /border:1px solid rgba\(255,255,255,\.14\)/);
  assert.match(pill, /width:min\(calc\(100% - 24px\),460px\)/);
  assert.match(pill, /overflow:visible/);
  assert.match(css, /body\.nx \.tab-icon\{position:relative;width:46px;height:32px/);
  const circle = css.match(/body\.nx \.tab\.active \.tab-icon::before\{[^}]*\}/)[0];
  assert.match(circle, /width:48px;height:48px;border-radius:50%/);
  assert.match(circle, /linear-gradient\(150deg,#F4BA55 0%,#D48F2A 100%\)/);
  assert.match(circle, /transform:translate\(-50%,-50%\)/);
  assert.match(css, /body\.nx \.tab\.active \.tab-icon\{transform:translateY\(-18px\)\}/);
  assert.match(css, /body\.nx \.tab\.active \.tab-icon\{color:#fff\}/);
  assert.doesNotMatch(css, /rgba\(226,222,214,\.9\)/);
  assert.doesNotMatch(css, /body\.nx \.tab\.active \.tab-icon\{color:var\(--ngold\)\}/);
});

test('the وردي tab opens on the dark daily wird card, the week strip, مراجعة اليوم, then keeps المصحف, les trois مصاحف, الاختبار and the collapsed dashboard as before', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const homeStart = html.indexOf('<section class="section" id="home">');
  const mushafStart = html.indexOf('<section class="section" id="mushaf">');
  const quizStart = html.indexOf('<section class="section" id="quiz">');
  assert.ok(homeStart > 0 && mushafStart > homeStart && quizStart > mushafStart);
  const homeSeg = html.slice(homeStart, mushafStart);
  const mushafSeg = html.slice(mushafStart, quizStart);
  const order = ['id="todayPlanCard"', 'id="weekStrip"', 'id="reviewPlanCard"', 'id="wardMushafs"', 'id="wardQuiz"', 'id="wardMore"'].map(m => homeSeg.indexOf(m));
  assert.ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), 'ward blocks order: ' + order.join(','));
  assert.ok(!homeSeg.includes('id="wardWarsh"'), 'carte المصحف déplacée vers l accueil (v75)');
  assert.doesNotMatch(mushafSeg, /id="todayPlanCard"/);
  assert.match(mushafSeg, /id="juzMapCard"/);
  assert.match(homeSeg, /<div class="nx-day-card" id="todayPlanCard">/);
  for(const marker of ['id="planRingFg"', 'id="planRingMain"', 'id="planDaySub"', 'id="planTimeLeft"', 'id="todayCards"', 'id="continuePlanBtn"', 'id="continuePlanLabel"', 'id="planStreakPill"']){
    const cardSeg = homeSeg.slice(homeSeg.indexOf('id="todayPlanCard"'), homeSeg.indexOf('id="weekStrip"'));
    assert.ok(cardSeg.includes(marker), 'daily wird card keeps ' + marker);
  }
  assert.match(homeSeg, /<h2 class="nx-day-title">وردك اليوم<\/h2>/);
  assert.match(homeSeg, /onclick="refreshTodayPlan\(true\)"/);
  assert.match(homeSeg, /<div class="nx-week" id="weekStrip"/);
  assert.match(homeSeg, /<div class="nx-review is-empty" id="reviewPlanCard">/);
  assert.match(homeSeg, /<div class="nx-review-empty" id="reviewPlanEmpty">لا توجد مراجعة اليوم<\/div>/);
  const reviewSeg = homeSeg.slice(homeSeg.indexOf('id="reviewPlanCard"'), homeSeg.indexOf('id="wardMushafs"'));
  for(const marker of ['id="reviewPlanCount"', 'id="reviewPlanList"', 'refreshReviewPlan(true)']){
    assert.ok(reviewSeg.includes(marker), 'مراجعة اليوم keeps ' + marker);
  }
  assert.ok(!homeSeg.includes('nx-pair'), 'no paired cards from v62');
  assert.ok(!homeSeg.includes('wardMushafBtn'), 'no v62 mushaf pair button');
  assert.match(homeSeg, /<details class="nx-ward-more" id="wardMore">/);
  assert.ok(!homeSeg.includes('nx-ward-more-bars'), 'التقدم والمراجعة keeps its original summary');
  const moreBody = homeSeg.slice(homeSeg.indexOf('id="wardMore"'));
  assert.ok(!moreBody.includes('id="wardMushaf"'), 'المصحف block stays outside the collapsed dashboard');
  assert.ok(!moreBody.includes('id="wardMushafs"'), 'المصاحف الثلاثة stays outside the collapsed dashboard');
  assert.ok(!moreBody.includes('id="wardQuiz"'), 'الاختبار card stays outside the collapsed dashboard');
  for(const marker of ['class="home-hero"', 'id="kpiGrid"', 'id="bookmarkList"', 'id="reviewCard"', 'id="farCard"']){
    assert.ok(moreBody.includes(marker), 'collapsed dashboard keeps ' + marker);
  }
  assert.ok(!moreBody.includes('id="reviewPlanCard"'), 'review card moved out of the collapsed dashboard');
  assert.ok(!homeSeg.includes('wardLearn'));
  const warshHomeStart = html.indexOf('<section class="section" id="warshHome"');
  const hafsHomeStart = html.indexOf('<section class="section" id="hafsHome"');
  assert.ok(warshHomeStart > 0 && hafsHomeStart > warshHomeStart, 'sections autonomes ورش et حفص (v72)');
  const warshHomeSeg = html.slice(warshHomeStart, hafsHomeStart);
  assert.match(warshHomeSeg, /<span class="nx-ward-soon" id="nxRecCount">17 قارئاً<\/span>/);
  const accueilSeg = html.slice(html.indexOf('<section class="section active" id="homeNew">'), html.indexOf('<section class="section" id="prayers">'));
  assert.ok(accueilSeg.includes('id="wardWarsh" onclick="nxGo(\'warshHome\')"'), 'carte d entrée vers ورش وحفص sur l accueil (v75)');
  assert.ok(!homeSeg.includes('id="nxReciters"'), 'les 17 شيوخ ورش vivent dans la section autonome ورش');
  assert.ok(!homeSeg.includes('onclick="nxWarshOpen()"'), 'le bouton du مصحف النصي ورش vit dans la section autonome ورش');
  assert.match(html, /function planRemainingPhrase\(remaining\)\{[\s\S]*?'لا مهام متبقية'[\s\S]*?'بقيت مهمة واحدة'[\s\S]*?'بقيت مهمتان'/);
  assert.match(html, /function planDayLeftLabel\(\)\{[\s\S]*?'ساعة واحدة'/);
  assert.match(html, /const names=\['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'\];/);
  assert.match(html, /<span class="week-name">\$\{day\.name\}<\/span><span class="week-num">\$\{n\(day\.num\)\}<\/span>/);
  assert.match(html, /row\.className='nx-day-task'\+\(isDone\?' done':''\)/);
  assert.match(html, /<div class="task-meta">صفحة \$\{n\(item\.page\)\}، حوالي دقيقتين<\/div>/);
  assert.match(html, /h:'<span class="ic ic-hifz-brain" aria-hidden="true"><\/span>',/);
  assert.doesNotMatch(html, /function taskGroupInfo\(/);
  assert.match(html, /card\.classList\.toggle\('is-done', total>0 && remaining===0\)/);
  assert.match(html, /card\.classList\.toggle\('is-empty', !items\.length\)/);
  for(const sel of ['.nx-day-card{', '.nx-day-cta{', '.nx-week{', '.nx-review.is-empty{', '.nx-ward-quiz{', '.nx-ward-more summary{']){
    assert.ok(css.includes(sel), 'css ' + sel);
  }
  assert.ok(!css.includes('.nx-pair'), 'v62 pair css removed');
  assert.match(css, /\.nx-ward-more\[open\] \.nx-ward-more-chev\{transform:rotate\(180deg\)\}/);
});

test('the اختبار card opens the quiz screen while keeping the وردي tab active', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /<button type="button" class="nx-ward-quiz" id="wardQuiz" onclick="nxOpenQuiz\(\)">/);
  assert.match(html, /<span class="nx-ward-quiz-title">الاختبار<\/span>/);
  assert.match(html, /<span class="nx-ward-quiz-sub">اختبر حفظك ومراجعتك: ورد اليوم، جزء كامل، أو ثقافة قرآنية وحديثية<\/span>/);
  assert.match(app, /function nxOpenQuiz\(\)\{\s*showTab\('quiz'\);\s*nxSetActiveTab\('menu'\);\s*\}/); // v103 : الاختبار sous القائمة
  assert.match(css, /\.nx-ward-quiz\{/);
  assert.match(css, /\.nx-ward-quiz-icon\{/);
});

test('v100 : sauvegarde/restauration état, bus audio, badges persistants, quiz du jour, stats, hors-ligne, version unique', () => {
  const html = readPageSource();
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');

  // version unique et cohérente (bump par script)
  const published = JSON.parse(fs.readFileSync(require.resolve('../version.json'), 'utf8')).version;
  assert.equal(published, 'quran-program-v118');
  assert.ok(sw.includes(`const CACHE_NAME = '${published}'`));
  assert.ok(html.includes(`const APP_BUILD='${published}';`));
  assert.ok(!html.includes("CACHE_NAME='quran-program-v14'"), 'CACHE_NAME mort supprimé');
  assert.ok(fs.existsSync(require.resolve('../scripts/bump-version.py')));
  assert.ok(fs.existsSync(require.resolve('../CHANGELOG.md')));
  assert.equal(JSON.parse(fs.readFileSync(require.resolve('../package.json'), 'utf8')).scripts.test, 'node --test tests/*.test.cjs');

  // état : copie de secours + restauration + original corrompu conservé
  assert.ok(html.includes("const STORE_BACKUP_KEY='quran_program_v4_backup';"));
  assert.ok(html.includes("const STORE_CORRUPT_KEY='quran_program_v4_corrupt';"));
  assert.match(html, /localStorage\.setItem\(STORE_CORRUPT_KEY, raw\)/);
  assert.match(html, /const backup=localStorage\.getItem\(STORE_BACKUP_KEY\)/);
  assert.match(html, /localStorage\.setItem\(STORE_BACKUP_KEY, serialized\)/);
  // validation entrée par entrée (exécutée)
  const vsandbox = {};
  vm.createContext(vsandbox);
  const extract = (name) => {
    const m = html.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}'));
    assert.ok(m, name + ' présent');
    return m[0];
  };
  vm.runInContext('function isRecord(v){ return v !== null && typeof v === "object" && !Array.isArray(v); }\n' +
    extract('normalizePages') + '\n' + extract('normalizeActivityDays') +
    '\nglobalThis.__np=normalizePages;globalThis.__na=normalizeActivityDays;', vsandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(vsandbox.__np({ 1: { t: 1, h: 1, d: '2026-12-29' }, 605: { h: 1 }, x: { h: 1 }, 2: 'nope', 3: { m: 1 } }))),
    { 1: { t: 1, h: 1, n: 0, f: 0, d: '2026-12-29' }, 3: { t: 0, h: 0, n: 1, f: 1, d: '' } });
  assert.deepEqual({ ...vsandbox.__na({ '2026-12-29': true, '29/12/2026': true, '2026-12-28': 0 }) }, { '2026-12-29': true });

  // import/reset sûrs : aperçu + confirmation + sauvegarde préalable
  assert.match(html, /function backupSummary\(st\)/);
  assert.match(html, /سيُحفظ تقدّمك الحالي تلقائياً قبل الاستبدال/);
  assert.match(html, /function resetAll\(\)\{\s*\n\s*if\(confirm\('قبل المسح/);

  // service worker v117 : activation immédiate (skipWaiting), cache audio plafonné, polices cachées, code mort retiré
  const installBlock = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.ok(installBlock.includes('self.skipWaiting()'), 'v117 : skipWaiting à l\u2019install, mise à jour automatique');
  assert.ok(sw.includes("event.data.type === 'SKIP_WAITING'"));
  assert.ok(sw.includes('CONTENT_AUDIO_MAX_BYTES'));
  assert.ok(sw.includes('trimContentAudioCache'));
  assert.ok(sw.includes("const FONTS_CACHE = 'quran-fonts-v1';"));
  assert.ok(!sw.includes('ICON_ASSETS'), 'ICON_ASSETS mort retiré');
  assert.ok(!app.includes('function nxSunPosition'), 'ancien calcul solaire retiré');
  assert.ok(app.includes('function nxJulian'), 'nxJulian conservé (hijri)');

  // bus audio : chaque démarrage stoppe les autres
  assert.match(app, /function nxAudioBusStopAll\(except\)/);
  for (const kind of ['content', 'quran', 'asb', 'game', 'adhan']) {
    assert.ok(app.includes(`nxAudioBusStopAll('${kind}')`), 'bus ' + kind);
  }
  // v101 : les lecteurs texte passent leur clé de profil au bus (warsh/hafs)
  assert.ok(app.includes('nxAudioBusStopAll(cfg.key)'), 'bus lecteurs texte');
  assert.ok(app.includes("key: 'warsh'") && app.includes("key: 'hafs'"), 'clés bus warsh/hafs');
  // démarrage paresseux country-coder + polaire
  assert.ok(!html.includes('<script src="vendor/country-coder.iife.min.js"></script>'));
  assert.match(app, /function nxEnsureCountryCoder\(\)/);
  assert.ok(app.includes("str:'--:--'"));
  assert.ok(!app.includes("str:'12:00'"));

  // échappement contenu + URLs https
  assert.match(app, /function nxSafeHttpsUrl\(u\)/);
  assert.ok(app.includes('${nxEsc(it.text)}'));
  assert.ok(app.includes('nxEsc(nxSafeHttpsUrl(it.sourceUrl))'));

  const ctx = loadPrayerContext();
  ctx.addDaysStr = (iso, days) => {
    const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  // URL sûre
  assert.equal(ctx.__safeHttps('https://example.com/x'), 'https://example.com/x');
  assert.equal(ctx.__safeHttps('javascript:alert(1)'), '');
  assert.equal(ctx.__safeHttps('http://example.com'), '');

  // badges persistants : série cassée / حفظ décoché ne re-verrouille jamais
  const g = ctx.__gameNormalize(null);
  ctx.__gameBadgesInitSilent(g, { pages: 0, hifz: 10, firstTry: 0, quests: 0, streak: 7, juz: 0 });
  assert.equal(g.badgesUnlocked.hifz10, 1);
  assert.equal(g.badgesUnlocked.streak7, 1);
  const afterBreak = ctx.__gameBadgesEval({ pages: 0, hifz: 0, firstTry: 0, quests: 0, streak: 0, juz: 0 }, g);
  assert.equal(afterBreak.find(b => b.id === 'hifz10').unlocked, true);
  assert.equal(afterBreak.find(b => b.id === 'streak7').unlocked, true);
  assert.equal(afterBreak.find(b => b.id === 'hifz30').unlocked, false);
  // migration v99 : badgesSeen -> badgesUnlocked
  const gMig = ctx.__gameNormalize({ badgesSeen: { page5: 1 }, badgesInit: true });
  assert.equal(gMig.badgesUnlocked.page5, 1);

  // quiz du jour : rotation déterministe sans répétition, +نور une fois, série
  assert.equal(ctx.__quizIndex('2026-12-29', 24), ctx.__quizIndex('2026-12-29', 24));
  const seenIx = new Set();
  for (let i = 0; i < 24; i++) seenIx.add(ctx.__quizIndex(ctx.addDaysStr('2026-12-29', i), 24));
  assert.equal(seenIx.size, 24, '24 jours = 24 questions différentes');
  // banque réelle : questions hadith vérifiées avec source
  const bankMatch = html.match(/const GENERAL_QUIZ = \[[\s\S]*?\n\];/);
  assert.ok(bankMatch, 'banque GENERAL_QUIZ présente');
  vm.runInContext(bankMatch[0] + '\nglobalThis.GENERAL_QUIZ = GENERAL_QUIZ;', ctx);
  const pool = ctx.__quizPool();
  assert.ok(pool.length >= 20, 'au moins 20 questions hadith vérifiées');
  for (const q of pool) {
    assert.ok(q.source && q.answer && q.options.includes(q.answer), 'question sourcée complète');
  }
  const qDay = ctx.__quizOfDay('2026-12-29');
  assert.ok(qDay && qDay.topic === 'hadith');
  const gq = ctx.__gameNormalize(null);
  let qr = ctx.__quizAnswer(gq, '2026-12-29', true);
  assert.equal(qr.gained, 10); assert.equal(gq.noor, 10); assert.equal(gq.quizStreak, 1);
  qr = ctx.__quizAnswer(gq, '2026-12-29', true);
  assert.equal(qr.gained, 0); assert.equal(gq.noor, 10, 'pas de double نور le même jour');
  qr = ctx.__quizAnswer(gq, '2026-12-30', false);
  assert.equal(qr.gained, 0); assert.equal(gq.quizStreak, 2);
  qr = ctx.__quizAnswer(gq, '2027-01-05', true);
  assert.equal(gq.quizStreak, 1, 'série repart après un trou');

  // statistiques honnêtes
  assert.equal(ctx.__statsBestStreak({ '2026-12-27': true, '2026-12-28': true, '2026-12-29': true, '2026-12-20': true }), 3);
  const heat = ctx.__statsHeatmap({ '2026-12-29': true }, '2026-12-29', 26);
  assert.equal(heat.length, 26 * 7);
  assert.equal(heat.filter(c => c.active).length, 1);
  const wk = ctx.__statsHifzByWeek({ 1: { h: 1, d: '2026-12-29' }, 2: { h: 1, d: '2026-12-22' }, 3: { h: 1 }, 4: { t: 1, d: '2026-12-29' } }, '2026-12-29', 12);
  assert.equal(wk.dated, 2);
  assert.equal(wk.buckets[11], 1);
  assert.equal(wk.buckets[10], 1);

  // gestionnaire hors-ligne : catégories + markup, progression jamais visée
  assert.equal(ctx.__offlineCat('quran-content-audio-v2'), 'audio');
  assert.equal(ctx.__offlineCat('quran-mushaf-pages'), 'pages');
  assert.equal(ctx.__offlineCat('quran-warsh-v1'), 'texts');
  assert.equal(ctx.__offlineCat('quran-program-v115'), 'app');
  assert.ok(html.includes('id="nxOfflineManager"'));
  assert.match(app, /function nxRenderOfflineManager\(\)/);
  assert.match(app, /async function nxOfflineDelete\(key\)/);
  assert.ok(!/nxOfflineDelete[\s\S]{0,600}localStorage\.removeItem/.test(app), 'le gestionnaire ne touche pas au localStorage');

  // intégration jeu : cartes quiz/stats, vues, styles sombre + reduced-motion
  assert.ok(app.includes('nxGameQuizDayCardHtml()'));
  assert.ok(app.includes("nxJourneyView.mode === 'quizday'"));
  assert.ok(app.includes("nxJourneyView.mode === 'stats'"));
  assert.ok(css.includes('.nx-game-quiz-card'));
  assert.ok(css.includes('.nx-stats-heat'));
  assert.ok(css.includes('.nx-offline-row'));
  assert.match(css, /prefers-reduced-motion: reduce\)\{\s*\n\s*\.nx-game-day-card/);
  // toujours aucune redirection mushaf dans le bloc jeu
  const gameBlock = app.slice(app.indexOf('رحلة الأجزاء — Voyage des 30 juz'), app.indexOf('/* ---------- v100 : défi quiz') > 0 ? app.length : app.length);
  const journeyStart = app.indexOf('const NX_JOURNEY_BADGES');
  const journeyEnd = app.indexOf('function nxPlaySurah');
  const journey = app.slice(journeyStart, journeyEnd);
  assert.ok(!journey.includes('goPage('), 'aucune redirection goPage dans le jeu');
  assert.ok(!journey.includes('nxWarshOpen('), 'aucune redirection nxWarshOpen dans le jeu');
  assert.ok(gameBlock.length > 0);
});
