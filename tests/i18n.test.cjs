/* Tests v108 : langues d'interface arabe / français / anglais. */
const { test, assert, fs } = require('./helpers.cjs');
const path = require('path');
const root = path.join(__dirname, '..');

test('v108 : dictionnaire i18n fr/en, sélecteur de langue, arabe par défaut', () => {
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  const dict = JSON.parse(src.match(/const NX_I18N = (\{[\s\S]*?\});/)[1]);
  assert.ok(Object.keys(dict).length > 1000, 'plus de 1000 libellés traduits');
  for (const key of ['الرئيسية','وردي','الرحلة','المحتوى','القائمة','اللغة','البث المباشر','الصلاة']) {
    assert.ok(dict[key] && dict[key].fr && dict[key].en, key + ' traduit fr+en');
  }
  assert.match(src, /let nxLang = 'ar'/);
  assert.match(src, /function nxSetLang/);
  assert.match(src, /function nxOpenLangPicker/);
  assert.match(src, /document\.documentElement\.dir = lang === 'ar' \? 'rtl' : 'ltr'/);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('<script src="js/i18n.js"></script>'));
  assert.ok(html.includes('onclick="nxOpenLangPicker()"'));
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./js/i18n.js'"));
  assert.ok(fs.readFileSync(path.join(root, 'version.json'), 'utf8').includes('quran-program-v108'));
});
