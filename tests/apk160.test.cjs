const fs=require('fs'),assert=require('assert');
const root=fs.readFileSync('capacitor.config.json','utf8');
const assets=fs.readFileSync('android/app/src/main/assets/capacitor.config.json','utf8');
for(const c of [root,assets]){const j=JSON.parse(c);assert.strictEqual(j.server.url,'https://elhex-pixel.github.io/coran-warsh-app/');assert.ok(!c.includes('localhost'));}
const bg=fs.readFileSync('android/app/build.gradle','utf8');
assert.ok(bg.includes('verifyCapacitorConfig'));assert.ok(bg.includes('versionCode 160'));
console.log('apk160 ok');
