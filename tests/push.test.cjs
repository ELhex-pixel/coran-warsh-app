const { test, assert, fs, vm, readAppSource, readPageSource, loadPrayerContext } = require('./helpers.cjs');
const path = require('path');
const { webcrypto } = require('node:crypto');

/* Web Push iPhone (staging) : planning pre/dua, garde serveur vide,
   garde natif Android, contrat serveur, throttle signature+horizon. */

function loadPushContext(notifs){
  const ctx = loadPrayerContext();
  ctx.atob = atob;
  ctx.btoa = btoa;
  vm.runInContext(`
    globalThis.__push = {
      nxBuildPushSchedule, nxPushSyncNow, nxPushUnsubscribe, nxPushSendTest, nxPushStartSubscribe,
      nxPushIsActive, nxPushStatusKind, nxPushNotifId, nxNotifGroupTag, nxPushInputSig,
      NX_PUSH_SERVER_URL, NX_PUSH_STATUS
    };
    const __st = {}; nxNormalizeState(__st); globalThis.state = __st;
    NX_CONTENT = { sections: { dua: [
      { id:'d-1', title:'دعاء ١', text:'نص الدعاء الأول', ref:'مرجع ١' },
      { id:'d-2', title:'دعاء ٢', text:'نص الدعاء الثاني', ref:'مرجع ٢' },
      { id:'d-3', title:'دعاء ٣', text:'نص الدعاء الثالث', ref:'مرجع ٣' }
    ] } };
  `, ctx);
  ctx.state.nx.notifs = notifs || { preAdhan: true, dua: true };
  return ctx;
}
function fakeStorage(){
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    _map: m
  };
}
function fakeSubscription(endpoint){
  return {
    endpoint,
    unsubscribeCalls: 0,
    async unsubscribe(){ this.unsubscribeCalls++; return true; },
    toJSON(){ return { endpoint, keys: { p256dh: 'P256DH', auth: 'AUTH' } }; }
  };
}
function fakeRegistration(existing){
  const reg = {
    sub: existing || null,
    subscribeOpts: null,
    getSubscriptionCalls: 0,
    pushManager: {
      async getSubscription(){ reg.getSubscriptionCalls++; return reg.sub; },
      async subscribe(opts){
        reg.subscribeOpts = opts;
        reg.sub = fakeSubscription('https://push.example/sub-1');
        return reg.sub;
      }
    }
  };
  return reg;
}
const VAPID = Buffer.alloc(65, 7).toString('base64url');
function fakeFetch(handler){
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url, opts: opts || {} });
    if (handler) return handler(url, opts || {});
    if (url.endsWith('/vapid-public-key')) return { ok: true, status: 200, json: async () => ({ publicKey: VAPID }) };
    return { ok: true, status: 200, json: async () => ({}) };
  };
  fn.calls = calls;
  return fn;
}
const T0 = new Date(2027, 0, 1, 0, 0, 0).getTime();
function deps(over){
  return Object.assign({
    base: 'https://push.example.workers.dev',
    native: false,
    standalone: true,
    supported: true,
    permission: 'granted',
    storage: fakeStorage(),
    fetchFn: fakeFetch(),
    getRegistration: async () => fakeRegistration(null),
    cryptoObj: webcrypto,
    force: true,
    allowCreate: true,
    now: T0
  }, over || {});
}

