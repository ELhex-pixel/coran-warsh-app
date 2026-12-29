const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const QuranInteraction = require('../interaction-logic.js');
const {
  angularDifference,
  buildTodayPlan,
  compassHeadingFromEvent,
  doubleTapScale,
  pageFromSwipe,
  pinchScale,
  shouldNotifyAppUpdate,
  sectionForTab,
  updateAlignmentHysteresis,
  qiblaArcProgress,
  updateHeroQiblaHysteresis,
  compassNeedsCalibration
} = require('../interaction-logic.js');

function loadPrayerContext(){
  const context = {
    window:{ QuranInteraction },
    document:{
      addEventListener(){},
      getElementById(){ return { addEventListener(){} }; }
    },
    console,
    n:(v)=>String(v),
    setInterval,
    setTimeout,
    clearTimeout,
    clearInterval
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(require.resolve('../vendor/adhan.umd.min.js'), 'utf8'), context);
  context.window.adhan = context.adhan;
  vm.runInContext(fs.readFileSync(require.resolve('../vendor/country-coder.iife.min.js'), 'utf8'), context);
  context.window.countryCoder = context.countryCoder;
  const config = fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8');
  vm.runInContext(config, context);
  const source = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  vm.runInContext(`${source}
globalThis.__normalizePrayerState=nxNormalizeState;
globalThis.__parseMosques=nxParseMosques;
globalThis.__overpassQuery=nxOverpassQuery;
globalThis.__calcCoords=nxCalcCoords;
globalThis.__effectiveMethod=nxEffectiveMethod;
globalThis.__calcPrayers=nxCalcPrayers;
globalThis.__placeLabel=nxPlaceLabel;
globalThis.__heroPeriod=nxHeroPeriod;
globalThis.__heroPalette=nxHeroPalette;
globalThis.__heroGradient=nxHeroGradientCss;
globalThis.__heroMood=nxHeroMood;
globalThis.__remainText=nxRemainText;
globalThis.__nextPrayerSec=nxNextPrayerSec;
globalThis.__time12=nxTime12;\nglobalThis.__preciseLocate=nxPreciseLocate;\nglobalThis.__parseReverse=nxParseReverseGeocode;\nglobalThis.__gpsStatus=nxGpsStatusText;\nglobalThis.__targetTz=nxTargetTimeZone;\nglobalThis.__journeyData=nxJourneyData;\nglobalThis.__journeyStreak=nxJourneyStreak;\nglobalThis.__journeyBadges=NX_JOURNEY_BADGES;globalThis.__gameJuzPages=nxGameJuzPages;globalThis.__gameChallenge=nxGameChallenge;globalThis.__gameWords=nxGameWords;globalThis.__gameNormWord=nxGameNormWord;globalThis.__gameAward=nxGameAward;globalThis.__gameClaimChest=nxGameClaimChest;globalThis.__gameChestValue=nxGameChestValue;globalThis.__gameQuestDone=nxGameQuestDone;globalThis.__gameNormalize=nxGameNormalize;globalThis.__gameRepeatStep=nxGameRepeatStep;globalThis.__gameAyaSegment=nxGameAyaSegment;globalThis.__gameClampSel=nxGameClampSel;globalThis.__gameRateNext=nxGameRateNext;globalThis.__gameNormalizeRepeat=nxGameNormalizeRepeat;globalThis.__gameNormalizeRate=nxGameNormalizeRate;globalThis.__gameBadges=NX_GAME_BADGES;globalThis.__gameBadgeStats=nxGameBadgeStats;globalThis.__gameBadgesEval=nxGameBadgesEval;globalThis.__gameBadgesInitSilent=nxGameBadgesInitSilent;globalThis.__gameBadgesCollect=nxGameBadgesCollect;globalThis.__gameNextBadge=nxGameNextBadge;globalThis.__gamePraise=nxGamePraise;globalThis.__gameBadgesSync=nxGameBadgesSync;globalThis.__quizIndex=nxGameQuizIndex;globalThis.__quizAnswer=nxGameQuizAnswer;globalThis.__quizDone=nxGameQuizDone;globalThis.__quizPool=nxGameQuizPool;globalThis.__quizOfDay=nxGameQuizOfDay;globalThis.__statsBestStreak=nxStatsBestStreak;globalThis.__statsHeatmap=nxStatsHeatmap;globalThis.__statsHifzByWeek=nxStatsHifzByWeek;globalThis.__offlineCat=nxOfflineCatForCache;globalThis.__fmtBytes=nxFmtBytes;globalThis.__safeHttps=nxSafeHttpsUrl;globalThis.__todayKey=nxTodayKey;`, context);
  return context;
}
function loadPrayerNormalizer(){
  return loadPrayerContext().__normalizePrayerState;
}

test('new installs use the requested per-prayer Adhan defaults', () => {
  const state = {};
  loadPrayerNormalizer()(state);
  const preferences = state.nx;
  assert.equal(preferences.modes.fajr, 'audio');
  assert.equal(preferences.adhans.fajr, 1);
  assert.equal(preferences.modes.isha, 'audio');
  assert.equal(preferences.adhans.isha, 15);
  for(const prayer of ['sunrise','dhuhr','asr','maghrib']){
    assert.equal(preferences.modes[prayer], 'silent');
  }
  assert.equal(preferences.alerts.fajr, true);
});

test('saved Adhan modes and tracks override defaults while legacy settings remain intact', () => {
  const state = { nx:{
    modes: { fajr:'vibrate', isha:'silent' },
    adhans: { fajr:7, isha:0 },
    alerts: { fajr:true },
    qiblaVibrate:true
  }};
  loadPrayerNormalizer()(state);
  const saved = state.nx;
  assert.equal(saved.modes.fajr, 'vibrate');
  assert.equal(saved.adhans.fajr, 7);
  assert.equal(saved.modes.isha, 'silent');
  assert.equal(saved.adhans.isha, 0);
  assert.equal(saved.modes.dhuhr, 'audio');
  assert.equal(saved.qiblaVibrate, true);
  assert.deepEqual(saved.adhans, { fajr:7, isha:0 });
});

test('Qibla angle comparison handles north and wraparound', () => {
  assert.equal(angularDifference(359, 1), 2);
  assert.equal(angularDifference(1, 359), 2);
  assert.equal(angularDifference(180, 0), 180);
});

test('Qibla compass heading normalizes iOS and absolute orientation readings', () => {
  assert.equal(compassHeadingFromEvent({ webkitCompassHeading: 361, alpha: 12, absolute: true }), 1);
  assert.equal(compassHeadingFromEvent({ alpha: 90, absolute: true }), 270);
  assert.equal(compassHeadingFromEvent({ alpha: 0, absolute: false }), null);
  assert.equal(compassHeadingFromEvent(null), null);
});

test('Qibla haptics fire once until alignment moves beyond the re-arm threshold', () => {
  const first = updateAlignmentHysteresis(true, 2.9);
  assert.deepEqual(first, { aligned:true, armed:false, shouldVibrate:true });
  assert.deepEqual(updateAlignmentHysteresis(first.armed, 0), {
    aligned:true, armed:false, shouldVibrate:false
  });
  const notRearmed = updateAlignmentHysteresis(first.armed, 8);
  assert.deepEqual(notRearmed, { aligned:false, armed:false, shouldVibrate:false });
  assert.deepEqual(updateAlignmentHysteresis(notRearmed.armed, 8.1), {
    aligned:false, armed:true, shouldVibrate:false
  });
  assert.deepEqual(updateAlignmentHysteresis(true, 3), {
    aligned:false, armed:true, shouldVibrate:false
  });
});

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

test('Mushaf swipe changes pages only when unzoomed and respects page bounds', () => {
  assert.equal(pageFromSwipe(40, 60, 1), 41);
  assert.equal(pageFromSwipe(40, -60, 1), 39);
  assert.equal(pageFromSwipe(40, -60, 1.5), null);
  assert.equal(pageFromSwipe(40, 20, 1), null);
  assert.equal(pageFromSwipe(1, -60, 1), 1);
  assert.equal(pageFromSwipe(604, 60, 1), 604);
});

test('all Mushaf editions open in an immersive full-screen viewer with controls shown on tap', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const tabMatch = html.match(/function showTab\(id\)\{([\s\S]*?)\n\}/);
  const fullscreenMatch = html.match(/function toggleMushafFullscreen\(desiredState\)\{([\s\S]*?)\n\}/);
  assert.ok(tabMatch && /toggleMushafFullscreen\(true\)/.test(tabMatch[1]));
  assert.ok(fullscreenMatch);
  assert.match(fullscreenMatch[1], /classList\.remove\('mushaf-controls-visible'\)/);
  assert.doesNotMatch(fullscreenMatch[1], /showMushafControls\(\)/);
  assert.match(html, /#mushafImg\{[^}]*max-width:100%; max-height:100%; object-fit:contain/);
  assert.match(html, /function pageFile\(p\)\{ const m=MUSHAFS\[currentMushafKey\(\)\]/);
});

test('Mushaf pinch and double tap zoom stay within the supported scale range', () => {
  assert.equal(pinchScale(1, 100, 200), 2);
  assert.equal(pinchScale(3, 100, 200), 4);
  assert.equal(pinchScale(2, 100, 20), 1);
  assert.equal(pinchScale(2, 0, 20), 2);
  assert.equal(doubleTapScale(1), 2);
  assert.equal(doubleTapScale(2), 1);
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

test('collapsing the header keeps the app mark, date, profile, and fixed menu visible', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /class="nx-logo"/);
  assert.match(html, /<img src="icons\/qurani-mushaf-192-v40\.png" alt="" \/>/);
  assert.match(html, /id="nxHeadDate"/);
  assert.match(html, /id="nxCompactProfileBtn"/);
  assert.match(html, /<nav class="tabs"/);
  assert.match(html, /\.tabs\s*\{\s*position:fixed/);
  assert.match(css, /body\.nx \.app-header\.compact \.nx-head-brand\{[^}]*opacity:1/s);
  assert.match(css, /body\.nx \.app-header\.compact \.nx-head-status\{display:none\}/);
  assert.doesNotMatch(css, /body\.nx \.app-header\.compact \.nx-head-brand,\s*body\.nx \.app-header\.compact \.nx-head-status\{display:none\}/);
});

test('install branding uses قرآني and the Mushaf has a refined page frame', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../manifest.json'), 'utf8'));
  const iconSvg = fs.readFileSync(require.resolve('../icons/app-icon.svg'), 'utf8');
  const icon180 = fs.readFileSync(require.resolve('../icons/qurani-mushaf-180-v40.png'));
  const icon192 = fs.readFileSync(require.resolve('../icons/qurani-mushaf-192-v40.png'));
  const icon512 = fs.readFileSync(require.resolve('../icons/qurani-mushaf-512-v40.png'));
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(manifest.name, 'قرآني');
  assert.equal(manifest.short_name, 'قرآني');
  assert.match(iconSvg, /stop-color="#26344d"/);
  assert.match(iconSvg, /stop-color="#3d4e68"/);
  assert.match(iconSvg, /stop-color="#cd9f5f"/);
  assert.match(html, /<title>قرآني<\/title>/);
  assert.match(html, /name="apple-mobile-web-app-title" content="قرآني"/);
  assert.ok(manifest.icons.some(icon => icon.src === 'icons/qurani-mushaf-192-v40.png'));
  assert.ok(manifest.icons.some(icon => icon.src === 'icons/qurani-mushaf-512-v40.png'));
  assert.equal(icon180.readUInt32BE(16), 180);
  assert.equal(icon180.readUInt32BE(20), 180);
  assert.match(iconSvg, /href="islamicons\/quran-open\.svg"/);
  assert.equal(icon192.readUInt32BE(16), 192);
  assert.equal(icon192.readUInt32BE(20), 192);
  assert.equal(icon512.readUInt32BE(16), 512);
  assert.equal(icon512.readUInt32BE(20), 512);
  const publishedVersion = JSON.parse(fs.readFileSync(require.resolve('../version.json'), 'utf8')).version;
  assert.ok(sw.includes(`const CACHE_NAME = '${publishedVersion}'`));
  assert.ok(html.includes(`const APP_BUILD='${publishedVersion}'`));
  assert.match(html, /function wakeAppUpdateCheck\(\)\{\r?\n  if\(updateAvailable \|\| updateCheckRunning\) return;/);
  assert.match(html, /document\.addEventListener\('visibilitychange',\(\)=>\{ if\(document\.visibilityState==='visible'\) wakeAppUpdateCheck\(\); \}\);/);
  assert.match(html, /window\.addEventListener\('pageshow',\(e\)=>\{ if\(e\.persisted\) wakeAppUpdateCheck\(\); \}\);/);
  assert.match(sw, /'\.\/icons\/qurani-mushaf-180-v40\.png'/);
  assert.match(sw, /'\.\/icons\/qurani-mushaf-192-v40\.png'/);
  assert.match(sw, /'\.\/icons\/qurani-mushaf-512-v40\.png'/);
  assert.match(html, /\.mushaf-viewer \.mushaf-wrap\{[^}]*radial-gradient/);
  assert.match(html, /body\.mushaf-fullscreen #mushafImg\{[^}]*box-shadow/);
});

test('Quran and hadith quiz questions include their sourced Arabic passages', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const bankMatch = html.match(/const GENERAL_QUIZ = (\[[\s\S]*?\n\]);/);
  assert.ok(bankMatch, 'general quiz question bank should exist');
  const questions = vm.runInNewContext(bankMatch[1]);
  const textQuestions = questions.filter(question =>
    ['ayahs','stories','hadith'].includes(question.topic)
  );
  assert.ok(textQuestions.length > 0);
  assert.ok(textQuestions.every(question =>
    typeof question.passage === 'string' && question.passage.length > 0 &&
    typeof question.sourceUrl === 'string' && question.sourceUrl.startsWith('https://')
  ));
  assert.ok(questions.every(question =>
    typeof question.source === 'string' && question.source.length > 0 &&
    typeof question.sourceUrl === 'string' && question.sourceUrl.startsWith('https://') &&
    !/[A-Za-z]/.test(question.q + question.explanation + (question.passage || ''))
  ));
  assert.ok(questions.length >= 30, 'expected an enriched general quiz bank');
  assert.ok(questions.filter(question => question.topic === 'hadith').length >= 10);
  assert.ok(questions.filter(question => question.topic === 'stories').length >= 6);
  assert.ok(questions.filter(question => question.topic === 'surahs').length >= 7);
});

test('quiz quotes Quran passages and introduces hadith passages as prophetic speech', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const rendererMatch = html.match(/function renderQuizQuestion\(\)\{([\s\S]*?)\n\}\s*function answerQuiz/);
  assert.ok(rendererMatch, 'quiz question renderer should exist');
  const elements = {
    quizProgress:{},
    quizScore:{},
    quizPassage:{},
    quizQuestion:{},
    quizImageWrap:{style:{}},
    quizImg:{removeAttribute(){}},
    quizOptions:{appendChild(){}},
    quizFeedback:{style:{}},
    quizNextBtn:{style:{}}
  };
  const context = {
    quizState:{questions:[{topic:'hadith',q:'ما معنى الحديث؟',passage:'نص الحديث',options:['أ'],answer:'أ'}],index:0,score:0},
    document:{
      getElementById(id){ return elements[id]; },
      createElement(){ return {}; }
    }
  };
  vm.createContext(context);
  vm.runInContext(`function renderQuizQuestion(){${rendererMatch[1]}\n}\nglobalThis.renderQuizQuestion=renderQuizQuestion;`, context);
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.textContent, 'قال رسول الله صلى الله عليه وسلم: «نص الحديث»');
  assert.equal(elements.quizPassage.hidden, false);
  assert.equal(elements.quizQuestion.textContent, 'ما معنى الحديث؟');

  context.quizState.questions[0] = {
    topic:'ayahs',q:'ما معنى الآية؟',passage:'نص الآية',options:['أ'],answer:'أ'
  };
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.textContent, '«نص الآية»');

  context.quizState.questions[0].passage = '';
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.hidden, true);
});

test('prayer methods config resolves valid methods and has clean Turkey Arabic label', () => {
  const path = require('path');
  const adhan = require(path.join(__dirname, '..', 'vendor', 'adhan.umd.min.js'));
  const configSrc = fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8');
  const sandbox = { window: { adhan } };
  vm.createContext(sandbox);
  vm.runInContext(configSrc, sandbox);
  const cfg = sandbox.window.PRAYER_METHODS_CONFIG;
  assert.ok(cfg, 'PRAYER_METHODS_CONFIG should initialize');
  assert.equal(cfg.METHODS.TURKEY.label, 'تركيا (ديانت)');
  for (const [country, method] of Object.entries(cfg.COUNTRY_METHODS)) {
    assert.ok(Object.prototype.hasOwnProperty.call(cfg.METHODS, method), `invalid method ${method} for ${country}`);
  }
  const params = cfg.createParams('UOIF', { lat: 48.85, lon: 2.35 });
  assert.equal(params.fajrAngle, 12);
  assert.equal(params.ishaAngle, 12);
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

test('app-new.js keeps compass rAF-throttled, alert fallbacks consistent, and Arabic copy accurate', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.doesNotMatch(app, /منشولة/);
  assert.match(app, /منقولة من القرآن الكريم/);
  assert.match(app, /Number\.isFinite\(t\.ts\)\s*\? \(now\.getTime\(\) >= t\.ts/);
  assert.match(app, /const mode = nx\.modes\[p\.key\] \|\| 'silent';/);
  assert.doesNotMatch(app, /const mode = nx\.modes\[p\.key\] \|\| 'audio';/);
  assert.match(app, /nxUpdateCompassUI\(nxQiblaBearing\(state\.nx\.lat, state\.nx\.lon\)\)/);
  assert.match(app, /function nxSetPrayerMode[\s\S]*?nxRefresh\(\);/);
  assert.match(app, /function nxSetPrayerAdhan[\s\S]*?nxRefresh\(\);/);
  assert.match(app, /const modeSummary = mode === 'audio'/);
  assert.match(html, /function prevPage\(\)\{ setCurrentPage\(currentPage-1,false\); \}/);
  assert.match(html, /function nextPage\(\)\{ setCurrentPage\(currentPage\+1,false\); \}/);
});

test('dalail content JSON (v84) is sourced, verified, offline and carries repetition counters', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  assert.equal(content.version, 84);
  assert.equal(content.source, 'dalail');
  assert.deepEqual(content.verification.quotes, { checked: 116, matched: 116, verbatim: 114 });
  assert.equal(content.verification.hadiths.phrases, 102);
  assert.equal(content.verification.hadiths.items, 123);
  const sections = content.sections;
  assert.deepEqual(sections.adhkar.categories.map(c => c.key), ['morning', 'evening', 'general']);
  assert.deepEqual(sections.adhkar.categories.map(c => c.label), ['أذكار الصباح', 'أذكار المساء', 'أذكار عامة']);
  assert.deepEqual(sections.adhkar.categories.map(c => c.items.length), [22, 20, 37]);
  const otherCounts = { dua: 13, ruqya: 16, friday: 13, revelation: 10, benefits: 13 };
  for (const [view, len] of Object.entries(otherCounts)) assert.equal(sections[view].length, len, view + ' count');
  const adhkar = sections.adhkar.categories.flatMap(c => c.items);
  const all = [...adhkar, ...Object.keys(otherCounts).flatMap(v => sections[v])];
  const ids = new Set(all.map(it => it.id));
  assert.equal(ids.size, all.length, 'ids must be unique');
  for (const it of all) {
    assert.ok(it.id && it.ref, 'id and ref required');
    assert.match(it.text, /[\u0600-\u06FF]/, `${it.id} Arabic text`);
    assert.doesNotMatch(it.text, /[A-Za-z]/, `${it.id} no Latin characters`);
    assert.ok(it.book && it.page, `${it.id} keeps book and page`);
    assert.equal(typeof it.author, 'string');
    assert.equal(typeof it.volume, 'string');
    assert.match(it.sourceUrl, /^https:\/\/(chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+|chat\.dalail\.ai\/mushaf\/page\/\d+)$/, `${it.id} verified source URL`);
    if (it.book === 'القرآن الكريم') {
      assert.equal(it.hukm, '', `${it.id} Quran verse has no hadith grade`);
    } else {
      assert.ok(['صحيح', 'حسن', 'حسن صحيح', 'جيد'].includes(it.hukm), `${it.id} hukm`);
      assert.ok(it.hukmSrc && it.hukmSrc.length > 3, `${it.id} hukm source`);
      assert.ok(it.author && it.death, `${it.id} author and death`);
    }
    if (['حصن المسلم من أذكار الكتاب والسنة', 'رياض الصالحين - ت الفحل', 'لباب النقول'].includes(it.book)) {
      assert.equal(it.volume, '', `${it.id} volume stays empty when Dalail has no volume`);
      assert.match(it.ref, / ص /, `${it.id} page reference`);
    } else if (it.book !== 'القرآن الكريم') {
      assert.match(it.volume, /^\d+$/, `${it.id} volume`);
    }
  }
  assert.ok(all.some(it => Array.isArray(it.tz) && it.tz.length), 'lookup_hadith takhrij present');
  assert.ok(all.some(it => it.tzEd), 'edition footnote grades present');
  assert.ok(adhkar.every(it => Number.isInteger(it.rep) && it.rep >= 1));
  assert.ok(adhkar.every(it => ['أذكار الصباح', 'أذكار المساء', 'أذكار عامة'].includes(it.cat)));
  const repeated = adhkar.filter(it => it.rep > 1);
  assert.ok(repeated.length >= 20, 'repetition counters required');
  assert.ok(repeated.every(it => it.repLabel), 'repeated adhkar carry a label');
  assert.equal(adhkar.find(it => it.id === 'm-83').rep, 7);
  assert.equal(adhkar.find(it => it.id === 'm-93').rep, 100);
  assert.equal(content.excludedWeak.length, 5, 'weak texts excluded');
  assert.equal(content.unknownJudgment.length, 18, 'unknown judgments listed');
  for (const x of [...content.excludedWeak, ...content.unknownJudgment]) {
    assert.ok(!ids.has(x.id), `${x.id} must not be rendered as a regular item`);
    assert.ok(x.ref && x.reason, `${x.id} documented`);
    assert.ok(['adhkar', 'dua', 'ruqya', 'friday', 'revelation', 'benefits'].includes(x.section), `${x.id} section`);
  }
  assert.match(app, /const NX_CONTENT_URL = 'content\/data\/content_v84\.json';/);
  assert.match(app, /const NX_ADHKAR_CATS = \['morning','evening','general'\];/);
  assert.match(app, /function nxLoadContent\(\)/);
  assert.match(app, /function nxAdhkarCat\(key\)/);
  assert.match(app, /function nxAdhkarTap\(id\)/);
  assert.match(app, /function nxAdhkarReset\(id\)/);
  assert.match(app, /function nxContentNotesBox\(view\)/);
  assert.match(app, /class="nx-dua-hukm"/);
  assert.match(app, /class="nx-dua-note"/);
  assert.match(app, /class="nx-adhkar-count/);
  assert.match(app, /class="nx-unknown-box"/);
  assert.match(app, /nx-dua-source[^>]*href="\$\{nxEsc\(nxSafeHttpsUrl\(it\.sourceUrl\)\)\}"/); // v100 : URL https validée + échappée
  assert.doesNotMatch(app, /const NX_ADHKAR_CORE|const NX_DUAS|const NX_RUQYA|const NX_FRIDAY|const NX_EVENING|const NX_REVELATION|const NX_BENEFITS/);
  const assetsBlock = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];', sw.indexOf('const ASSETS = [')));
  assert.ok(assetsBlock.includes("'./content/data/content_v84.json'"), 'JSON precached offline');
});

test('live cards link to the requested Makkah and Madinah YouTube streams', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_LIVE = \[[\s\S]*?\n\];/)[0] + '\nthis.NX_LIVE = NX_LIVE;', sandbox);
  const makkah = sandbox.NX_LIVE.find(l => l.key === 'makkah');
  const medina = sandbox.NX_LIVE.find(l => l.key === 'medina');
  assert.equal(makkah.video, 'https://www.youtube.com/watch?v=IsJTAdC3-Jw');
  assert.equal(medina.video, 'https://www.youtube.com/watch?v=N49rpEA5DiQ');
  assert.match(app, /class="nx-live-link primary" href="\$\{l\.video\}"/);
});

