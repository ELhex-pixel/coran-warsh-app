/* Tests v108/v109 : langues d'interface arabe / français / anglais.
   Arabe par défaut, aucun choix forcé ; français/anglais en option dans
   les paramètres et القائمة ← اللغة ; contenu religieux jamais traduit. */
const { test, assert, fs, vm } = require('./helpers.cjs');
const path = require('path');
const root = path.join(__dirname, '..');

function loadI18n(savedLang) {
  const store = {};
  if (savedLang) store.qurani_lang = savedLang;
  const context = {
    console,
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); }
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
    MutationObserver: class { observe() {} disconnect() {} },
    document: {
      documentElement: {},
      body: { classList: { toggle() {} } },
      addEventListener() {},
      querySelectorAll: () => [],
      createTreeWalker: () => ({ nextNode: () => null })
    }
  };
  context.window = context;
  vm.createContext(context);
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  vm.runInContext(src + '\nglobalThis.__api={get lang(){return nxLang},set:nxSetLang,t:nxTranslateString,dict:NX_I18N,skip:NX_I18N_SKIP};', context);
  return { api: context.__api, store, context };
}

test('v108/v109 : dictionnaire i18n fr/en, sélecteurs, arabe par défaut', () => {
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  const dict = JSON.parse(src.match(/const NX_I18N = (\{[\s\S]*?\});/)[1]);
  assert.ok(Object.keys(dict).length > 1400, 'plus de 1400 libellés traduits');
  for (const key of ['الرئيسية', 'وردي', 'الرحلة', 'المحتوى', 'القائمة', 'اللغة', 'البث المباشر', 'الصلاة', 'الإعدادات', 'البقرة']) {
    assert.ok(dict[key] && dict[key].fr && dict[key].en, key + ' traduit fr+en');
  }
  assert.match(src, /let nxLang = 'ar'/);
  assert.match(src, /function nxSetLang/);
  assert.match(src, /function nxOpenLangPicker/);
  assert.match(src, /document\.documentElement\.dir = lang === 'ar' \? 'rtl' : 'ltr'/);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('<script src="js/i18n.js"></script>'));
  assert.ok(html.includes('onclick="nxOpenLangPicker()"'), 'accès القائمة ← اللغة');
  assert.ok(html.includes('اللغة · Langue · Language'), 'libellé trilingue trouvable sans lire l\'arabe');
  const settings = html.slice(html.indexOf('id="settings"'));
  const order = ['data-nx-lang-btn="ar"', 'data-nx-lang-btn="fr"', 'data-nx-lang-btn="en"'].map(x => settings.indexOf(x));
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], 'sélecteur paramètres : العربية, Français, English');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./js/i18n.js'"), 'i18n précaché hors ligne');
});

test('i18n : défaut arabe, choix persisté, dir/lang, traductions clés', () => {
  const fresh = loadI18n(null);
  assert.equal(fresh.api.lang, 'ar', 'arabe par défaut, aucun choix forcé');
  assert.equal(fresh.api.t('الرئيسية'), 'الرئيسية', 'arabe inchangé');
  const fr = loadI18n('fr');
  assert.equal(fr.api.lang, 'fr', 'choix relu au rechargement');
  assert.equal(fr.api.t('الرئيسية'), 'Accueil');
  assert.equal(fr.api.t('سورة البقرة'), 'Sourate Al-Baqara');
  assert.equal(fr.api.t('الجزء 5'), 'Le juz 5');
  const en = loadI18n(null);
  en.api.set('en');
  assert.equal(en.store.qurani_lang, 'en', 'choix persisté (localStorage, PWA + WebView Android)');
  assert.equal(en.context.document.documentElement.lang, 'en');
  assert.equal(en.context.document.documentElement.dir, 'ltr');
  assert.equal(en.api.t('القائمة'), 'Menu');
  en.api.set('ar');
  assert.equal(en.context.document.documentElement.dir, 'rtl');
  assert.equal(en.api.t('القائمة'), 'القائمة', 'retour arabe intact');
});

test('i18n : contenu religieux exclu de la traduction', () => {
  const { api } = loadI18n('fr');
  for (const sel of ['[lang="ar"]', '.nx-dua-text', '.quiz-opt', '.nx-game-page-text', '.nx-game-choice']) {
    assert.ok(api.skip.includes(sel), 'zone exclue : ' + sel);
  }
  const longText = 'بسم الله الرحمن الرحيم ' + 'الحمد لله رب العالمين '.repeat(20);
  assert.equal(api.t(longText), longText, 'long texte religieux jamais substitué');
});

