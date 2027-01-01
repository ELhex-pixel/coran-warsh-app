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
const DAY = 86400000;
const T0 = new Date('2027-01-01T10:00:00').getTime();

test('v148 مراجعة : vert, orange 24h, rouge 3 jours', ()=>{
  const c = loadGame();
  const g = c.nxGameNormalize({});
  c.nxReviewRecord(g, 5, true, T0);
  assert.equal(c.nxReviewStatus(g.review[5], T0), 'green');
  assert.equal(c.nxReviewStatus(g.review[5], T0 + 23*3600000), 'green');
  assert.equal(c.nxReviewStatus(g.review[5], T0 + DAY), 'orange');
  assert.equal(c.nxReviewStatus(g.review[5], T0 + 3*DAY), 'red');
});

test('v148 مراجعة : délais espacés 1,3,7,14,30 puis plafond', ()=>{
  const c = loadGame();
  const g = c.nxGameNormalize({});
  let t = T0; const dues = [];
  for(let i=0;i<6;i++){ const e=c.nxReviewRecord(g,7,true,t); dues.push((e.due-t)/DAY); t=e.due; }
  assert.equal(JSON.stringify(dues),'[1,3,7,14,30,30]');
  assert.equal(c.nxReviewStatus(g.review[7], t), 'orange');
  c.nxReviewRecord(g,7,true,t);
  assert.equal(c.nxReviewStatus(g.review[7], t), 'green');
});

test('v148 مراجعة : échec = orange le lendemain, rouges d abord', ()=>{
  const c = loadGame();
  const g = c.nxGameNormalize({});
  c.nxReviewRecord(g, 9, false, T0);
  assert.equal(c.nxReviewStatus(g.review[9], T0 + DAY), 'orange');
  g.review[3] = { at:T0-10*DAY, due:T0-9*DAY, step:0 };
  g.review[4] = { at:T0-2*DAY, due:T0-DAY, step:0 };
  const due = c.nxReviewDueList(g, T0);
  assert.equal(JSON.stringify(due.map(d=>d.page)),'[3,4]');
  assert.equal(due[0].status,'red');
});

test('v148 migration : progression existante sans perte', ()=>{
  const c = loadGame();
  const g = c.nxGameNormalize({ noor: 120, donePages:{1:1,2:1}, review:{2:{at:T0,due:T0+DAY,step:0}} });
  const getPage = p => p===3 ? {h:1,n:1,d:'2026-12-20'} : {};
  assert.equal(c.nxReviewMigrate(g, getPage, T0), true);
  assert.equal(g.noor, 120);
  assert.ok(g.review[1] && g.review[2] && g.review[3]);
  assert.equal(c.nxReviewStatus(g.review[1], T0), 'green');
  assert.equal(c.nxReviewStatus(g.review[3], T0), 'red');
});

test('v148 défi : ayah différente à chaque question, mots différents', ()=>{
  const c = loadGame();
  const ayat = [];
  for(let i=1;i<=8;i++) ayat.push({ sura_no:2, sura_name_ar:'البقرة', aya_no:i,
    aya_text:'كلمة'+i+' ألف باء جيم دال هاء واو زاي حاء طاء ياء كاف لام ميم نون' });
  ayat.push(ayat[0]); // doublon données
  for(const seed of ['5:2027-01-01','6:2027-01-01','7:2027-01-02']){
    const qs = c.nxGameChallenges(ayat, seed, 1);
    assert.equal(qs.length, 3);
    assert.equal(new Set(qs.map(q=>q.sura_no+':'+q.aya_no)).size, 3);
    assert.equal(new Set(qs.map(q=>c.nxGameNormWord(q.answer))).size, 3);
  }
  // v153 page courte : jamais hors page, même ayah mots différents
  const qs = c.nxGameChallenges(ayat.slice(0,1), 'x', 1);
  assert.equal(qs.length, 3);
  assert.ok(qs.every(q=>q.sura_no===2 && q.aya_no===1));
  assert.equal(new Set(qs.map(q=>c.nxGameNormWord(q.answer))).size, 3);
});
