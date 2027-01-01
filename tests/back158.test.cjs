const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const root=path.join(__dirname,'..');
const app=fs.readFileSync(path.join(root,'js/app-core.js'),'utf8');
const prayer=fs.readFileSync(path.join(root,'js/prayer.js'),'utf8');
const main=fs.readFileSync(path.join(root,'android/app/src/main/java/io/github/elhex_pixel/qurani/MainActivity.java'),'utf8');

function harness(){
  const els={}; const mk=()=>({classList:{_s:new Set(),contains(c){return this._s.has(c)},add(c){this._s.add(c)},remove(c){this._s.delete(c)}}});
  ['nxSheet','nxWarsh','nxHafs','qualitySheet','homeNew','prayers','journey'].forEach(id=>els[id]=mk());
  els.nxWarsh.classList.add('hidden'); els.nxHafs.classList.add('hidden');
  const stack=[]; let listener=null; const shown=[];
  const history={pushState(st){stack.push(st)},replaceState(st){stack[stack.length-1]=st},back(){stack.pop();listener({state:stack[stack.length-1]})}};
  const ctx={console,history,location:{pathname:'/',search:''},window:{addEventListener:(t,f)=>{listener=f}},
    document:{getElementById:id=>els[id]||null},showTab:id=>shown.push(id),
    nxSheetBackFn:null,nxCloseSheet:()=>els.nxSheet.classList.remove('show'),
    nxJourneyView:{mode:'map',juz:0},nxJourneyOpen:j=>{ctx.nxJourneyView={mode:'juz',juz:j}},nxGameBackToMap:()=>{ctx.nxJourneyView={mode:'map',juz:0}},
    closeQualityPrompt:()=>els.qualitySheet.classList.remove('show')};
  ctx.window.history=history;
  const block=app.slice(app.indexOf('/* v158'),app.indexOf('function showTab(id){'));
  vm.createContext(ctx); vm.runInContext(block,ctx);
  return {ctx,els,stack,shown,back:()=>history.back(),setNav:id=>vm.runInContext(`nxNavCurrent='${id}'`,ctx)};
}
test('v158 Android back: sheet closes before leaving screen',()=>{
  const h=harness(); h.setNav('prayers'); h.ctx.nxNavPush('section','prayers');
  h.els.nxSheet.classList.add('show'); h.ctx.nxNavSheetOpened();
  h.back(); assert.equal(h.els.nxSheet.classList.contains('show'),false); assert.deepEqual(h.shown,[]);
  h.back(); assert.deepEqual(h.shown,['homeNew']); // retour accueil avant sortie
});
test('v158 Android back: game lesson returns to juz, then map',()=>{
  const h=harness(); h.setNav('journey'); h.ctx.nxJourneyView={mode:'lesson',juz:2};
  h.back(); assert.equal(h.ctx.nxJourneyView.mode,'juz');
  h.back(); assert.equal(h.ctx.nxJourneyView.mode,'map');
});
test('v158 wiring: showTab pushes, sheet pushes/consumes, native WebView back',()=>{
  assert.match(app,/if\(!nxNavRestoring && target !== nxNavCurrent\) nxNavPush\('section', target\)/);
  assert.match(app,/addEventListener\('popstate'/);
  assert.match(prayer,/nxNavSheetOpened\(\)/); assert.match(prayer,/nxNavSheetConsume\(\)/);
  assert.match(main,/webView\.canGoBack\(\)[\s\S]*webView\.goBack\(\)/);
  assert.match(app,/APP_BUILD='quran-program-v158'/);
});