test('v110 : statut notifications honnête (iPhone Safari/standalone, refus, Android natif)', () => {
  const content = fs.readFileSync(path.join(root, 'js/content.js'), 'utf8');
  const fn = content.match(/function nxNotifStatusKind\(env\)\{[\s\S]*?\n\}/)[0];
  const kind = new Function(fn + '; return nxNotifStatusKind;')();
  assert.equal(kind({ supported: false, ios: true, standalone: false }), 'ios-safari');
  assert.equal(kind({ supported: false, ios: false, standalone: false }), 'unsupported');
  assert.equal(kind({ supported: true, permission: 'default', ios: true, standalone: true }), 'default');
  assert.equal(kind({ supported: true, permission: 'granted' }), 'granted');
  assert.equal(kind({ supported: true, permission: 'denied' }), 'denied');
  assert.equal(kind({ native: true, nativePermission: 'granted' }), 'native-granted');
  assert.equal(kind({ native: true, nativePermission: 'prompt' }), 'native-prompt');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="nxNotifStatus"'), 'ligne de statut visible');
  assert.ok(html.includes('onclick="nxEnableNotifications()"'), 'bouton تفعيل الإشعارات');
  assert.ok(html.includes('onclick="nxSendTestNotification()"'), 'bouton إشعار تجريبي');
  assert.match(content, /await Notification\.requestPermission\(\)/);
  assert.match(content, /reg\.showNotification\('قرآني'/);
  /* Plus de toast « activées » sans permission réelle dans nxSaveNotifSettings */
  const save = content.slice(content.indexOf('function nxSaveNotifSettings'), content.indexOf('function nxCheckPrayerAlerts'));
  assert.ok(save.includes("kind === 'granted'"), 'toast activées seulement si granted');
});

test('v111 : libellés courts, motifs dynamiques sans reste arabe, bouton mise à jour en coin', () => {
  const fr = loadI18n('fr');
  assert.equal(fr.api.t('وردي'), 'Mon wird');
  assert.equal(fr.api.t('الرحلة'), 'Voyage');
  assert.equal(fr.api.t('الحفظ'), 'Mémorisation');
  assert.equal(fr.api.t('المصحف'), 'Mushaf');
  assert.equal(fr.api.t('المواقيت'), 'Horaires');
  assert.equal(fr.api.t('الأذكار'), 'Adhkar');
  assert.equal(fr.api.t('القبلة'), 'Qibla');
  assert.equal(fr.api.t('السبحة'), 'Tasbih');
  assert.equal(fr.api.t('تبقى 2 دقيقة و 38 ثانية'), 'Reste 2 min 38 s');
  assert.equal(fr.api.t('تبقى 1 دقيقة و 7 ثانية'), 'Reste 1 min 07 s');
  assert.equal(fr.api.t('غداً، تبقى 3 ساعة و 5 دقيقة'), 'Demain, Reste 3 h 5 min');
  assert.equal(fr.api.t('الآية 7 من 7 في الصفحة'), 'Verset 7 sur 7');
  assert.equal(fr.api.t('العصر 2:47 م'), 'Asr 14:47');
  assert.equal(fr.api.t('22 رجب 1448 هـ'), '22 Rajab 1448 H');
  const en = loadI18n('en');
  assert.equal(en.api.t('وردي'), 'My wird');
  assert.equal(en.api.t('تبقى 2 دقيقة و 38 ثانية'), '2 min 38 s left');
  assert.equal(en.api.t('الآية 7 من 7 في الصفحة'), 'Verse 7 of 7');
  assert.equal(en.api.t('العصر 2:47 م'), 'Asr 2:47 PM');
  assert.equal(en.api.t('22 رجب 1448 هـ'), '22 Rajab 1448 AH');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const inner = html.slice(html.indexOf('nx-head-inner'), html.indexOf('id="nxHero"'));
  assert.ok(inner.includes('id="updateAppBtn"'), 'bouton mise à jour dans en-tête, coin inline-end');
  assert.ok(inner.includes('تحديث</button>'), 'libellé court تحديث');
  const css = fs.readFileSync(path.join(root, 'style-new.css'), 'utf8');
  assert.match(css, /\.nx-head-corner\{[^}]*inset-inline-end/);
  assert.ok(inner.includes('nx-head-corner') && inner.includes('id="saveInd"'), 'محفوظ rangé dans le coin avec la mise à jour');
  assert.match(css, /body\.nx \.tab-label\{[^}]*text-overflow:ellipsis/);
});

test('v113 : doua après chaque prière 10-15 min, plus de champ heure', () => {
  const content = fs.readFileSync(path.join(root, 'js/content.js'), 'utf8');
  const delayFn = content.match(/const NX_DUA_DELAY_MIN = \{[^}]*\};/)[0] +
    content.match(/function nxDuaDelayMin\(key\)\{[^}]*\}/)[0] +
    content.match(/function nxDuaIndexFor\(dayNumber, prayerIndex, count\)\{[\s\S]*?\n\}/)[0];
  const api = new Function(delayFn + '; return { nxDuaDelayMin, nxDuaIndexFor };')();
  for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const d = api.nxDuaDelayMin(k);
    assert.ok(d >= 10 && d <= 15, k + ' dans la fenêtre 10-15 : ' + d);
  }
  /* Rotation : 5 prières du même jour = 5 douas différentes (13 douas) */
  const idx = [0, 1, 2, 3, 4].map(i => api.nxDuaIndexFor(20000, i, 13));
  assert.equal(new Set(idx).size, 5, 'une doua différente par prière');
  assert.notEqual(api.nxDuaIndexFor(20000, 0, 13), api.nxDuaIndexFor(20001, 0, 13), 'rotation par jour');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!html.includes('nxNotifDuaTime'), 'champ heure supprimé');
  assert.ok(html.includes('دعاء بعد كل صلاة'), 'interrupteur renommé');
  assert.ok(content.includes("key: 'dua:' + it.key"), 'clés natives uniques par prière');
  assert.ok(content.includes("today + ':dua:' + p.key"), 'clé web jour+prière, pas de doublon');
  assert.ok(!content.includes('duaTime'), 'ancien réglage heure retiré du code');
});

