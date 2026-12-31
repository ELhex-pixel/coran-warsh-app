const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const core = fs.readFileSync(require.resolve('../js/app-core.js'), 'utf8');
const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
const i18n = fs.readFileSync(require.resolve('../js/i18n.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(require.resolve('../manifest.json'), 'utf8'));

function loadShouldShow() {
  const start = core.indexOf('const NX_INSTALL_DISMISS_MS');
  const end = core.indexOf('function nxInstallEnv()');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.slice(start, end) + '\nglobalThis.f = nxInstallShouldShow;', ctx);
  return ctx.f;
}

test('v120 install: manifest installable Chrome', () => {
  assert.ok(manifest.name && manifest.short_name);
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.start_url);
  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  for (const icon of manifest.icons) {
    assert.match(icon.purpose, /maskable/);
    assert.ok(fs.existsSync(require.resolve('../' + icon.src)), icon.src);
  }
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  assert.match(sw, /addEventListener\('fetch'/);
});

test('v120 install: bandeau seulement Android Chrome non installé', () => {
  const should = loadShouldShow();
  const base = { hasPrompt: true, android: true, chrome: true, standalone: false, native: false, installed: false, dismissedAt: 0, now: 100000000000 };
  assert.equal(should(base), true);
  assert.equal(should({ ...base, hasPrompt: false }), false);
  assert.equal(should({ ...base, android: false }), false); // iPhone
  assert.equal(should({ ...base, chrome: false }), false);
  assert.equal(should({ ...base, standalone: true }), false);
  assert.equal(should({ ...base, native: true }), false); // app native
  assert.equal(should({ ...base, installed: true }), false);
  // refus récent : on ne harcèle pas ; après 14 jours on peut reproposer
  assert.equal(should({ ...base, dismissedAt: base.now - 1000 }), false);
  assert.equal(should({ ...base, dismissedAt: base.now - 15 * 24 * 3600 * 1000 }), true);
});

test('v120 install: flux prompt natif simulé + aucune mention APK/كيفية', () => {
  assert.match(core, /beforeinstallprompt/);
  assert.match(core, /promptEvent\.prompt\(\)/);
  assert.match(core, /appinstalled/);
  assert.match(core, /qurani_install_dismissed/);
  assert.match(core, /تثبيت التطبيق/);
  for (const src of [core, html, i18n]) {
    assert.doesNotMatch(src, /APK/);
    assert.doesNotMatch(src, /كيفية التثبيت/);
  }
  assert.match(i18n, /"fr": "Installer l'app"/);
  assert.match(i18n, /"en": "Later"/);
});