test('evening adhkar categories, revelation causes, Quran benefits and unknown/weak boxes are wired', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_CONTENT_VIEWS = \[[\s\S]*?\n\];/)[0] + '\nthis.NX_CONTENT_VIEWS = NX_CONTENT_VIEWS;', sandbox);
  const keys = sandbox.NX_CONTENT_VIEWS.map(v => v.key);
  for (const key of ['revelation', 'benefits']) {
    assert.ok(keys.includes(key), `content view ${key} should be registered`);
    assert.match(app, new RegExp(`'${key}'`));
    assert.match(html, new RegExp(`nxGo\\('content',\\{view:'${key}'\\}\\)`));
  }
  for (const removed of ['evening', 'adhkar-general']) {
    assert.ok(!keys.includes(removed), `separate ${removed} view should be removed`);
    assert.doesNotMatch(html, new RegExp(`nxGo\\('content',\\{view:'${removed}'\\}\\)`));
  }
  assert.match(app, /out\.contentView = \['adhkar','dua','ruqya','friday','revelation','benefits','tasbih','live','library'\]/);
  const evening = content.sections.adhkar.categories.find(c => c.key === 'evening');
  assert.equal(evening.label, 'أذكار المساء');
  assert.ok(evening.items.some(it => /أمسينا/.test(it.text)), 'true evening adhkar included');
  for (const view of ['revelation', 'benefits']) {
    const items = content.sections[view];
    assert.ok(items.length >= 10, `${view} entries`);
    for (const it of items) {
      assert.match(it.text, /[\u0600-\u06FF]/, `${view} ${it.id} Arabic`);
      assert.doesNotMatch(it.text, /[A-Za-z]/, `${view} ${it.id} no Latin`);
      assert.ok(it.ref, `${view} ${it.id} ref`);
      assert.match(it.sourceUrl, /^https:\/\/(shamela\.ws\/book\/|chat\.dalail\.ai\/)/, `${view} ${it.id} source`);
    }
  }
  for (const it of content.sections.revelation) {
    assert.equal(it.cat, 'أسباب النزول');
    assert.ok(it.extra && it.extra.length > 20, 'revelation cause should be quoted: ' + it.id);
    assert.match(it.quranUrl, /^https:\/\/chat\.dalail\.ai\/mushaf\/page\/\d+$/);
    assert.match(it.sourceUrl, /^https:\/\/chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+$/);
    assert.ok(it.hukm && it.hukmSrc, 'revelation item keeps its grade: ' + it.id);
  }
  assert.ok(content.sections.benefits.some(it => it.cat === 'آية' && it.book === 'القرآن الكريم'));
  assert.ok(content.sections.benefits.some(it => it.cat === 'حديث' && it.hukm));
  assert.match(app, /class="nx-dua-extra"/);
  assert.match(app, /nxSafeHttpsUrl\(it\.quranUrl\) \? `<a class="nx-dua-source"/); // v100
  assert.match(app, /it\.cat === 'أسباب النزول' \? 'سبب النزول' : 'شرح'/);
  assert.match(app, /nxContentNotesBox\(view\)/);
  const normalize = loadPrayerNormalizer();
  for (const key of ['revelation', 'benefits']) {
    const state = { nx: { contentView: key } };
    normalize(state);
    assert.equal(state.nx.contentView, key);
  }
  for (const oldKey of ['evening', 'adhkar-general']) {
    const state = { nx: { contentView: oldKey } };
    normalize(state);
    assert.equal(state.nx.contentView, 'adhkar', `${oldKey} should fall back to adhkar`);
  }
  const todayKey = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const state = { nx: { contentView: 'adhkar', adhkarCat: 'evening', adhkarCounts: { 'm-83': 7, 'e-76': 2, 'bad key': 5, 'x-1': -3, 'z-9': 99999, '2000-01-01:m-1': 4, [todayKey + ':m-2']: 3 } } };
  normalize(state);
  assert.equal(state.nx.contentView, 'adhkar');
  assert.equal(state.nx.adhkarCat, 'evening');
  // v100 : compteurs datés — anciennes clés rattachées à aujourd'hui, autres jours purgés
  assert.deepEqual({ ...state.nx.adhkarCounts }, { [todayKey + ':m-83']: 7, [todayKey + ':e-76']: 2, [todayKey + ':z-9']: 1000, [todayKey + ':m-2']: 3 });
  const fallback = { nx: { adhkarCat: 'nope' } };
  normalize(fallback);
  assert.equal(fallback.nx.adhkarCat, 'morning');
  assert.deepEqual({ ...fallback.nx.adhkarCounts }, {});
});

test('own TikTok and YouTube channels are linked without tracking parameters', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_LIVE_ICON = [^\n]+;/)[0] +
    app.match(/const NX_OWN_CHANNELS = \{[\s\S]*?\};/)[0] +
    app.match(/function nxOwnChannelsHtml\(\)\{[\s\S]*?\n\}/)[0] +
    '\nthis.NX_OWN_CHANNELS = NX_OWN_CHANNELS; this.nxOwnChannelsHtml = nxOwnChannelsHtml;', sandbox);
  assert.equal(sandbox.NX_OWN_CHANNELS.tiktok, 'https://www.tiktok.com/@quran.abdelhafid');
  assert.equal(sandbox.NX_OWN_CHANNELS.youtube, 'https://www.youtube.com/channel/UCDqijfXNTBlQmB-wLOoExAg');
  const html = sandbox.nxOwnChannelsHtml();
  assert.match(html, /قناتنا/);
  assert.match(html, /href="https:\/\/www\.tiktok\.com\/@quran\.abdelhafid"/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/channel\/UCDqijfXNTBlQmB-wLOoExAg"/);
  assert.doesNotMatch(html, /_t=|_r=/);
});

test('v49 simplified prayer screen keeps city, method, compass facts and per-prayer mode icons', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const section = html.match(/<section class="section" id="prayers">[\s\S]*?<\/section>/)[0];
  assert.match(section, /class="nx-prayer-menu-btn"[^>]*onclick="nxOpenPrayerMenu\(\)"/);
  assert.match(section, /id="nxCityName"/);
  assert.doesNotMatch(section, /id="nxCitySub"|id="nxGpsLine"|nx-gps-update/); // v95 : écran épuré
  assert.match(section, /id="nxCompassRose"/);
  assert.match(section, /id="nxCompassNeedle"/);
  assert.match(section, /id="nxQiblaDist"/);
  assert.match(section, /id="nxQiblaAlt"/);
  assert.match(section, /id="nxPrayerList"/);
  assert.match(section, /id="nxCompassEnableBtn"[^>]*onclick="nxEnableCompass\(\)"/);
  assert.doesNotMatch(section, /nxDateGreg|nxDateHijri|nxQiblaHint|nxQiblaVibrateSwitch|nx-prayer-row-right|nx-next-badge/);
  assert.match(app, /function nxOpenPrayerMenu\(\)/);
  assert.match(app, /function nxEnterPrayers\(\)/);
  assert.match(app, /function nxAutoLocate\(\)/);
  assert.match(app, /function nxAutoCompass\(\)/);
  assert.match(html, /if\(target==='prayers' && typeof nxEnterPrayers==='function'\) nxEnterPrayers\(\);/);
  assert.match(app, /window\.addEventListener\('deviceorientationabsolute', handler, true\)/);
  assert.match(app, /function nxNativePlugin\(\)/);
  assert.match(app, /QuranInteraction\.buildAdhanSchedule\(/);
  assert.match(css, /\.nx-prayer-menu-btn\{/);
  assert.match(css, /\.nx-qibla-side-distance\{/);
  assert.match(css, /\.nx-qibla-side-altitude\{/);
});

test('buildAdhanSchedule builds sorted native prayer alarms and skips disabled or past times', () => {
  assert.equal(typeof QuranInteraction.buildAdhanSchedule, 'function');
  const fixedNow = new Date(2026, 11, 27, 10, 0, 0);
  const dayTimes = () => ({
    fajr: { h: 6, m: 30, day: 0 },
    sunrise: { h: 8, m: 0, day: 0 },
    dhuhr: { h: 12, m: 30, day: 0 },
    asr: { h: 15, m: 0, day: 0 },
    maghrib: { h: 17, m: 15, day: 0 },
    isha: { h: 18, m: 45, day: 0 }
  });
  const items = QuranInteraction.buildAdhanSchedule({
    now: fixedNow,
    days: 2,
    prayers: [{ key: 'fajr', name: 'الفجر' }, { key: 'sunrise', name: 'الشروق' }, { key: 'dhuhr', name: 'الظهر' }],
    calcDay: dayTimes,
    enabled: key => key !== 'sunrise',
    mode: key => key === 'dhuhr' ? 'vibrate' : 'audio',
    track: key => key === 'fajr' ? 1 : 15
  });
  assert.equal(items.length, 3);
  assert.deepEqual(items.map(i => i.key), ['dhuhr', 'fajr', 'dhuhr']);
  assert.equal(items[0].mode, 'vibrate');
  assert.equal(items[0].track, 15);
  assert.equal(items[1].mode, 'audio');
  assert.equal(items[1].track, 1);
  assert.ok(items[0].at < items[1].at && items[1].at < items[2].at);
  const fallback = QuranInteraction.buildAdhanSchedule({
    now: fixedNow,
    days: 1,
    prayers: [{ key: 'dhuhr', name: 'الظهر' }],
    calcDay: dayTimes,
    enabled: () => true,
    mode: () => 'boom',
    track: () => 99
  });
  assert.equal(fallback[0].mode, 'silent');
  assert.equal(fallback[0].track, 15);
  assert.deepEqual(QuranInteraction.buildAdhanSchedule({
    now: fixedNow, days: 1, prayers: [{ key: 'dhuhr' }], calcDay: dayTimes, enabled: () => false
  }), []);
});

test('mosque selection and per-prayer iqama delays are normalized and clamped', () => {
  const normalize = loadPrayerNormalizer();
  const fresh = {};
  normalize(fresh);
  assert.equal(fresh.nx.mosque, null);
  assert.deepEqual({ ...fresh.nx.iqama }, { fajr:0, dhuhr:0, asr:0, maghrib:0, isha:0 });

  const saved = { nx:{
    mosque:{ name:'  Institut Ibn Badis - Nanterre ', lat:48.892, lon:2.207 },
    iqama:{ fajr:5, maghrib:10, isha:999, dhuhr:-4 }
  }};
  normalize(saved);
  assert.deepEqual({ ...saved.nx.mosque }, { name:'Institut Ibn Badis - Nanterre', lat:48.892, lon:2.207 });
  assert.deepEqual({ ...saved.nx.iqama }, { fajr:5, dhuhr:0, asr:0, maghrib:10, isha:60 });

  const invalid = { nx:{ mosque:{ name:'', lat:'x', lon:2 }, iqama:'nope' } };
  normalize(invalid);
  assert.equal(invalid.nx.mosque, null);
  assert.deepEqual({ ...invalid.nx.iqama }, { fajr:0, dhuhr:0, asr:0, maghrib:0, isha:0 });
});

test('nearby mosques from OpenStreetMap are named, deduplicated and sorted by distance', () => {
  const ctx = loadPrayerContext();
  const payload = { elements:[
    { type:'node', lat:48.900, lon:2.210, tags:{ name:'Mosquée Salam' } },
    { type:'way', center:{ lat:48.892, lon:2.207 }, tags:{ name:'Institut Ibn Badis - Nanterre', 'name:ar':'معهد ابن باديس' } },
    { type:'node', lat:48.893, lon:2.208, tags:{ 'name:ar':'مسجد بلا اسم' } },
    { type:'node', lat:48.895, lon:2.209, tags:{ amenity:'place_of_worship' } },
    { type:'node', lat:48.891, lon:2.206, tags:{ name:'Institut Ibn Badis - Nanterre' } }
  ]};
  const items = ctx.__parseMosques(payload, 48.892, 2.207);
  assert.equal(items.length, 3);
  assert.equal(items[0].name, 'Institut Ibn Badis - Nanterre');
  assert.equal(items[0].arName, 'معهد ابن باديس');
  assert.equal(items[0].dist, 0);
  assert.ok(items[1].dist <= items[2].dist);
  assert.ok(items.every(i => i.name && Number.isFinite(i.lat) && Number.isFinite(i.lon)));
  const query = ctx.__overpassQuery(48.892, 2.207, 6000);
  assert.match(query, /around:6000,48\.89200,2\.20700/);
  assert.match(query, /\["amenity"="place_of_worship"\]\["religion"="muslim"\]/);
  assert.deepEqual(Array.from(ctx.__parseMosques(null, 0, 0)), []);
});

test('prayer times follow the chosen mosque coordinates and its country method', () => {
  const ctx = loadPrayerContext();
  const base = {
    lat:48.8566, lon:2.3522, countryCode:'FR', countryName:'فرنسا', cityName:'باريس', gps:false,
    autoMethod:true, method:'UOIF', asr:'standard', adjust:{}, mosque:null
  };
  const noon = new Date(2026, 11, 27, 12, 0, 0);
  const parisTimes = ctx.__calcPrayers(noon, base);
  const withMosque = Object.assign({}, base, { mosque:{ name:'Istanbul mosque', lat:41.0082, lon:28.9784 } });
  const origin = ctx.__calcCoords(withMosque);
  assert.equal(origin.lat, 41.0082);
  assert.equal(origin.countryCode, 'TR');
  assert.equal(ctx.__effectiveMethod(base), 'UOIF');
  assert.equal(ctx.__effectiveMethod(withMosque), 'TURKEY');
  const istanbulTimes = ctx.__calcPrayers(noon, withMosque);
  assert.notEqual(istanbulTimes.dhuhr.str, parisTimes.dhuhr.str);
  const label = ctx.__placeLabel(withMosque);
  assert.equal(label.main, 'Istanbul mosque');
  assert.equal(label.code, 'TR');
  assert.match(label.sub, /المواقيت حسب المسجد/);
});

const HERO_PRAYERS = {
  fajr:{ h:7, m:27, day:0, str:'07:27' }, sunrise:{ h:8, m:44, day:0, str:'08:44' },
  dhuhr:{ h:12, m:52, day:0, str:'12:52' }, asr:{ h:14, m:44, day:0, str:'14:44' },
  maghrib:{ h:17, m:1, day:0, str:'17:01' }, isha:{ h:18, m:18, day:0, str:'18:18' }
};
const at = (h, m, s = 0) => new Date(2026, 11, 27, h, m, s);
const lum = hex => {
  const v = parseInt(hex.slice(1), 16);
  return 0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255);
};

test('home hero follows the current prayer interval and its elapsed fraction', () => {
  const ctx = loadPrayerContext();
  const period = (h, m, s) => {
    const r = ctx.__heroPeriod(HERO_PRAYERS, at(h, m, s));
    return { period:r.period, progress:r.progress };
  };
  assert.equal(period(7, 30).period, 'fajr');
  assert.equal(period(10, 0).period, 'sunrise');
  assert.equal(period(13, 15).period, 'dhuhr');
  assert.equal(period(16, 30).period, 'asr');
  assert.equal(period(17, 45).period, 'maghrib');
  assert.equal(period(21, 0).period, 'isha');
  assert.equal(period(5, 30).period, 'isha');
  assert.equal(period(23, 30).period, 'isha');
  assert.ok(Math.abs(period(14, 44).progress) < 1e-9);
  assert.ok(period(14, 43).progress > 0.99);
  assert.ok(period(15, 0).progress < period(16, 0).progress);
  assert.ok(period(20, 0).progress < period(23, 30).progress);
  assert.ok(period(7, 30).progress > 0 && period(7, 30).progress < 0.1);
});

test('home hero gradient gets darker as each prayer interval progresses', () => {
  const ctx = loadPrayerContext();
  for (const key of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const start = ctx.__heroPalette(key, 0);
    const mid = ctx.__heroPalette(key, 0.5);
    const end = ctx.__heroPalette(key, 1);
    for (const c of ['c1', 'c2', 'c3', 'glow']) {
      assert.ok(lum(start[c]) > lum(mid[c]) && lum(mid[c]) > lum(end[c]), `${key}.${c} should darken`);
    }
    assert.ok(start.mood.length > 4);
    const css = ctx.__heroGradient(ctx.__heroPalette(key, 0.5));
    assert.match(css, /radial-gradient/);
    assert.match(css, /linear-gradient/);
    assert.equal(ctx.__heroPalette('inconnu', 0).c1, ctx.__heroPalette('isha', 0).c1);
  }
});

test('home hero phrase is the exact phrase of the prayer shown', () => {
  const ctx = loadPrayerContext();
  assert.equal(ctx.__heroMood('fajr'), 'خير ما بدأت به ذكر الله 🌅');
  assert.equal(ctx.__heroMood('dhuhr'), 'قف وأرح نفسك بالصلاة ☀️');
  assert.equal(ctx.__heroMood('asr'), 'مالت الشمس 🌤️، فقم إلى الصلاة');
  assert.equal(ctx.__heroMood('isha'), 'سكينة تختتم بها يومك 🤲');
  assert.ok(ctx.__heroMood('sunrise').length > 4);
  assert.ok(ctx.__heroMood('maghrib').length > 4);
  assert.equal(ctx.__heroMood('inconnu'), ctx.__heroMood('isha'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(app, /const mood = nxHeroMood\(next\.key\);/);
});

test('Qibla compass uses the small gold chevron cursor on the ring, centred with the needle', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const needle = html.match(/id="nxCompassNeedle"[\s\S]*?<\/div>/)[0];
  assert.match(needle, /<line class="nx-qibla-trail" x1="160" y1="176" x2="160" y2="20"\/>/);
  assert.match(needle, /<path class="nx-arrow-main" d="M160 125 L191 195 L160 179 L129 195 Z"\/>/);
  assert.match(needle, /<g class="nx-qibla-cursor">/);
  assert.match(needle, /<circle cx="160" cy="8" r="8" fill="url\(#nxQiblaGold\)" stroke="#fff" stroke-width="2\.5"\/>/);
  assert.match(needle, /<path d="M155\.9 10\.05 160 6\.2l4\.1 3\.85"[^>]*stroke="#fff"/);
  assert.match(css, /\.nx-qibla-cursor\{filter:drop-shadow/);
  assert.match(css, /body\.nx #prayers\.active\.found \.nx-qibla-cursor\{opacity:0\}/);
  const heroDot = html.match(/class="nx-hero-dot"[\s\S]*?<\/span>/)[0];
  assert.match(heroDot, /<path d="M4 15\.5 12 8l8 7\.5" stroke="#fff" stroke-width="2\.4"/);
  assert.match(css, /\.nx-hero-dot svg\{width:16px;height:16px;display:block\}/);
});

test('home hero countdown shows hours, minutes, seconds under an hour and tomorrow prefix', () => {
  const ctx = loadPrayerContext();
  const remain = (h, m, s) => ctx.__remainText(ctx.__nextPrayerSec(HERO_PRAYERS, at(h, m, s)));
  assert.equal(remain(7, 30), 'تبقى 1 ساعة و 14 دقيقة');
  assert.equal(remain(12, 30), 'تبقى 22 دقيقة');
  assert.equal(remain(12, 51, 30), 'تبقى 30 ثانية');
  assert.equal(remain(12, 50, 15), 'تبقى 1 دقيقة و 45 ثانية');
  assert.equal(remain(12, 52), 'تبقى 1 ساعة و 52 دقيقة');
  assert.equal(remain(23, 30), 'غداً، تبقى 7 ساعة و 57 دقيقة');
  assert.equal(ctx.__nextPrayerSec(HERO_PRAYERS, at(13, 0)).name, 'العصر');
  assert.equal(ctx.__time12('18:18'), '6:18 م');
  assert.equal(ctx.__time12('07:27'), '7:27 ص');
  assert.equal(ctx.__time12('12:52'), '12:52 م');
  assert.equal(ctx.__time12('00:05'), '12:05 ص');
});

test('home shows five shortcuts, the daily wird card, the progress bento (v59) and the live band', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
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
  assert.ok(wirdPos > 0 && cardPos > wirdPos && progPos > cardPos && livePos > progPos, 'home order wird -> carte المصحف -> progress -> live: ' + [wirdPos, cardPos, progPos, livePos].join(','));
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
  assert.equal((home.match(/<a class="nx-liveband-btn" href="https:\/\/www\.youtube\.com\/watch\?v=[^"]+" target="_blank" rel="noopener noreferrer"/g) || []).length, 2);
  assert.ok(home.includes('href="https://www.youtube.com/watch?v=IsJTAdC3-Jw"'));
  assert.ok(home.includes('href="https://www.youtube.com/watch?v=N49rpEA5DiQ"'));
  assert.match(home, /<p class="nx-liveband-sub" data-live-status="home">بث مباشر عبر يوتيوب \(رابط خارجي\)<\/p>/);
  assert.doesNotMatch(home, /nx-tiles|nx-live-section|nxHomeStreak|nxHomePlan|nxHomeBar|nxHomeTilawa|nxHomeHifdh|nxHomeNear|nxHomeFar|nxHomeLastPage/);
  assert.doesNotMatch(app, /nxHomeStreak|nxHomePlan|nxHomeBar|nxHomeTilawa|nxHomeHifdh|nxHomeNear|nxHomeFar|nxHomeLastPage|nxLiveSection/);
  assert.match(app, /function nxRenderHomeProgress\(\)\{\s*if\(!document\.getElementById\('homeProgCard'\)\) return;/);
  assert.match(app, /homeProgStreak', n\(calcStreak\(\)\)\+' يوم مواظبة'\)/);
  assert.match(html, /renderReview\(\);\s*if\(typeof nxRenderHomeProgress==='function'\) nxRenderHomeProgress\(\);/);
  assert.match(css, /\.nx-prog-card\{/);
  assert.match(css, /\.nx-prog-ring-fill\{stroke-dasharray:314\.16;stroke-dashoffset:314\.16/);
  assert.match(css, /\.nx-liveband-live i\{[^}]*animation:nxLivePulse 1\.7s ease-out infinite\}/);
  assert.match(css, /@keyframes nxLivePulse\{/);
  assert.match(css, /body\.nx\.dark \.nx-prog-card\{--nx-track:#34343A/);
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

test('qibla arc mode maps the Qibla bearing onto the hero arc', () => {
  assert.equal(qiblaArcProgress(119, 119).progress, 0.5);
  assert.ok(Math.abs(qiblaArcProgress(79, 119).progress - (0.5 - 40 / 180)) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(159, 119).progress - (0.5 + 40 / 180)) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(29, 119).progress - 0) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(209, 119).progress - 1) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(0, 119).progress - 0) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(250, 119).progress - 1) < 1e-9);
  assert.ok(Math.abs(qiblaArcProgress(10, 350).progress - (0.5 + 20 / 180)) < 1e-9); // passage par 0° : Qibla à gauche
});

test('hero Qibla alignment within 5 degrees vibrates once until moving 10 degrees away', () => {
  let s = updateHeroQiblaHysteresis(true, 20);
  assert.deepEqual(s, { aligned:false, armed:true, shouldVibrate:false });
  s = updateHeroQiblaHysteresis(s.armed, 5);
  assert.deepEqual(s, { aligned:true, armed:false, shouldVibrate:true });
  s = updateHeroQiblaHysteresis(s.armed, 0);
  assert.deepEqual(s, { aligned:true, armed:false, shouldVibrate:false });
  s = updateHeroQiblaHysteresis(s.armed, 8);
  assert.deepEqual(s, { aligned:false, armed:false, shouldVibrate:false });
  s = updateHeroQiblaHysteresis(s.armed, 4);
  assert.deepEqual(s, { aligned:true, armed:false, shouldVibrate:false });
  s = updateHeroQiblaHysteresis(s.armed, 12);
  assert.deepEqual(s, { aligned:false, armed:true, shouldVibrate:false });
  s = updateHeroQiblaHysteresis(s.armed, 3);
  assert.deepEqual(s, { aligned:true, armed:false, shouldVibrate:true });
});

test('compass calibration is requested only for low or invalid accuracy', () => {
  assert.equal(compassNeedsCalibration(-1), true);
  assert.equal(compassNeedsCalibration(30), true);
  assert.equal(compassNeedsCalibration(10), false);
  assert.equal(compassNeedsCalibration(null), false);
  assert.equal(compassNeedsCalibration(undefined), false);
});

test('the Qibla compass starts automatically on the prayer hero without any tap', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /<div class="nx-hero" id="nxHero">/);
  assert.doesNotMatch(html, /nxHeroTap|nxSetHeroQibla|aria-pressed="false" aria-label="تفعيل وضع القبلة على القوس"/);
  assert.doesNotMatch(app, /nxHeroTap|nxSetHeroQibla|nxHeroQiblaHint/);
  assert.match(app, /function nxHeroAutoQibla\(\)\{\s*if\(nxCompassHandler \|\| !nxCompassSupported\(\)\) return;\s*if\(!nxCompassNeedsPermission\(\)\)\{ nxCompassStart\(true\); return; \}/);
  assert.match(app, /document\.addEventListener\('pointerdown', ask, \{ capture:true, once:true \}\);\s*document\.addEventListener\('touchend', ask, \{ capture:true, once:true \}\);/);
  assert.match(app, /nxMaybeStartLocationWatch\(\);\s*nxHeroAutoQibla\(\);\s*nxSyncNativeSchedule\(true\);/);
  assert.match(app, /if\(!document\.hidden\)\{ nxRefresh\(\); nxCheckPrayerAlerts\(\); nxMaybeStartLocationWatch\(\); nxHeroAutoQibla\(\); \}/);
  assert.match(html, /syncMushafUI\(\); if\(typeof nxHeroAutoQibla==='function'\) nxHeroAutoQibla\(\); \}/);
  assert.match(app, /nxUpdateCompassUI\(nxQiblaBearing\(state\.nx\.lat, state\.nx\.lon\)\);\s*nxHeroCompassLive\(\);/);
  assert.match(app, /function nxHeroCompassLive\(\)\{\s*if\(!nxHeroHeadingLive\) nxHeroHeadingLive = true;\s*if\(!nxHeroQibla\) nxHeroQiblaShow\(true\);/);
  assert.match(app, /const heading = \(nxHeroHeadingLive && Number\.isFinite\(state\.nx\.heading\)\) \? state\.nx\.heading : null;/);
  assert.match(app, /QuranInteraction\.qiblaArcProgress\(/);
  assert.match(app, /QuranInteraction\.updateHeroQiblaHysteresis\(/);
  assert.match(app, /navigator\.vibrate\(80\)/);
  assert.match(app, /const mood = nxHeroMood\(next\.key\);\s*if\(moodEl && moodEl\.textContent !== mood\) moodEl\.textContent = mood;/);
  assert.doesNotMatch(app, /!nxHeroQibla && moodEl/);
  const qiblaBlock = app.slice(app.indexOf('function nxHeroQiblaPaint'), app.indexOf('/* Réduction douce'));
  assert.ok(qiblaBlock.length > 200);
  assert.doesNotMatch(qiblaBlock, /nxHomeMood|انعطف|حرّك هاتفك| calibrer/);
  assert.match(css, /\.nx-hero\{cursor:default;-webkit-user-select:none;user-select:none\}/);
  assert.match(css, /\.nx-hero\.qibla \.nx-hero-fill\{opacity:0\}/);
  assert.match(css, /\.nx-hero\.qibla-aligned \.nx-hero-dot\{opacity:0\}/);
  assert.match(css, /\.nx-hero\.qibla-aligned \.nx-hero-kaaba::after\{animation:nxHeroHaloPulse /);
});

test('location toast, hero guidance and the mushaf tile subtitle are gone', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.doesNotMatch(app, /تم تحديد موقعك/);
  assert.match(app, /nxApplyPosition\(r\.lat, r\.lon, r\.altitude, r\.accuracy, true, \{ at:r\.at \}\);\s*nxStartLocationWatch\(\);/);
  assert.doesNotMatch(html, /ورش عن نافع • 604 صفحة • ثلاث نسخ/);
  assert.match(html, /<div><h3>المصحف<\/h3><\/div>/);
  const heroMood = html.match(/<span class="nx-hero-mood" id="nxHomeMood">[^<]*<\/span>/);
  assert.ok(heroMood);
  assert.doesNotMatch(app, /nxHomeMood[^\n]*انعطف|انعطف[^\n]*nxHomeMood/);
});

test('the وردي tab opens on the dark daily wird card, the week strip, مراجعة اليوم, then keeps المصحف, les trois مصاحف, الاختبار and the collapsed dashboard as before', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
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

test('the three mushaf cards open the chosen mushaf directly and keep the وردي tab active', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  for(const kind of ['asbahani', 'tajwid', 'shatibiyya']){
    assert.ok(html.includes('class="nx-ward-mushaf" data-mushaf="' + kind + '" onclick="nxOpenMushaf(\'' + kind + '\')"'), 'ward card ' + kind);
    assert.ok(css.includes('.nx-ward-mushaf.active{'));
  }
  assert.match(css, /\.nx-ward-mushafs\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:10px\}/);
  assert.match(app, /function nxOpenMushaf\(kind\)\{\s*if\(kind && MUSHAFS\[kind\] && state\.settings\.mushaf !== kind\)\{\s*state\.settings\.mushaf = kind;\s*saveState\(\);\s*syncMushafUI\(\);\s*\}\s*nxGo\('mushaf'\);\s*\}/);
  assert.match(html, /if\(target==='home' \|\| target==='homeNew'\)\{ renderTodayPlan\(\); renderReviewPlan\(\); renderBookmarks\(\); syncMushafUI\(\); if\(typeof nxHeroAutoQibla==='function'\) nxHeroAutoQibla\(\); \}/);
});

test('the اختبار card opens the quiz screen while keeping the وردي tab active', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /<button type="button" class="nx-ward-quiz" id="wardQuiz" onclick="nxOpenQuiz\(\)">/);
  assert.match(html, /<span class="nx-ward-quiz-title">الاختبار<\/span>/);
  assert.match(html, /<span class="nx-ward-quiz-sub">اختبر حفظك ومراجعتك: ورد اليوم، جزء كامل، أو ثقافة قرآنية وحديثية<\/span>/);
  assert.match(app, /function nxOpenQuiz\(\)\{\s*showTab\('quiz'\);\s*nxSetActiveTab\('ward'\);\s*\}/);
  assert.match(css, /\.nx-ward-quiz\{/);
  assert.match(css, /\.nx-ward-quiz-icon\{/);
});

test('header stays compact on secondary pages and only opens by a downward drag on the header zone (v64)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(app, /const sec = document\.querySelector\('\.section\.active'\);\s*const secId = sec \? sec\.id : '';\s*const mode = secId === 'homeNew' \? 'home' : 'page';/);
  assert.match(app, /header\.dataset\.nxRoute = mode;/);
  assert.match(app, /if\(mode === 'page'\) nxHeaderApplyCollapse\(1\);/);
  const scrollNow = app.slice(app.indexOf('function nxHeaderScrollNow(){'), app.indexOf('let nxHeaderRaf = 0;'));
  assert.match(scrollNow, /if\(nxHeaderMode === 'page'\)\{\s*\/\/[^\n]*\n\s*if\(!nxHeaderTween && !nxHdrDrag\) nxHeaderApplyCollapse\(1 - nxHeaderManual\);\s*return;\s*\}/);
  const pageBranch = scrollNow.slice(scrollNow.indexOf("if(nxHeaderMode === 'page'){"));
  assert.doesNotMatch(pageBranch.slice(0, pageBranch.indexOf('const p = Math.max')), /scrollY/);
  assert.match(scrollNow, /const p = Math\.max\(0, Math\.min\(1, \(window\.scrollY \|\| 0\) \/ 150\)\);/);
  assert.match(app, /function nxHeaderDragStart\(e\)\{\s*if\(nxHeaderMode !== 'page'\) return;/);
  assert.match(app, /nxHeaderSetManual\(d\.from \+ dy \/ nxHeaderExpandSpan\(\), false\);/);
  assert.match(app, /const target = Math\.abs\(v\) > 0\.35 \? \(v > 0 \? 1 : 0\) : \(nxHeaderManual >= 0\.5 \? 1 : 0\);/);
  assert.match(app, /header\.addEventListener\('pointerdown', nxHeaderDragStart\);/);
  assert.match(app, /header\.addEventListener\('pointermove', nxHeaderDragMove\);/);
  assert.match(app, /header\.addEventListener\('pointerup', nxHeaderDragEnd\);/);
  assert.match(app, /header\.addEventListener\('pointercancel', nxHeaderDragEnd\);/);
  assert.match(app, /nxSyncHeaderSpacer\(\);\s*nxHeaderScrollNow\(\);\s*nxHeaderRouteBind\(\);\s*nxRefresh\(\);/);
  assert.match(app, /if\(nxHeaderMode === 'page' && nxHeaderManual > 0 && !nxHdrDrag && !nxHeaderTween\)\{\s*\/\/[^\n]*\n\s*nxHeaderSetManual\(0, true\);/);
  assert.match(app, /if\(nxHeaderMode === 'page' && hMin > 0\) spacer\.style\.height = hMin \+ 'px';/);
  assert.match(app, /if\(nxHeaderMode === 'page'\)\{\s*const spacer = document\.getElementById\('nxHeaderSpacer'\);\s*if\(spacer && nxHeaderCompactH\) spacer\.style\.height = nxHeaderCompactH \+ 'px';/);
  assert.match(css, /body\.nx \.app-header\[data-nx-route="page"\]\{touch-action:none;-webkit-user-select:none;user-select:none\}/);
  assert.match(css, /\.nx-hero\{position:relative;display:block;width:min\(100vw, 560px\);height:var\(--nx-hero-h\);max-height:calc\(var\(--nx-hero-h\) \* \(1 - var\(--nx-collapse\)\)\)/);
  assert.match(html, /<p class="nx-head-title">قرآني<\/p>/);
  assert.match(html, /<p class="nx-head-sub" id="nxHeadDate">/);
  assert.match(html, /id="nxCompactProfileBtn"/);
  assert.match(html, /<div class="nx-compact-bar" id="nxCompactBar" aria-hidden="true">\s*<span class="nx-compact-name" id="nxCompactNext">--<\/span>\s*<span class="nx-compact-time" id="nxCompactTime">--:--<\/span>\s*<span class="nx-compact-remain" id="nxCompactRemain">--<\/span>/);
});

test('bottom nav becomes translucent only on the prayers screen (v65)', () => {
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const base = css.slice(css.indexOf('body.nx .tabs{'), css.indexOf('body.nx.dark .tabs{'));
  assert.match(base, /background:linear-gradient\(160deg,#2E3D59 0%,#212D45 55%,#1A2338 100%\);/);
  assert.match(base, /backdrop-filter:none;-webkit-backdrop-filter:none;/);
  const scoped = css.slice(css.indexOf("/* ---------- v65 : barre du bas translucide"));
  assert.match(scoped, /body\.nx\.nx-prayers-full \.tabs\{\s*background:linear-gradient\(160deg,rgba\([^)]*\) 0%,rgba\([^)]*\) 55%,rgba\([^)]*\) 100%\);/);
  assert.match(scoped, /body\.nx\.nx-prayers-full \.tabs\{[^}]*backdrop-filter:blur\(16px\) saturate\(1\.3\);-webkit-backdrop-filter:blur\(16px\) saturate\(1\.3\);/);
  assert.match(scoped, /body\.nx\.dark\.nx-prayers-full \.tabs\{\s*background:linear-gradient\(160deg,rgba\(/);
  assert.match(scoped, /body\.nx\.nx-prayers-full\.nx-qibla-found \.tabs\{\s*background:linear-gradient\(160deg,rgba\(/);
  assert.match(scoped, /body\.nx\.nx-prayers-full\.nx-qibla-found \.tab:not\(\.active\)\{color:rgba\(/);
  const at = css.indexOf("/* ---------- v65 : barre du bas translucide");
  assert.ok(at > css.indexOf('body.nx.dark .tabs{'), 'v65 rules must override the base nav rules');
});

test('general quiz bank is enriched with dalail sources (v66)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const bankMatch = html.match(/const GENERAL_QUIZ = (\[[\s\S]*?\n\]);/);
  assert.ok(bankMatch, 'general quiz question bank should exist');
  const questions = vm.runInNewContext(bankMatch[1]);
  const count = (topic) => questions.filter(question => question.topic === topic).length;
  assert.equal(questions.length, 84);
  assert.equal(count('surahs'), 20);
  assert.equal(count('ayahs'), 24);
  assert.equal(count('stories'), 16);
  assert.equal(count('hadith'), 24);
  assert.equal(new Set(questions.map(question => question.q)).size, questions.length);
  const dalail = questions.filter(question => question.sourceUrl.startsWith('https://chat.dalail.ai/'));
  assert.ok(dalail.length >= 50, 'at least 50 questions must cite dalail');
  for(const question of questions){
    assert.ok(Array.isArray(question.options) && question.options.length === 4, question.q);
    assert.equal(new Set(question.options).size, 4, question.q);
    assert.ok(question.options.includes(question.answer), question.q);
    assert.match(question.sourceUrl, /^https:\/\//, question.q);
  }
  const mushaf = dalail.filter(question => question.sourceUrl.startsWith('https://chat.dalail.ai/mushaf/page/'));
  const library = dalail.filter(question => /^https:\/\/chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+$/.test(question.sourceUrl));
  assert.equal(mushaf.length + library.length, dalail.length);
  assert.ok(library.length >= 14, 'new hadith questions cite dalail library pages');
  const surahPages = {
    'القرآن الكريم — البقرة 2:43': 7, 'القرآن الكريم — البقرة 2:153': 23, 'القرآن الكريم — الكافرون 109:6': 603,
    'القرآن الكريم — الكوثر 108:1': 602, 'القرآن الكريم — النصر 110:1': 603, 'القرآن الكريم — المسد 111:1': 603,
    'القرآن الكريم — التكاثر 102:1': 600, 'القرآن الكريم — الفيل 105:1': 601, 'القرآن الكريم — الماعون 107:1': 602,
    'القرآن الكريم — الناس 114:1': 604, 'القرآن الكريم — الشرح 94:6': 596, 'القرآن الكريم — الحجر 15:9': 262,
    'القرآن الكريم — الذاريات 51:56': 523, 'القرآن الكريم — طه 20:114': 320, 'القرآن الكريم — الطلاق 65:2': 558,
    'القرآن الكريم — الصافات 37:142': 451, 'القرآن الكريم — النمل 27:16': 378, 'القرآن الكريم — الأنبياء 21:83': 329,
    'القرآن الكريم — آل عمران 3:38': 55, 'القرآن الكريم — البقرة 2:251': 41, 'القرآن الكريم — الشعراء 26:32': 368,
    'القرآن الكريم — مريم 19:25': 306, 'القرآن الكريم — القصص 28:76': 394, 'القرآن الكريم — الأعراف 7:73': 159,
    'القرآن الكريم — البقرة 2:127': 20
  };
  for(const [source, page] of Object.entries(surahPages)){
    const question = questions.find(item => item.source === source);
    assert.ok(question, source + ' should exist');
    assert.equal(question.sourceUrl, 'https://chat.dalail.ai/mushaf/page/' + page, source);
    assert.ok(question.passage && question.passage.length > 0, source);
  }
  const surahMeta = {
    'دلائل — بيانات سورة البقرة': 2, 'دلائل — بيانات سورة آل عمران': 50, 'دلائل — بيانات سورة الأنعام': 128,
    'دلائل — بيانات سورة العلق': 597, 'دلائل — بيانات سورة النصر': 603, 'دلائل — بيانات سورة الكوثر': 602,
    'دلائل — بيانات سورة يس': 440, 'دلائل — بيانات سورة الكهف': 293, 'دلائل — بيانات سورة الملك': 562,
    'دلائل — بيانات سورة مريم': 305, 'دلائل — بيانات سورة المجادلة': 542, 'دلائل — بيانات سورة الحديد': 537,
    'دلائل — بيانات سورة المدثر': 575
  };
  for(const [source, page] of Object.entries(surahMeta)){
    const question = questions.find(item => item.source === source);
    assert.ok(question, source + ' should exist');
    assert.equal(question.sourceUrl, 'https://chat.dalail.ai/mushaf/page/' + page, source);
    assert.ok(!question.passage, source + ' is a metadata question');
  }
  const hadithCounts = {'صحيح مسلم (223، التركية)':1,'صحيح مسلم (47، التركية)':1,'صحيح مسلم (482، التركية)':1,'صحيح مسلم (1955، التركية)':1,'صحيح مسلم (2137، التركية)':1,'سنن الترمذي (1956، ت شاكر)':1,'صحيح البخاري (6011، ط السلطانية)':1};
  for(const [source, n] of Object.entries(hadithCounts)){
    assert.equal(questions.filter(item => item.source === source).length, n, source);
  }
  assert.match(html, /const APP_BUILD='quran-program-v\d+';/);
});

test('mushaf block lists the 17 Warsh reciters with an integrated streaming player (v68)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const recitersSrc = app.match(/const NX_QURAN_RECITERS = (\[[\s\S]*?\n\]);/);
  assert.ok(recitersSrc, 'NX_QURAN_RECITERS should exist');
  const reciters = vm.runInNewContext(recitersSrc[1]);
  assert.equal(reciters.length, 17);
  for(const name of ['محمود خليل الحصري', 'عبدالباسط عبدالصمد', 'عمر القزابري', 'القارئ ياسين', 'العيون الكوشي', 'عبد المجيب بنكيران', 'هشام الهراز', 'رشيد بلعالية', 'محمد عبدالكريم', 'أحمد ديبان', 'محمد سايد', 'إبراهيم الدوسري', 'مصطفى غربي', 'محمد الأيراوي', 'يونس اسويلص', 'رشيد إفراد', 'عبدالعزيز سحيم']){
    assert.ok(reciters.some(r => r.name === name), name + ' should be listed');
  }
  assert.equal(new Set(reciters.map(r => r.server)).size, reciters.length);
  assert.equal(new Set(reciters.map(r => r.id)).size, reciters.length);
  const partial = {};
  for(const r of reciters){
    assert.match(r.riwaya, /^ورش عن نافع/);
    assert.match(r.server, /^https:\/\/cdn\.mp3quran\.net\/audio\/[a-z0-9-]+\/r\d+\/$/);
    assert.ok(r.id > 0 && r.name.length > 0);
    if(r.surahs){
      assert.equal(new Set(r.surahs).size, r.surahs.length);
      assert.equal(JSON.stringify(r.surahs), JSON.stringify(Array.from(r.surahs).sort((a, b) => a - b)));
      assert.ok(r.surahs.every(s => s >= 1 && s <= 114));
      partial[r.name] = r.surahs.length;
    }
  }
  assert.deepEqual(partial, {'هشام الهراز': 113, 'محمد الأيراوي': 111, 'يونس اسويلص': 65, 'رشيد إفراد': 47, 'عبدالعزيز سحيم': 16});
  assert.equal(reciters.filter(r => !r.surahs).length, 12);
  const urlFn = app.match(/function nxReciterUrl\(r, surah\)\{[^\n]*\}/);
  assert.ok(urlFn, 'nxReciterUrl should exist');
  const nxReciterUrl = vm.runInNewContext('(' + urlFn[0] + ')');
  assert.equal(nxReciterUrl(reciters[0], 1), reciters[0].server + '001.mp3');
  assert.equal(nxReciterUrl(reciters[0], 114), reciters[0].server + '114.mp3');
  assert.equal(nxReciterUrl(reciters[1], 47), reciters[1].server + '047.mp3');
  for(const fn of ['nxRecitersRender', 'nxOpenRecitersSheet', 'nxOpenReciter', 'nxPlaySurah', 'nxQuranPlayPause', 'nxQuranStop', 'nxQuranPrev', 'nxQuranNext', 'nxQuranSeek', 'nxQuranOpenPicker', 'nxMediaSession', 'nxReciterShort', 'nxFmtTime']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.match(app, /function nxInit\(\)\{[\s\S]{0,800}nxRecitersRender\(\);/);
  assert.match(app, /function nxMediaSession\(\)\{[\s\S]*mediaSession\.metadata[\s\S]*set\('previoustrack'[\s\S]*set\('nexttrack'[\s\S]*set\('seekto'/);
  assert.match(app, /new MediaMetadata\(\{[\s\S]*artist: r\.name[\s\S]*album:/);
  assert.match(app, /padStart\(3, '0'\) \+ '\.mp3'/);
  const wardSeg = html.slice(html.indexOf('<section class="section" id="warshHome"'), html.indexOf('<section class="section" id="hafsHome"'));
  assert.match(wardSeg, /<div class="nx-rec-grid" id="nxReciters"><\/div>/);
  assert.ok(wardSeg.includes('id="nxRecCount">17 قارئاً<'));
  assert.ok(!wardSeg.includes('قريباً'));
  assert.ok(!wardSeg.includes('nx-ward-empty'));
  for(const marker of ['id="nxQuranPlayer"', 'id="nxQpTitle"', 'id="nxQpSub"', 'id="nxQpSeek"', 'id="nxQpCur"', 'id="nxQpDur"', 'id="nxQpPrev"', 'id="nxQpPlay"', 'id="nxQpNext"', 'onclick="nxQuranStop()"', 'onclick="nxQuranPlayPause()"', 'oninput="nxQuranSeek(this.value)"', 'onclick="nxQuranOpenPicker()"']){
    assert.ok(html.includes(marker), 'player markup keeps ' + marker);
  }
  assert.ok(html.indexOf('id="nxQuranPlayer"') > html.indexOf('</nav>'));
  for(const cls of ['.nx-rec-grid{', '.nx-rec{', '.nx-su-item{', '.nx-qp{', '.nx-qp-btn.main{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }
  assert.match(css, /body\.nx\.nx-qp-on main\{padding-bottom:/);
  assert.match(html, /const APP_BUILD='quran-program-v\d+';/);
});

test('Warsh text mushaf ships local KFGQPC warsh data and font with verbatim clickable ayat (v69)', () => {
  const crypto = require('node:crypto');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const dataBuf = fs.readFileSync(require.resolve('../warsh/data/warshData_v10.json'));
  const woffBuf = fs.readFileSync(require.resolve('../warsh/font/warsh.10.woff2'));
  const ttfBuf = fs.readFileSync(require.resolve('../warsh/font/warsh.10.ttf'));
  const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
  assert.equal(dataBuf.length, 2846900);
  assert.equal(woffBuf.length, 90700);
  assert.equal(ttfBuf.length, 256048);
  assert.equal(woffBuf.slice(0, 4).toString('latin1'), 'wOF2');
  assert.equal(ttfBuf.readUInt32BE(0), 0x00010000);
  assert.equal(sha(dataBuf), 'af16278fdd34c0ef2143dd8463d31c055fd01f1b45cc500a70321bd259269a40');
  assert.equal(sha(woffBuf), 'd6e21b46de4bc42dae9218749830cb4cb54ff815e67c66002001219a175b71d7');
  assert.equal(sha(ttfBuf), 'e6347a1b4cf0ca32e9cb187a7db8c9ecee0d5e384269ca6a943373a34ff747fb');

  const data = JSON.parse(dataBuf.toString('utf8'));
  assert.equal(data.length, 6214);
  const counts = {};
  for(const v of data) counts[v.sura_no] = (counts[v.sura_no] || 0) + 1;
  const expected = {"1":7,"2":285,"3":200,"4":175,"5":122,"6":167,"7":206,"8":76,"9":130,"10":109,"11":121,"12":111,"13":44,"14":54,"15":99,"16":128,"17":110,"18":105,"19":99,"20":134,"21":111,"22":76,"23":119,"24":62,"25":77,"26":226,"27":95,"28":88,"29":69,"30":59,"31":33,"32":30,"33":73,"34":54,"35":46,"36":82,"37":182,"38":86,"39":72,"40":84,"41":53,"42":50,"43":89,"44":56,"45":36,"46":34,"47":39,"48":29,"49":18,"50":45,"51":60,"52":47,"53":61,"54":55,"55":77,"56":99,"57":28,"58":21,"59":24,"60":13,"61":14,"62":11,"63":11,"64":18,"65":12,"66":12,"67":31,"68":52,"69":52,"70":44,"71":30,"72":28,"73":18,"74":55,"75":39,"76":31,"77":50,"78":40,"79":45,"80":42,"81":29,"82":19,"83":36,"84":25,"85":22,"86":17,"87":19,"88":26,"89":32,"90":20,"91":15,"92":21,"93":11,"94":8,"95":8,"96":20,"97":5,"98":8,"99":9,"100":11,"101":10,"102":8,"103":3,"104":9,"105":5,"106":5,"107":6,"108":3,"109":6,"110":3,"111":5,"112":4,"113":5,"114":6};
  assert.equal(Object.keys(counts).length, 114);
  assert.deepEqual(counts, expected);
  const ayah = (s, a) => data.find(v => v.sura_no === s && v.aya_no === a);
  assert.equal(ayah(1, 1).aya_text, 'اِ۬لْحَمْدُ لِلهِ رَبِّ اِ۬لْعَٰلَمِينَ\u00a0١');
  assert.ok(ayah(2, 285).aya_text.endsWith('\u00a0٢٨٥'));
  assert.equal(ayah(2, 286), undefined);
  assert.ok(ayah(9, 1).aya_text.endsWith('\u00a0١'));
  assert.ok(ayah(9, 130).aya_text.endsWith('\u00a0١٣٠'));
  assert.ok(ayah(8, 76).aya_text.endsWith('\u00a0٧٦'));
  assert.equal(data[data.length - 1].aya_text, ' مِنَ اَ۬لْجِنَّةِ وَالنَّاسِۖ\u00a0٦');
  for(const v of data){
    assert.ok(v.aya_text.length > 0);
    assert.ok(!/[&<>"']/.test(v.aya_text), 'data text needs no HTML escaping so nxEsc keeps it verbatim');
  }

  const urlMatch = app.match(/const NX_WARSH_DATA_URL = '([^']+)';/);
  assert.ok(urlMatch, 'NX_WARSH_DATA_URL should be defined');
  assert.equal(urlMatch[1], 'warsh/data/warshData_v10.json');
  assert.ok(fs.existsSync(require.resolve('../' + urlMatch[1])));
  assert.match(app, /const dataUrl = nxWarshProf\(\)\.data;\n\s*nxWarshLoadP = fetch\(dataUrl\)/);
  assert.match(app, /'<span role="button" tabindex="0" class="nx-ayah" data-aya="' \+ Number\(v\.aya_no\) \+ '" aria-pressed="false" onclick="nxWarshPick\(' \+ Number\(v\.aya_no\) \+ '\)" onkeydown="nxWarshAyahKey\(event,' \+ Number\(v\.aya_no\) \+ '\)">' \+ nxEsc\(v\.aya_text\) \+ '<\/span>'/);
  assert.ok(!/aya_text\s*\.\s*(replace|trim|normalize|slice|substring|toUpperCase)/.test(app));
  assert.match(app, /if\(!s\)\{ s = \{no, name: String\(v\.sura_name_ar \|\| ''\)\.trim\(\), ayat: \[\]\}; map\.set\(no, s\); \}/);
  assert.match(app, /s\.count = s\.ayat\.length;/);
  assert.match(app, /s\.firstPage = String\(s\.ayat\[0\]\.page\);/);
  assert.match(app, /function nxWarshMeta\(s\)\{[\s\S]*?return s\.count \+ ' آية • ' \+ pages;/);
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'));
  assert.ok(!/SURAHS/.test(v69), 'Warsh reader must not reuse the Hafs SURAHS table');
  for(const fn of ['nxWarshLoad', 'nxWarshOpen', 'nxWarshShow', 'nxWarshPick', 'nxWarshAyahKey', 'nxWarshStepAya', 'nxWarshCopy', 'nxWarshStep', 'nxWarshStepFont', 'nxWarshIndexToggle', 'nxWarshPickSura', 'nxWarshClose', 'nxWarshRenderIndex', 'nxWarshMeta']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(v69), fn + ' should exist');
  }
  assert.ok(app.includes('<div class="nx-warsh-text" id="nxWarshText" lang="ar" dir="rtl">'));

  assert.match(html, /<div class="nx-warsh hidden" id="nxWarsh" role="dialog" aria-modal="true" aria-labelledby="nxWarshTitle">/);
  assert.match(html, /<article class="nx-warsh-sura hidden" id="nxWarshSura" dir="rtl"><\/article>/);
  for(const marker of ['id="nxWarshTitle"', 'id="nxWarshSub"', 'id="nxWarshScroll"', 'id="nxWarshPn"', 'id="nxWarshPrev"', 'id="nxWarshNext"', 'id="nxWarshBar"', 'id="nxWarshRef"', 'onclick="nxWarshCopy()"', 'id="nxWarshAyaPrev"', 'id="nxWarshAyaNext"', 'id="nxWarshIndex"', 'id="nxWarshIndexList"', 'id="nxWarshIndexTotal"', 'onclick="nxWarshClose()"', 'onclick="nxWarshIndexToggle()"', 'onclick="nxWarshStep(-1)"', 'onclick="nxWarshStep(1)"']){
    assert.ok(html.includes(marker), 'reader markup keeps ' + marker);
  }
  const wardSeg = html.slice(html.indexOf('<section class="section" id="warshHome"'), html.indexOf('<section class="section" id="hafsHome"'));
  assert.ok(wardSeg.includes('<button type="button" class="nx-warsh-open" onclick="nxWarshOpen()">'));
  assert.ok(wardSeg.includes('<div class="nx-rec-grid" id="nxReciters"></div>'));
  assert.ok(html.indexOf('id="nxWarsh"') > html.indexOf('id="nxSheet"'));
  assert.match(app, /<button type="button" class="nx-menu-card" onclick="nxWarshOpen\(\)">/);
  assert.ok(app.includes('>المصحف النصي (ورش)</h3>'));

  assert.ok(css.includes("@font-face{font-family:'warsh10';src:url('warsh/font/warsh.10.woff2') format('woff2'),url('warsh/font/warsh.10.ttf') format('truetype');font-display:swap}"));
  assert.match(css, /\.nx-warsh-text\{[^}]*font-family:'warsh10'/);
  for(const cls of ['.nx-warsh{', '.nx-ayah{', '.nx-ayah.is-sel{', '.nx-warsh-bar{', '.nx-warsh-index{', '.nx-warsh-open{', '.nx-warsh-su{', '.nx-warsh-pn{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }

  assert.match(sw, /const WARSH_CACHE = 'quran-warsh-v1';/);
  assert.match(sw, /const isWarshAsset = \/\\\/warsh\\\/\(data\|font\)\\\/\[A-Za-z0-9\._-\]\+\$\/\.test\(url\.pathname\);/);
  assert.match(sw, /if \(isWarshAsset\) \{\n\s*const warshCache = await caches\.open\(WARSH_CACHE\);/);
  assert.match(sw, /keys\.filter\(\(key\) => \(key\.startsWith\('quran-program-'\) && key !== CACHE_NAME\) \|\| \(key\.startsWith\('quran-content-audio-'\) && key !== CONTENT_AUDIO_CACHE\)\)/);
  const assetsBlock = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];', sw.indexOf('const ASSETS = [')));
  assert.ok(!/warsh\//.test(assetsBlock), 'warsh assets stay out of the versioned ASSETS precache');
  assert.match(html, /const APP_BUILD='quran-program-v\d+';/);
});

test('Warsh text mushaf audio: 17 Warsh reads with ayah timings (mp3quran), play/pause, reciter and surah choice (v70)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');

  assert.ok(app.includes("const NX_WARSH_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';"));
  const block = app.slice(app.indexOf('const NX_WARSH_AUDIO_READS = ['), app.indexOf('];', app.indexOf('const NX_WARSH_AUDIO_READS = [')));
  const reads = [];
  for(const m of block.matchAll(/\{id:(\d+),name:'([^']+)',riwaya:'([^']+)',server:'([^']+)'\}/g)) reads.push({id: Number(m[1]), name: m[2], riwaya: m[3], server: m[4]});
  const expected = [
    {id: 14, name: 'القارئ ياسين', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/'},
    {id: 16, name: 'العيون الكوشي', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/'},
    {id: 26, name: 'رشيد إفراد', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/rachid-ifrad/r1/'},
    {id: 27, name: 'رشيد بلعالية', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/rachid-belalia/r1/'},
    {id: 52, name: 'عبدالباسط عبدالصمد', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/'},
    {id: 80, name: 'عمر القزابري', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/'},
    {id: 104, name: 'محمد الأيراوي', riwaya: 'ورش عن نافع من طريق الأزرق', server: 'https://cdn.mp3quran.net/audio/muhammad-iraoui/r1/'},
    {id: 120, name: 'محمود خليل الحصري', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/'},
    {id: 134, name: 'محمد سايد', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/'},
    {id: 178, name: 'إبراهيم الدوسري', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/'},
    {id: 210, name: 'محمد عبدالكريم', riwaya: 'ورش عن نافع من طريق أبي بكر الأصبهاني', server: 'https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r2/'},
    {id: 264, name: 'يونس اسويلص', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/younes-souilass/r1/'},
    {id: 301, name: 'أحمد ديبان', riwaya: 'ورش عن نافع من طريق الأزرق', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r7/'},
    {id: 317, name: 'هشام الهراز', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/hicham-lharraz/r1/'},
    {id: 319, name: 'عبدالعزيز سحيم', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/'},
    {id: 10920, name: 'عبد المجيب بنكيران', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1/'},
    {id: 10926, name: 'مصطفى غربي', riwaya: 'ورش عن نافع', server: 'https://cdn.mp3quran.net/audio/mustapha-gharbi/r1/'}
  ];
  assert.deepEqual(reads, expected);
  assert.equal(new Set(reads.map(r=>r.server)).size, 17);
  const v68 = app.slice(app.indexOf('const NX_QURAN_RECITERS = ['), app.indexOf('const NX_QURAN_ALL_SURAHS'));
  const v68Lines = v68.split('\n').filter(l=>l.includes('{id:'));
  const surahCountFor = (server) => {
    const line = v68Lines.find(l=>l.includes("server:'" + server + "'"));
    if(!line) return null;
    const m = line.match(/surahs:\[([^\]]+)\]/);
    return m ? m[1].split(',').length : 114;
  };
  const counts = {};
  for(const r of reads) counts[r.id] = surahCountFor(r.server);
  assert.deepEqual(counts, {14: 114, 16: 114, 26: 47, 27: 114, 52: 114, 80: 114, 104: 111, 120: 114, 134: 114, 178: 114, 210: 114, 264: 65, 301: 114, 317: 113, 319: 16, 10920: 114, 10926: 114});
  assert.ok(app.includes('NX_WARSH_AUDIO_READS.forEach(r=>{ const base = NX_QURAN_RECITERS.find(q=>q.server === r.server); if(base && base.surahs) r.surahs = base.surahs; });'));

  assert.ok(app.includes("const url = NX_WARSH_TIMING_API + '?surah=' + Number(surah) + '&read=' + Number(readId);"));
  assert.ok(app.includes('const list = (Array.isArray(data) ? data : [])'));
  assert.match(app, /\.filter\(x=>x\.a >= 1 && isFinite\(x\.s\) && isFinite\(x\.e\)\)/);
  assert.ok(app.includes("a.src = r.server + String(no).padStart(3, '0') + '.mp3';"));
  for(const fn of ['nxWarshReadById', 'nxWarshReadId', 'nxWarshReadHasSurah', 'nxWarshReadNextSurah', 'nxWarshTiming', 'nxWarshTimingAyah', 'nxWarshAudioEl', 'nxWarshAudioSeekTo', 'nxWarshAudioMeta', 'nxWarshAudioPaintTime', 'nxWarshAudioPaintState', 'nxWarshRecAyah', 'nxWarshAudioTick', 'nxWarshAudioLoad', 'nxWarshAudioToggle', 'nxWarshAudioStop', 'nxWarshAudioEnded', 'nxWarshAudioOnShow', 'nxWarshAudioFollow', 'nxWarshAudioSeekEv', 'nxWarshReadsRender', 'nxWarshReadsOpen', 'nxWarshReadsClose', 'nxWarshPickRead', 'nxWarshMediaSet', 'nxWarshMediaSession']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.match(app, /function nxWarshShow\(no, opts\)\{/);
  assert.ok(app.includes('  nxWarshAudioOnShow(s.no, opts);'));
  assert.ok(app.includes('  nxWarshAudioFollow(no);'));
  assert.ok(app.includes("if(rd && !rd.classList.contains('hidden')){ nxWarshReadsClose(); return; }"));
  assert.ok(app.includes('  nxWarshSel = 0;\n  nxWarshAudioStop();\n  nxWarshReadsClose();\n  nxWarshRepClose();\n}'));
  assert.ok(app.includes('  if(nxQCur && nxQAudio && !nxQAudio.paused) nxQuranStop();'));
  assert.ok(app.includes("if(next){ nxWarshShow(next, {autoplay: true}); return; }"));
  assert.ok(app.includes("if(!nxWarshAudioLoad(readId, no, wantPlay, 0)) nxWarshAudioStop();"));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'));
  assert.ok(!/SURAHS/.test(v69), 'Warsh reader must not reuse the Hafs SURAHS table');
  const v70 = app.slice(app.indexOf('const NX_WARSH_TIMING_API'));
  assert.ok(v70.indexOf('const NX_WARSH_AUDIO_READS') > 0 && v70.includes('function nxWarshAudioToggle('));

  const ov = html.slice(html.indexOf('<div class="nx-warsh hidden" id="nxWarsh"'), html.indexOf('<input type="file" id="nxAvatarFile"'));
  for(const marker of ['id="nxWarshAp"', 'id="nxWarshApPlay"', 'onclick="nxWarshAudioToggle()"', 'id="nxWarshApRec"', 'onclick="nxWarshReadsOpen()"', 'id="nxWarshApRecName"', 'id="nxWarshApTime"', 'id="nxWarshApProg"', 'id="nxWarshApFill"', 'onclick="nxWarshAudioSeekEv(event)"', 'id="nxWarshReads"', 'id="nxWarshReadsList"', 'id="nxWarshReadsTotal"', 'onclick="nxWarshReadsClose()"']){
    assert.ok(ov.includes(marker), 'reader audio markup keeps ' + marker);
  }
  assert.ok(ov.indexOf('id="nxWarshAp"') > ov.indexOf('id="nxWarshScroll"'));
  assert.ok(ov.indexOf('id="nxWarshReads"') > ov.indexOf('id="nxWarshIndex"'));

  for(const cls of ['.nx-warsh-ap{', '.nx-warsh-ap-play{', '.nx-warsh-ap-prog{', '.nx-warsh-ap-fill{', '.nx-warsh-ap.is-loading .nx-warsh-ap-play::after{', '.nx-warsh-text .nx-ayah.is-rec:not(.is-sel){', '.nx-warsh-na{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }
  assert.ok(css.includes('.nx-warsh-bar{bottom:calc(68px + env(safe-area-inset-bottom))}'));
  assert.match(html, /const APP_BUILD='quran-program-v\d+';/);
});

test('Warsh text mushaf follows the current ayah with timings, tap plays at that ayah, A-B repeat with adjustable count (v71)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  for(const fn of ['nxWarshAudioResume', 'nxWarshAbTick', 'nxWarshAbMark', 'nxWarshAbPaint', 'nxWarshRepBounds', 'nxWarshRepPaint', 'nxWarshRepOpen', 'nxWarshRepClose', 'nxWarshRepStep', 'nxWarshRepStart', 'nxWarshRepToggle']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.ok(app.includes('let nxWA = { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null };'));
  assert.ok(app.includes('let nxWarshRep = { a: 1, b: 1, n: 3 };'));
  assert.ok(app.includes('    if(nxWA.ab) nxWarshAbTick(a);'));
  assert.ok(app.includes('  nxWA.startAya = Number(startAya) > 0 ? Number(startAya) : 0;\n  nxWA.ab = null;'));
  assert.ok(app.includes('  nxWarshAudioOnShow(s.no, opts);\n  nxWarshAbPaint();\n}'));
  assert.ok(app.includes("  const rp = document.getElementById('nxWarshRep');\n  if(rp && !rp.classList.contains('hidden')){ nxWarshRepClose(); return; }"));
  assert.ok(app.includes('  if(!nxWA.loaded || nxWA.surah !== surah || nxWA.read !== readId){\n    if(!nxWarshAudioLoad(readId, surah, true, no)) nxWarshAudioStop();\n    return;\n  }'));
  assert.ok(app.includes('  if(nxWA.ab && (no < nxWA.ab.a || no > nxWA.ab.b)){ nxWA.ab = null; nxWarshAbPaint(); }'));
  assert.ok(app.includes('  nxWarshAudioResume();\n}'));
  assert.ok(app.includes('  nxWarshSel = 0;\n  nxWarshAudioStop();\n  nxWarshReadsClose();\n  nxWarshRepClose();\n}'));
  assert.ok(app.includes('function nxWarshRepStep(which, d){'));
  assert.ok(app.includes("  if(which === 'n') nxWarshRep.n = Math.max(1, Math.min(20, nxWarshRep.n + d));"));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'));
  assert.ok(!/SURAHS/.test(v69), 'Warsh reader must not reuse the Hafs SURAHS table');
  const ov = html.slice(html.indexOf('<div class="nx-warsh hidden" id="nxWarsh"'), html.indexOf('<input type="file" id="nxAvatarFile"'));
  for(const marker of ['id="nxWarshApAb"', 'id="nxWarshApRep"', 'onclick="nxWarshRepOpen()"', 'id="nxWarshRep"', 'id="nxWarshRepSura"', 'id="nxWarshRepA"', 'id="nxWarshRepB"', 'id="nxWarshRepN"', 'id="nxWarshRepInfo"', 'id="nxWarshRepGo"', 'onclick="nxWarshRepToggle()"', "onclick=\"nxWarshRepStep('a',-1)\"", "onclick=\"nxWarshRepStep('b',1)\"", "onclick=\"nxWarshRepStep('n',-1)\"", 'onclick="nxWarshRepClose()"']){
    assert.ok(ov.includes(marker), 'reader repeat markup keeps ' + marker);
  }
  assert.ok(ov.indexOf('id="nxWarshRep"') > ov.indexOf('id="nxWarshReads"'));
  for(const cls of ['.nx-warsh-ap-ab{', '.nx-warsh-ap-rep{', '.nx-warsh-ap-rep.is-on{', '.nx-warsh-text .nx-ayah.is-ab{', 'body.nx.dark .nx-warsh-text .nx-ayah.is-ab{', '.nx-warsh-rep-body{', '.nx-warsh-rep-row{', '.nx-warsh-step-btn{', '.nx-warsh-step-val{', '.nx-warsh-rep-info{', '.nx-warsh-rep-go{', '.nx-warsh-rep-go.is-stop{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n').includes("CACHE_NAME = 'quran-program-v100'"));
});

test('Warsh chyoukh get their own ورش section and Hafs ships the same text mushaf with 24 reads and timings (v72)', () => {
  const crypto = require('node:crypto');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');

  // ورش : bloc المصحف (17 شيوخ + bouton du مصحف النصي) sorti de وردي vers une section autonome
  const homeStart = html.indexOf('<section class="section" id="home">');
  const mushafStart = html.indexOf('<section class="section" id="mushaf">');
  const homeSeg = html.slice(homeStart, mushafStart);
  assert.ok(!homeSeg.includes('id="wardMushaf"'), 'bloc المصحف ورش retiré de وردي');
  assert.ok(!homeSeg.includes('id="nxReciters"'), 'grille des 17 شيوخ ورش retirée de وردي');
  assert.ok(!homeSeg.includes('onclick="nxWarshOpen()"'), 'bouton du مصحف النصي ورش retiré de وردي');
  assert.ok(!homeSeg.includes('id="wardWarsh"'), 'carte d entrée vers ورش retirée de وردي (v75)');
  const accueilSeg = html.slice(html.indexOf('<section class="section active" id="homeNew">'), html.indexOf('<section class="section" id="prayers">'));
  assert.ok(accueilSeg.includes('id="wardWarsh" onclick="nxGo(\'warshHome\')"'), 'carte d\'entrée vers ورش sur l accueil');
  const warshStart = html.indexOf('<section class="section" id="warshHome"');
  const hafsStart = html.indexOf('<section class="section" id="hafsHome"');
  const mainEnd = html.indexOf('</main>');
  assert.ok(warshStart > mushafStart && hafsStart > warshStart && mainEnd > hafsStart, 'sections autonomes ورش puis حفص');
  const warshSeg = html.slice(warshStart, hafsStart);
  const hafsSeg = html.slice(hafsStart, mainEnd);
  assert.ok(warshSeg.includes('<h2 class="nx-riwaya-title">ورش عن نافع</h2>'));
  assert.ok(warshSeg.includes('<section class="nx-ward-block" id="wardMushaf" aria-labelledby="wardMushafTitle">'));
  assert.ok(warshSeg.includes('<button type="button" class="nx-warsh-open" onclick="nxWarshOpen()">'));
  assert.ok(warshSeg.includes('<div class="nx-rec-grid" id="nxReciters"></div>'));
  assert.ok(warshSeg.includes('<span class="nx-ward-soon" id="nxRecCount">17 قارئاً</span>'));
  assert.ok(warshSeg.includes('onclick="nxGo(\'hafsHome\')"'));
  assert.ok(hafsSeg.includes('<h2 class="nx-riwaya-title">حفص عن عاصم</h2>'));
  assert.ok(hafsSeg.includes('<section class="nx-ward-block" id="hafsMushaf" aria-labelledby="hafsMushafTitle">'));
  assert.ok(hafsSeg.includes('<button type="button" class="nx-warsh-open" onclick="nxHafsOpen()">'));
  assert.ok(hafsSeg.includes('<span class="nx-warsh-open-title">اقرأ المصحف برواية حفص</span>'));
  assert.ok(hafsSeg.includes('<div class="nx-rec-grid" id="nxHafsReciters"></div>'));
  assert.ok(hafsSeg.includes('<span class="nx-ward-soon" id="nxHafsRecCount">24 قارئاً</span>'));
  assert.ok(hafsSeg.includes('onclick="nxGo(\'warshHome\')"'));
  assert.ok(html.includes('class="nx-menu-card" data-cat="quran" onclick="nxGo(\'warshHome\')"'));
  assert.ok(html.includes('class="nx-menu-card" data-cat="quran" onclick="nxGo(\'hafsHome\')"'));
  assert.ok(app.includes('onclick="nxGo(\'warshHome\')"'));
  assert.ok(app.includes('onclick="nxGo(\'hafsHome\')"'));
  assert.ok(app.includes('<button type="button" class="nx-menu-card" onclick="nxHafsOpen()">'));
  assert.ok(app.includes('>المصحف النصي (حفص)</h3>'));
  assert.ok(app.includes("  if(id === 'home' || id === 'mushaf' || id === 'warshHome' || id === 'hafsHome' || id === 'journey') return 'ward';")); // v96 : رحلة الأجزاء sous وردي
  assert.match(app, /function nxInit\(\)\{[\s\S]{0,800}nxRecitersRender\(\);\n  nxHafsRecitersRender\(\);/);

  // données KFGQPC حفص + police
  const dataBuf = fs.readFileSync(require.resolve('../hafs/data/hafsData_v18.json'));
  const woffBuf = fs.readFileSync(require.resolve('../hafs/font/hafs.18.woff2'));
  const ttfBuf = fs.readFileSync(require.resolve('../hafs/font/hafs.18.ttf'));
  const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
  assert.equal(dataBuf.length, 3663214);
  assert.equal(woffBuf.length, 87760);
  assert.equal(ttfBuf.length, 242368);
  assert.equal(sha(dataBuf), '2f2d91c558414399f2ce8b2faa9f50ba606adda581626f1b42f6558568fb19d5');
  assert.equal(sha(woffBuf), '8c00e7a7d5f773bcfb1642fdcfba505dbd81975fef39f14718827a32d075020c');
  assert.equal(sha(ttfBuf), 'a0636e68e375af9552470d67773936f54d536e6586ce2608311b2fe7f9cbec3a');
  assert.equal(woffBuf.slice(0, 4).toString('latin1'), 'wOF2');
  assert.equal(ttfBuf.readUInt32BE(0), 0x00010000);
  const data = JSON.parse(dataBuf.toString('utf8'));
  assert.equal(data.length, 6236);
  const counts = new Array(115).fill(0);
  for(const v of data) counts[Number(v.sora)]++;
  assert.equal(counts.slice(1).filter((n) => n > 0).length, 114);
  assert.deepEqual(counts.slice(1, 10), [7, 286, 200, 176, 120, 165, 206, 75, 129]);
  assert.equal(counts[112], 4);
  assert.equal(counts[114], 6);
  for(const v of data){
    assert.ok(String(v.aya_text).length > 0);
    assert.ok(!/[&<>"']/.test(v.aya_text), 'no HTML-special chars in hafs text');
  }
  const ayah = (s, a) => data.find((v) => Number(v.sora) === s && Number(v.aya_no) === a);
  assert.equal(ayah(1, 1).aya_text, "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ ١");
  assert.equal(ayah(112, 1).aya_text, "قُلۡ هُوَ ٱللَّهُ أَحَدٌ ١");
  assert.ok(ayah(2, 286).aya_text.endsWith('٢٨٦'));
  assert.equal(ayah(2, 287), undefined);
  assert.equal(ayah(114, 6).aya_text, "مِنَ ٱلۡجِنَّةِ وَٱلنَّاسِ ٦");
  for(let s = 1; s <= 114; s++){
    const list = data.filter((v) => Number(v.sora) === s).map((v) => Number(v.aya_no)).sort((a, b) => a - b);
    assert.equal(list.length, counts[s]);
    assert.ok(list[0] === 1 && list[list.length - 1] === list.length, 'ayahs 1..n for sura ' + s);
  }

  // lecteur حفص : clone du lecteur ورش v71
  assert.ok(app.includes("const NX_HAFS_DATA_URL = 'hafs/data/hafsData_v18.json';"));
  assert.ok(app.includes('fetch(NX_HAFS_DATA_URL)'));
  assert.ok(app.includes('const no = Number(v.sora);'));
  assert.ok(app.includes("name: String(v.sora_name_ar || '').trim()"));
  assert.ok(app.includes("document.getElementById('nxHafsTitle').textContent = 'سورة ' + s.name;"));
  assert.ok(app.includes("document.getElementById('nxHafsSub').textContent = nxHafsMeta(s) + ' — رواية حفص عن عاصم';"));
  for(const fn of ['nxHafsFontSize', 'nxHafsApplyFont', 'nxHafsStepFont', 'nxHafsLoad', 'nxHafsSuraByNo', 'nxHafsMeta', 'nxHafsSetState', 'nxHafsKey', 'nxHafsOpen', 'nxHafsShow', 'nxHafsBar', 'nxHafsPick', 'nxHafsAyahKey', 'nxHafsStepAya', 'nxHafsCopy', 'nxHafsStep', 'nxHafsPaintNav', 'nxHafsRenderIndex', 'nxHafsMarkIndex', 'nxHafsIndexToggle', 'nxHafsIndexClose', 'nxHafsPickSura', 'nxHafsClose', 'nxHafsReadById', 'nxHafsReadId', 'nxHafsReadHasSurah', 'nxHafsReadNextSurah', 'nxHafsSuraName', 'nxHafsTiming', 'nxHafsTimingAyah', 'nxHafsAudioEl', 'nxHafsAudioSeekTo', 'nxHafsAudioMeta', 'nxHafsAudioPaintTime', 'nxHafsAudioPaintState', 'nxHafsRecAyah', 'nxHafsAudioTick', 'nxHafsAudioLoad', 'nxHafsAudioToggle', 'nxHafsAudioStop', 'nxHafsAudioEnded', 'nxHafsAudioOnShow', 'nxHafsAudioFollow', 'nxHafsAudioSeekEv', 'nxHafsReadsRender', 'nxHafsReadsOpen', 'nxHafsReadsClose', 'nxHafsPickRead', 'nxHafsMediaSet', 'nxHafsMediaSession', 'nxHafsAudioResume', 'nxHafsAbTick', 'nxHafsAbMark', 'nxHafsAbPaint', 'nxHafsRepBounds', 'nxHafsRepPaint', 'nxHafsRepOpen', 'nxHafsRepClose', 'nxHafsRepStep', 'nxHafsRepStart', 'nxHafsRepToggle', 'nxHafsReciterSub', 'nxHafsRecitersRender', 'nxHafsOpenRec']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.ok(app.includes("const NX_HAFS_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';"));
  assert.ok(app.includes('let nxHA = { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null };'));
  assert.ok(app.includes('let nxHafsRep = { a: 1, b: 1, n: 3 };'));
  assert.ok(app.includes('  nxHA.ab = null;'));
  assert.ok(app.includes('  if(nxHA.loaded) nxHafsAudioStop();'));
  assert.ok(app.includes('  if(nxWA.loaded) nxWarshAudioStop();'));
  assert.ok(app.includes('    if(nxHA.ab) nxHafsAbTick(a);'));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'));
  assert.ok(!/SURAHS/.test(v69), 'Warsh + Hafs readers must not reuse the Hafs SURAHS table');
  const cloneStart = app.indexOf('const NX_HAFS_DATA_URL');
  assert.ok(cloneStart > app.indexOf('const NX_WARSH_TIMING_API'));
  const cloneBody = app.slice(cloneStart, app.indexOf('function nxHafsReciterSub(')).split('if(nxWA.loaded) nxWarshAudioStop();').join('');
  assert.ok(!/warsh/i.test(cloneBody), 'no Warsh token left in the Hafs clone');

  // 24 قارئاً حفص (mp3quran.net, minutages)
  const block = app.slice(app.indexOf('const NX_HAFS_AUDIO_READS = ['), app.indexOf('];', app.indexOf('const NX_HAFS_AUDIO_READS = [')));
  const reads = [];
  for(const m of block.matchAll(/\{id:(\d+),name:'([^']+)',riwaya:'([^']+)',server:'([^']+)'\}/g)) reads.push({id: Number(m[1]), name: m[2], riwaya: m[3], server: m[4]});
  assert.equal(reads.length, 24);
  assert.equal(new Set(reads.map((r) => r.id)).size, 24);
  assert.equal(new Set(reads.map((r) => r.server)).size, 24);
  assert.deepEqual(reads.map((r) => r.id), [123, 54, 31, 102, 51, 118, 112, 5, 30, 62, 92, 74, 43, 20, 4, 12, 76, 86, 81, 217, 89, 46, 109, 121]);
  for(const r of reads){
    assert.equal(r.riwaya, 'حفص عن عاصم');
    assert.match(r.server, /^https:\/\/cdn\.mp3quran\.net\/audio\/[a-z0-9-]+\/r\d+\/$/);
    assert.ok(r.name.length > 0);
  }
  assert.ok(reads.some((r) => r.name === 'مشاري العفاسي'));
  assert.ok(reads.some((r) => r.name === 'عبدالرحمن السديس'));
  assert.ok(!app.includes('NX_HAFS_AUDIO_READS.forEach'));
  assert.ok(app.includes("a.src = r.server + String(no).padStart(3, '0') + '.mp3';"));
  assert.ok(app.includes("album: 'القرآن الكريم — رواية حفص عن عاصم'"));

  // overlay #nxHafs
  assert.match(html, /<div class="nx-hafs hidden" id="nxHafs" role="dialog" aria-modal="true" aria-labelledby="nxHafsTitle">/);
  const ov = html.slice(html.indexOf('<div class="nx-hafs hidden" id="nxHafs"'), html.indexOf('<input type="file" id="nxAvatarFile"'));
  for(const marker of ['id="nxHafsTitle"', '>المصحف — رواية حفص</h2>', 'id="nxHafsSub"', 'رواية حفص عن عاصم — خط مجمع الملك فهد', 'onclick="nxHafsClose()"', 'onclick="nxHafsIndexToggle()"', 'id="nxHafsScroll"', 'id="nxHafsState"', 'id="nxHafsStateTxt"', 'id="nxHafsRetry"', 'id="nxHafsSura"', 'id="nxHafsPn"', 'onclick="nxHafsStep(-1)"', 'onclick="nxHafsStep(1)"', 'id="nxHafsAp"', 'id="nxHafsApPlay"', 'onclick="nxHafsAudioToggle()"', 'id="nxHafsApRec"', 'onclick="nxHafsReadsOpen()"', 'id="nxHafsApRecName"', 'id="nxHafsApAb"', 'id="nxHafsApTime"', 'id="nxHafsApProg"', 'onclick="nxHafsAudioSeekEv(event)"', 'id="nxHafsApFill"', 'id="nxHafsApRep"', 'onclick="nxHafsRepOpen()"', 'id="nxHafsBar"', 'id="nxHafsRef"', 'onclick="nxHafsCopy()"', 'id="nxHafsAyaPrev"', 'onclick="nxHafsStepAya(-1)"', 'id="nxHafsAyaNext"', 'onclick="nxHafsStepAya(1)"', 'id="nxHafsIndex"', 'id="nxHafsIndexTotal"', 'id="nxHafsIndexList"', 'onclick="nxHafsIndexClose()"', 'id="nxHafsReads"', 'id="nxHafsReadsTotal"', '24 قارئاً • مع توقيت الآيات', 'id="nxHafsReadsList"', 'onclick="nxHafsReadsClose()"', 'id="nxHafsRep"', 'id="nxHafsRepSura"', 'onclick="nxHafsRepStep(\'a\',-1)"', 'onclick="nxHafsRepStep(\'a\',1)"', 'onclick="nxHafsRepStep(\'b\',-1)"', 'onclick="nxHafsRepStep(\'b\',1)"', 'onclick="nxHafsRepStep(\'n\',-1)"', 'onclick="nxHafsRepStep(\'n\',1)"', 'id="nxHafsRepA"', 'id="nxHafsRepB"', 'id="nxHafsRepN"', 'id="nxHafsRepInfo"', 'id="nxHafsRepGo"', 'onclick="nxHafsRepToggle()"', 'onclick="nxHafsRepClose()"']){
    assert.ok(ov.includes(marker), 'Hafs reader markup keeps ' + marker);
  }
  assert.ok(ov.indexOf('id="nxHafsAp"') > ov.indexOf('id="nxHafsScroll"'));
  assert.ok(ov.indexOf('id="nxHafsReads"') > ov.indexOf('id="nxHafsIndex"'));
  assert.ok(ov.indexOf('id="nxHafsRep"') > ov.indexOf('id="nxHafsReads"'));
  assert.ok(html.indexOf('id="nxHafs"') > html.indexOf('id="nxWarsh"'));

  // CSS حفص + sections رواية
  assert.ok(css.includes("@font-face{font-family:'hafs18';src:url('hafs/font/hafs.18.woff2') format('woff2'),url('hafs/font/hafs.18.ttf') format('truetype');font-display:swap}"));
  assert.match(css, /\.nx-hafs-text\{[^}]*font-family:'hafs18'/);
  for(const cls of ['.nx-hafs{', '.nx-hafs.hidden{', 'body.nx.nx-hafs-open{', '.nx-hafs-top{', '.nx-hafs-text .nx-ayah.is-rec:not(.is-sel){', '.nx-hafs-ap{', '.nx-hafs-ap-play{', '.nx-hafs-ap-ab{', '.nx-hafs-ap-rep{', '.nx-hafs-ap-rep.is-on{', '.nx-hafs-bar{bottom:calc(68px + env(safe-area-inset-bottom))}', '#nxHafs .nx-hafs-scroll{', '#nxHafs.nx-hafs-sel .nx-hafs-scroll{', '.nx-hafs-rep-body{', '.nx-hafs-rep-row{', '.nx-hafs-step-btn{', '.nx-hafs-rep-go{', '.nx-hafs-rep-go.is-stop{', '.nx-riwaya-hero{', '.nx-riwaya-mark{', '.nx-riwaya-title{', '.nx-riwaya-switch{', '.nx-riwaya-switch-mark{', '.nx-riwaya-switch-title{', 'body.nx.dark .nx-riwaya-switch{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }

  // service worker
  assert.match(sw, /const HAFS_CACHE = 'quran-hafs-v1';/);
  assert.match(sw, /const isHafsAsset = \/\\\/hafs\\\/\(data\|font\)\\\/\[A-Za-z0-9\._-\]\+\$\/\.test\(url\.pathname\);/);
  assert.match(sw, /if \(isHafsAsset\) \{\n\s*const hafsCache = await caches\.open\(HAFS_CACHE\);/);
  const assetsBlock = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];', sw.indexOf('const ASSETS = [')));
  assert.ok(!/hafs\//.test(assetsBlock) && !/warsh\//.test(assetsBlock));
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Mushaf index tabs (سور / أجزاء / أحزاب / صفحات) and memorization repeat per ayah for ورش and حفص (v73)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');

  // carte المصحف (accueil depuis v75) : titre et sous-titre généralisés
  const homeSeg = html.slice(html.indexOf('<section class="section active" id="homeNew">'), html.indexOf('<section class="section" id="prayers">'));
  assert.ok(homeSeg.includes('<span class="nx-ward-quiz-title">المصحف — ورش وحفص</span>'));
  assert.ok(homeSeg.includes('<span class="nx-ward-quiz-sub">تلاوات الشيوخ وقراءة النص بروايتي ورش وحفص — 17 + 24 قارئاً</span>'));
  assert.ok(homeSeg.includes('id="wardWarsh" onclick="nxGo(\'warshHome\')"'));

  // دليل الأحزاب : 60 حزباً لكل رواية حسب ترقيمها
  const hv = (name) => {
    const m = app.match(new RegExp('const ' + name + ' = (\\[\\[.*?\\]\\]);'));
    assert.ok(m, name + ' should be defined');
    return JSON.parse(m[1]);
  };
  const wHizb = hv('NX_WARSH_HIZB');
  const hHizb = hv('NX_HAFS_HIZB');
  assert.equal(wHizb.length, 60);
  assert.equal(hHizb.length, 60);
  assert.deepEqual(wHizb[0], [1, 1]);
  assert.deepEqual(wHizb[59], [87, 1]);
  assert.deepEqual(hHizb[0], [1, 1]);
  assert.deepEqual(hHizb[59], [87, 1]);
  const wData = JSON.parse(fs.readFileSync(require.resolve('../warsh/data/warshData_v10.json'), 'utf8'));
  const hData = JSON.parse(fs.readFileSync(require.resolve('../hafs/data/hafsData_v18.json'), 'utf8'));
  for(const r of wHizb) assert.ok(wData.some((v) => Number(v.sura_no) === r[0] && Number(v.aya_no) === r[1]), 'warsh hizb start exists ' + r);
  for(const r of hHizb) assert.ok(hData.some((v) => Number(v.sora) === r[0] && Number(v.aya_no) === r[1]), 'hafs hizb start exists ' + r);
  assert.notDeepEqual(wHizb, hHizb, 'chaque رواية garde sa propre numérotation des أحزاب');
  for(let i = 1; i < 60; i++){
    assert.ok(wHizb[i][0] * 1000 + wHizb[i][1] > wHizb[i - 1][0] * 1000 + wHizb[i - 1][1], 'warsh hizb ordered ' + (i + 1));
    assert.ok(hHizb[i][0] * 1000 + hHizb[i][1] > hHizb[i - 1][0] * 1000 + hHizb[i - 1][1], 'hafs hizb ordered ' + (i + 1));
  }

  // onglets du فهرس (les deux lecteurs)
  assert.equal(html.split('<h3>فهرس المصحف</h3>').length - 1, 2, 'les deux فهرس s appellent فهرس المصحف');
  assert.equal(html.split('class="nx-ix-tabs"').length - 1, 2, 'deux barres d onglets (ورش + حفص)');
  const ov = html.slice(html.indexOf('<div class="nx-warsh hidden" id="nxWarsh"'), html.indexOf('<input type="file" id="nxAvatarFile"'));
  for(const id of ['nxWarsh', 'nxHafs']){
    for(const marker of ['id="' + id + 'Index"', 'id="' + id + 'IndexList"', 'id="' + id + 'IndexTotal"']){
      assert.ok(ov.includes(marker), 'index keeps ' + marker);
    }
    for(const tab of ['sura', 'juz', 'hizb', 'page']){
      const btn = 'class="nx-ix-tab' + (tab === 'sura' ? ' is-on' : '') + '" data-ix="' + tab + '" role="tab" aria-selected="' + (tab === 'sura' ? 'true' : 'false') + '" onclick="' + id + "IxTab('" + tab + "')" + '"';
      assert.ok(ov.includes(btn), id + ' tab ' + tab);
    }
  }
  for(const fn of ['IxBuild', 'IxRow', 'IxTab', 'PickIx', 'Jump', 'HifzCfg', 'HifzSave', 'HifzPaint', 'HifzOpen', 'HifzClose', 'HifzStep', 'HifzReset', 'HifzSeek', 'HifzPlay', 'HifzWait', 'HifzTick', 'HifzStart', 'HifzToggle']){
    assert.ok(new RegExp('function nxWarsh' + fn + '\\(').test(app), 'nxWarsh' + fn + ' should exist');
    assert.ok(new RegExp('function nxHafs' + fn + '\\(').test(app), 'nxHafs' + fn + ' should exist');
  }
  assert.ok(app.includes("let nxWarshIx = 'sura';\nlet nxWarshIxData = null;"));
  assert.ok(app.includes("let nxHafsIx = 'sura';\nlet nxHafsIxData = null;"));
  assert.ok(app.includes('let nxWarshHifz = { n: 3, p: 2 };'));
  assert.ok(app.includes('let nxHafsHifz = { n: 3, p: 2 };'));
  assert.ok(app.includes('let nxWHf = null;'));
  assert.ok(app.includes('let nxHHf = null;'));
  assert.ok(app.includes('state.nx.warshHifz = { n: nxWarshHifz.n, p: nxWarshHifz.p };'));
  assert.ok(app.includes('state.nx.hafsHifz = { n: nxHafsHifz.n, p: nxHafsHifz.p };'));
  assert.ok(app.includes('    if(nxWA.ab) nxWarshAbTick(a);\n    else if(nxWHf) nxWarshHifzTick(a);'));
  assert.ok(app.includes('    if(nxHA.ab) nxHafsAbTick(a);\n    else if(nxHHf) nxHafsHifzTick(a);'));
  assert.ok(app.includes("  if(nxWHf) nxWarshHifzReset(no);\n  if(nxWA.timing){"));
  assert.ok(app.includes("  if(nxHHf) nxHafsHifzReset(no);\n  if(nxHA.timing){"));
  const cloneBody = app.slice(app.indexOf('const NX_HAFS_DATA_URL'), app.indexOf('function nxHafsReciterSub(')).split('if(nxWA.loaded) nxWarshAudioStop();').join('');
  assert.ok(!/warsh/i.test(cloneBody), 'no Warsh token left in the Hafs clone (v73)');

  // bouton + pastille + panneau حفظ (les deux lecteurs)
  for(const p of ['nxWarsh', 'nxHafs']){
    const cls = p === 'nxWarsh' ? 'nx-warsh' : 'nx-hafs';
    for(const marker of ['id="' + p + 'ApHf"', 'id="' + p + 'ApHifz"', 'onclick="' + p + 'HifzOpen()"', 'id="' + p + 'Hifz"', 'id="' + p + 'HifzSura"', 'id="' + p + 'HifzN"', 'id="' + p + 'HifzP"', 'id="' + p + 'HifzInfo"', 'id="' + p + 'HifzGo"', 'onclick="' + p + 'HifzToggle()"', 'onclick="' + p + 'HifzClose()"', "onclick=\"" + p + "HifzStep('n',-1)\"", "onclick=\"" + p + "HifzStep('n',1)\"", "onclick=\"" + p + "HifzStep('p',-1)\"", "onclick=\"" + p + "HifzStep('p',1)\"", 'aria-label="تكرار كل آية للحفظ"']){
      assert.ok(ov.includes(marker), 'hifz markup keeps ' + marker);
    }
    assert.ok(ov.indexOf('id="' + p + 'Hifz"') > ov.indexOf('id="' + p + 'Rep"'));
    assert.ok(ov.includes('class="' + cls + '-ap-ab hidden" id="' + p + 'ApHf"'));
    assert.ok(ov.indexOf('id="' + p + 'ApHifz"') > ov.indexOf('id="' + p + 'ApRep"'));
  }
  for(const cls of ['.nx-ix-tabs{', '.nx-ix-tab{', '.nx-ix-tab.is-on{', 'body.nx.dark .nx-ix-tab.is-on{', '.nx-warsh-text .nx-ayah.is-jump', '.nx-hafs-text .nx-ayah.is-jump', '.nx-warsh-ap-rep text,']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Reciters grids note removed and version v74', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(!html.includes('nx-rec-note'), 'note markup removed from index.html');
  assert.ok(!html.includes('اختر قارئاً ثم السورة للاستماع'), 'reciters note phrase removed');
  assert.ok(!css.includes('.nx-rec-note'), 'unused .nx-rec-note CSS rule removed');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Carte المصحف — ورش وحفص moved from وردي to the accueil between وردك الآن and تقدم الحفظ (v75)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const acc = html.slice(html.indexOf('<section class="section active" id="homeNew">'), html.indexOf('<section class="section" id="prayers">'));
  const wird = acc.indexOf('class="nx-wird-card"');
  const card = acc.indexOf('id="wardWarsh"');
  const prog = acc.indexOf('id="homeProgCard"');
  assert.ok(wird > 0 && card > wird && prog > card, 'accueil order: ' + [wird, card, prog].join(','));
  assert.ok(acc.includes('<span class="nx-ward-quiz-title">المصحف — ورش وحفص</span>'));
  assert.ok(acc.includes('id="wardWarsh" onclick="nxGo(\'warshHome\')"'));
  const homeSeg = html.slice(html.indexOf('<section class="section" id="home">'), html.indexOf('<section class="section" id="mushaf">'));
  assert.ok(!homeSeg.includes('id="wardWarsh"'), 'card no longer in وردي');
  assert.ok(!html.includes('id="wardWarsh"') || (html.match(/id="wardWarsh"/g) || []).length === 1, 'single card');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Photos des réciteurs dans les cartes de شيوخ (v76)', () => {
  const path = require('path');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(app.includes('function nxReciterIcon(r){'), 'helper nxReciterIcon');
  assert.ok(app.includes('function nxReciterSlug(r){'), 'helper nxReciterSlug');
  assert.ok(!app.includes('<span class="nx-rec-ic" aria-hidden="true"><span class="ic ic-qari"></span></span>'), 'icon-only markup replaced');
  const body = name => { const s = app.indexOf('function ' + name + '('); const e = app.indexOf('\nfunction ', s + 10); return app.slice(s, e); };
  assert.ok(body('nxRecitersRender').includes('nxReciterIcon(r)'), 'ورش grid renders photos');
  assert.ok(body('nxHafsRecitersRender').includes('nxReciterIcon(r)'), 'حفص grid renders photos');
  assert.ok(app.includes("src=\"reciters/' + slug + '.jpg\""), 'photo path in helper');
  const slugs = [...new Set([
    ...[...app.matchAll(/server:\s*'https:\/\/cdn\.mp3quran\.net\/audio\/([a-z0-9-]+)\//g)].map(m => m[1]),
    ...[...app.matchAll(/slug:'([a-z0-9-]+)'/g)].map(m => m[1])
  ])];
  assert.strictEqual(slugs.length, 44, 'unique reciter slugs');
  const dir = path.join(path.dirname(require.resolve('../index.html')), 'reciters');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg'));
  assert.strictEqual(files.length, slugs.length, 'photo count');
  for (const slug of slugs) {
    const p = path.join(dir, slug + '.jpg');
    assert.ok(fs.existsSync(p), 'photo missing: ' + slug);
    const size = fs.statSync(p).size;
    assert.ok(size > 1500 && size < 40000, 'photo size ' + slug + ': ' + size);
    assert.ok(sw.includes("'./reciters/" + slug + ".jpg'"), 'photo precached: ' + slug);
  }
  assert.ok(sw.includes("const RECITERS_CACHE = 'quran-reciters-v1';"), 'persistent reciters cache');
  assert.ok(sw.includes('isReciterPhoto'), 'reciter photo fetch handler');
  assert.ok(sw.includes('for (const photo of RECITER_PHOTOS)'), 'reciter photos precached at install');
  assert.ok(css.includes('.nx-rec-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover'), 'photo css fills the icon box');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Icône de secours masquée quand la photo du réciteur est affichée (v77)', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(app.includes("class=\"nx-rec-ic' + (slug ? ' has-photo' : '') + '\" aria-hidden=\"true\">"), 'has-photo posé quand un slug existe');
  assert.ok(app.includes("onerror=\"this.parentNode.classList.remove(\\'has-photo\\');this.remove()\""), 'échec image → icône de secours réaffichée');
  assert.ok(css.includes('.nx-rec-ic.has-photo .ic{display:none}'), 'icône masquée sous la photo');
  assert.ok(css.includes('.nx-rec-ic.has-photo{background:transparent}'), 'fond doré retiré sous la photo');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Réciteurs par mushaf dans l\'écran المصحف (v78)', () => {
  const path = require('path');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(app.includes('const NX_MUSHAF_RECITERS = {'), 'constante NX_MUSHAF_RECITERS');
  const block = app.slice(app.indexOf('const NX_MUSHAF_RECITERS = {'), app.indexOf('const NX_QURAN_ALL_SURAHS'));
  for (const kind of ['asbahani', 'tajwid', 'shatibiyya']) assert.ok(block.includes(kind + ':'), 'liste ' + kind);
  assert.strictEqual((block.match(/name:'\u0623\u062d\u0645\u062f \u0639\u064a\u0633\u0649 \u0627\u0644\u0645\u0639\u0635\u0631\u0627\u0648\u064a'/g) || []).length, 1, 'asbahani way2quran');
  assert.ok(block.includes("server:'https://media.way2quran.com/ahmed-al-maasrawi/warsh-an-nafi-min-tariq-al-asbahani/'"), 'serveur from way2quran');
  assert.ok(block.includes('NX_MUSHAF_RECITERS.tajwid = NX_MUSHAF_RECITERS.shatibiyya;'), 'tajwid = شيوخ tariq azraq de الشاطبية (v83)');
  assert.strictEqual(block.indexOf('NX_MUSHAF_RECITERS.tajwid = NX_MUSHAF_RECITERS.shatibiyya;') > block.indexOf('muhammad-iraoui'), true, 'alias tajwid après la liste الشاطبية');
  for (const frag of ["nxAzRec('yassen-jazairi', 'yacine')", "nxAzRec('mahmoud-husary', '7osari_warch')", "nxAzRec('abdulbasit-abdulsamad', 'abd_lbaset_warch')", "nxAzRec('ibrahim-dosari', 'ibrahim_dosary')", "nxAzRec('ahmad-deeban', 'ahmed_deban')", "nxAzRec('laayoun-kouchi', 'laayoun_lkouchi')", "nxAzRec('mustapha-gharbi', 'mustapha_gharbi')", "nxAzRec('omar-kazabri', 'omar_l9azabiri')", "nxAzRec('muhammad-saayed', 'Mohamed_Sayed')", "nxReciterBySlug('muhammad-iraoui')"]) assert.ok(block.includes(frag), 'shatibiyya v82 : ' + frag);
  assert.ok(block.includes("nxReciterBySlug('muhammad-abdulkareem')"), 'asbahani mp3quran');
  assert.ok(app.includes('function nxMushafRecitersHTML(kind){'), 'grille réciteurs mushaf');
  assert.ok(app.includes('function nxOpenMushafRecitersSheet(kind){'), 'feuille réciteurs mushaf');
  assert.ok(app.includes('function nxOpenMushafReciter(kind, idx){'), 'ouverture réciteur mushaf');
  assert.ok(app.includes('function nxQList(){ return (nxQCur && nxQCur.list) || NX_QURAN_RECITERS; }'), 'lecteur multi-listes');
  assert.ok(app.includes('function nxPlaySurah(idx, surah, listKey){'), 'nxPlaySurah listKey');
  assert.ok(app.includes('nxQCur = {idx: idx, surah: surah, list: list, listKey: listKey || \'\'};'), 'nxQCur garde la liste');
  assert.ok(app.includes('if(r && r.slug) return r.slug;'), 'slug explicite way2quran');
  assert.ok(html.includes('id="mushafRecitersCard"'), 'carte réciteurs dans #mushaf');
  assert.ok(html.includes('id="mushafReciters"'), 'grille réciteurs dans #mushaf');
  assert.ok(html.includes('onclick="nxOpenMushafRecitersSheet()"'), 'bouton استماع plein écran');
  assert.ok(html.includes('mushaf-listen-chip'), 'style du bouton استماع');
  assert.ok(html.includes('if(typeof nxMushafRecitersRender===\'function\') nxMushafRecitersRender();'), 'rendu appelé par syncMushafUI');
  const mushafCard = html.indexOf('id="mushafRecitersCard"');
  assert.ok(mushafCard > html.indexOf('id="mushaf"') && mushafCard < html.indexOf('id="juzMapCard"'), 'position carte réciteurs');
  assert.ok(css.includes('body.mushaf-fullscreen .nx-qp{z-index:110}'), 'mini-lecteur au-dessus du mushaf plein écran');
  const dir = path.join(path.dirname(require.resolve('../index.html')), 'reciters');
  assert.strictEqual(fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length, 44, '44 photos');
  for (const slug of ['ahmed-al-maasrawi', 'muhammad-karim-saeed-rajeh', 'ahmed-al-haddad', 'mnswr-blhaj', 'toufik-khouzai']) {
    assert.ok(fs.existsSync(path.join(dir, slug + '.jpg')), 'photo ' + slug);
    assert.ok(sw.includes("'./reciters/" + slug + ".jpg'"), 'photo précachée ' + slug);
  }
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Trois مصاحف نصية : الأصبهاني / التجويد الملون / الشاطبية dans le lecteur #nxWarsh (v79)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(app.includes("const NX_ASBAHANI_DATA_URL = 'asbahani/data/asbahaniData_v1.json';"), 'data الأصبهاني');
  const profiles = app.slice(app.indexOf('const NX_READER_PROFILES = {'), app.indexOf('let nxWarshProfile'));
  for (const kind of ['warsh', 'shatibiyya', 'tajwid', 'asbahani']) assert.ok(profiles.includes(kind + ':'), 'profil ' + kind);
  assert.ok(profiles.includes("reads: nxReadsForMushaf('shatibiyya')"), '5 réciteurs الشاطبية');
  assert.ok(profiles.includes("reads: nxReadsForMushaf('tajwid')"), '5 réciteurs التجويد الملون');
  assert.ok(profiles.includes("reads: nxReadsForMushaf('asbahani')"), '5 réciteurs الأصبهاني');
  assert.ok(profiles.includes("font: 'is-asbahani'"), 'classe police الأصبهاني');
  assert.ok(app.includes('function nxWarshSetProfile(kind){'), 'changement de profil');
  assert.ok(app.includes('function nxWarshProfReads(){ return nxWarshProf().reads; }'), 'lecture des réciteurs par profil');
  assert.ok(app.includes('function nxWarshOpenMushaf(){'), 'ouverture depuis l\'écran المصحف');
  assert.ok(app.includes('nxWarshOpen(0, {profile: k});'), 'profil du mushaf choisi');
  assert.ok(app.includes('if(r && r.noTiming) return Promise.resolve([]);'), 'way2quran sans توقيت');
  assert.ok(!app.includes('function nxWarshReadById(id){ return NX_WARSH_AUDIO_READS.find'), 'recherche par profil');
  assert.ok(app.includes("document.getElementById('nxWarshSub').textContent = nxWarshMeta(s) + ' — ' + nxWarshProf().riwaya;"), 'sous-titre par profil');
  assert.ok(app.includes('album: nxWarshProf().album'), 'album par profil');
  const asb = JSON.parse(fs.readFileSync(path.join(root, 'asbahani/data/asbahaniData_v1.json'), 'utf8'));
  const wrs = JSON.parse(fs.readFileSync(path.join(root, 'warsh/data/warshData_v10.json'), 'utf8'));
  assert.strictEqual(asb.length, 6214, '6214 آيات أصبهاني');
  assert.strictEqual(asb.length, wrs.length, 'même nombre d\'آيات que ورش');
  assert.ok(asb.every((v, i) => v.id === wrs[i].id && Number(v.sura_no) === Number(wrs[i].sura_no) && Number(v.aya_no) === Number(wrs[i].aya_no)), 'même ordre que ورش');
  assert.ok(asb.every((v, i) => Number(v.page) >= 1 && Number(v.page) <= 604 && (i === 0 || Number(v.page) >= Number(asb[i - 1].page))), 'pagination big_mushaf 604 pages monotone');
  assert.strictEqual(new Set(asb.map(v => Number(v.page))).size, 604, '604 pages أصبهاني');
  assert.ok(asb.filter(v => /[\u064B-\u0652]/.test(v.aya_text)).length > 6000, 'texte أصبهاني voyellé');
  assert.ok(asb.some(v => /[\u06D6-\u06ED]/.test(v.aya_text)), 'signes de waqf أصبهاني');
  assert.ok(asb.every(v => /[\u0660-\u0669]\s*$/.test(v.aya_text)), 'numéro de آية en chiffres indiens');
  const fontDir = path.join(root, 'asbahani/font');
  assert.ok(fs.existsSync(path.join(fontDir, 'asbahani.woff2')), 'police woff2');
  assert.ok(fs.existsSync(path.join(fontDir, 'asbahani.ttf')), 'police ttf');
  assert.ok(fs.existsSync(path.join(fontDir, 'OFL.txt')), 'licence OFL');
  assert.ok(css.includes("@font-face{font-family:'asbahaniNaskh';src:url('asbahani/font/asbahani.woff2') format('woff2'),url('asbahani/font/asbahani.ttf') format('truetype');font-display:swap}"), '@font-face asbahaniNaskh');
  assert.ok(css.includes(".nx-warsh.is-asbahani .nx-warsh-text{font-family:'asbahaniNaskh'"), 'police appliquée au profil الأصبهاني');
  const mushafSeg = html.slice(html.indexOf('<section class="section" id="mushaf">'), html.indexOf('<section class="section" id="quiz">'));
  assert.ok(mushafSeg.includes('id="mushafTextReaderBtn" onclick="nxWarshOpenMushaf()"'), 'bouton lecture texte dans #mushaf');
  assert.ok(mushafSeg.includes('id="mushafRecitersCard"'), 'carte réciteurs conservée');
  assert.ok(html.includes("if(trT) trT.textContent='اقرأ المصحف نصاً — '"), 'libellé par mushaf');
  assert.ok(sw.includes("const ASBAHANI_CACHE = 'quran-asbahani-v2';"), 'cache assets الأصبهاني');
  assert.ok(sw.includes('const isAsbahaniAsset = /\\/asbahani\\/(data|font)\\/[A-Za-z0-9._-]+$/.test(url.pathname);'), 'regex assets الأصبهاني');
  assert.ok(sw.includes('const asbCache = await caches.open(ASBAHANI_CACHE);'), 'branche cache الأصبهاني');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Chip قراءة dans les contrôles plein écran du mushaf (v80)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const checks = html.slice(html.indexOf('function renderMushafChecks(){'), html.indexOf('function prevPage(){'));
  assert.ok(checks.includes('class="check-chip mushaf-read-chip" onclick="nxWarshOpenMushaf()"'), 'chip قراءة ouvre le lecteur texte');
  assert.ok(checks.indexOf('mushaf-read-chip') < checks.indexOf('mushaf-listen-chip'), 'chip قراءة avant استماع');
  assert.ok(css.includes('body.nx.mushaf-fullscreen .mushaf-fullscreen-checks .check-chip.mushaf-read-chip{'), 'style or du chip قراءة');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafTextReaderBtn'), 'bouton flux masqué en plein écran');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Mushaf الأصبهاني big_mushaf : 604 pages, surlignage des آيات, توفيق الخزاعي (توقيت) et أحمد الحداد (آية بآية) (v81)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');

  const d = JSON.parse(fs.readFileSync(path.join(root, 'asbahani/data/asbahaniMushaf_v1.json'), 'utf8'));
  assert.deepStrictEqual(d.cv, [1224, 1824], 'canvas normalisé 1224x1824');
  assert.strictEqual(d.pg.length, 604, '604 pages');
  assert.strictEqual(d.pg[0][0], 1, 'première page');
  assert.strictEqual(d.pg[603][0], 604, 'dernière page');
  assert.strictEqual(Object.keys(d.gl).length, 604, 'glyphes sur les 604 pages');
  let glyphs = 0;
  for (const k of Object.keys(d.gl)) glyphs += d.gl[k].length;
  assert.ok(glyphs > 13000, 'positions des glyphes des آيات');
  assert.ok(d.gl['1'].every(g => g.length === 6 && g[2] <= g[3] && g[4] <= g[5]), 'boîtes [sura, aya, x0, x1, y0, y1]');
  assert.strictEqual(Object.keys(d.tm).length, 6214, 'minutages des 6214 آيات');
  assert.strictEqual(d.sr.length, 114, '114 سورة');
  assert.strictEqual(d.kh.length, 114, '114 mp3 توفيق الخزاعي');
  for (let s = 1; s <= 114; s++) assert.strictEqual(d.mp[String(s)].length, d.sr[s - 1][2], 'mp aligné sur le nombre d\'آيات de la سورة ' + s);
  assert.deepStrictEqual(d.mp['1'][0], [2, 2], 'الفاتحة : basmala وآية 2 koufi');
  assert.deepStrictEqual(d.mp['9'][0], [1, 1], 'التوبة sans basmala');
  assert.deepStrictEqual(d.mp['2'][0], [1, 2], 'البقرة : basmala + الم');
  assert.match(d.kh[0], /^001 - .+\.mp3$/);

  const pagesDir = path.join(root, 'pages_asbahani');
  assert.strictEqual(fs.readdirSync(pagesDir).filter(f => /\.jpg$/.test(f)).length, 604, '604 pages jpg');
  assert.strictEqual(fs.readdirSync(pagesDir).filter(f => !/\.jpg$/.test(f)).length, 0, 'plus de webp الأصبهاني');
  for (const p of [1, 2, 300, 604]) assert.ok(fs.existsSync(path.join(pagesDir, String(p).padStart(3, '0') + '.jpg')), 'page ' + p);

  assert.ok(html.includes("asbahani: { name: 'ورش عن نافع من طريق الأصبهاني', dir: 'pages_asbahani', ext: 'jpg' }"), 'MUSHAFS.asbahani en jpg');
  assert.ok(html.includes("function pageFile(p){ const m=MUSHAFS[currentMushafKey()]; return m.dir + '/' + String(p).padStart(3,'0') + '.' + (m.ext || 'webp'); }"), 'pageFile gère ext');
  assert.ok(html.includes("if(typeof nxAsbOnRender==='function') nxAsbOnRender(p);"), 'surlignage au rendu');
  assert.ok(html.includes("if(typeof nxAsbOnMushafChange==='function') nxAsbOnMushafChange(v);"), 'changement de mushaf');
  assert.ok(html.includes("if(typeof nxAsbTapAt==='function') nxAsbTapAt(event.clientX,event.clientY);"), 'tap plein écran');
  assert.ok(html.includes("if(typeof nxAsbTapAt==='function') nxAsbTapAt(t.clientX,t.clientY);"), 'tap tactile');
  assert.match(html, /const hl=document\.getElementById\('asbHl'\);\s*if\(hl\) hl\.style\.transform=img\.style\.transform;/, 'zoom synchronisé au surlignage');
  assert.match(html, /const hl=document\.getElementById\('asbHl'\);\s*if\(hl\) hl\.style\.transform='';/, 'reset zoom surlignage');
  assert.ok(html.includes('<div class="asb-hl" id="asbHl" aria-hidden="true"></div>'), 'calque des boîtes');
  const pStart = html.indexOf('<div class="asb-player hidden" id="asbPlayer">');
  assert.ok(pStart > 0, 'barre du مشغّل');
  const player = html.slice(pStart, html.indexOf('</div>', pStart));
  for (const marker of ['id="asbPlayBtn"', 'id="asbRecName"', 'id="asbRef"', 'onclick="nxAsbToggle()"', 'onclick="nxAsbStop()"', 'onclick="nxAsbStep(-1)"', 'onclick="nxAsbStep(1)"']) assert.ok(player.includes(marker), 'مشغّل : ' + marker);
  assert.ok(html.includes('id="mushafRecitersCount"'), 'compteur réciteurs');
  assert.ok(app.includes("cnt.textContent = (NX_MUSHAF_RECITERS[kind] || []).length + ' قرّاء';"), 'compteur mis à jour');

  assert.ok(app.includes("const NX_ASB_MUSHAF_URL = 'asbahani/data/asbahaniMushaf_v1.json';"), 'données big_mushaf');
  assert.ok(app.includes("const NX_ASB_HADDAD_BASE = 'https://raw.githubusercontent.com/mahmoud01090723076-max/ahmad-alhaddad-warsh-asbahani-64kbps-ayat/main/';"), 'base أحمد الحداد');
  assert.ok(app.includes("const NX_ASB_KHOUZAI_BASE = 'https://archive.org/download/x_202208xxxxxxxxxxxxxxxxxx/';"), 'base توفيق الخزاعي');
  assert.ok(app.includes("function nxAsbHaddadUrl(s, k){ return NX_ASB_HADDAD_BASE + String(s).padStart(3, '0') + String(k).padStart(3, '0') + '.mp3'; }"), 'SSSAAA.mp3');
  for (const fn of ['nxAsbLoad', 'nxAsbIsOn', 'nxAsbKhouzaiBase', 'nxAsbKhouzaiUrl', 'nxAsbPageOf', 'nxAsbLayout', 'nxAsbPaint', 'nxAsbTapAt', 'nxAsbPick', 'nxAsbAudio', 'nxAsbPlayAyah', 'nxAsbHaddadStart', 'nxAsbKhStart', 'nxAsbMeta', 'nxAsbTick', 'nxAsbEnded', 'nxAsbToggle', 'nxAsbStep', 'nxAsbStop', 'nxAsbPause', 'nxAsbChoose', 'nxAsbOnRender', 'nxAsbOnMushafChange', 'nxAsbPaintPlayer']) {
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), 'fonction ' + fn);
  }
  assert.ok(app.includes("class=\"asb-box\"") || app.includes('class="asb-box'), 'boîtes des glyphes');
  assert.ok(app.includes('is-on'), 'آية active');
  assert.ok(app.includes("const asbBar = document.getElementById('asbPlayer');") || app.includes("getElementById('asbPlayer')"), 'barre affichée');
  assert.ok(app.includes("document.body.classList.toggle('asb-on', show);"), 'classe asb-on');

  const recs = app.slice(app.indexOf('asbahani: ['), app.indexOf('tajwid: ['));
  assert.ok(recs.indexOf("name:'توفيق الخزاعي'") >= 0 && recs.indexOf("name:'أحمد الحداد'") >= 0, 'توفيق الخزاعي et أحمد الحداد dans الأصبهاني');
  assert.ok(recs.indexOf("name:'توفيق الخزاعي'") < recs.indexOf("name:'أحمد الحداد'"), 'توفيق en premier');
  assert.ok(recs.includes("asb:'khouzai'") && recs.includes("asb:'haddad'"), 'identifiants du مشغّل');
  assert.ok((recs.match(/name:'/g) || []).length + 1 === 6, '6 réciteurs الأصبهاني');
  assert.ok(app.includes("if(list[idx].asb && typeof nxAsbChoose === 'function'){ nxAsbChoose(list[idx].asb); return; }"), 'choix du récitateur ouvre le مشغّل');
  assert.ok(app.includes("if(r && r.sub) return r.sub;"), 'sous-titre du récitateur');
  assert.ok(app.includes("if(!r || r.asb === 'haddad') return;"), 'أحمد الحداد hors lecteur texte');
  assert.ok(app.includes('khzai: true, server: \'\', surahs: null, sub: r.sub'), 'توفيق الخزاعي dans le lecteur texte');
  assert.ok(app.includes("if(r && r.khzai) return nxAsbKhouzaiUrl(no);"), 'URL الخزاعي dans le lecteur');
  assert.ok(app.includes('function nxWarshTimingScale(r, list){') && app.includes('function nxWarshScaleTiming(){'), 'minutages الخزاعي mis à l\'échelle de la durée audio');
  assert.ok(app.includes("if(typeof nxAsbPause === 'function') nxAsbPause();"), 'pause du مشغّل quand un autre lecteur démarre');

  assert.ok(css.includes('.asb-hl{position:absolute;pointer-events:none;display:none;'), 'calque CSS');
  assert.ok(css.includes('.asb-box.is-on{'), 'آية active CSS');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .asb-player{position:absolute;'), 'مشغّل en plein écran');
  assert.ok(css.includes('body.mushaf-fullscreen.asb-on #mushafViewer .mushaf-dock{bottom:calc(env(safe-area-inset-bottom, 0px) + 108px)}'), 'dock décalé au-dessus du مشغّل');

  assert.ok(sw.includes("const ASBAHANI_CACHE = 'quran-asbahani-v2';"), 'cache assets الأصبهاني v2');
  assert.ok(sw.includes('const isMushafImage = /\\/pages_(asbahani|shatibiyya|tajwid|tajwid_v2)\\/\\d{3}\\.(webp|jpg)$/.test(url.pathname);'), 'regex pages jpg/webp');
  assert.ok(sw.includes('/\\/pages_asbahani\\/\\d{3}\\.webp$/.test(new URL(r.url).pathname)'), 'purge des anciens webp');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Mushaf الشاطبية (ورش، طريق الأزرق) big_mushaf azraq : 604 pages, surlignage, minutages, 9 récitateurs fusionnés, même مشغّل (v82)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');

  const d = JSON.parse(fs.readFileSync(path.join(root, 'shatibiyya/data/shatibiyyaMushaf_v1.json'), 'utf8'));
  assert.deepStrictEqual(d.cv, [1224, 1824], 'canvas 1224x1824');
  assert.strictEqual(d.pg.length, 604, '604 pages');
  assert.deepStrictEqual(d.pg[0], [1, 1, 1, 1, 7], 'الفاتحة 7 آيات');
  assert.deepStrictEqual(d.pg[603], [604, 112, 1, 114, 6], 'الناس 6 آيات');
  let overlaps = 0;
  for (let i = 1; i < 604; i++) {
    const a = d.pg[i - 1], b = d.pg[i];
    assert.strictEqual(b[0], a[0] + 1, 'pages consécutives ' + b[0]);
    if (b[1] === a[3] && b[2] === a[4]) { overlaps++; continue; }
    assert.ok(b[1] > a[3] || (b[1] === a[3] && b[2] === a[4] + 1), 'pages contiguës ' + b[0]);
  }
  assert.strictEqual(overlaps, 4, '4 آيات à cheval sur deux pages (4:44, 20:86, 24:36, 24:42)');
  assert.strictEqual(Object.keys(d.gl).length, 604, 'glyphes sur les 604 pages');
  let glyphs = 0;
  for (const k of Object.keys(d.gl)) { glyphs += d.gl[k].length; assert.ok(d.gl[k].every(g => g.length === 6 && g[2] <= g[3] && g[4] <= g[5] && g[2] >= 0 && g[3] <= 1224 && g[4] >= 0 && g[5] <= 1824), 'boîtes valides page ' + k); }
  assert.ok(glyphs > 13000, 'positions des glyphes des آيات');
  assert.strictEqual(d.sr.length, 114, '114 سورة');
  assert.strictEqual(d.sr[0][2], 7, 'الفاتحة 7');
  assert.strictEqual(d.sr[8][2], 130, 'التوبة 130 (numérotation ورش)');
  assert.strictEqual(d.sr[113][2], 6, 'الناس 6');
  assert.strictEqual(d.sr.reduce((a, r) => a + r[2], 0), 6214, '6214 آيات ورش');
  assert.strictEqual(d.jz.length, 30, '30 جزء');
  assert.deepStrictEqual(d.jz[0], [1, 1], 'الجزء 1');
  assert.deepStrictEqual(d.jz[29], [78, 1], 'الجزء 30');
  assert.strictEqual(d.rc.length, 9, '9 récitateurs dans la base');
  assert.strictEqual(Object.keys(d.tm).length, 9, 'minutages des 9 récitateurs');
  for (const r of d.rc) {
    assert.ok(r.u.startsWith('https://cdn.mp3quran.net/audio/'), 'serveur mp3quran ' + r.k);
    const tm = d.tm[r.k];
    let n = 0, tot = 0;
    for (let s = 1; s <= 114; s++) for (let a = 1; a <= d.sr[s - 1][2]; a++) { const v = tm[s + ':' + a]; assert.ok(typeof v === 'number' && v > 0, 'durée ' + r.k + ' ' + s + ':' + a); n++; tot += v; }
    assert.strictEqual(n, 6214, 'durées complètes ' + r.k);
    assert.ok(tot > 20 * 3600 && tot < 50 * 3600, 'durée totale ' + r.k);
  }

  const pagesDir = path.join(root, 'pages_shatibiyya');
  assert.strictEqual(fs.readdirSync(pagesDir).filter(f => /\.jpg$/.test(f)).length, 604, '604 pages jpg');
  assert.strictEqual(fs.readdirSync(pagesDir).filter(f => !/\.jpg$/.test(f)).length, 0, 'plus de webp الشاطبية');
  for (const p of [1, 22, 300, 604]) assert.ok(fs.existsSync(path.join(pagesDir, String(p).padStart(3, '0') + '.jpg')), 'page ' + p);
  assert.ok(html.includes("shatibiyya: { name: 'ورش عن نافع من طريق الشاطبية', dir: 'pages_shatibiyya', ext: 'jpg' }"), 'MUSHAFS.shatibiyya en jpg');

  assert.ok(html.includes("if(typeof nxAsbSurahAt==='function'){ const v=nxAsbSurahAt(page); if(v) return v; }"), 'surahForPage par mushaf');
  assert.ok(html.includes("if(typeof nxAsbJuzAt==='function'){ const v=nxAsbJuzAt(page); if(v) return v; }"), 'juzForPage par mushaf');
  assert.ok(html.includes("if(typeof nxAsbJuzRange==='function'){ const v=nxAsbJuzRange(j); if(v) return v; }"), 'pagesForJuz par mushaf');
  assert.ok(html.includes('<select id="mushafSurahSelect" onfocus="showMushafControls(9000)" onchange="jumpToMushafSurah(this.value)"></select>'), 'sélecteur سورة');
  assert.ok(html.includes('<select id="mushafJuzSelect" onfocus="showMushafControls(9000)" onchange="jumpToMushafJuz(this.value)"></select>'), 'sélecteur جزء');
  assert.ok(html.includes('function fillMushafSurahSelect(){') && html.includes('function fillMushafJuzSelect(){'), 'remplissage des sélecteurs');
  assert.ok(html.includes('function jumpToMushafSurah(v){') && html.includes('function jumpToMushafJuz(v){'), 'saut par سورة / جزء');
  assert.ok(html.includes('function nxMushafMappingReady(){'), 'refresh après chargement des données');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafViewer .page-jump{display:none !important}'), 'page-jump masqué en plein écran');
  assert.ok(html.includes('renderMushafJumpSelects();'), 'sélecteurs synchronisés à chaque page');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .mushaf-dock{display:flex; position:absolute;'), 'dock سورة/جزء en plein écran');
  assert.ok(css.includes('body.mushaf-fullscreen.mushaf-controls-visible #mushafViewer .mushaf-dock{opacity:1; pointer-events:auto; transform:translateY(0)}'), 'dock visible avec les contrôles');
  assert.ok(css.includes('bottom:calc(env(safe-area-inset-bottom, 0px) + 8px)'), 'dock en bas de l\'écran');
  assert.ok(html.includes("target.closest('.mushaf-topbar,.mushaf-fullscreen-checks,.mushaf-checks,.nav-pages,.page-jump,.mushaf-goto')"), 'barre exclue des gestes de page');
  assert.ok(html.includes('function showMushafControls(holdMs){'), 'contrôles maintenus pendant le choix');

  assert.ok(app.includes("const NX_SHB_MUSHAF_URL = 'shatibiyya/data/shatibiyyaMushaf_v1.json';"), 'données الشاطبية');
  assert.ok(app.includes('const nxAsbStore = {'), 'état séparé par mushaf');
  assert.ok(app.includes('asbahani: { url: NX_ASB_MUSHAF_URL, data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null }'), 'store الأصبهاني');
  assert.ok(app.includes('shatibiyya: { url: NX_SHB_MUSHAF_URL, data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null }'), 'store الشاطبية');
  for (const fn of ['nxAsbLoadKind', 'nxAsbAzBase', 'nxAsbAzRec', 'nxAsbSurahUrl', 'nxAsbMapping', 'nxAsbSurahAt', 'nxAsbSurahNoAt', 'nxAsbSurahStartPage', 'nxAsbJuzAt', 'nxAsbJuzRange', 'nxAsbRecActive', 'nxAsbRecLabel']) assert.ok(new RegExp('function ' + fn + '\\(').test(app), 'fonction ' + fn);
  assert.ok(app.includes("} else if(!nxAsbAzRec(rec)) return;"), 'choix récitateur azraq');
  assert.ok(app.includes("if(list[idx].az && typeof nxAsbChoose === 'function'){ nxAsbChoose(list[idx].az); return; }"), 'récitateur azraq → مشغّل');
  assert.ok(app.includes("st.khK = (k === 'asbahani') ? Math.max(0.9, Math.min(1.1, r)) : Math.max(0.5, Math.min(2, r));"), 'mise à l\'échelle par mushaf');
  assert.ok(app.includes("album: k === 'asbahani' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأصبهاني' : (k === 'tajwid' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — التجويد الملون' : 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — الشاطبية')"), 'album par mushaf');
  assert.ok(app.includes("const key = 'k:' + st.rec + ':' + s;"), 'clé audio par récitateur');
  assert.ok(app.includes("if(k === 'shatibiyya' || k === 'tajwid'){"), 'branche الشاطبية / التجويد الملون du مشغّل');

  assert.ok(app.includes("const nxAzRec = (slug, az) => Object.assign({}, nxReciterBySlug(slug), {riwaya: 'ورش عن نافع من طريق الأزرق', az: az, sub: 'طريق الأزرق • توقيت الآيات'});"), 'helper nxAzRec');
  const shb = app.slice(app.indexOf('shatibiyya: ['), app.indexOf('const NX_QURAN_ALL_SURAHS'));
  assert.strictEqual((shb.match(/nxAzRec\('/g) || []).length, 9, '9 récitateurs azraq');
  assert.strictEqual((shb.match(/nxReciterBySlug\('muhammad-iraoui'\)/g) || []).length, 1, 'محمد الأيراوي fusionné une seule fois');
  for (const slug of ['yassen-jazairi', 'mahmoud-husary', 'abdulbasit-abdulsamad', 'ibrahim-dosari', 'ahmad-deeban', 'laayoun-kouchi', 'mustapha-gharbi', 'omar-kazabri', 'muhammad-saayed', 'muhammad-iraoui']) assert.strictEqual((shb.match(new RegExp("'" + slug + "'", 'g')) || []).length, 1, 'sans doublon ' + slug);
  const qblock = app.slice(app.indexOf('const NX_QURAN_RECITERS = ['), app.indexOf('const nxReciterBySlug'));
  for (const slug of ['yassen-jazairi', 'mahmoud-husary', 'abdulbasit-abdulsamad', 'ibrahim-dosari', 'ahmad-deeban', 'laayoun-kouchi', 'mustapha-gharbi', 'omar-kazabri', 'muhammad-saayed', 'muhammad-iraoui']) assert.ok(qblock.includes('/audio/' + slug + '/'), 'slug résolu dans NX_QURAN_RECITERS : ' + slug);
  const activeCode = app.slice(app.indexOf('function nxMushafRecitersHTML(kind){'), app.indexOf('function nxOpenMushafReciter(kind, idx){'));
  assert.ok(activeCode.includes("typeof nxAsbRecActive === 'function' && nxAsbRecActive(kind, r)"), 'récitateur actif via moteur');

  assert.ok(app.includes("if(r.az && a){ out.push(Object.assign({}, a, {az: r.az, sub: r.sub})); return; }"), 'récitateurs azraq dans le lecteur texte');
  assert.ok(app.includes("if(r && r.az){"), 'minutages azraq dans le lecteur texte');
  assert.ok(app.includes("const k = r.az ? Math.max(0.5, Math.min(2, d / tot)) : Math.max(0.9, Math.min(1.1, d / tot));"), 'mise à l\'échelle azraq');
  assert.ok(app.includes("if(!r || (!r.khzai && !r.az)) return;"), 'scale par mushaf');
  assert.ok(app.includes("function nxWarshTimingKey(r, surah){ return ((r && r.az) ? 'az:' + r.az : (r && r.id)) + ':' + surah; }"), 'clé de cache par récitateur azraq');
  assert.ok(app.includes("if(kind === 'asbahani' && typeof nxAsbLoadKind === 'function') nxAsbLoadKind('asbahani').catch(()=>{});"), 'chargement الأصبهاني au profil');
  assert.ok(app.includes("if(r.khzai && typeof nxAsbReady === 'function' && !nxAsbReady('asbahani') && typeof nxAsbLoadKind === 'function' && typeof nxAsbKhouzaiUrl === 'function'){"), 'attente des données الأصبهاني');

  assert.ok(sw.includes("const SHATIBIYYA_CACHE = 'quran-shatibiyya-v1';"), 'cache assets الشاطبية');
  assert.ok(sw.includes('const isShatibiyyaAsset = /\\/shatibiyya\\/data\\/[A-Za-z0-9._-]+$/.test(url.pathname);'), 'regex assets الشاطبية');
  assert.ok(sw.includes('const shbCache = await caches.open(SHATIBIYYA_CACHE);'), 'branche cache الشاطبية');
  assert.ok(sw.includes('/\\/pages_shatibiyya\\/\\d{3}\\.webp$/.test(new URL(r.url).pathname)'), 'purge des anciens webp الشاطبية');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Mushaf التجويد الملون (mushaf-warsh-webp) : 604 pages webp, même مشغّل, شيوخ azraq, sans surlignage (v83)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');

  const pagesDir = path.join(root, 'pages_tajwid_v2');
  assert.ok(fs.existsSync(pagesDir), 'dossier pages_tajwid_v2');
  assert.strictEqual(fs.existsSync(path.join(root, 'pages_tajwid')), false, 'ancien dossier pages_tajwid supprimé');
  const files = fs.readdirSync(pagesDir).sort();
  assert.strictEqual(files.length, 604, '604 pages');
  assert.deepStrictEqual(files, Array.from({ length: 604 }, (_, i) => String(i + 1).padStart(3, '0') + '.webp'), 'noms 001.webp .. 604.webp');
  let webp = 0, minSize = Infinity;
  for (const f of files) {
    const fd = fs.openSync(path.join(pagesDir, f), 'r');
    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    fs.closeSync(fd);
    const st = fs.statSync(path.join(pagesDir, f));
    if (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') webp++;
    if (st.size < minSize) minSize = st.size;
  }
  assert.strictEqual(webp, 604, '604 fichiers webp valides');
  assert.ok(minSize > 100 * 1024, 'pages webp non vides');

  assert.ok(html.includes("tajwid:   { name: 'مصحف التجويد الملون برواية ورش عن نافع', dir: 'pages_tajwid_v2' },"), 'MUSHAFS.tajwid → pages_tajwid_v2');
  assert.ok(html.includes("function pageFile(p){ const m=MUSHAFS[currentMushafKey()]; return m.dir + '/' + String(p).padStart(3,'0') + '.' + (m.ext || 'webp'); }"), 'pageFile webp par défaut');
  assert.ok(sw.includes('const isMushafImage = /\\/pages_(asbahani|shatibiyya|tajwid|tajwid_v2)\\/\\d{3}\\.(webp|jpg)$/.test(url.pathname);'), 'regex images tajwid_v2');
  assert.ok(sw.includes('/\\/pages_tajwid\\/\\d{3}\\.webp$/.test(new URL(r.url).pathname)'), 'purge des anciennes pages tajwid');

  assert.ok(app.includes("const nxAzRec = (slug, az) => Object.assign({}, nxReciterBySlug(slug), {riwaya: 'ورش عن نافع من طريق الأزرق', az: az, sub: 'طريق الأزرق • توقيت الآيات'});"), 'helper nxAzRec');
  const block = app.slice(app.indexOf('const NX_MUSHAF_RECITERS = {'), app.indexOf('const NX_QURAN_ALL_SURAHS'));
  assert.ok(block.includes('tajwid: [],'), 'liste tajwid littérale');
  assert.ok(block.includes('NX_MUSHAF_RECITERS.tajwid = NX_MUSHAF_RECITERS.shatibiyya;'), 'شيوخ tajwid = شيوخ الشاطبية (tariq azraq)');
  assert.ok(block.indexOf('NX_MUSHAF_RECITERS.tajwid = NX_MUSHAF_RECITERS.shatibiyya;') > block.indexOf("nxReciterBySlug('muhammad-iraoui')"), 'alias après la liste complète');

  assert.ok(app.includes('tajwid: { url: NX_SHB_MUSHAF_URL, twin: \'shatibiyya\', data: null, prom: null, st: nxAsbFresh(), base: {}, azBase: {}, map: null, noGl: true }'), 'store tajwid (twin, noGl)');
  assert.ok(app.includes('const src = p.twin ? nxAsbLoadKind(p.twin) : fetch(p.url)'), 'chargement jumeau الشاطبية');
  assert.ok(app.includes("const p = nxAsbStore[(kind === 'tajwid') ? 'tajwid' : 'shatibiyya'];"), 'minutages azraq par mushaf');
  assert.ok((app.match(/if\(k === 'shatibiyya' \|\| k === 'tajwid'\)\{/g) || []).length === 1, 'nxAsbSurahUrl azraq pour tajwid');
  assert.ok((app.match(/if\(kind === 'shatibiyya' \|\| kind === 'tajwid'\)\{/g) || []).length === 1, 'nxAsbBaseOf azraq pour tajwid');
  assert.ok(app.includes("if(!nxAsbIsOn() || nxAsbStore[nxAsbKind()].noGl){ hl.innerHTML = ''; hl.classList.remove('on'); hl.style.transform = ''; return; }"), 'pas de surlignage (nxAsbPaint)');
  assert.ok(app.includes("if(!d || !st || !nxAsbIsOn() || nxAsbStore[nxAsbKind()].noGl) return;"), 'pas de sélection au toucher (nxAsbTapAt)');
  assert.ok(app.includes("album: k === 'asbahani' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأصبهاني' : (k === 'tajwid' ? 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — التجويد الملون' : 'المصحف المرتل برواية ورش عن نافع من طريق الأزرق — الشاطبية')"), 'album tajwid');
  assert.ok(app.includes('const list = NX_MUSHAF_RECITERS[kind] || NX_MUSHAF_RECITERS.shatibiyya || [];'), 'libellé récitateur tajwid');
  const profiles = app.slice(app.indexOf('const NX_READER_PROFILES = {'), app.indexOf('let nxWarshProfile'));
  assert.ok(profiles.includes("reads: nxReadsForMushaf('tajwid')"), 'profil texte tajwid → شيوخ azraq');
  assert.ok(app.includes("if(r && r.az){"), 'minutages azraq dans le lecteur texte');

  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('Mushaf plein écran plein cadre, dock de changement de مصحف et مشغّل منظم (v85)', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(html.includes('body.mushaf-fullscreen #mushaf>.card:first-child{display:flex; flex-direction:column; width:100%; height:100%; min-height:0; margin:0; padding:0;'), 'carte plein cadre sans marges');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafViewer .mushaf-wrap{display:flex; flex:1; align-items:center; justify-content:center; min-height:0; margin:0; padding:0; border:0; border-radius:0; background:#141820; overflow:hidden; touch-action:none}'), 'zone de page plein cadre');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafImg{border-radius:0; box-shadow:none}'), 'page sans bord ni ombre');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafFullscreenBtn .mushaf-fullscreen-label{display:none}'), 'bouton إغلاق compact');
  assert.ok(html.includes('<span class="mushaf-end">'), 'groupe étoile + إغلاق');
  assert.ok(html.includes('.mushaf-fullscreen-select{display:none}'), 'ancien select masqué');
  assert.ok(html.includes('<div class="mushaf-dock" id="mushafDock">'), 'dock plein écran');
  assert.ok(html.includes('<div class="mushaf-seg" id="mushafSeg" role="group" aria-label="اختر المصحف">'), 'segmented مصحف');
  for (const k of ['asbahani', 'tajwid', 'shatibiyya']) assert.ok(html.includes('<button type="button" class="mushaf-seg-btn" data-mushaf="' + k + '" onclick="changeMushaf(\'' + k + '\')">'), 'segment ' + k);
  const dockStart = html.indexOf('<div class="mushaf-dock" id="mushafDock">');
  assert.ok(dockStart > 0, 'dock présent');
  const dock = html.slice(dockStart, html.indexOf('<div class="mushaf-checks" id="mushafChecks">'));
  assert.ok(dock.includes('id="mushafSurahSelect"') && dock.includes('id="mushafJuzSelect"') && dock.includes('id="mushafFullscreenChecks"'), 'dock : سورة + جزء + chips');
  assert.ok(html.includes('.mushaf-seg{display:none}'), 'segmented masqué hors plein écran');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .mushaf-seg{display:flex;'), 'segmented en plein écran');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .mushaf-seg-btn.active{'), 'segment actif');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .mushaf-fullscreen-checks{display:flex; position:static;'), 'chips dans le dock');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .mushaf-fullscreen-checks .check-chip{min-height:36px; height:36px; padding:0 6px;'), 'chips compactes sur une ligne');
  assert.ok(html.includes('<button type="button" class="asb-pname" id="asbRecName" onclick="nxOpenMushafRecitersSheet()" aria-label="تغيير القارئ"></button>'), 'nom du قارئ bouton');
  assert.ok(html.includes('id="asbRange"') && html.includes('oninput="nxAsbSeek(this.value)"'), 'شريط تقدم');
  assert.ok(html.includes('id="asbCur"') && html.includes('id="asbDur"'), 'temps écoulé / durée');
  assert.ok(css.includes('.asb-player{display:grid;grid-template-columns:auto auto auto minmax(0,1fr) auto;grid-template-areas:"prev play next info x" "prog prog prog prog prog";'), 'grille du مشغّل');
  assert.ok(css.includes('.asb-prog{grid-area:prog;'), 'ligne de progression');
  assert.ok(css.includes('.asb-range{'), 'slider CSS');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .asb-player{position:absolute;z-index:6;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom, 0px) + 8px);'), 'مشغّل pleine largeur en bas');
  assert.ok(css.includes('body.mushaf-fullscreen.asb-on #mushafViewer .mushaf-dock{bottom:calc(env(safe-area-inset-bottom, 0px) + 108px)}'), 'dock au-dessus du مشغّل');
  for (const fn of ['nxAsbTwin', 'nxAsbOwner', 'nxAsbSeek', 'nxAsbPaintProgress']) assert.ok(new RegExp('function ' + fn + '\\(').test(app), 'fonction ' + fn);
  assert.ok(app.includes("a.addEventListener('timeupdate', ()=>{ nxAsbTick(nxAsbOwner(a)); nxAsbPaintProgress(); });"), 'timeupdate suit le propriétaire du مشغّل');
  assert.ok(app.includes("a.addEventListener('ended', ()=>nxAsbEnded(nxAsbOwner(a)));"), 'ended suit le propriétaire du مشغّل');
  assert.ok(app.includes("if(nxAsbTwin(k) === v){"), 'transfert entre jumeaux');
  assert.ok(app.includes('nxAsbStore[v].st = nxAsbStore[k].st;') && app.includes('nxAsbStore[k].st = nxAsbFresh();'), 'état déplacé vers le jumeau');
  assert.ok(app.includes('return stopped;'), 'signale l\'arrêt de la تلاوة');
  assert.ok(html.includes("nxAsbOnMushafChange(v); const stopped=was && !nxAsbStore[v].st.srcKey;"), 'toast adapté au changement');
  assert.ok(html.includes("showToast(stopped ? 'تم تغيير المصحف — توقف الاستماع' : 'تم تغيير المصحف');"), 'message d\'arrêt');
});

test('Photo de توفيق الخزاعي dans les cartes de شيوخ (v86)', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const path = require('path');
  assert.ok(app.includes("slug:'toufik-khouzai',rid:-101,asb:'khouzai'"), 'slug photo توفيق الخزاعي');
  assert.strictEqual(app.split("slug:'toufik-khouzai'").length - 1, 1, 'slug unique');
  const dir = path.join(path.dirname(require.resolve('../index.html')), 'reciters');
  const p = path.join(dir, 'toufik-khouzai.jpg');
  assert.ok(fs.existsSync(p), 'photo toufik-khouzai.jpg');
  const size = fs.statSync(p).size;
  assert.ok(size > 1500 && size < 40000, 'photo size ' + size);
  assert.ok(sw.includes("'./reciters/toufik-khouzai.jpg'"), 'photo précachée');
  const list = sw.slice(sw.indexOf('const RECITER_PHOTOS = ['), sw.indexOf('];', sw.indexOf('const RECITER_PHOTOS = [')));
  assert.strictEqual(list.split('./reciters/').length - 1, 44, '44 photos précachées');
});

test('chaque دعاء de أذكار عامة et الأدعية porte un titre qui dit à quoi il sert (v87)', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const cats = content.sections.adhkar.categories;
  const general = cats.find(c => c.key === 'general').items;
  const dua = content.sections.dua;
  for (const it of [...general, ...dua]) {
    assert.ok(it.title && /[\u0600-\u06FF]/.test(it.title), `${it.id} title`);
    assert.doesNotMatch(it.title, /[0-9٠-٩]/, `${it.id} title without chapter number`);
    assert.doesNotMatch(it.title, /[A-Za-z]/, `${it.id} title no Latin`);
  }
  for (const c of cats.filter(c => c.key !== 'general')) {
    assert.ok(c.items.every(it => !it.title), 'morning/evening keep their category header only');
  }
  const byId = Object.fromEntries([...general, ...dua].map(it => [it.id, it]));
  assert.equal(byId['d-74'].title, 'دُعَاءُ صَلَاةِ الِاسْتِخَارَةِ');
  assert.match(byId['g-20'].title, /دُعَاءُ دُخُولِ المَسْجِدِ/);
  assert.match(byId['g-10'].title, /دُخُولِ الْخَلاءِ/);
  assert.match(byId['g-9'].title, /وَضَعَ ثَوْبَهُ/);
  assert.match(byId['g-19'].title, /الذَّهَابِ إِلَى الْمَسْجِدِ/);
  for (const id of ['g-6', 'g-9', 'g-10', 'g-11', 'g-12', 'g-13', 'g-14', 'g-15', 'g-16', 'g-17', 'g-18', 'g-19']) {
    assert.ok(byId[id], `new hisn item ${id}`);
    assert.match(byId[id].sourceUrl, /^https:\/\/chat\.dalail\.ai\/library\/sh\/31307\/page\/\d+\?page_id=\d+$/, `${id} source`);
    assert.ok(byId[id].hukm && byId[id].hukmSrc, `${id} hukm`);
    assert.equal(byId[id].book, 'حصن المسلم من أذكار الكتاب والسنة');
  }
  assert.deepEqual(general.map(it => it.id).slice(0, 14), ['g-5', 'g-6', 'g-7', 'g-9', 'g-10', 'g-11', 'g-12', 'g-13', 'g-14', 'g-15', 'g-16', 'g-17', 'g-18', 'g-19']);
  assert.equal(byId['g-17'].page, '20-21');
  assert.equal(byId['g-19'].page, '21-22');
  assert.equal(byId['g-18'].note, 'ثُمَّ لِيُسَلِّمْ عَلَى أَهْلِهِ');
  assert.ok(!byId['g-8'], 'contested hadith kept out');
  assert.ok(app.includes('${it.title ? `<h3 class="nx-dua-title">${nxEsc(it.title)}</h3>` : \'\'}'), 'title rendered in card (échappé v100)');
  assert.ok(app.includes("const search = [it.title, it.text,"), 'title searchable');
  assert.ok(app.includes("const bare = s => s.replace(/[\\u0640\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]/g,'');"), 'search ignores harakat');
  assert.ok(app.includes("c.classList.toggle('nx-hidden', q && !bare(c.dataset.search).includes(q));"), 'filter compares bare text');
  assert.ok(app.includes("const lines = it.title ? [it.title, it.text] : [it.text];"), 'title copied');
  assert.ok(css.includes('.nx-dua-title{margin:0 0 8px;padding-inline-start:10px;border-inline-start:3px solid #D9A14B;'), 'title style');
  assert.ok(css.includes('body.nx.dark .nx-dua-title{color:#7BD3AD}'), 'title dark style');
});

test('v89: shaykh-filtered audio for adhkar, douas and ruqya, without missing-file counter', () => {
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const m = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const report = fs.readFileSync(require.resolve('../content/data/audio-report-v1.md'), 'utf8');

  const allIds = new Set([
    ...content.sections.adhkar.categories.flatMap(c => c.items.map(it => it.id)),
    ...content.sections.dua.map(it => it.id),
    ...content.sections.ruqya.map(it => it.id)
  ]);
  assert.ok(Object.keys(m.items).length >= 80, 'wide per-text coverage');
  for (const [id, rec] of Object.entries(m.items)) {
    assert.ok(allIds.has(id), 'known content id: ' + id);
    assert.match(rec.url, /^https:\/\/(www\.hisnmuslim\.com\/audio\/ar\/\d+\.mp3|server8\.mp3quran\.net\/afs\/\d+\.mp3|raw\.githubusercontent\.com\/rn0x\/Adhkar-json\/main\/audio\/[^/]+\.mp3)$/, 'verified source URL: ' + rec.url);
    assert.ok(rec.score >= 0.80, 'strict text match: ' + id);
    assert.ok(rec.source && rec.sourceLabel, 'source recorded: ' + id);
  }
  assert.deepEqual(m.continuous.map(c => c.id).sort(), ['adhkar-masaa', 'adhkar-sabah']);
  for (const c of m.continuous) assert.match(c.url, /^https:\/\/archive\.org\/download\/way2sona_20160320_2316\/athkar_0[56]\.mp3$/);
  assert.equal(m.ruqya.length, 3, 'only the 3 best ruqya shaykhs (v92)');
  for (const r of m.ruqya) assert.ok(r.shaykh, 'ruqya shaykh tagged: ' + r.title);
  for (const r of m.ruqya) assert.match(r.url, /^audio\/ruqya\/ruqyah-(ghamdi|qatami|dosari)\.mp3$/, 'ruqya hosted in repo: ' + r.url);
  const missingIds = new Set(m.missing.map(x => x.id));
  for (const it of content.sections.ruqya) assert.ok(missingIds.has(it.id), 'ruqya full recitations not assigned per text: ' + it.id);
  assert.ok(missingIds.has('g-195') && missingIds.has('d-74'), 'unmatched texts reported');
  assert.match(report, /checked: \d+/);
  assert.match(report, /failed: 0/);

  assert.ok(app.includes("const NX_AUDIO_URL = 'content/data/audio-manifest-v1.json';"), 'manifest loaded at demand');
  assert.ok(app.includes("nxContentAudio.preload = 'auto';"), 'fresh Audio element preloads on tap (iOS)');
  assert.ok(app.includes('nxContentAudio.load();'), 'explicit load() before play (iOS)');
  assert.ok(app.includes('nxContentAudio.src = rec.url;'), 'audio requested only on tap');
  assert.ok(app.includes("nxContentAudio.crossOrigin = 'anonymous';"), 'CORS audio cached readably');
  assert.ok(sw.includes("statusText: 'Partial Content'"), 'offline Range support');
  assert.ok(sw.includes("url.hostname === 'raw.githubusercontent.com'"), 'raw GitHub audio cached offline');
  assert.ok(sw.includes("response.type !== 'opaque'"), 'opaque/partial audio never cached as full files');
  assert.ok(sw.includes('Number(cr[1]) === Number(cr[2]) - 1'), '206 cached only when it covers the whole file');
  assert.ok(app.includes('function nxAudioContinuousHtml(cat)'), 'continuous morning/evening listening');
  assert.ok(app.includes("cat === 'morning' ? 'adhkar-sabah' : cat === 'evening' ? 'adhkar-masaa' : null"), 'sabah shows only morning audio, masaa only evening, general none');
  assert.ok(app.includes('function nxAudioRuqyaHtml()'), 'ruqya shaykh filter');
  assert.ok(app.includes('nx-audio-filter'), 'shaykhs presented as filter chips');
  assert.ok(app.includes('function nxRuqyaShaykh(file)'), 'ruqya shaykh selection');
  assert.ok(app.includes('function nxAudioDuaHtml()'), 'dua voice/shaykh filter');
  assert.ok(app.includes('function nxDuaVoice(voice)'), 'dua voice selection');
  assert.ok(!app.includes('الصوت الموثّق:'), 'no raw verified-audio counter in UI');
  assert.ok(!app.includes('ملف غير متوفر'), 'no missing-file counter in UI');
  assert.ok(!app.includes('nx-audio-missing'), 'no missing-audio badge on cards');
  assert.ok(!app.includes('function nxShowAudioMissing'), 'missing-files sheet removed');
  assert.ok(app.includes('${nxAudioButton(id, view)}'), 'audio button on every text card');
  assert.ok(css.includes('.nx-audio-btn') && css.includes('.nx-audio-row'), 'audio styles');
  assert.ok(sw.includes("const CONTENT_AUDIO_CACHE = 'quran-content-audio-v2';"), 'offline audio cache');
  assert.ok(sw.includes('const isContentAudio ='), 'content audio interception');
  assert.ok(sw.includes("'./content/data/audio-manifest-v1.json'"), 'manifest precached');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n').includes("const APP_BUILD='quran-program-v100';"));
});

test('Adhkar continu archive.org lisible iOS, ruqya locale 3 shaykhs (v92)', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  // Le SW n'intercepte plus les releases GitHub (302 opaque Range = lecture cassée
  // sur Chrome Android/WebView) ; seuls les hôtes CORS restent interceptés.
  const audioBlock = sw.slice(sw.indexOf('const isContentAudio'), sw.indexOf('if (isContentAudio)'));
  assert.ok(!audioBlock.includes('release-assets'), 'SW does not intercept release-assets');
  assert.ok(!audioBlock.includes('releases'), 'SW does not intercept GitHub releases');
  for (const host of ['www.hisnmuslim.com', 'server8.mp3quran.net', 'raw.githubusercontent.com']) {
    assert.ok(audioBlock.includes(host), 'CORS host still intercepted for offline cache: ' + host);
  }
  // v91 : adhkar continu depuis archive.org (audio/mpeg + CORS, lisible iOS).
  // v92 : ruqya réduite aux 3 meilleurs, originaux hébergés dans le dépôt.
  assert.strictEqual(manifest.continuous.length, 2, 'two continuous adhkar files');
  for (const c of manifest.continuous) assert.ok(c.url.startsWith('https://archive.org/download/way2sona_20160320_2316/athkar_0'), 'continuous from archive.org: ' + c.id);
  assert.ok(audioBlock.includes('archive.org'), 'archive.org intercepted for offline cache');
  assert.ok(app.includes('archive\\.org'), 'player requests archive.org with CORS');
  assert.strictEqual(manifest.ruqya.filter(r => r.shaykh).length, 3, '3 ruqya shaykhs');
  for (const r of manifest.ruqya) assert.match(r.url, /^audio\/ruqya\/ruqyah-(ghamdi|qatami|dosari)\.mp3$/, 'ruqya local: ' + r.file);
  // Adhkar continu et ruqya locale cachables hors-ligne ; plus de note iPhone.
  assert.ok(app.includes('ويُحفظ للعمل دون اتصال'), 'offline cache promise back for continuous adhkar');
  assert.ok(app.includes('تُحمّل عند الطلب وتُحفظ للعمل دون اتصال'), 'ruqya offline cache announced');
  assert.ok(!app.includes('على iPhone قد يتعذّر تشغيلها حالياً'), 'ruqya iPhone failure note removed');
  // Retry unique aussi en streaming direct (pas seulement CORS).
  assert.ok(app.includes('if(!nxContentAudioRetried && nxContentAudioUrl)'), 'single retry incl. direct streaming');
  // Acquis v89 inchangés.
  assert.ok(app.includes("cat === 'morning' ? 'adhkar-sabah' : cat === 'evening' ? 'adhkar-masaa' : null"), 'sabah morning only, masaa evening only');
  assert.ok(app.includes('function nxAudioRuqyaHtml()') && app.includes('nx-audio-filter'), 'ruqya shaykh filter chips');
  assert.ok(app.includes('function nxAudioDuaHtml()'), 'dua voice filter');
  assert.ok(!app.includes('الصوت الموثّق:') && !app.includes('ملف غير متوفر'), 'no missing-file counter');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
});

test('v92: ruqya 3 originaux dans le dépôt, sha vérifiés, SW même origine', () => {
  const crypto = require('node:crypto');
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const script = fs.readFileSync(require.resolve('../scripts/build-audio-manifest.py'), 'utf8');
  assert.deepEqual(manifest.ruqya.map(r => r.shaykh), ['سعد الغامدي', 'ناصر القطامي', 'ياسر الدوسري'], 'the 3 best ruqya shaykhs');
  assert.deepEqual(manifest.ruqya.map(r => r.url), [
    'audio/ruqya/ruqyah-ghamdi.mp3',
    'audio/ruqya/ruqyah-qatami.mp3',
    'audio/ruqya/ruqyah-dosari.mp3'
  ], 'same-origin ruqya URLs');
  for (const r of manifest.ruqya) {
    const buf = fs.readFileSync(require.resolve('../' + r.url));
    assert.equal(buf.length, r.size, 'local size matches manifest: ' + r.file);
    assert.ok(buf.length < 100 * 1024 * 1024, 'under GitHub 100MB file limit: ' + r.file);
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), r.sha256, 'original sha256 preserved: ' + r.file);
    assert.match(r.originalUrl, /^https:\/\/github\.com\/Abduallahali12\/tilawat-audio\/releases\/download\/ruqyah-backup-20261217\//, 'original source recorded: ' + r.file);
    assert.ok(script.includes(r.url), 'build script knows local path: ' + r.url);
  }
  for (const gone of ['صلاح الهاشم', 'أحمد بن عبدالعزيز النفيس', 'عبد العزيز الزهراني', 'هشام المقدشي', 'محمد البخيت']) {
    assert.ok(!script.includes(gone), 'removed shaykh absent from build script: ' + gone);
  }
  assert.ok(sw.includes('isLocalRuqya'), 'SW intercepts same-origin ruqya for offline cache');
  assert.ok(sw.includes('audio\\/ruqya\\/ruqyah-(ghamdi|qatami|dosari)'), 'SW ruqya path pattern');
  assert.ok(!app.includes('على iPhone قد يتعذّر'), 'no iPhone failure note');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
});

test('v93: mini-lecteur contenu curseur + vitesse x2, vitesse sur tous les lecteurs', () => {
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  // Markup lecteur + boutons vitesse partout
  for (const marker of ['id="nxContentPlayer"', 'id="nxCpSeek"', 'oninput="nxContentSeekInput(this.value)"', 'onchange="nxContentSeek(this.value)"',
    'id="nxCpRate"', 'id="nxQpRate"', 'id="nxWarshApRate"', 'id="nxHafsApRate"', 'onclick="nxAudioRateCycle()"',
    'onclick="nxContentPlayPause()"', 'onclick="nxStopContentAudio()"', 'aria-label="موضع الصوت"']) {
    assert.ok(html.includes(marker), 'markup v93: ' + marker);
  }
  assert.ok(css.includes('.nx-cp-seek::-webkit-slider-thumb'), 'gros pouce curseur tactile');
  assert.ok(css.includes('.nx-rate-btn{'), 'style bouton vitesse');
  assert.ok(app.includes('const NX_AUDIO_RATES = [1, 1.25, 1.5, 1.75, 2];'), 'cycle vitesses jusqu a x2');
  assert.ok(app.includes('audioRate:1'), 'vitesse mémorisée par défaut');
  // Logique réelle dans un faux Audio / faux DOM
  const els = {};
  const mkEl = () => ({ textContent:'', innerHTML:'', value:0, classList:{ toggle(){}, add(){}, remove(){} }, setAttribute(){}, style:{} });
  const listeners = {};
  class FakeAudio {
    constructor(){ this.paused = true; this.ended = false; this.currentTime = 0; this.duration = 4609; this.playbackRate = 1; this.src = ''; }
    addEventListener(ev, fn){ (listeners[ev] = listeners[ev] || []).push(fn); }
    removeAttribute(){}
    load(){}
    pause(){ this.paused = true; }
    play(){ this.paused = false; return Promise.resolve(); }
  }
  const context = {
    console, setInterval, setTimeout,
    Audio: FakeAudio,
    document: {
      body: { classList: { toggle(){} } },
      getElementById(id){ return els[id] || (els[id] = mkEl()); },
      querySelectorAll(){ return []; },
      addEventListener(){}
    },
    navigator: {},
    state: { nx: { audioRate: 1 } },
    saveState(){},
    showToast(){},
    NX_CONTENT_INDEX: {}
  };
  vm.createContext(context);
  const start = app.indexOf('const NX_AUDIO_URL');
  const end = app.indexOf('function nxAudioButton');
  const fmtStart = app.indexOf('function nxFmtTime');
  const fmtEnd = app.indexOf('\n}', fmtStart) + 2;
  vm.runInContext(app.slice(start, end) + '\n' + app.slice(fmtStart, fmtEnd) + `
    globalThis.__play = nxPlayContentAudio;
    globalThis.__cycle = nxAudioRateCycle;
    globalThis.__seek = nxContentSeek;
    globalThis.__seekInput = nxContentSeekInput;
    globalThis.__fmt = nxFmtTime;
    globalThis.__setAudio = (m) => { NX_AUDIO = m; };
    globalThis.__get = () => ({ key: nxContentAudioKey, audio: nxContentAudio, rate: nxAudioRate() });
    globalThis.__stop = nxStopContentAudio;
  `, context);
  context.__setAudio({
    items: {}, continuous: [],
    ruqya: [{ file: 'ruqyah-dosari.mp3', title: 'رقية ياسر الدوسري', shaykh: 'ياسر الدوسري', url: 'audio/ruqya/ruqyah-dosari.mp3', size: 29119487 }]
  });
  assert.equal(context.__fmt(65), '1:05');
  assert.equal(context.__fmt(4609), '1:16:49', 'h:mm:ss pour longue ruqya');
  context.__play('ruqya:ruqyah-dosari.mp3');
  let st = context.__get();
  assert.equal(st.key, 'ruqya:ruqyah-dosari.mp3');
  assert.equal(st.audio.paused, false, 'lecture démarrée');
  // Curseur : glissement affiche le temps visé sans seeker, relâchement seeke
  context.__seekInput(500);
  assert.equal(els.nxCpCur.textContent, '38:24', 'temps visé pendant le drag');
  assert.equal(st.audio.currentTime, 0, 'pas de seek pendant le drag');
  context.__seek(500);
  assert.ok(Math.abs(st.audio.currentTime - 2304.5) < 0.01, 'seek au milieu: ' + st.audio.currentTime);
  // Vitesse : cycle complet jusqu à x2 puis retour 1x, appliquée et mémorisée
  const seen = [context.__cycle(), context.__cycle(), context.__cycle(), context.__cycle(), context.__cycle()];
  assert.deepEqual(seen, [1.25, 1.5, 1.75, 2, 1], 'cycle 1 -> 2 -> 1');
  context.__cycle(); context.__cycle(); context.__cycle(); context.__cycle();
  assert.equal(context.__get().rate, 2);
  assert.equal(st.audio.playbackRate, 2, 'playbackRate appliqué immédiatement');
  assert.equal(context.state.nx.audioRate, 2, 'vitesse persistée dans state');
  assert.equal(els.nxCpRate.textContent, '2×');
  // Fermeture : lecteur masqué, clé effacée
  context.__stop();
  st = context.__get();
  assert.equal(st.key, '', 'lecteur fermé après stop');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
});


test('v94: GPS haute précision multi-lectures, transparence, horaires de référence', async () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  const cfgSrc = fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v100'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
  // UI v95 : écran الصلاة épuré, détection + précision dans la feuille des réglages
  assert.ok(!html.includes('id="nxGpsLine"'));
  assert.ok(!html.includes('id="nxCitySub"'));
  assert.ok(app.includes('تحديث الموقع بدقة (GPS)'));
  assert.ok(app.includes('دقة GPS: ±'));
  assert.ok(app.includes('جارٍ تحديد الموقع بدقة'));
  // géolocalisation : haute précision, aucun cache navigateur
  assert.match(app, /enableHighAccuracy:true, maximumAge:0/);
  assert.ok(!/maximumAge:120000/.test(app), 'plus de position en cache 2 min');
  assert.ok(app.includes('nominatim.openstreetmap.org/reverse'));
  // hautes latitudes alignées AlAdhan/UOIF
  assert.ok(cfgSrc.includes('HighLatitudeRule.TwilightAngle'));

  const ctx = loadPrayerContext();
  // --- faux GPS : lectures de plus en plus précises -> garde la meilleure, s'arrête au seuil
  let cleared = null, optsSeen = null;
  ctx.navigator = { geolocation: {
    watchPosition(success, error, opts){
      optsSeen = opts;
      const mk = acc => ({ coords:{ latitude:48.8566, longitude:2.3522, altitude:35, accuracy:acc }, timestamp:Date.now() });
      setTimeout(()=>success(mk(800)), 1);
      setTimeout(()=>success(mk(120)), 5);
      setTimeout(()=>success(mk(18)), 10);
      setTimeout(()=>success(mk(5)), 30); // après arrêt : ignoré
      return 7;
    },
    clearWatch(id){ cleared = id; }
  }};
  const progresses = [];
  const res = await ctx.__preciseLocate({ onProgress:(best)=>progresses.push(Math.round(best.accuracy)) });
  assert.equal(res.ok, true);
  assert.equal(res.reading.accuracy, 18);
  assert.equal(cleared, 7, 'watch arrêté');
  assert.equal(optsSeen.enableHighAccuracy, true);
  assert.equal(optsSeen.maximumAge, 0);
  assert.deepEqual(progresses, [800, 120, 18]);

  // --- timeout : garde la meilleure lecture reçue
  ctx.navigator = { geolocation: {
    watchPosition(success){
      setTimeout(()=>success({ coords:{ latitude:36.75, longitude:3.05, altitude:null, accuracy:300 }, timestamp:Date.now() }), 1);
      return 9;
    },
    clearWatch(){}
  }};
  const res2 = await ctx.__preciseLocate({ maxMs:40 });
  assert.equal(res2.ok, true);
  assert.equal(res2.reading.accuracy, 300);
  assert.equal(res2.timedOut, true);

  // --- permission refusée : échec explicite, pas de position inventée
  ctx.navigator = { geolocation: {
    watchPosition(success, error){ setTimeout(()=>error({ code:1 }), 1); return 11; },
    clearWatch(){}
  }};
  const res3 = await ctx.__preciseLocate({ maxMs:1000 });
  assert.equal(res3.ok, false);
  assert.equal(res3.error.code, 1);

  // --- reverse geocoding : ville/quartier arabes
  assert.equal(ctx.__parseReverse({ address:{ suburb:'باريس', city:'باريس' } }), 'باريس');
  assert.equal(ctx.__parseReverse({ address:{ neighbourhood:'حي الجامعة', city:'الجزائر' } }), 'حي الجامعة، الجزائر');
  assert.equal(ctx.__parseReverse({ address:{} }), '');

  // --- transparence : précision, faiblesse, ancienneté
  const now = new Date('2026-12-28T22:00:00');
  const fresh = { gps:true, mosque:null, lastPosition:{ accuracy:12, at:now.getTime() - 60000 } };
  assert.match(ctx.__gpsStatus(fresh, now), /دقة GPS: ±12 م/);
  const weak = { gps:true, mosque:null, lastPosition:{ accuracy:450, at:now.getTime() - 60000 } };
  assert.match(ctx.__gpsStatus(weak, now), /دقة ضعيفة/);
  const stale = { gps:true, mosque:null, lastPosition:{ accuracy:12, at:now.getTime() - 30 * 3600000 } };
  assert.match(ctx.__gpsStatus(stale, now), /موقع قديم/);

  // --- horaires de référence (AlAdhan) : Paris UOIF été + hiver, Alger 18/17
  const prevTz = process.env.TZ;
  try {
    process.env.TZ = 'Europe/Paris';
    const paris = { lat:48.8566, lon:2.3522, gps:true, mosque:null, autoMethod:false, method:'UOIF', asr:'standard', adjust:{} };
    const summer = ctx.__calcPrayers(new Date(2026, 5, 21, 12), paris);
    assert.equal(summer.fajr.str, '04:13'); // AlAdhan méthode 12
    assert.equal(summer.isha.str, '23:32');
    assert.equal(summer.dhuhr.str, '13:52');
    const winter = ctx.__calcPrayers(new Date(2026, 11, 28, 12), paris);
    assert.equal(winter.fajr.str, '07:26');
    assert.equal(winter.maghrib.str, '17:01');
    // DST : le passage à l'heure d'été décale Dhuhr d'environ 1 h
    const beforeDst = ctx.__calcPrayers(new Date(2026, 2, 28, 12), paris);
    const afterDst = ctx.__calcPrayers(new Date(2026, 2, 29, 12), paris);
    assert.equal(afterDst.dhuhr.h - beforeDst.dhuhr.h, 1);
    // ville manuelle dans un autre fuseau : affichée dans SON fuseau
    process.env.TZ = 'America/New_York';
    const manualParis = { lat:48.8566, lon:2.3522, gps:false, tzName:'Europe/Paris', mosque:null, autoMethod:false, method:'UOIF', asr:'standard', adjust:{} };
    assert.equal(ctx.__targetTz(manualParis), 'Europe/Paris');
    const manual = ctx.__calcPrayers(new Date('2026-06-21T12:00:00Z'), manualParis);
    assert.equal(manual.fajr.str, '04:13');
    assert.ok(Number.isFinite(manual.fajr.ts));
    // Asr hanafi plus tard que standard
    process.env.TZ = 'Europe/Paris';
    const hanafi = ctx.__calcPrayers(new Date(2026, 11, 28, 12), { ...paris, asr:'hanafi' });
    assert.ok(hanafi.asr.ts > winter.asr.ts);
  } finally {
    if (prevTz === undefined) delete process.env.TZ; else process.env.TZ = prevTz;
  }
});


test('v95: écran الصلاة épuré, détection GPS précise dans la feuille des réglages', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  const section = html.match(/<section class="section" id="prayers">[\s\S]*?<\/section>/)[0];
  // les 3 éléments retirés de l'écran principal (demande YASS sur capture)
  assert.doesNotMatch(section, /nxCitySub|nxGpsLine|nx-gps-update/);
  assert.doesNotMatch(section, /حسب المسجد|المواقيت حسب المسجد المختار|تحديث الموقع/);
  assert.match(section, /id="nxCityName"/);
  assert.match(section, /id="nxCompassRose"/);
  assert.match(section, /id="nxPrayerList"/);
  assert.ok(!css.includes('.nx-gps-update') && !css.includes('.nx-city-sub'));
  // détection précise toujours accessible depuis la feuille إعدادات المواقيت / choix de ville
  assert.ok((app.match(/onclick="nxDetectLocation\(\)"/g) || []).length >= 2);
  assert.ok(app.includes('تحديث الموقع بدقة (GPS)'));
  assert.match(app, /nxGpsStatusText\(nx, new Date\(\)\)/); // précision affichée dans la feuille
  // GPS multi-lectures v94 inchangé
  assert.match(app, /enableHighAccuracy:true, maximumAge:0/);
  assert.ok(app.includes('function nxPreciseLocate'));
  assert.ok(app.includes('function nxAutoLocate')); // redétection silencieuse si permission accordée
});


test('v96: رحلة الأجزاء — voyage des 30 juz dérivé de la progression réelle', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
  // écran + carte d'entrée accueil, barre basse inchangée (4 onglets)
  assert.match(html, /<section class="section" id="journey" aria-label="رحلة الأجزاء">/);
  assert.match(html, /id="homeJourneyEntry" onclick="nxOpenJourney\(\)"/);
  assert.equal((html.match(/class="tab[ "]/g) || []).length, 4);
  assert.match(html, /if\(target==='journey' && typeof nxRenderJourney==='function'\) nxRenderJourney\(\);/);
  // v97 : toucher un juz ouvre ses pages DANS le jeu (plus de redirection mushaf)
  assert.match(app, /function nxJourneyOpen\(juz\)\{[\s\S]*?nxGameRenderJuz/);
  assert.match(app, /id === 'journey'\) return 'ward';/);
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
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
  assert.ok(html.includes("const APP_BUILD='quran-program-v100';"));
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
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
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
  for (const label of ['تكرار الآية', 'تكرار الصفحة', 'إخفاء النص', 'إخفاء الآية', 'الآية التالية', 'الآية السابقة', 'عدد التكرار']) {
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
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const journeyBlock = app.slice(app.indexOf('v96/v97 : رحلة الأجزاء'), app.indexOf('v59 : carte تقدم الحفظ'));
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v100'));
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

test('v100 : sauvegarde/restauration état, bus audio, badges persistants, quiz du jour, stats, hors-ligne, version unique', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8').replace(/\r\n/g, '\n');
  const app = fs.readFileSync(require.resolve('../app-new.js'), 'utf8').replace(/\r\n/g, '\n');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');

  // version unique et cohérente (bump par script)
  const published = JSON.parse(fs.readFileSync(require.resolve('../version.json'), 'utf8')).version;
  assert.equal(published, 'quran-program-v100');
  assert.ok(sw.includes(`const CACHE_NAME = '${published}'`));
  assert.ok(html.includes(`const APP_BUILD='${published}';`));
  assert.ok(!html.includes("CACHE_NAME='quran-program-v14'"), 'CACHE_NAME mort supprimé');
  assert.ok(fs.existsSync(require.resolve('../scripts/bump-version.py')));
  assert.ok(fs.existsSync(require.resolve('../CHANGELOG.md')));
  assert.equal(JSON.parse(fs.readFileSync(require.resolve('../package.json'), 'utf8')).scripts.test, 'node --test tests/app-interaction.test.cjs');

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

  // service worker : attend le clic, cache audio plafonné, polices cachées, code mort retiré
  const installBlock = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('activate'"));
  assert.ok(!installBlock.includes('self.skipWaiting()'), 'pas de skipWaiting à l\u2019install');
  assert.ok(sw.includes("event.data.type === 'SKIP_WAITING'"));
  assert.ok(sw.includes('CONTENT_AUDIO_MAX_BYTES'));
  assert.ok(sw.includes('trimContentAudioCache'));
  assert.ok(sw.includes("const FONTS_CACHE = 'quran-fonts-v1';"));
  assert.ok(!sw.includes('ICON_ASSETS'), 'ICON_ASSETS mort retiré');
  assert.ok(!app.includes('function nxSunPosition'), 'ancien calcul solaire retiré');
  assert.ok(app.includes('function nxJulian'), 'nxJulian conservé (hijri)');

  // bus audio : chaque démarrage stoppe les autres
  assert.match(app, /function nxAudioBusStopAll\(except\)/);
  for (const kind of ['content', 'quran', 'warsh', 'hafs', 'asb', 'game', 'adhan']) {
    assert.ok(app.includes(`nxAudioBusStopAll('${kind}')`), 'bus ' + kind);
  }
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
  assert.equal(ctx.__offlineCat('quran-program-v100'), 'app');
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