test('push: planning 8 jours pre+adhan+dua, ids stables uniques, fenêtre', () => {
  const ctx = loadPushContext();
  const items = ctx.__push.nxBuildPushSchedule(new Date(T0), 7);
  assert.ok(items.length >= 90 && items.length <= 118, 'environ 120 notifications: ' + items.length);
  const ids = new Set(items.map(i => i.id));
  assert.equal(ids.size, items.length, 'ids uniques');
  for (const it of items) {
    assert.match(it.id, /^\d{4}-\d{2}-\d{2}:(pre|adhan|dua):(fajr|dhuhr|asr|maghrib|isha)$/, it.id);
    assert.match(it.tag, /^q\d{4}-(fajr|dhuhr|asr|maghrib|isha|review)$/, 'tag regroupé court: ' + it.tag);
    assert.match(it.url, /^\.\/\?open=(prayer|dua|review)$/); assert.ok(it.kind); assert.ok(it.lang);
    assert.ok(it.at > T0 && it.at < T0 + 8 * 86400000, 'dans la fenêtre 7 jours');
    assert.ok(it.title && it.body, 'titre/corps existants');
    assert.ok(!it.id.includes('sunrise'), 'pas de الشروق');
  }
  const sorted = items.slice().sort((a, b) => a.at - b.at);
  assert.deepEqual(items.map(i => i.at), sorted.map(i => i.at), 'trié par heure');
  const pre = items.filter(i => i.id.includes(':pre:'));
  const dua = items.filter(i => i.id.includes(':dua:'));
  assert.ok(pre.length >= 30 && dua.length >= 30, 'pre et dua présents chaque jour');
  assert.ok(pre.every(i => i.title.startsWith('اقترب وقت صلاة')), 'titre pre existant');
  assert.ok(dua.every(i => i.body.includes('مرجع')), 'doua avec source');
  const adhan = items.filter(i => i.id.includes(':adhan:'));
  assert.ok(adhan.length >= 30, 'adhan à l’heure exacte app fermée');
  assert.ok(adhan.every(i => i.title.startsWith('حان وقت صلاة')), 'titre adhan');
});

test('push: planning suit les interrupteurs (pre seul / dua seul / aucun)', () => {
  const onlyPre = loadPushContext({ preAdhan: true, dua: false });
  const a = onlyPre.__push.nxBuildPushSchedule(new Date(T0), 7);
  assert.ok(a.length > 0 && a.every(i => i.id.includes(':pre:') || i.id.includes(':adhan:')));
  const onlyDua = loadPushContext({ preAdhan: false, dua: true });
  const b = onlyDua.__push.nxBuildPushSchedule(new Date(T0), 7);
  assert.ok(b.length > 0 && b.every(i => i.id.includes(':dua:') || i.id.includes(':adhan:')));
  const none = loadPushContext({ preAdhan: false, dua: false });
  assert.ok(none.__push.nxBuildPushSchedule(new Date(T0), 7).every(i => i.id.includes(':adhan:')), 'adhan seul si pre/dua coupés');
});

test('push: serveur vide = aucun appel, aucun abonnement, statut en attente', async () => {
  const ctx = loadPushContext();
  assert.equal(ctx.__push.NX_PUSH_SERVER_URL, 'https://qurani-push-server.yassinaous.workers.dev', 'serveur push déployé (v115)');
  const d = deps({ base: '' });
  let regCalls = 0;
  d.getRegistration = async () => { regCalls++; return fakeRegistration(null); };
  const res = await ctx.__push.nxPushSyncNow(d);
  assert.equal(res.status, 'no-server');
  assert.equal(d.fetchFn.calls.length, 0, 'aucun fetch');
  assert.equal(regCalls, 0, 'aucun accès service worker');
  assert.equal(d.storage._map.size, 0, 'rien stocké');
  assert.equal(ctx.__push.nxPushIsActive(d), false);
  assert.equal(ctx.__push.nxPushStatusKind({
    native: false, prefsOn: true, base: '', active: false,
    supported: true, standalone: true, permission: 'granted', lastError: false
  }), 'pending-server');
});

test('push: natif Android = jamais de Web Push', async () => {
  const ctx = loadPushContext();
  const d = deps({ native: true });
  let regCalls = 0;
  d.getRegistration = async () => { regCalls++; return fakeRegistration(null); };
  assert.equal((await ctx.__push.nxPushSyncNow(d)).status, 'native');
  assert.equal((await ctx.__push.nxPushUnsubscribe(d)).status, 'native');
  assert.equal(await ctx.__push.nxPushSendTest(d), false);
  assert.equal(d.fetchFn.calls.length, 0);
  assert.equal(regCalls, 0);
  assert.equal(ctx.__push.nxPushIsActive(d), false);
});

