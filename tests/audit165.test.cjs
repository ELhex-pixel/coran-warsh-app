const assert=require('node:assert');const fs=require('node:fs');
const sw=fs.readFileSync('sw.js','utf8');
assert.match(sw,/quran-program-v165/);
assert.match(sw,/opts\.renotify = true/);
assert.match(sw,/kind==='prayer'.*opts\.vibrate/);
assert.strictEqual(JSON.parse(fs.readFileSync('version.json','utf8')).version,'quran-program-v165');
assert.match(fs.readFileSync('js/app-core.js','utf8'),/APP_BUILD='quran-program-v165'/);
console.log('audit165 ok');
