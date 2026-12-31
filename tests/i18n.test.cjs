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