test('push: abonnement sur geste + contrat serveur (vapid, subscribe, Bearer, corps)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg });
  const res = await ctx.__push.nxPushSyncNow(d);
  assert.equal(res.status, 'active');
  assert.equal(reg.subscribeOpts.userVisibleOnly, true);
  assert.ok(reg.subscribeOpts.applicationServerKey.length === 65 || reg.subscribeOpts.applicationServerKey.length === 87, 'clé VAPID bytes ou base64url');
  /* v116 : clé VAPID embarquée, aucun fetch avant subscribe() (geste iOS) */
  const apiCalls = d.fetchFn.calls.filter(c => !c.url.endsWith('/debug'));
  assert.equal(apiCalls.length, 1, 'un seul appel API (hors diagnostic /debug)');
  const post = apiCalls[0];
  assert.equal(post.url, 'https://push.example.workers.dev/subscribe');
  const body = JSON.parse(post.opts.body);
  assert.match(body.id, /^[0-9a-f]{32}$/);
  assert.deepEqual(body.subscription, {
    endpoint: 'https://push.example/sub-1',
    keys: { p256dh: 'P256DH', auth: 'AUTH' }
  });
  assert.equal(body.lang, 'ar', 'arabe par défaut');
  assert.deepEqual(body.prefs, { preAdhan: true, dua: true, review: false });
  assert.ok(body.notifications.length >= 70);
  assert.ok(body.notifications.every(n => n.id && n.at && n.title && n.body && n.url && n.tag));
  const creds = JSON.parse(d.storage.getItem('qurani_push_v1'));
  assert.match(creds.secret, /^[0-9a-f]{64}$/);
  assert.equal(creds.active, true);
  assert.equal(post.opts.headers.Authorization, 'Bearer ' + creds.secret);
  assert.ok(!post.opts.body.includes(creds.secret), 'secret jamais dans le corps');
  assert.equal(ctx.__push.nxPushIsActive(d), true);
});

test('push: pas de création sans geste (démarrage/refresh = waiting, aucun appel)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg, allowCreate: false });
  const res = await ctx.__push.nxPushSyncNow(d);
  assert.equal(res.status, 'waiting');
  assert.equal(reg.subscribeOpts, null);
  assert.equal(d.fetchFn.calls.length, 0);
});

test('push: throttle signature+horizon (pas de sync à chaque ouverture)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg });
  assert.equal((await ctx.__push.nxPushSyncNow(d)).status, 'active');
  const apiCount = () => d.fetchFn.calls.filter(c => !c.url.endsWith('/debug')).length;
  const afterFirst = apiCount();
  // réouverture 1 jour plus tard, rien n'a changé, horizon restant > 48 h
  const again = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { now: T0 + 86400000 }));
  assert.equal(again.status, 'active');
  assert.equal(again.skipped, true);
  assert.equal(apiCount(), afterFirst, 'aucun POST superflu');
  // changement de ville : signature différente -> sync immédiat
  ctx.state.nx.lat += 2;
  const moved = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { now: T0 + 86400000 }));
  assert.equal(moved.status, 'active');
  assert.equal(apiCount(), afterFirst + 1);
  assert.ok(d.fetchFn.calls.filter(c => !c.url.endsWith('/debug')).pop().url.endsWith('/sync'));
  // horizon restant < 48 h (dernier sync à T0+1j, fin ~T0+8,8j) -> resync
  const late = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { now: T0 + 7.5 * 86400000 }));
  assert.equal(late.status, 'active');
  assert.ok(!late.skipped, 'resync quand il reste moins de 48 h');
});

