const test=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs');
const read=p=>fs.readFileSync(require.resolve('../'+p),'utf8');
const content=read('js/content.js'), sw=read('sw.js'), core=read('js/core.js');
const java=read('android/app/src/main/java/io/github/elhex_pixel/qurani/AdhanScheduler.java');
test('v154 logo officiel 512 entier sans rognage partout',()=>{
  assert.match(content,/NX_NOTIF_ICON = 'icons\/qurani-logo-512-v105\.png'/);
  assert.match(sw,/icon: new URL\('\.\/icons\/qurani-logo-512-v105\.png'/);
  assert.match(core,/qurani-logo-512-v105\.png', sizes: '512x512'/);
  for(const s of [content,sw,core]) assert.doesNotMatch(s,/data:image\/png;base64/);
  assert.doesNotMatch(content,/^\s*image:/m); assert.doesNotMatch(sw,/^\s*image:/m);
});
test('v154 titres priere doua test ar fr en',()=>{
  for(const t of ['اقترب وقت صلاة','بقيت ٥ دقائق','approche','Plus que 5 minutes','is approaching','5 minutes left','دعاء بعد الصلاة','Doua après la prière','Dua after prayer']) assert.ok(content.includes(t),t);
  assert.match(content,/nxNotifPrayerText\(it\.key/);
  assert.match(content,/nxNotifDuaTitle\(nxPushLang\(\)\)/);
});
test('v154 Android natif logo grand avec marge et قرآني',()=>{
  assert.match(java,/paddedNotificationIcon/);
  assert.match(java,/size \* 0\.82f/);
  assert.ok((java.match(/setLargeIcon\(paddedNotificationIcon\(context\)\)/g)||[]).length>=3);
  assert.ok((java.match(/setSubText\("قرآني"\)/g)||[]).length>=3);
});

test('v154 aucun lien visible + icone absolue nette',()=>{
  assert.match(content,/nxNotifCleanText/); assert.match(sw,/cleanNotifText/);
  assert.match(content,/new URL\(NX_NOTIF_ICON, location\.href\)/);
  assert.match(sw,/new URL\('\.\/icons\/qurani-logo-512-v105\.png'/);
  const manifest=JSON.parse(read('manifest.json'));
  assert.equal(manifest.name,'قرآني');
  assert.ok(manifest.icons.every(i=>i.purpose==='any'));
});
