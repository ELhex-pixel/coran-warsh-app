/* Tests الصلاة : horaires, القبلة, GPS, mosquées, adhan (v101 : rangés par domaine, assertions inchangées). */
const { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer } = require('./helpers.cjs');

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

test('collapsing the header keeps the app mark, date, profile, and fixed menu visible', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /class="nx-logo"/);
  assert.match(html, /<img src="icons\/qurani-logo-192-v105\.png" alt="" \/>/);
  assert.match(html, /id="nxHeadDate"/);
  assert.match(html, /id="nxCompactProfileBtn"/);
  assert.match(html, /<nav class="tabs"/);
  assert.match(html, /\.tabs\s*\{\s*position:fixed/);
  assert.match(css, /body\.nx \.app-header\.compact \.nx-head-brand\{[^}]*opacity:1/s);
  assert.match(css, /body\.nx \.app-header\.compact \.nx-head-status\{display:none\}/);
  assert.doesNotMatch(css, /body\.nx \.app-header\.compact \.nx-head-brand,\s*body\.nx \.app-header\.compact \.nx-head-status\{display:none\}/);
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

test('app-new.js keeps compass rAF-throttled, alert fallbacks consistent, and Arabic copy accurate', () => {
  const app = readAppSource();
  const html = readPageSource();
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

test('v49 simplified prayer screen keeps city, method, compass facts and per-prayer mode icons', () => {
  const html = readPageSource();
  const app = readAppSource();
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
  assert.match(section, /id="nxCompassEnableBtn"[^>]*onclick="nxEnableCompass\(silent\)"/);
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
  const app = readAppSource();
  assert.match(app, /const mood = nxHeroMood\(next\.key\);/);
});

test('Qibla compass uses the small gold chevron cursor on the ring, centred with the needle', () => {
  const html = readPageSource();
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
  assert.equal(ctx.__time12('18:18'), '18:18');
  assert.equal(ctx.__time12('07:27'), '07:27');
  assert.equal(ctx.__time12('12:52'), '12:52');
  assert.equal(ctx.__time12('00:05'), '00:05');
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

test('v120: no automatic motion permission on home, explicit Qibla gesture only', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.match(html, /<div class="nx-hero" id="nxHero">/);
  assert.doesNotMatch(html, /nxHeroTap|nxSetHeroQibla|aria-pressed="false" aria-label="تفعيل وضع القبلة على القوس"/);
  assert.doesNotMatch(app, /nxHeroTap|nxSetHeroQibla|nxHeroQiblaHint/);
  assert.match(app, /function nxHeroAutoQibla\(\)\{\s*if\(nxCompassHandler \|\| !nxCompassSupported\(\)\) return;\s*if\(!nxCompassNeedsPermission\(\)\)\{ nxCompassRememberChoice\('granted'\); nxCompassStart\(true\); return; \}/);
  // v145 : autorisation boussole une seule fois, mémorisée localStorage, auto au retour
  assert.match(app, /localStorage\.setItem\('qurani_compass_choice', v\)/);
  assert.match(app, /nxCompassSessionChoice\(\) === 'granted'[\s\S]*?nxEnableCompass\(true\)/);
  assert.match(app, /const active = !!nxCompassHandler \|\| nxCompassSessionChoice\(\) === 'granted';/);
  // v120 : aucun requestPermission automatique (accueil/premier toucher), un seul appel dans le geste explicite
  assert.doesNotMatch(app, /addEventListener\('pointerdown', ask/);
  assert.equal((app.match(/DeviceOrientationEvent\.requestPermission\(\)/g) || []).length, 1);
  assert.match(app, /function nxEnableCompass\(silent\)\{[\s\S]*?DeviceOrientationEvent\.requestPermission\(\)/);
  assert.match(app, /qurani_compass_choice/);
  assert.match(app, /nxMaybeStartLocationWatch\(\);\s*nxHeroAutoQibla\(\);\s*nxSyncSchedules\(true\);/);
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
  const html = readPageSource();
  const app = readAppSource();
  assert.doesNotMatch(app, /تم تحديد موقعك/);
  assert.match(app, /nxApplyPosition\(r\.lat, r\.lon, r\.altitude, r\.accuracy, true, \{ at:r\.at \}\);\s*nxStartLocationWatch\(\);/);
  assert.doesNotMatch(html, /ورش عن نافع • 604 صفحة • ثلاث نسخ/);
  assert.match(html, /<div><h3>المصحف<\/h3><\/div>/);
  const heroMood = html.match(/<span class="nx-hero-mood" id="nxHomeMood">[^<]*<\/span>/);
  assert.ok(heroMood);
  assert.doesNotMatch(app, /nxHomeMood[^\n]*انعطف|انعطف[^\n]*nxHomeMood/);
});

test('header stays compact on secondary pages and only opens by a downward drag on the header zone (v64)', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const app = readAppSource();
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

test('v94: GPS haute précision multi-lectures, transparence, horaires de référence', async () => {
  const html = readPageSource();
  const app = readAppSource();
  const cfgSrc = fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v115'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v115';"));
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
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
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
