const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const root=require('node:path').join(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(root+'/manifest.json','utf8'));
const core=fs.readFileSync(root+'/js/app-core.js','utf8');
const html=fs.readFileSync(root+'/index.html','utf8');
const sw=fs.readFileSync(root+'/sw.js','utf8');
const version=JSON.parse(fs.readFileSync(root+'/version.json','utf8')).version;
function pngSize(file){const b=fs.readFileSync(file);assert.equal(b.toString('ascii',1,4),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)];}
test('v162 critères installabilité Chrome Android',()=>{
  assert.ok(manifest.name&&manifest.short_name);
  assert.equal(manifest.display,'standalone');
  assert.ok(manifest.display_override.includes('standalone'));
  assert.equal(manifest.prefer_related_applications,false);
  const base=new URL('https://elhex-pixel.github.io/coran-warsh-app/');
  const start=new URL(manifest.start_url,base),scope=new URL(manifest.scope,base),id=new URL(manifest.id,base);
  assert.ok(start.href.startsWith(scope.href),'start_url dans scope');
  assert.ok(id.href.startsWith(scope.href),'id dans scope');
  for(const purpose of ['any','maskable'])for(const size of [192,512]){
    const icon=manifest.icons.find(i=>i.purpose===purpose&&i.sizes===size+'x'+size);
    assert.ok(icon,purpose+' '+size);
    assert.deepEqual(pngSize(root+'/'+icon.src),[size,size]);
  }
  assert.match(html,/<link rel="manifest" href="manifest\.json" \/>/);
  assert.match(sw,/addEventListener\('fetch'/);
});
test('v162 SW précoce + vraie WebAPK vérifiée, repli APK honnête',()=>{
  assert.ok(html.indexOf('__quraniSwRegistration')<html.indexOf('js/app-core.js'));
  assert.match(core,/nxInstallIsRealApp/);
  assert.match(core,/getInstalledRelatedApps/);
  assert.match(core,/nxInstallShortcutFallback/);
  assert.match(core,/downloads\/coran-warsh\.apk/);
  assert.equal(version,'quran-program-v162');
  assert.match(core,/APP_BUILD='quran-program-v162'/);
  assert.match(sw,/quran-program-v162/);
});
