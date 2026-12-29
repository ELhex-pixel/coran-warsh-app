/* Tests v101 : organisation complète (modules, lecteur unique, écrans,
   recherche globale, favoris, réglages par rubriques). */
const { test, assert, fs, vm, readAppSource, readPageSource } = require('./helpers.cjs');

function loadScreensContext(){
  const els = {};
  const el = (id)=>({ id, style:{ setProperty(){} },
    classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false },
    setAttribute(){}, removeAttribute(){}, addEventListener(){},
    querySelector:()=>el('q'), querySelectorAll:()=>[], textContent:'', innerHTML:'', dataset:{} });
  const context = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    n:(v)=>String(v), state:{ nx:{ favs:[] } }, saveState(){}, showToast(){},
    document:{ getElementById:(id)=>els[id] || (els[id] = el(id)),
      querySelector:()=>el('q'), querySelectorAll:()=>[], addEventListener(){},
      body:el('body'), documentElement:el('html'), createElement:()=>el('c') },
    navigator:{}, fetch:()=>new Promise(()=>{}), localStorage:{ getItem:()=>null, setItem(){} }
  };
  context.window = context;
  context.window.QuranInteraction = require('../interaction-logic.js');
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8'), context);
  vm.runInContext(readAppSource(), context);
  vm.runInContext("globalThis.SURAHS = Array.from({length:114},(_,i)=>[1,'سورة'+(i+1)]); SURAHS[35]=[440,'يس']; SURAHS[0]=[1,'الفاتحة'];", context);
  return { context, els };
}

test('v101: code découpé en modules js/* chargés dans l\'ordre, sans app-new.js ni script inline', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  const modules = ['js/core.js','js/prayer.js','js/content.js','js/game.js','js/home.js','js/reciters.js','js/readers.js','js/reader-image.js','js/screens.js','js/app-core.js'];
  let last = -1;
  for(const m of modules){
    assert.ok(fs.existsSync(require.resolve('../' + m)), m + ' existe');
    const at = html.indexOf('<script src="' + m + '"></script>');
    assert.ok(at > last, m + ' chargé dans l\'ordre');
    last = at;
    assert.ok(sw.includes("'./" + m + "'"), m + ' dans le cache du service worker');
  }
  assert.ok(!html.includes('app-new.js'), 'plus de app-new.js');
  assert.ok(!fs.existsSync(require.resolve('../index.html').replace('index.html', 'app-new.js')), 'app-new.js supprimé');
  assert.ok(!/<script>\s*\nconst JUZ_START/.test(html), 'plus de script inline historique');
});

test('v101: lecteur texte unique factorisé, alias Warsh/Hafs conservés', () => {
  const app = readAppSource();
  assert.equal((app.match(/function nxMakeTextReader\(cfg\)/g) || []).length, 1);
  assert.ok(app.includes('const NX_WARSH_READER = nxMakeTextReader({'));
  assert.ok(app.includes('const NX_HAFS_READER = nxMakeTextReader({'));
  for(const fn of ['nxWarshOpen','nxHafsOpen','nxWarshTiming','nxHafsTiming','nxWarshAudioStop','nxHafsAudioStop','nxWarshHifzToggle','nxHafsHifzToggle','nxWarshRepStep','nxHafsRepStep']){
    assert.ok(new RegExp('function ' + fn + '\\(\\.\\.\\.a\\)').test(app), fn + ' alias');
  }
  const { context } = loadScreensContext();
  assert.equal(vm.runInContext('NX_WARSH_READER.cfg.dom + "/" + NX_HAFS_READER.cfg.dom', context), 'nxWarsh/nxHafs');
  assert.equal(vm.runInContext('nxWarshReadId()', context), 14);
  assert.equal(vm.runInContext('nxHafsReadId()', context), 123);
  assert.equal(vm.runInContext('nxWarshTimingAyah([{a:1,s:0,e:5},{a:2,s:5,e:9}],6)', context), 2);
  assert.equal(vm.runInContext('nxHafsTimingAyah([{a:1,s:0,e:5},{a:2,s:5,e:9}],6)', context), 2);
});