test('push: les deux interrupteurs coupés = unsubscribe serveur + local + secret effacé', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg });
  await ctx.__push.nxPushSyncNow(d);
  const creds = JSON.parse(d.storage.getItem('qurani_push_v1'));
  ctx.state.nx.notifs = { preAdhan: false, dua: false };
  const res = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { allowCreate: false }));
  assert.equal(res.status, 'off');
  const last = d.fetchFn.calls[d.fetchFn.calls.length - 1];
  assert.ok(last.url.endsWith('/unsubscribe'));
  assert.deepEqual(JSON.parse(last.opts.body), { id: creds.id });
  assert.equal(last.opts.headers.Authorization, 'Bearer ' + creds.secret);
  assert.equal(reg.sub.unsubscribeCalls, 1, 'abonnement local coupé');
  assert.equal(d.storage.getItem('qurani_push_v1'), null, 'secret effacé');
});

test('push: test serveur, et 404 = statut redevenu honnête', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg });
  await ctx.__push.nxPushSyncNow(d);
  assert.equal(await ctx.__push.nxPushSendTest(d), true);
  assert.ok(d.fetchFn.calls[d.fetchFn.calls.length - 1].url.endsWith('/test'));
  const d404 = Object.assign({}, d, {
    fetchFn: fakeFetch(() => ({ ok: false, status: 404, json: async () => ({}) }))
  });
  assert.equal(await ctx.__push.nxPushSendTest(d404), false);
  assert.equal(JSON.parse(d.storage.getItem('qurani_push_v1')).active, false);
  assert.equal(ctx.__push.nxPushIsActive(d), false);
});

test('push: échec serveur honnête, sans bloquer (status error)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(fakeSubscription('https://push.example/sub-9'));
  const d = deps({
    getRegistration: async () => reg,
    fetchFn: fakeFetch(() => ({ ok: false, status: 500, json: async () => ({}) }))
  });
  const res = await ctx.__push.nxPushSyncNow(d);
  assert.equal(res.status, 'error');
  assert.equal(ctx.__push.nxPushIsActive(d), false);
});

test('push: statuts honnêtes (matrice)', () => {
  const ctx = loadPushContext();
  const kind = ctx.__push.nxPushStatusKind;
  const base = { native: false, prefsOn: true, base: 'https://x', active: false, supported: true, standalone: true, permission: 'granted', lastError: false };
  assert.equal(kind(Object.assign({}, base, { native: true })), 'hidden');
  assert.equal(kind(Object.assign({}, base, { prefsOn: false })), 'off');
  assert.equal(kind(Object.assign({}, base, { base: '' })), 'pending-server');
  assert.equal(kind(Object.assign({}, base, { active: true })), 'active');
  assert.equal(kind(Object.assign({}, base, { standalone: false })), 'unavailable');
  assert.equal(kind(Object.assign({}, base, { permission: 'denied' })), 'hidden');
  assert.equal(kind(Object.assign({}, base, { lastError: true })), 'error');
  assert.equal(kind(base), 'waiting');
  for (const k of ['active', 'pending-server', 'waiting', 'off', 'unavailable', 'error']) {
    assert.ok(ctx.__push.NX_PUSH_STATUS[k], 'libellé arabe: ' + k);
  }
});

