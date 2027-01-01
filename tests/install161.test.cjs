const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const core=fs.readFileSync(require.resolve('../js/app-core.js'),'utf8');
const sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
const version=JSON.parse(fs.readFileSync(require.resolve('../version.json'),'utf8')).version;
const manifest=JSON.parse(fs.readFileSync(require.resolve('../manifest.json'),'utf8'));
test('v161 versions alignées bouton تحديث disparaît',()=>{
  assert.equal(version,'quran-program-v161');
  assert.match(core,/APP_BUILD='quran-program-v161'/);
  assert.match(sw,/quran-program-v161/);
  assert.match(core,/published===APP_BUILD/);
  assert.match(core,/quran-program-.*caches\.delete|caches\.delete/);
});
test('v161 détection installation réelle',()=>{
  assert.match(core,/getInstalledRelatedApps/);
  assert.match(core,/beforeinstallprompt[\s\S]*removeItem\('qurani_installed'\)/);
  assert.ok(manifest.related_applications.length);
});