test('v116 : aller-retour langue restaure l’arabe (bug captures YASS fr→ar)', () => {
  /* Reproduction : après fr→ar, l’interface restait française en RTL car
     l’original arabe était écrasé par le texte français affiché. */
  const store = {};
  const context = {
    console,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
    MutationObserver: class { observe() {} disconnect() {} },
    document: {
      documentElement: {}, title: '',
      body: { classList: { toggle() {} } },
      addEventListener() {}, querySelectorAll: () => [], getElementById: () => null,
      createTreeWalker: () => ({ nextNode: () => null })
    }
  };
  context.window = context;
  vm.createContext(context);
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  vm.runInContext(src + '\nglobalThis.__api={set:nxSetLang,node:nxI18nTranslateNode};', context);
  const api = context.__api;
  const text = { nodeType: 3, nodeValue: 'الرئيسية', parentElement: null };
  const dyn = { nodeType: 3, nodeValue: 'تبقى 1 ساعة و 34 دقيقة', parentElement: null };
  const attrs = { placeholder: 'ابحث عن سورة، قارئ، ذكر…', 'aria-label': 'الإعدادات' };
  const el = { nodeType: 1, parentElement: null, matches: () => false,
    hasAttribute: a => a in attrs, getAttribute: a => attrs[a], setAttribute: (a, v) => { attrs[a] = v; } };
  const applyAll = () => { api.node(text); api.node(dyn); api.node(el); };
  const expect = (home, countdown, ph, aria) => {
    assert.equal(text.nodeValue, home);
    assert.equal(dyn.nodeValue, countdown);
    assert.equal(attrs.placeholder, ph);
    assert.equal(attrs['aria-label'], aria);
  };
  applyAll(); expect('الرئيسية', 'تبقى 1 ساعة و 34 دقيقة', 'ابحث عن سورة، قارئ، ذكر…', 'الإعدادات');
  for (let round = 0; round < 2; round++) {
    api.set('fr'); applyAll();
    expect('Accueil', 'Reste 1 h 34 min', 'Rechercher une sourate, un récitateur, un dhikr…', 'Réglages');
    api.set('ar'); applyAll(); /* le bug : restait en français */
    expect('الرئيسية', 'تبقى 1 ساعة و 34 دقيقة', 'ابحث عن سورة، قارئ، ذكر…', 'الإعدادات');
    assert.equal(context.document.documentElement.dir, 'rtl');
    assert.equal(context.document.documentElement.lang, 'ar');
    api.set('en'); applyAll();
    expect('Home', '1 h 34 min left', 'Search a surah, reciter, dhikr…', 'Settings');
    api.set('fr'); applyAll(); /* fr→en et en→fr aussi */
    expect('Accueil', 'Reste 1 h 34 min', 'Rechercher une sourate, un récitateur, un dhikr…', 'Réglages');
    api.set('ar'); applyAll();
    expect('الرئيسية', 'تبقى 1 ساعة و 34 دقيقة', 'ابحث عن سورة، قارئ، ذكر…', 'الإعدادات');
  }
  /* L’app réécrit un compteur pendant le français : nouvel original suivi */
  api.set('fr'); applyAll();
  dyn.nodeValue = 'تبقى 2 دقيقة و 38 ثانية'; api.node(dyn);
  assert.equal(dyn.nodeValue, 'Reste 2 min 38 s');
  api.set('ar'); api.node(dyn);
  assert.equal(dyn.nodeValue, 'تبقى 2 دقيقة و 38 ثانية', 'retour arabe du compteur réécrit');
  assert.equal(store.qurani_lang, 'ar', 'choix persisté sans réinstallation');
});

