const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function loadGame(){
  const ctx = { console, state:{nx:{}}, n:v=>String(v), todayStr:()=>'2027-01-01',
    document:{getElementById:()=>null,querySelectorAll:()=>[]}, navigator:{}, localStorage:{getItem:()=>null,setItem(){}} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(require.resolve('../js/game.js'),'utf8'), ctx);
  return ctx;
}
test('v149 notification orange 24h douce, ar/fr/en, nombre pages', ()=>{
  const c = loadGame();
  const due = [{page:1,status:'orange'},{page:2,status:'orange'},{page:3,status:'orange'}];
  const ar = c.nxReviewNotification(due,'ar');
  assert.equal(ar.title,'🟠 حان وقت المراجعة'); assert.match(ar.body,/3 صفحات/);
  assert.equal(c.nxReviewNotification(due,'fr').title,'🟠 C’est l’heure de réviser');
  assert.match(c.nxReviewNotification(due,'fr').body,/3 pages/);
  assert.equal(c.nxReviewNotification(due,'en').title,'🟠 Time to review');
  assert.match(c.nxReviewNotification([{page:1,status:'orange'}],'ar').body,/صفحة واحدة/);
});
test('v149 notification rouge 3 jours motivante, une seule si mixte', ()=>{
  const c = loadGame();
  const due = [{page:1,status:'red'},{page:2,status:'orange'}];
  const ar = c.nxReviewNotification(due,'ar');
  assert.equal(ar.status,'red'); assert.equal(ar.title,'🔴 صفحات تنتظرك');
  assert.match(ar.body,/صفحتان/); assert.match(ar.body,/٣ أيام/); assert.match(ar.body,/لا بأس/);
  assert.equal(c.nxReviewNotification(due,'fr').title,'🔴 Des pages t’attendent');
  assert.equal(c.nxReviewNotification(due,'en').title,'🔴 Pages are waiting for you');
  assert.equal(c.nxReviewNotification([],'ar'),null);
});
test('v149 planning + local : meme texte, meme tag, icone app', ()=>{
  const src = fs.readFileSync(require.resolve('../js/content.js'),'utf8');
  assert.equal((src.match(/nxReviewNotification\(nxReviewDueList/g)||[]).length,2);
  assert.match(src,/nxPushNotifId\('review', 'today', dueAt\)/);
  assert.match(src,/icon: 'icons\/qurani-logo-192-v105\.png'/);
});