test('push: déduplication locale par tag identique, toast supprimé si push actif', () => {
  const app = readAppSource();
  assert.match(app, /const pushActive = nxPushIsActive\(\);/);
  assert.match(app, /if\(!pushActive\) nxShowWebNotification\(prayerText\.title, msg, nxNotifGroupTag\('pre', p\.key, dueAt\), 'prayer'/);
  assert.match(app, /nxNotifGroupTag\('dua', p\.key, dueAt\)/);
  assert.match(app, /opts\.renotify = extra\.renotify !== false/);
  assert.match(app, /function nxSyncSchedules\(force, opts\)/);
  const page = readPageSource();
  assert.ok(page.includes('id="nxPushStatus"'), 'ligne de statut push dans les réglages');
});

test('push: service worker — push toujours visible, clic même origine', async () => {
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  const handlers = {};
  const shown = [];
  let focused = 0;
  const opened = [];
  const self = {
    addEventListener: (name, fn) => { handlers[name] = fn; },
    registration: {
      scope: 'https://example.com/app/',
      showNotification: async (title, opts) => { shown.push({ title, opts }); }
    },
    location: { origin: 'https://example.com' },
    clients: {
      matchAll: async () => [{ url: 'https://example.com/app/', focus: async () => { focused++; } }],
      openWindow: async (url) => { opened.push(url); }
    }
  };
  const context = { self, console, URL };
  vm.createContext(context);
  vm.runInContext(sw, context);
  assert.equal(typeof handlers.push, 'function');
  assert.equal(typeof handlers.notificationclick, 'function');
  assert.equal(typeof handlers.install, 'function', 'install existant intact');
  assert.equal(typeof handlers.fetch, 'function', 'fetch existant intact');
  // payload invalide : notification de repli toujours montrée
  let waited;
  handlers.push({ data: { json(){ throw new Error('bad'); }, text(){ return ''; } }, waitUntil(p){ waited = p; } });
  await waited;
  assert.equal(shown[0].title, 'قرآني');
  assert.ok(shown[0].opts.body.length > 0);
  // payload valide : titre/corps/tag/url même origine
  handlers.push({
    data: { json: () => ({ title: 'اقترب وقت صلاة الفجر', body: 'بقيت ٥ دقائق', tag: '2027-01-01:pre:fajr', url: './' }) },
    waitUntil(p){ waited = p; }
  });
  await waited;
  assert.equal(shown[1].title, 'اقترب وقت صلاة الفجر');
  assert.equal(shown[1].opts.tag, '2027-01-01:pre:fajr');
  assert.equal(shown[1].opts.renotify, true);
  assert.equal(shown[1].opts.data.url, 'https://example.com/app/');
  // url externe rejetée vers le scope
  handlers.push({
    data: { json: () => ({ title: 'x', body: 'y', url: 'https://evil.example/phish' }) },
    waitUntil(p){ waited = p; }
  });
  await waited;
  assert.equal(shown[2].opts.data.url, 'https://example.com/app/');
  // clic : focus fenêtre existante
  handlers.notificationclick({
    notification: { close(){}, data: { url: 'https://example.com/app/' } },
    waitUntil(p){ waited = p; }
  });
  await waited;
  assert.equal(focused, 1);
  assert.equal(opened.length, 0);
});

test('push: libellés FR/EN dans i18n, arabe par défaut', () => {
  const i18n = fs.readFileSync(require.resolve('../js/i18n.js'), 'utf8');
  for (const key of [
    'إشعارات التطبيق المغلق: مفعّلة ✓ (تصل حتى والتطبيق مغلق)',
    'إشعارات التطبيق المغلق: غير مفعّلة بعد — تعمل الإشعارات الآن والتطبيق مفتوح فقط',
    'تعذّر الإرسال عبر الخادم — أُرسل إشعار محلي بدلاً منه'
  ]) {
    assert.ok(i18n.includes('"' + key + '"'), 'clé i18n: ' + key);
  }
  assert.match(i18n, /typeof nxSyncSchedules === 'function'\) nxSyncSchedules\(true\)/);
});


test('v116 push: subscribe démarre dans le geste, sans fetch préalable (bug iPhone réel)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const d = deps({ getRegistration: async () => reg });
  const subPromise = ctx.__push.nxPushStartSubscribe(d);
  assert.ok(subPromise, 'abonnement démarré immédiatement');
  assert.equal(d.fetchFn.calls.length, 0, 'aucun réseau avant subscribe()');
  const res = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { subscriptionPromise: subPromise }));
  assert.equal(res.status, 'active');
  assert.ok([65,87].includes(reg.subscribeOpts.applicationServerKey.length));
  const subCalls = d.fetchFn.calls.filter(c => c.url.endsWith('/subscribe'));
  assert.equal(subCalls.length, 1, 'un seul POST /subscribe (hors diagnostic /debug)');
  /* Contexte non prêt : pas d’abonnement, pas d’erreur */
  assert.equal(ctx.__push.nxPushStartSubscribe(deps({ permission: 'default' })), null);
  assert.equal(ctx.__push.nxPushStartSubscribe(deps({ standalone: false })), null);
  assert.equal(ctx.__push.nxPushStartSubscribe(deps({ native: true })), null);
  /* Ancien texte obsolète supprimé, vérité actuelle affichée */
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!html.includes('في المتصفح وآيفون تظهر والتطبيق مفتوح فقط'), 'ancien texte enlevé');
  assert.ok(html.includes('تصل الإشعارات والتطبيق مغلق أيضاً'), 'texte actuel app fermée');
});