test('v103: barre de navigation 5 onglets الرئيسية/وردي/الرحلة/المحتوى/القائمة', () => {
  const html = readPageSource();
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const tabs = [...html.matchAll(/<button class="tab[^"]*" data-tab="([a-z]+)"/g)].map(m=>m[1]);
  assert.deepEqual(tabs, ['home','ward','journey','content','menu']);
  for(const label of ['الرئيسية','وردي','الرحلة','المحتوى','القائمة']){
    assert.ok(html.includes('<span class="tab-label">' + label + '</span>'), label);
  }
  assert.match(css, /body\.nx \.tab\{[^}]*min-height:64px/); // ≥ 44px
  assert.match(css, /body\.nx \.tabs\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.match(css, /body\.nx main\{[^}]*padding:16px 16px calc\(104px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /\.nx-qp\{[^}]*bottom:calc\(100px \+ env\(safe-area-inset-bottom\)\)/); // mini-lecteur au-dessus
  const { context } = loadScreensContext();
  assert.equal(vm.runInContext("[nxTabForSection('homeNew'),nxTabForSection('mushaf'),nxTabForSection('warshHome'),nxTabForSection('journey'),nxTabForSection('prayers'),nxTabForSection('home'),nxTabForSection('content'),nxTabForSection('quiz'),nxTabForSection('settings'),nxTabForSection('search')].join('/')", context),
    'home/menu/menu/journey/menu/ward/content/menu/menu/menu');
  assert.ok(app.includes("if(id === 'home') return 'ward';"));
});

test('v101: accueil avec recherche, favoris et grandes cartes, aucune section perdue', () => {
  const html = readPageSource();
  for(const marker of ['class="nx-home-search" onclick="nxOpenSearch()"', 'id="homeFavs"', 'class="nx-home-grid"',
    "onclick=\"nxGo('mushaf')\"", 'onclick="nxOpenJourney()"', "onclick=\"nxGo('prayers')\"",
    "onclick=\"nxGo('content',{view:'adhkar'})\"", "onclick=\"showTab('home')\"", 'onclick="nxOpenQuiz()"',
    'id="homeProgCard"', 'id="homeJourneyEntry"', 'id="homeLiveBand"']){
    assert.ok(html.includes(marker), marker);
  }
  assert.ok(!html.includes('nx-home-card-ic'), 'v103 : pas d\'icônes sur les grandes cartes');
  assert.ok(html.indexOf('id="homeProgCard"') > html.indexOf('id="homeLiveBand"'), 'تقدم الحفظ tout en bas de l\'accueil');
  // القائمة regroupe les sections restantes (الصلاة et المصحف inclus)
  for(const marker of ['<h2>القائمة</h2>', '<h3>وردي</h3>', '<h3>رحلة الأجزاء</h3>', '<h3>الاختبار</h3>', '<h3>البحث</h3>', '<h3>المحتوى</h3>', '<h3>الأذكار</h3>', '<h3>السبحة</h3>', '<h3>البث المباشر</h3>']){
    assert.ok(html.includes(marker), marker);
  }
});

test('v101: réglages par rubriques repliables, aucun réglage perdu', () => {
  const html = readPageSource();
  for(const group of ['🎯 الهدف والمتابعة','🕌 الصلاة والموقع','🔊 الصوت','🎨 العرض','⏰ التذكير اليومي','💾 النسخ الاحتياطي','📴 بدون إنترنت']){
    assert.ok(html.includes('<summary>' + group + '</summary>'), group);
  }
  for(const id of ['dailyHifdh','dailyNear','dailyFar','startPage','showTilawa','showHifdh','darkModeToggle','reminderOn','reminderTime','importFile','cachePagesStatus','nxOfflineManager']){
    assert.ok(html.includes('id="' + id + '"'), id + ' conservé');
  }
  for(const fn of ['saveSettings()','saveReminder()','exportData()','cacheAllPages()','resetAll()','nxOpenPrayerMenu()','nxAudioRateCycle()']){
    assert.ok(html.includes(fn), fn);
  }
});

test('v101: recherche globale sourates/récitateurs/contenu/texte Warsh, tolérante aux diacritiques', () => {
  const html = readPageSource();
  assert.ok(html.includes('<section class="section" id="search"'));
  assert.ok(html.includes('id="nxSearchInput"'));
  const { context, els } = loadScreensContext();
  assert.equal(vm.runInContext("nxNormAr('سُورَةُ الْفَاتِحَة')", context), 'سوره الفاتحه');
  assert.deepEqual(JSON.parse(vm.runInContext("JSON.stringify(nxSearchSurahs(nxNormAr('يس')))", context)), [{ no:36, name:'يس' }]);
  assert.deepEqual(JSON.parse(vm.runInContext("JSON.stringify(nxSearchSurahs('36'))", context)), [{ no:36, name:'يس' }]);
  const rec = JSON.parse(vm.runInContext("JSON.stringify(nxSearchReciters(nxNormAr('العفاسي')))", context));
  assert.equal(rec.length, 1); assert.equal(rec[0].kind, 'hafs'); assert.equal(rec[0].id, 123);
  vm.runInContext("nxSearchRun('يس')", context);
  assert.ok(els['nxSearchResults'].innerHTML.includes('nxWarshOpen(36)'), 'résultat sourate tapable');
  assert.ok(els['nxSearchResults'].innerHTML.includes('nx-fav-star'), 'étoile favori dans les résultats');
});

test('v101: favoris épinglés (sourates/récitateurs/textes), aucun par défaut, favoris d\'abord', () => {
  const { context, els } = loadScreensContext();
  assert.equal(vm.runInContext('state.nx.favs.length', context), 0);
  vm.runInContext("state.nx.favs = ['surah:36','reciter:hafs:123']", context);
  assert.equal(vm.runInContext("nxFavFirst([{id:'a'},{id:'surah:36'}],x=>x.id).map(x=>x.id).join(',')", context), 'surah:36,a');
  vm.runInContext('nxRenderHomeFavs()', context);
  assert.ok(els['homeFavs'].innerHTML.includes('⭐ المفضلة'));
  assert.ok(els['homeFavs'].innerHTML.includes('nxWarshOpen(36)'));
  assert.ok(els['homeFavs'].innerHTML.includes('مشاري العفاسي'));
  const app = readAppSource();
  assert.ok(app.includes("nxFavFirst(items.slice(), it=>it.id)"), 'contenu : favoris d\'abord');
  assert.ok(app.includes("'reciter:warsh:' + x.r.id"), 'récitateurs ورش : favoris d\'abord');
  assert.ok(app.includes("'reciter:hafs:' + r.id"), 'récitateurs حفص : favoris d\'abord');
  assert.ok(app.includes("'surah:' + s.no"), 'index des sourates : favoris d\'abord');
  const html = readPageSource();
  assert.ok(html.includes('id="nxWarshFav"') && html.includes('id="nxHafsFav"'), 'étoile dans les lecteurs');
});
