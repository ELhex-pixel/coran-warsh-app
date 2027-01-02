const fs=require('fs'),assert=require('assert');
const c=fs.readFileSync('js/content.js','utf8');
assert.match(c,/k \+ '-' \+ String\(prayerKey/,'tag distinct par type');
assert.doesNotMatch(c,/Notification\.permission === 'granted' && !nxPushIsActive\(\)/,'adhan local non supprime par push actif');
assert.strictEqual(JSON.parse(fs.readFileSync('version.json','utf8')).version,'quran-program-v168');
assert.match(fs.readFileSync('sw.js','utf8'),/quran-program-v168/);
assert.match(fs.readFileSync('js/app-core.js','utf8'),/APP_BUILD='quran-program-v168'/);
console.log('adhan168 ok');