test('v121 push: subscribe synchrone dans le geste si registration en mémoire', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  let subscribeCalled = false;
  const orig = reg.pushManager.subscribe.bind(reg.pushManager);
  reg.pushManager.subscribe = (opts) => { subscribeCalled = true; return orig(opts); };
  const d = deps({ registration: reg, getRegistration: async () => { throw new Error('ne doit pas être attendu'); } });
  const subPromise = ctx.__push.nxPushStartSubscribe(d);
  assert.equal(subscribeCalled, true, 'subscribe() appelé synchronement, sans await avant');
  assert.equal(reg.getSubscriptionCalls, 0, 'aucun getSubscription() avant subscribe()');
  const res = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { subscriptionPromise: subPromise, getRegistration: async () => reg }));
  assert.equal(res.status, 'active');
  assert.match(ctx.__push.NX_PUSH_STATUS.error, /تفعيل الإشعارات/);
});


test('v122 push: repli Uint8Array si WebKit refuse la clé base64url (TypeError)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  let calls = 0;
  reg.pushManager.subscribe = async (opts) => {
    calls++;
    if (typeof opts.applicationServerKey === 'string') { const e = new Error('key type'); e.name = 'TypeError'; throw e; }
    reg.subscribeOpts = opts;
    reg.sub = fakeSubscription('https://push.example/sub-2');
    return reg.sub;
  };
  const d = deps({ registration: reg, getRegistration: async () => reg });
  const res = await ctx.__push.nxPushSyncNow(Object.assign({}, d, { subscriptionPromise: ctx.__push.nxPushStartSubscribe(d) }));
  assert.equal(res.status, 'active');
  assert.equal(calls, 2, 'string refusée puis Uint8Array');
  assert.equal(reg.subscribeOpts.applicationServerKey.length, 65);
});


