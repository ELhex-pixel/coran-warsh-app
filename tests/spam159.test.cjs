const { test, assert, fs } = require('./helpers.cjs');
/* v159 anti-spam : une notification regroupée par prière, tag court
   Topic valide, renotify adhan seul, anti-doublon local/push + Chrome. */
test('v159 tag regroupé court, même tag pre/adhan/dua', () => {
  const src = fs.readFileSync(require.resolve('../js/content.js'), 'utf8');
  assert.match(src, /function nxNotifGroupTag/);
  const at = new Date(2027, 0, 1, 17, 0).getTime();
  const fn = src.match(/function nxNotifGroupTag[\s\S]*?\n}/)[0];
  const nxNotifGroupTag = eval('(' + fn.replace('function nxNotifGroupTag', 'function') + ')');
  const pre = nxNotifGroupTag('pre', 'maghrib', at);
  assert.equal(pre, nxNotifGroupTag('adhan', 'maghrib', at));
  assert.equal(pre, nxNotifGroupTag('dua', 'maghrib', at));
  assert.match(pre, /^[A-Za-z0-9_-]{1,32}$/);
  assert.notEqual(pre, nxNotifGroupTag('pre', 'isha', at));
});
test('v159 anti-doublon : local coupé si push actif, onglet Chrome sans locale, renotify adhan', () => {
  const src = fs.readFileSync(require.resolve('../js/content.js'), 'utf8');
  assert.equal((src.match(/if\(!pushActive\) nxShowWebNotification/g) || []).length, 3);
  assert.match(src, /!nxNotifStandalone\(\)\) return;/);
  assert.match(src, /renotify: true, claim: today \+ ':adhan:' \+ p\.key/);
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  assert.match(sw, /opts\.renotify = String\(data\.id \|\| ''\)\.includes\(':adhan:'\);/);
  assert.match(sw, /quran-program-v159/);
});