test('v117 : changement de langue = rechargement contrôlé (bug YASS en→ar, écrans dynamiques)', () => {
  /* Cause prouvée : un nœud recréé pendant la langue traduite naît avec
     le texte traduit, capturé comme « original », irrécupérable en
     place. Le correctif recharge : DOM neuf depuis les gabarits arabes. */
  function boot(savedLang) {
    const store = { qurani_lang: savedLang };
    const session = {};
    let reloads = 0;
    const context = {
      console, setTimeout,
      localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
      sessionStorage: { getItem: k => session[k] ?? null, setItem: (k, v) => { session[k] = String(v); }, removeItem: k => { delete session[k]; } },
      NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
      MutationObserver: class { observe() {} disconnect() {} },
      document: {
        documentElement: {}, title: '',
        body: { classList: { toggle() {} } },
        addEventListener() {}, querySelectorAll: () => [], getElementById: () => null,
        querySelector: () => ({ id: 'menu' }),
        createTreeWalker: () => ({ nextNode: () => null })
      }
    };
    context.window = context;
    context.scrollY = 320;
    context.location = { reload: () => { reloads++; } };
    vm.createContext(context);
    const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
    vm.runInContext(src + '\nglobalThis.__api={get lang(){return nxLang},set:nxSetLang,t:nxTranslateString};', context);
    return { api: context.__api, store, session, reloads: () => reloads };
  }
  /* Démarrage avec anglais persisté, puis retour arabe (capture YASS) */
  const en = boot('en');
  assert.equal(en.api.lang, 'en');
  en.api.set('ar');
  assert.equal(en.store.qurani_lang, 'ar', 'choix persisté avant rechargement');
  assert.equal(en.reloads(), 1, 'un rechargement contrôlé, pas de restauration DOM fragile');
  const restore = JSON.parse(en.session.qurani_lang_restore);
  assert.equal(restore.tab, 'menu', 'retour au même écran');
  assert.equal(restore.scrollY, 320, 'défilement restauré');
  assert.equal(restore.lang, 'ar');
  /* Tous les sens rechargent une fois ; même langue = aucun rechargement */
  for (const [from, to] of [['ar','fr'],['ar','en'],['fr','ar'],['en','ar'],['fr','en'],['en','fr']]) {
    const b = boot(from);
    b.api.set(to);
    assert.equal(b.reloads(), 1, from + '→' + to + ' recharge');
    assert.equal(b.store.qurani_lang, to);
    const again = boot(to); /* après rechargement, langue relue */
    assert.equal(again.api.lang, to, 'langue relue au démarrage');
    again.api.set(to);
    assert.equal(again.reloads(), 0, 'même langue : pas de boucle de rechargement');
  }
  /* Après rechargement en arabe, les libellés sont les gabarits arabes */
  const ar = boot('ar');
  assert.equal(ar.api.t('الإعدادات'), 'الإعدادات');
  /* Service worker : activation immédiate + code network-first, pour que
     le correctif arrive réellement sur iPhone standalone */
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /self\.skipWaiting\(\)/, 'skipWaiting à l’install');
  assert.match(sw, /cache: 'reload'/, 'précache hors cache HTTP');
  assert.match(sw, /\\\.\(\?:html\|js\|css\|json\)\$/, 'code network-first');
  assert.match(sw, /clients\.claim\(\)/, 'prise de contrôle immédiate');
  assert.match(sw, /key\.startsWith\('quran-program-'\) && key !== CACHE_NAME/, 'purge anciens caches');
  const core = fs.readFileSync(path.join(root, 'js/app-core.js'), 'utf8');
  assert.match(core, /hadController/, 'rechargement seulement si ancien contrôleur');
  assert.match(core, /qurani_sw_reload_ts/, 'garde anti-boucle rechargement SW');
});
