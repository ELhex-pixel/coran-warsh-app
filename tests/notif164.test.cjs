const {test,assert,fs}=require('./helpers.cjs');
test('v164 renotify partout',()=>{const sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');assert.match(sw,/opts\.renotify = true/);assert.match(sw,/quran-program-v164/);const c=fs.readFileSync(require.resolve('../js/content.js'),'utf8');assert.match(c,/renotify:true/);});
