const { test, assert, fs, readAppSource, readPageSource, loadPrayerContext } = require('./helpers.cjs');

test('v102: Media Session centrale branchée sur tous les lecteurs', () => {
  const app = readAppSource();
  assert.match(app, /function nxMediaSessionSet\(owner, meta, handlers, audio\)/);
  assert.match(app, /setPositionState/);
  assert.match(app, /NX_MEDIA_ARTWORK/);
  for (const action of ['play','pause','stop','previoustrack','nexttrack','seekbackward','seekforward','seekto']) {
    assert.ok(app.includes("set('" + action + "'"), 'handler mediaSession : ' + action);
  }
  for (const owner of ['content','quran','asb','game','adhan']) {
    assert.ok(app.includes("nxMediaSessionSet('" + owner + "'"), 'lecteur branché : ' + owner);
    assert.ok(app.includes("nxMediaSessionClear('" + owner + "'"), 'nettoyage session : ' + owner);
  }
  assert.match(app, /nxMediaSessionSet\(cfg\.key/); // mushafs Warsh/Hafs
  // pont natif Android
  assert.match(app, /QuranMedia/);
  assert.match(app, /mediaAction/);
});

test('v102: natif Android — notification média, adhan balayable, rappels', () => {
  const dir = '../android/app/src/main/java/io/github/elhex_pixel/qurani/';
  const media = fs.readFileSync(require.resolve(dir + 'MediaPlaybackService.java'), 'utf8');
  const plugin = fs.readFileSync(require.resolve(dir + 'QuranMediaPlugin.java'), 'utf8');
  const scheduler = fs.readFileSync(require.resolve(dir + 'AdhanScheduler.java'), 'utf8');
  const service = fs.readFileSync(require.resolve(dir + 'AdhanService.java'), 'utf8');
  const receiver = fs.readFileSync(require.resolve(dir + 'AdhanAlarmReceiver.java'), 'utf8');
  const manifest = fs.readFileSync(require.resolve('../android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.match(media, /MediaSession/);
  assert.match(media, /Notification\.MediaStyle/);
  assert.match(plugin, /@CapacitorPlugin\(name = "QuranMedia"\)/);
  assert.match(manifest, /MediaPlaybackService/);
  // balayable : pas ongoing, pas de deleteIntent qui arrête l'adhan, bouton إيقاف conservé
  assert.match(scheduler, /\.setOngoing\(false\)/);
  assert.ok(!scheduler.includes('.setOngoing(true)'), 'notification adhan non persistante');
  assert.ok(!scheduler.includes('setDeleteIntent(stopIntent)'), 'le balayage ne stoppe pas l\'adhan');
  assert.match(scheduler, /addAction\(0, "إيقاف", stopIntent\)/);
  // fin naturelle : notification finale balayable, pas de disparition automatique
  assert.match(service, /finishNaturally/);
  assert.match(scheduler, /finishedNotification/);
  assert.match(scheduler, /انتهى أذان/);
  // rappels pré-adhan / doua
  assert.match(receiver, /"pre"\.equals\(it\.kind\) \|\| "dua"\.equals\(it\.kind\)/);
  assert.match(scheduler, /reminderNotification/);
});

test('v102: إخفاء الصفحة dans le jeu, plus aucun إخفاء النص', () => {
  const app = readAppSource();
  assert.ok(app.includes('إخفاء الصفحة'));
  assert.ok(app.includes('إظهار الصفحة'));
  assert.ok(!app.includes('إخفاء النص'));
  assert.ok(!app.includes('إظهار النص'));
});

test('v102: défilement automatique vers la question du quiz', () => {
  const page = readPageSource();
  assert.match(page, /function scrollToQuizQuestion\(\)/);
  assert.match(page, /renderQuizQuestion\(\);\s*\n\s*scrollToQuizQuestion\(\);/);
  assert.match(page, /prefers-reduced-motion/);
});

test('v102: noms de muezzins seulement si vérifiés (aucun deviné)', () => {
  const app = readAppSource();
  const m = app.match(/const NX_ADHAN_MUEZZINS = \[([^\]]*)\]/);
  assert.ok(m, 'table des muezzins présente');
  const names = m[1].split(',').map(x => x.trim().replace(/^'|'$/g, ''));
  assert.equal(names.length, 15);
  // sources vérifiées le 2026-12-29 : aucun nom prouvé dans les fichiers
  assert.ok(names.every(n => n === ''), 'aucun nom inventé');
  assert.match(app, /function nxAdhanName\(idx\)/);
  assert.match(app, /أسماء المؤذّنين غير مذكورة في ملفات الصوت الأصلية/);
});

test('v102: doua du jour déterministe depuis les douas vérifiées', () => {
  const ctx = loadPrayerContext();
  const vm = require('node:vm');
  vm.runInContext('globalThis.__duaOfDay = nxDuaOfDay; globalThis.__duaText = nxDuaNotifText;', ctx);
  const list = [
    { id: 'd-2', title: 'ب', text: 'نص ب', ref: 'مرجع ب' },
    { id: 'd-1', title: 'أ', text: 'نص أ', ref: 'مرجع أ' }
  ];
  const a = ctx.__duaOfDay(new Date(2026, 11, 29), list);
  const b = ctx.__duaOfDay(new Date(2026, 11, 29, 23, 59), list);
  const c = ctx.__duaOfDay(new Date(2026, 11, 30), list);
  assert.equal(a.id, b.id, 'même jour = même doua');
  assert.notEqual(a.id, c.id, 'jour suivant = doua suivante');
  assert.ok(ctx.__duaText(a).includes(a.ref), 'source affichée');
  assert.equal(ctx.__duaOfDay(new Date(), []), null);
});

test('v102: planification rappel -5 min et doua, opt-in éteint par défaut', () => {
  const app = readAppSource();
  const page = readPageSource();
  assert.match(app, /kind: 'pre'/);
  assert.match(app, /at = it\.at - 5 \* 60000/);
  assert.match(app, /kind: 'dua'/);
  assert.match(app, /preAdhan: nt\.preAdhan === true/);
  assert.match(app, /dua: nt\.dua === true/);
  assert.match(page, /id="nxNotifPreAdhan"/);
  assert.match(page, /id="nxNotifDua"/);
  assert.match(page, /منبّه قبل الأذان بـ٥ دقائق/);
  assert.match(app, /function nxSaveNotifSettings\(\)/);
  // écran الصلاة épuré : les réglages vivent dans les réglages, pas sur l'écran prière
  const prayerSection = page.slice(page.indexOf('id="prayer"'), page.indexOf('id="quiz"'));
  assert.ok(!prayerSection.includes('nxNotifPreAdhan'), 'rien ajouté sur l\'écran الصلاة');
});
