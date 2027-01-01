const test=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs');
const content=fs.readFileSync(require.resolve('../js/content.js'),'utf8');
const sw=fs.readFileSync(require.resolve('../sw.js'),'utf8');
const core=fs.readFileSync(require.resolve('../js/app-core.js'),'utf8');
test('v151 options modernes localisees',()=>{
  assert.match(content,/function nxNotifModern/);
  assert.match(content,/افتح المراجعة/); assert.match(content,/لاحقاً/);
  assert.match(content,/Ouvrir la révision/); assert.match(content,/Open review/);
  assert.match(content,/NX_NOTIF_ICON = 'icons\/qurani-logo-512-v105\.png'/); assert.match(content,/icon: new URL\(NX_NOTIF_ICON/); assert.doesNotMatch(content,/^\s*image:/m);
  assert.match(content,/vibrate: \[70, 40, 70\]/);
  assert.match(content,/renotify = false/);
});
test('v151 push SW moderne + later + deep link',()=>{
  assert.match(sw,/icon: new URL\('\.\/icons\/qurani-logo-512-v105\.png'/); assert.doesNotMatch(sw,/^\s*image:/m);
  assert.match(sw,/event\.action === 'later'/);
  assert.match(sw,/qurani-open/);
  assert.match(content,/url: '\.\/\?open=' \+ kind/);
  assert.match(core,/nxOpenFromNotification/);
});
test('v151 tous les types branches',()=>{
  for(const k of ['prayer','review','dua','test']) assert.match(content,new RegExp("'"+k+"'")); assert.match(core,/'wird'/);
});
