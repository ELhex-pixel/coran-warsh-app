/* Tests المصاحف : lecteurs texte/image, récitateurs (v101 : rangés par domaine, assertions inchangées). */
const { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer } = require('./helpers.cjs');

test('Mushaf swipe changes pages only when unzoomed and respects page bounds', () => {
  assert.equal(pageFromSwipe(40, 60, 1), 41);
  assert.equal(pageFromSwipe(40, -60, 1), 39);
  assert.equal(pageFromSwipe(40, -60, 1.5), null);
  assert.equal(pageFromSwipe(40, 20, 1), null);
  assert.equal(pageFromSwipe(1, -60, 1), 1);
  assert.equal(pageFromSwipe(604, 60, 1), 604);
});

test('all Mushaf editions open in an immersive full-screen viewer with controls shown on tap', () => {
  const html = readPageSource();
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

test('install branding uses قرآني and the Mushaf has a refined page frame', () => {
  const html = readPageSource();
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

test('the three mushaf cards open the chosen mushaf directly and keep the وردي tab active', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  for(const kind of ['asbahani', 'tajwid', 'shatibiyya']){
    assert.ok(html.includes('class="nx-ward-mushaf" data-mushaf="' + kind + '" onclick="nxOpenMushaf(\'' + kind + '\')"'), 'ward card ' + kind);
    assert.ok(css.includes('.nx-ward-mushaf.active{'));
  }
  assert.match(css, /\.nx-ward-mushafs\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:10px\}/);
  assert.match(app, /function nxOpenMushaf\(kind\)\{\s*if\(kind && MUSHAFS\[kind\] && state\.settings\.mushaf !== kind\)\{\s*state\.settings\.mushaf = kind;\s*saveState\(\);\s*syncMushafUI\(\);\s*\}\s*nxGo\('mushaf'\);\s*\}/);
  assert.match(html, /if\(target==='home' \|\| target==='homeNew'\)\{ renderTodayPlan\(\); renderReviewPlan\(\); renderBookmarks\(\); syncMushafUI\(\); if\(typeof nxHeroAutoQibla==='function'\) nxHeroAutoQibla\(\); \}/);
});

test('mushaf block lists the 17 Warsh reciters with an integrated streaming player (v68)', () => {
  const html = readPageSource();
  const app = readAppSource();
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
  const html = readPageSource();
  const app = readAppSource();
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
  assert.match(app, /const dataUrl = Prof\(\)\.data;\n\s*S\.loadP = fetch\(dataUrl\)/);
  assert.match(app, /'<span role="button" tabindex="0" class="nx-ayah" data-aya="' \+ Number\(v\.aya_no\) \+ '" aria-pressed="false" onclick="' \+ cfg\.dom \+ 'Pick\(' \+ Number\(v\.aya_no\) \+ '\)" onkeydown="' \+ cfg\.dom \+ 'AyahKey\(event,' \+ Number\(v\.aya_no\) \+ '\)">' \+ nxEsc\(v\.aya_text\) \+ '<\/span>'/);
  assert.ok(!/aya_text\s*\.\s*(replace|trim|normalize|slice|substring|toUpperCase)/.test(app));
  assert.match(app, /if\(!s\)\{ s = \{no, name: String\(v\[cfg\.fName\] \|\| ''\)\.trim\(\), ayat: \[\]\}; map\.set\(no, s\); \}/);
  assert.match(app, /s\.count = s\.ayat\.length;/);
  assert.match(app, /s\.firstPage = String\(s\.ayat\[0\]\.page\);/);
  assert.match(app, /function Meta\(s\)\{[\s\S]*?return s\.count \+ ' آية • ' \+ pages;/);
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'), app.indexOf('function nxHafsOpenRec('));
  assert.ok(!/SURAHS/.test(v69), 'Warsh reader must not reuse the Hafs SURAHS table');
  for(const fn of ['nxWarshLoad', 'nxWarshOpen', 'nxWarshShow', 'nxWarshPick', 'nxWarshAyahKey', 'nxWarshStepAya', 'nxWarshCopy', 'nxWarshStep', 'nxWarshStepFont', 'nxWarshIndexToggle', 'nxWarshPickSura', 'nxWarshClose', 'nxWarshRenderIndex', 'nxWarshMeta']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(v69), fn + ' should exist');
  }
  assert.ok(app.includes(`'<div class="' + cfg.css + '-text" id="' + cfg.dom + 'Text" lang="ar" dir="rtl">'`));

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
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');

  assert.ok(app.includes("const NX_READER_TIMING_API = 'https://www.mp3quran.net/api/v3/ayat_timing';"));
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

  assert.ok(app.includes("const url = NX_READER_TIMING_API + '?surah=' + Number(surah) + '&read=' + Number(readId);"));
  assert.ok(app.includes('const list = (Array.isArray(data) ? data : [])'));
  assert.match(app, /\.filter\(x=>x\.a >= 1 && isFinite\(x\.s\) && isFinite\(x\.e\)\)/);
  assert.ok(app.includes("a.src = ReadUrl(r, no);") && app.includes("return r.server + String(no).padStart(3, '0') + '.mp3';"));
  for(const fn of ['nxWarshReadById', 'nxWarshReadId', 'nxWarshReadHasSurah', 'nxWarshReadNextSurah', 'nxWarshTiming', 'nxWarshTimingAyah', 'nxWarshAudioEl', 'nxWarshAudioSeekTo', 'nxWarshAudioMeta', 'nxWarshAudioPaintTime', 'nxWarshAudioPaintState', 'nxWarshRecAyah', 'nxWarshAudioTick', 'nxWarshAudioLoad', 'nxWarshAudioToggle', 'nxWarshAudioStop', 'nxWarshAudioEnded', 'nxWarshAudioOnShow', 'nxWarshAudioFollow', 'nxWarshAudioSeekEv', 'nxWarshReadsRender', 'nxWarshReadsOpen', 'nxWarshReadsClose', 'nxWarshPickRead', 'nxWarshMediaSet', 'nxWarshMediaSession']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.match(app, /function Show\(no, opts\)\{/);
  assert.ok(app.includes('    AudioOnShow(s.no, opts);'));
  assert.ok(app.includes('    AudioFollow(no);'));
  assert.ok(app.includes("if(rd && !rd.classList.contains('hidden')){ ReadsClose(); return; }"));
  assert.ok(app.includes('    S.sel = 0;\n    AudioStop();\n    ReadsClose();\n    RepClose();\n  }'));
  assert.ok(app.includes('  if(nxQCur && nxQAudio && !nxQAudio.paused) nxQuranStop();'));
  assert.ok(app.includes("if(next){ Show(next, {autoplay: true}); return; }"));
  assert.ok(app.includes("if(!AudioLoad(readId, no, wantPlay, 0)) AudioStop();"));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'), app.indexOf('function nxHafsOpenRec('));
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
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  for(const fn of ['nxWarshAudioResume', 'nxWarshAbTick', 'nxWarshAbMark', 'nxWarshAbPaint', 'nxWarshRepBounds', 'nxWarshRepPaint', 'nxWarshRepOpen', 'nxWarshRepClose', 'nxWarshRepStep', 'nxWarshRepStart', 'nxWarshRepToggle']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  // v101 : état du lecteur unique (factory nxMakeTextReader), alias nxWA exposé
  assert.ok(app.includes('A: { read: 0, surah: 0, loaded: false, loading: false, timing: null, cur: 0, pendingSeek: null, startAya: 0, ab: null }'));
  assert.ok(app.includes('rep: { a: 1, b: 1, n: 3 }'));
  assert.ok(app.includes('if(S.A.ab) AbTick(a);'));
  assert.ok(app.includes('    S.A.startAya = Number(startAya) > 0 ? Number(startAya) : 0;\n    S.A.ab = null;'));
  assert.ok(app.includes('    AudioOnShow(s.no, opts);'));
  assert.ok(app.includes("    const rp = document.getElementById(cfg.dom + 'Rep');\n    if(rp && !rp.classList.contains('hidden')){ RepClose(); return; }"));
  assert.ok(app.includes('    if(!S.A.loaded || S.A.surah !== surah || S.A.read !== readId){\n      if(!AudioLoad(readId, surah, true, no)) AudioStop();\n      return;\n    }'));
  assert.ok(app.includes('    if(S.A.ab && (no < S.A.ab.a || no > S.A.ab.b)){ S.A.ab = null; AbPaint(); }'));
  assert.ok(app.includes('    AudioResume();\n  }'));
  assert.ok(app.includes('    S.sel = 0;\n    AudioStop();\n    ReadsClose();\n    RepClose();\n  }'));
  assert.ok(app.includes('function RepStep(which, d){'));
  assert.ok(app.includes("    if(which === 'n') S.rep.n = Math.max(1, Math.min(20, S.rep.n + d));"));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'), app.indexOf('function nxHafsOpenRec('));
  assert.ok(!/SURAHS/.test(v69), 'Warsh reader must not reuse the Hafs SURAHS table');
  const ov = html.slice(html.indexOf('<div class="nx-warsh hidden" id="nxWarsh"'), html.indexOf('<input type="file" id="nxAvatarFile"'));
  for(const marker of ['id="nxWarshApAb"', 'id="nxWarshApRep"', 'onclick="nxWarshRepOpen()"', 'id="nxWarshRep"', 'id="nxWarshRepSura"', 'id="nxWarshRepA"', 'id="nxWarshRepB"', 'id="nxWarshRepN"', 'id="nxWarshRepInfo"', 'id="nxWarshRepGo"', 'onclick="nxWarshRepToggle()"', "onclick=\"nxWarshRepStep('a',-1)\"", "onclick=\"nxWarshRepStep('b',1)\"", "onclick=\"nxWarshRepStep('n',-1)\"", 'onclick="nxWarshRepClose()"']){
    assert.ok(ov.includes(marker), 'reader repeat markup keeps ' + marker);
  }
  assert.ok(ov.indexOf('id="nxWarshRep"') > ov.indexOf('id="nxWarshReads"'));
  for(const cls of ['.nx-warsh-ap-ab{', '.nx-warsh-ap-rep{', '.nx-warsh-ap-rep.is-on{', '.nx-warsh-text .nx-ayah.is-ab{', 'body.nx.dark .nx-warsh-text .nx-ayah.is-ab{', '.nx-warsh-rep-body{', '.nx-warsh-rep-row{', '.nx-warsh-step-btn{', '.nx-warsh-step-val{', '.nx-warsh-rep-info{', '.nx-warsh-rep-go{', '.nx-warsh-rep-go.is-stop{']){
    assert.ok(css.includes(cls), 'CSS should define ' + cls);
  }
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n').includes("CACHE_NAME = 'quran-program-v101'"));
});

test('Warsh chyoukh get their own ورش section and Hafs ships the same text mushaf with 24 reads and timings (v72)', () => {
  const crypto = require('node:crypto');
  const html = readPageSource();
  const app = readAppSource();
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
  assert.ok(app.includes("  if(id === 'journey') return 'journey';")); // v101 : الرحلة onglet propre
  assert.ok(app.includes("  if(id === 'mushaf' || id === 'warshHome' || id === 'hafsHome') return 'mushaf';"));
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
  assert.ok(app.includes('dataUrl: NX_HAFS_DATA_URL') && app.includes('S.loadP = fetch(dataUrl)'));
  assert.ok(app.includes("fSura: 'sora'") && app.includes('const no = Number(v[cfg.fSura]);'));
  assert.ok(app.includes("fName: 'sora_name_ar'"));
  assert.ok(app.includes("document.getElementById(cfg.dom + 'Title').textContent = 'سورة ' + s.name;"));
  assert.ok(app.includes("riwaya: 'رواية حفص عن عاصم'") && app.includes("Meta(s) + ' — ' + Prof().riwaya"));
  for(const fn of ['nxHafsFontSize', 'nxHafsApplyFont', 'nxHafsStepFont', 'nxHafsLoad', 'nxHafsSuraByNo', 'nxHafsMeta', 'nxHafsSetState', 'nxHafsKey', 'nxHafsOpen', 'nxHafsShow', 'nxHafsBar', 'nxHafsPick', 'nxHafsAyahKey', 'nxHafsStepAya', 'nxHafsCopy', 'nxHafsStep', 'nxHafsPaintNav', 'nxHafsRenderIndex', 'nxHafsMarkIndex', 'nxHafsIndexToggle', 'nxHafsIndexClose', 'nxHafsPickSura', 'nxHafsClose', 'nxHafsReadById', 'nxHafsReadId', 'nxHafsReadHasSurah', 'nxHafsReadNextSurah', 'nxHafsSuraName', 'nxHafsTiming', 'nxHafsTimingAyah', 'nxHafsAudioEl', 'nxHafsAudioSeekTo', 'nxHafsAudioMeta', 'nxHafsAudioPaintTime', 'nxHafsAudioPaintState', 'nxHafsRecAyah', 'nxHafsAudioTick', 'nxHafsAudioLoad', 'nxHafsAudioToggle', 'nxHafsAudioStop', 'nxHafsAudioEnded', 'nxHafsAudioOnShow', 'nxHafsAudioFollow', 'nxHafsAudioSeekEv', 'nxHafsReadsRender', 'nxHafsReadsOpen', 'nxHafsReadsClose', 'nxHafsPickRead', 'nxHafsMediaSet', 'nxHafsMediaSession', 'nxHafsAudioResume', 'nxHafsAbTick', 'nxHafsAbMark', 'nxHafsAbPaint', 'nxHafsRepBounds', 'nxHafsRepPaint', 'nxHafsRepOpen', 'nxHafsRepClose', 'nxHafsRepStep', 'nxHafsRepStart', 'nxHafsRepToggle', 'nxHafsReciterSub', 'nxHafsRecitersRender', 'nxHafsOpenRec']){
    assert.ok(new RegExp('function ' + fn + '\\(').test(app), fn + ' should exist');
  }
  assert.ok(app.includes('const NX_HAFS_TIMING_API = NX_READER_TIMING_API;'));
  assert.ok(app.includes('nxHA: { get: ()=>NX_HAFS_READER.S.A }'));
  assert.ok(app.includes('rep: { a: 1, b: 1, n: 3 }'));
  assert.ok(app.includes('    S.A.ab = null;'));
  assert.ok(app.includes('if(NX_HAFS_READER.S.A.loaded) NX_HAFS_READER.AudioStop();'));
  assert.ok(app.includes('if(NX_WARSH_READER.S.A.loaded) NX_WARSH_READER.AudioStop();'));
  assert.ok(app.includes('if(S.A.ab) AbTick(a);'));
  const v69 = app.slice(app.indexOf('const NX_WARSH_DATA_URL'), app.indexOf('function nxHafsOpenRec('));
  assert.ok(!/SURAHS/.test(v69), 'Warsh + Hafs readers must not reuse the Hafs SURAHS table');
  // v101 : plus de clone حفص, un lecteur unique instancié deux fois
  assert.equal((app.match(/function nxMakeTextReader\(cfg\)/g) || []).length, 1);
  assert.ok(app.includes("fSura: 'sora'") && app.includes("fSura: 'sura_no'"));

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
  assert.ok(app.includes("a.src = ReadUrl(r, no);") && app.includes("return r.server + String(no).padStart(3, '0') + '.mp3';"));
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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Mushaf index tabs (سور / أجزاء / أحزاب / صفحات) and memorization repeat per ayah for ورش and حفص (v73)', () => {
  const html = readPageSource();
  const app = readAppSource();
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
  // v101 : état d'index et de حفظ dans la factory, une instance par riwaya
  assert.ok(app.includes("ix: 'sura', ixData: null"));
  assert.ok(app.includes("key: 'warsh', dom: 'nxWarsh'") && app.includes("key: 'hafs', dom: 'nxHafs'"));
  assert.ok(app.includes('hifz: { n: 3, p: 2 }'));
  assert.ok(app.includes('hifz: { n: 3, p: 2 }'));
  assert.ok(app.includes('hf: null,'));
  assert.ok(app.includes("hifzKey: 'warshHifz'") && app.includes('state.nx[cfg.hifzKey] = { n: S.hifz.n, p: S.hifz.p };'));
  assert.ok(app.includes("hifzKey: 'hafsHifz'"));
  // v101 : une seule implémentation pour les deux riwayas (plus de clone)
  assert.ok(app.includes('      if(S.A.ab) AbTick(a);\n      else if(S.hf) HifzTick(a);'));
  assert.ok(app.includes("    if(S.hf) HifzReset(no);\n    if(S.A.timing){"));
  assert.equal((app.match(/function nxMakeTextReader\(cfg\)/g) || []).length, 1, 'un seul lecteur factorisé (v101)');
  assert.ok(app.includes('const NX_WARSH_READER = nxMakeTextReader({') && app.includes('const NX_HAFS_READER = nxMakeTextReader({'));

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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Reciters grids note removed and version v74', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(!html.includes('nx-rec-note'), 'note markup removed from index.html');
  assert.ok(!html.includes('اختر قارئاً ثم السورة للاستماع'), 'reciters note phrase removed');
  assert.ok(!css.includes('.nx-rec-note'), 'unused .nx-rec-note CSS rule removed');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Carte المصحف — ورش وحفص moved from وردي to the accueil between وردك الآن and تقدم الحفظ (v75)', () => {
  const html = readPageSource();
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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Photos des réciteurs dans les cartes de شيوخ (v76)', () => {
  const path = require('path');
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();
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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Icône de secours masquée quand la photo du réciteur est affichée (v77)', () => {
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();
  assert.ok(app.includes("class=\"nx-rec-ic' + (slug ? ' has-photo' : '') + '\" aria-hidden=\"true\">"), 'has-photo posé quand un slug existe');
  assert.ok(app.includes("onerror=\"this.parentNode.classList.remove(\\'has-photo\\');this.remove()\""), 'échec image → icône de secours réaffichée');
  assert.ok(css.includes('.nx-rec-ic.has-photo .ic{display:none}'), 'icône masquée sous la photo');
  assert.ok(css.includes('.nx-rec-ic.has-photo{background:transparent}'), 'fond doré retiré sous la photo');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Réciteurs par mushaf dans l\'écran المصحف (v78)', () => {
  const path = require('path');
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();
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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Trois مصاحف نصية : الأصبهاني / التجويد الملون / الشاطبية dans le lecteur #nxWarsh (v79)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();
  assert.ok(app.includes("const NX_ASBAHANI_DATA_URL = 'asbahani/data/asbahaniData_v1.json';"), 'data الأصبهاني');
  const profiles = app.slice(app.indexOf('const NX_READER_PROFILES = {'), app.indexOf('let nxWarshProfile'));
  for (const kind of ['warsh', 'shatibiyya', 'tajwid', 'asbahani']) assert.ok(profiles.includes(kind + ':'), 'profil ' + kind);
  assert.ok(profiles.includes("reads: nxReadsForMushaf('shatibiyya')"), '5 réciteurs الشاطبية');
  assert.ok(profiles.includes("reads: nxReadsForMushaf('tajwid')"), '5 réciteurs التجويد الملون');
  assert.ok(profiles.includes("reads: nxReadsForMushaf('asbahani')"), '5 réciteurs الأصبهاني');
  assert.ok(profiles.includes("font: 'is-asbahani'"), 'classe police الأصبهاني');
  assert.ok(app.includes('function nxWarshSetProfile(...a){ return NX_WARSH_READER.SetProfile(...a); }'), 'changement de profil (alias v101)');
  assert.ok(app.includes('function ProfReads(){ return Prof().reads; }'), 'lecture des réciteurs par profil (factory v101)');
  assert.ok(app.includes('function nxWarshOpenMushaf(){'), 'ouverture depuis l\'écran المصحف');
  assert.ok(app.includes('nxWarshOpen(0, {profile: k});'), 'profil du mushaf choisi');
  assert.ok(app.includes('if(r && r.noTiming) return Promise.resolve([]);'), 'way2quran sans توقيت');
  assert.ok(!app.includes('function nxWarshReadById(id){ return NX_WARSH_AUDIO_READS.find'), 'recherche par profil');
  assert.ok(app.includes("document.getElementById(cfg.dom + 'Sub').textContent = Meta(s) + ' — ' + Prof().riwaya;"), 'sous-titre par profil');
  assert.ok(app.includes('album: Prof().album'), 'album par profil');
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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Chip قراءة dans les contrôles plein écran du mushaf (v80)', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const checks = html.slice(html.indexOf('function renderMushafChecks(){'), html.indexOf('function prevPage(){'));
  assert.ok(checks.includes('class="check-chip mushaf-read-chip" onclick="nxWarshOpenMushaf()"'), 'chip قراءة ouvre le lecteur texte');
  assert.ok(checks.indexOf('mushaf-read-chip') < checks.indexOf('mushaf-listen-chip'), 'chip قراءة avant استماع');
  assert.ok(css.includes('body.nx.mushaf-fullscreen .mushaf-fullscreen-checks .check-chip.mushaf-read-chip{'), 'style or du chip قراءة');
  assert.ok(html.includes('body.mushaf-fullscreen #mushafTextReaderBtn'), 'bouton flux masqué en plein écran');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Mushaf الأصبهاني big_mushaf : 604 pages, surlignage des آيات, توفيق الخزاعي (توقيت) et أحمد الحداد (آية بآية) (v81)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();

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
  assert.ok(app.includes('function TimingScale(r, list){') && app.includes('function ScaleTiming(){'), 'minutages الخزاعي mis à l\'échelle de la durée audio');
  assert.ok(app.includes("if(typeof nxAsbPause === 'function') nxAsbPause();"), 'pause du مشغّل quand un autre lecteur démarre');

  assert.ok(css.includes('.asb-hl{position:absolute;pointer-events:none;display:none;'), 'calque CSS');
  assert.ok(css.includes('.asb-box.is-on{'), 'آية active CSS');
  assert.ok(css.includes('body.mushaf-fullscreen #mushafViewer .asb-player{position:absolute;'), 'مشغّل en plein écran');
  assert.ok(css.includes('body.mushaf-fullscreen.asb-on #mushafViewer .mushaf-dock{bottom:calc(env(safe-area-inset-bottom, 0px) + 108px)}'), 'dock décalé au-dessus du مشغّل');

  assert.ok(sw.includes("const ASBAHANI_CACHE = 'quran-asbahani-v2';"), 'cache assets الأصبهاني v2');
  assert.ok(sw.includes('const isMushafImage = /\\/pages_(asbahani|shatibiyya|tajwid|tajwid_v2)\\/\\d{3}\\.(webp|jpg)$/.test(url.pathname);'), 'regex pages jpg/webp');
  assert.ok(sw.includes('/\\/pages_asbahani\\/\\d{3}\\.webp$/.test(new URL(r.url).pathname)'), 'purge des anciens webp');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Mushaf الشاطبية (ورش، طريق الأزرق) big_mushaf azraq : 604 pages, surlignage, minutages, 9 récitateurs fusionnés, même مشغّل (v82)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();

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
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Mushaf التجويد الملون (mushaf-warsh-webp) : 604 pages webp, même مشغّل, شيوخ azraq, sans surlignage (v83)', () => {
  const path = require('path');
  const root = path.dirname(require.resolve('../index.html'));
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();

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

  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v101'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v101'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v101';"));
});

test('Mushaf plein écran plein cadre, dock de changement de مصحف et مشغّل منظم (v85)', () => {
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const app = readAppSource();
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
  const app = readAppSource();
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
