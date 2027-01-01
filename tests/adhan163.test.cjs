const assert=require('assert');const fs=require('fs');const path=require('path');
const root=path.join(__dirname,'..');
const {normalizePrayerPreferences}=require(path.join(root,'interaction-logic.js'));
// nouvelle installation : audio partout sauf sunrise
let p=normalizePrayerPreferences({},true);
assert.deepStrictEqual([p.modes.fajr,p.modes.dhuhr,p.modes.asr,p.modes.maghrib,p.modes.isha],['audio','audio','audio','audio','audio']);
// migration ancien motif silencieux
p=normalizePrayerPreferences({modes:{fajr:'audio',sunrise:'silent',dhuhr:'silent',asr:'silent',maghrib:'silent',isha:'audio'}},false);
assert.strictEqual(p.modes.maghrib,'audio');assert.strictEqual(p.modes.dhuhr,'audio');
// choix utilisateur différent respecté
p=normalizePrayerPreferences({modes:{fajr:'vibrate',dhuhr:'silent',asr:'audio',maghrib:'audio',isha:'audio'}},false);
assert.strictEqual(p.modes.dhuhr,'silent');assert.strictEqual(p.modes.fajr,'vibrate');
// canal natif v2 sonore
const java=fs.readFileSync(path.join(root,'android/app/src/main/java/io/github/elhex_pixel/qurani/AdhanScheduler.java'),'utf8');
assert.ok(java.includes('adhan_alerts_v2')&&java.includes('TYPE_ALARM')&&java.includes('enableVibration(true)'));
const svc=fs.readFileSync(path.join(root,'android/app/src/main/java/io/github/elhex_pixel/qurani/AdhanService.java'),'utf8');
assert.ok(svc.includes('Adhan%20mp3/azan'));
assert.strictEqual(JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).version,'quran-program-v163');
console.log('adhan163 ok');