test('v126 push: fenêtre native au premier appui, aucun panneau custom', () => {
  const ctx = loadPushContext();
  vm.runInContext('globalThis.__arm = nxNotifNativeShouldArm;', ctx);
  const base = { native:false, standalone:true, supported:true, base:'https://x', active:false, permission:'default', prefsOn:true, dismissed:false };
  assert.equal(ctx.__arm(base), true, 'première ouverture installée : fenêtre native au premier appui');
  assert.equal(ctx.__arm({ ...base, permission:'granted' }), true, 'accordée sans abonnement : premier appui inscrit');
  assert.equal(ctx.__arm({ ...base, permission:'granted', hasSubscription:true }), false, 'abonnement existant = réparation auto v125, pas de fenêtre');
  assert.equal(ctx.__arm({ ...base, prefsOn:false }), false, 'interrupteurs éteints explicitement : rien');
  assert.equal(ctx.__arm({ ...base, standalone:false }), false, 'Safari non installé');
  assert.equal(ctx.__arm({ ...base, native:true }), false, 'APK natif');
  assert.equal(ctx.__arm({ ...base, active:true }), false, 'déjà abonné');
  assert.equal(ctx.__arm({ ...base, dismissed:true }), false, 'refus/écart mémorisé, pas de harcèlement');
  assert.equal(ctx.__arm({ ...base, permission:'denied' }), false, 'refusé');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('id="nxNotifPreAdhan" onchange="nxNotifToggleChanged()"'));
  assert.ok(html.includes('id="nxNotifDua" onchange="nxNotifToggleChanged()"'));
  assert.ok(!html.includes('nxSaveNotifSettings()'), 'plus de bouton valider');
  const content = fs.readFileSync(path.join(__dirname, '..', 'js/content.js'), 'utf8');
  assert.ok(!content.includes('nxNotifPanel'), 'panneau personnalisé supprimé');
  assert.ok(!content.includes('تفعيل الإشعارات؟'), 'plus de texte de panneau custom');
  assert.match(content, /function nxNotifToggleChanged\(\)[\s\S]*?nxActivateNotificationsFromGesture\(\)/);
  assert.match(content, /addEventListener\('click', nxNativeNotifFirstGesture, \{ capture: true, passive: true \}\)/);
  const gesture = content.slice(content.indexOf('function nxNativeNotifFirstGesture'), content.indexOf('async function nxSaveNotifSettings'));
  assert.ok(!gesture.includes('preventDefault') && !gesture.includes('stopPropagation'), 'premier appui jamais volé');
  assert.ok(gesture.includes('nxNotifPreAdhan'), 'interrupteurs verts non doublés');
  assert.ok(gesture.includes('NX_NOTIF_NATIVE_KEY'), 'demande unique mémorisée');
  const home = fs.readFileSync(path.join(__dirname, '..', 'js/home.js'), 'utf8');
  assert.ok(home.includes('nxArmNativeNotifPrompt()'), 'armé dès l\'ouverture');
  assert.ok(!home.includes('nxMaybeShowNotifPanel'));
  const css = fs.readFileSync(path.join(__dirname, '..', 'style-new.css'), 'utf8');
  assert.ok(!css.includes('.nx-notif-panel'), 'styles du panneau supprimés');
  /* Interrupteurs allumés par défaut, choix éteint explicite respecté. */
  const core = fs.readFileSync(path.join(__dirname, '..', 'js/core.js'), 'utf8');
  assert.ok(core.includes('preAdhan: nt.preAdhan !== false'));
  assert.ok(core.includes('dua: nt.dua !== false'));
  vm.runInContext('globalThis.__norm = nxNormalizeState;', ctx);
  const fresh = {}; ctx.__norm(fresh);
  assert.deepEqual({ ...fresh.nx.notifs }, { preAdhan:true, dua:true, review:true }, 'défaut allumé');
  const off = { nx:{ notifs:{ preAdhan:false, dua:false } } }; ctx.__norm(off);
  assert.deepEqual({ ...off.nx.notifs }, { preAdhan:false, dua:false, review:true }, 'éteint explicite respecté, مراجعة nouveau défaut');
});


test('v124 push: levée SYNCHRONE Safari sur la forme de clé -> repli immédiat', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  const forms = [];
  reg.pushManager.subscribe = (opts) => {
    const k = opts.applicationServerKey;
    forms.push(typeof k === 'string' ? 'string' : (k instanceof ArrayBuffer ? 'buffer' : 'uint8'));
    if (typeof k === 'string') { const e = new Error('The provided value is not of type BufferSource'); e.name = 'TypeError'; throw e; }
    reg.sub = fakeSubscription('https://push.example/sub-sync');
    return Promise.resolve(reg.sub);
  };
  const d = deps({ registration: reg, getRegistration: async () => reg });
  const sub = await ctx.__push.nxPushStartSubscribe(d);
  assert.equal(sub.endpoint, 'https://push.example/sub-sync');
  assert.deepEqual(forms, ['string', 'uint8'], 'string levée synchrone puis Uint8Array dans le geste');
});

test('v124 push: toutes formes refusées -> erreur exacte + diagnostic /debug', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  let calls = 0;
  reg.pushManager.subscribe = (opts) => {
    calls++;
    const e = new Error('Registration failed - permission denied'); e.name = 'AbortError';
    return Promise.reject(e);
  };
  const d = deps({ registration: reg, getRegistration: async () => reg });
  await assert.rejects(ctx.__push.nxPushStartSubscribe(d), /permission denied/);
  assert.equal(calls, 3, 'string + uint8 + buffer essayées');
  const dbg = d.fetchFn.calls.filter(c => c.url.endsWith('/debug'));
  assert.equal(dbg.length, 1, 'un diagnostic envoyé');
  const body = JSON.parse(dbg[0].opts.body);
  assert.equal(body.stage, 'subscribe-error');
  assert.equal(body.name, 'AbortError');
  assert.match(body.message, /permission denied/);
  assert.equal(body.keyLen, 65);
  assert.equal(body.keyFirstByte, 4);
  assert.equal(body.endpoint, undefined, 'aucune donnée perso');
});

