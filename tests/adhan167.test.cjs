const assert=require('node:assert');const fs=require('node:fs');
const content=fs.readFileSync('js/content.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
// element persistant debloque au premier toucher, jamais un nouvel Audio a l'heure exacte
assert.match(content,/function nxAdhanElement\(\)/);
assert.match(content,/addEventListener\(ev, nxUnlockAudio/);
assert.match(content,/nxAdhanPending/);
assert.match(content,/NotAllowedError/);
assert.doesNotMatch(content,/nxAdhanAudio = new Audio\(nxAdhanUrl/);
assert.match(content,/quran-adhan-audio-v2/);
// SW : tranches Range 206 pour l'adhan, ancien cache purge
assert.match(sw,/quran-program-v167/);
assert.match(sw,/ADHAN_CACHE = 'quran-adhan-audio-v2'/);
assert.match(sw,/isAdhanAudio[\s\S]*status: 206/);
assert.strictEqual(JSON.parse(fs.readFileSync('version.json','utf8')).version,'quran-program-v167');
assert.match(fs.readFileSync('js/app-core.js','utf8'),/APP_BUILD='quran-program-v167'/);
console.log('adhan167 ok');
