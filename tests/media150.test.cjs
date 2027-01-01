const test=require('node:test'); const assert=require('node:assert/strict');
const fs=require('node:fs'); const vm=require('node:vm');
test('v150 MediaSession partout : titre sourate, artiste/album قرآني, artwork logo',()=>{
  let captured=null;
  const ctx={console,URL,location:{href:'https://elhex-pixel.github.io/coran-warsh-app/index.html'},
    navigator:{mediaSession:{setActionHandler(){},setPositionState(){}}},
    MediaMetadata:class{constructor(m){Object.assign(this,m);captured=m;}},
    document:{getElementById:()=>null,querySelectorAll:()=>[]},localStorage:{getItem:()=>null,setItem(){}}};
  vm.createContext(ctx);
  const src=fs.readFileSync(require.resolve('../js/core.js'),'utf8');
  // core.js complet exige beaucoup de DOM : on extrait le bloc MediaSession
  const start=src.indexOf('const NX_MEDIA_ARTWORK'); const end=src.indexOf('function nxMediaSessionClear');
  assert.ok(start>0&&end>start);
  vm.runInContext(src.slice(start,end),ctx);
  ctx.nxMediaSessionSet('quran',{title:'سورة الكهف',artist:'قارئ',album:'ألبوم'},{},null);
  assert.equal(captured.title,'سورة الكهف');
  assert.equal(captured.artist,'قرآني'); assert.equal(captured.album,'قرآني');
  assert.match(captured.artwork[0].src,/^https:\/\/.*qurani-logo-192/);
  assert.match(captured.artwork[1].src,/qurani-logo-512/);
});
test('v150 manifest nom قرآني + tous lecteurs passent par MediaSession centralisee',()=>{
  const man=JSON.parse(fs.readFileSync(require.resolve('../manifest.json'),'utf8'));
  assert.equal(man.name,'قرآني'); assert.equal(man.short_name,'قرآني');
  for(const f of ['content.js','core.js','game.js','reader-image.js','readers.js','reciters.js']){
    assert.match(fs.readFileSync(require.resolve('../js/'+f),'utf8'),/nxMediaSessionSet\(/,f);
  }
});