test('v124 push: NotAllowedError arrête tout (pas de re-prompt)', async () => {
  const ctx = loadPushContext();
  const reg = fakeRegistration(null);
  let calls = 0;
  reg.pushManager.subscribe = () => { calls++; const e = new Error('denied'); e.name = 'NotAllowedError'; return Promise.reject(e); };
  const d = deps({ registration: reg, getRegistration: async () => reg });
  await assert.rejects(ctx.__push.nxPushStartSubscribe(d), /denied/);
  assert.equal(calls, 1);
});

test('v124 push: InvalidStateError ancienne clé -> unsubscribe puis réessai', async () => {
  const ctx = loadPushContext();
  const stale = fakeSubscription('https://push.example/stale');
  const reg = fakeRegistration(stale);
  let calls = 0;
  reg.pushManager.subscribe = async () => {
    calls++;
    if (calls === 1) { const e = new Error('different applicationServerKey'); e.name = 'InvalidStateError'; throw e; }
    reg.sub = fakeSubscription('https://push.example/fresh');
    return reg.sub;
  };
  const d = deps({ registration: reg, getRegistration: async () => reg });
  const sub = await ctx.__push.nxPushStartSubscribe(d);
  assert.equal(sub.endpoint, 'https://push.example/fresh');
  assert.equal(stale.unsubscribeCalls, 1);
});

test('v125 push: fetch Safari strict lié à window (cause capture 17:44) + réparation auto', async () => {
  const ctx = loadPushContext();
  const calls = [];
  /* Safari : Window.fetch appelé avec un autre this lève TypeError. */
  ctx.window.fetch = function(url, opts){
    if (this !== ctx.window) {
      const e = new Error('Can only call Window.fetch on instances of Window');
      e.name = 'TypeError'; throw e;
    }
    calls.push(url);
    if (url.endsWith('/sync')) return Promise.resolve({ ok:false, status:404, json: async () => ({}) });
    return Promise.resolve({ ok:true, status:200, json: async () => ({}) });
  };
  /* Cas YASS : abonnement navigateur déjà créé, jamais envoyé au serveur,
     aucun geste (allowCreate false) -> sync auto, /sync 404 puis /subscribe. */
  const reg = fakeRegistration(fakeSubscription('https://push.example/yass'));
  const d = deps({ fetchFn: undefined, allowCreate: false, getRegistration: async () => reg });
  const r = await ctx.__push.nxPushSyncNow(d);
  assert.equal(r.status, 'active', 'réparation automatique sans appui');
  assert.ok(calls.some(u => u.endsWith('/subscribe')), 'subscribe après 404 sync');
  assert.ok(calls.some(u => u.endsWith('/debug')), 'diagnostic sync-ok envoyé (fetch lié)');
  /* Bouton test : même fetch lié. */
  assert.equal(await ctx.__push.nxPushSendTest(d), true);
  assert.ok(calls.some(u => u.endsWith('/test')));
  /* Fenêtre native seulement sans abonnement navigateur. */
  vm.runInContext('globalThis.__arm = nxNotifNativeShouldArm;', ctx);
  const base = { native:false, standalone:true, supported:true, base:'https://x', active:false, permission:'granted', prefsOn:true, dismissed:false };
  assert.equal(ctx.__arm({ ...base, hasSubscription:true }), false, 'abonnement existant = réparation auto, pas de fenêtre');
  assert.equal(ctx.__arm({ ...base, hasSubscription:false }), true, 'pas d’abonnement = premier appui');
  const content = fs.readFileSync(path.join(__dirname, '..', 'js/content.js'), 'utf8');
  assert.match(content, /window\.fetch\.bind\(window\)/);
  assert.ok(!/typeof fetch === 'function' \? fetch/.test(content), 'plus aucun fetch extrait non lié');
});
