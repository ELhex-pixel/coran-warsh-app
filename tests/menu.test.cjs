const test=require('node:test'); const assert=require('node:assert'); const fs=require('node:fs'); const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const menu=html.slice(html.indexOf('id="menu"'),html.indexOf('id="search"'));
const css=fs.readFileSync(path.join(root,'style-new.css'),'utf8');
test('v127 القائمة: 16 cartes, 2 groupes, 6 rangées, aucun tall/wide',()=>{
  assert.equal((menu.match(/nx-menu-card/g)||[]).length,15);
  assert.equal((menu.match(/nx-menu-group/g)||[]).length,2);
  assert.equal((menu.match(/nx-setting-row/g)||[]).length,7);
  assert.ok(!/nx-menu-card (tall|wide)/.test(menu));
  const titles=[...menu.matchAll(/<h3>(.*?)<\/h3>/g)].map(m=>m[1]);
  assert.deepEqual(titles.slice(0,3),['المصحف','ورش عن نافع','حفص عن عاصم']);
  assert.ok(titles.includes('البث المباشر')&&titles.includes('السبحة')&&titles.includes('القبلة'));
});
test('v127 القائمة: CSS compact, padding bas nav, sombre',()=>{
  assert.ok(css.includes('#menu{padding-bottom:calc(118px'));
  assert.ok(css.includes('#menu .nx-menu-card{min-height:104px'));
  assert.ok(css.includes('body.nx.dark #menu .nx-menu-card'));
});

test('v128 مشاركة التطبيق: rangée dorée avant اللغة, partage natif + copie',()=>{
  const share=menu.indexOf('nx-share-row'), lang=menu.indexOf('nxOpenLangPicker');
  assert.ok(share>-1 && lang>-1 && share<lang);
  assert.ok(menu.includes('مشاركة التطبيق') && menu.includes('onclick="nxShareApp()"'));
  const core=fs.readFileSync(path.join(root,'js/app-core.js'),'utf8');
  assert.ok(core.includes('nav.share(data)') && core.includes('https://elhex-pixel.github.io/coran-warsh-app/'));
  assert.ok(core.includes('تم نسخ الرابط ✓') && core.includes("e.name === 'AbortError'"));
  assert.ok(css.includes('#menu .nx-share-row') && css.includes('body.nx.dark #menu .nx-share-row'));
  const i18n=fs.readFileSync(path.join(root,'js/i18n.js'),'utf8');
  assert.ok(i18n.includes('"مشاركة التطبيق"') && i18n.includes('Partager l\'application') && i18n.includes('Share the app'));
});

test('v131 barre recherche en haut du القائمة, carte البحث retirée',()=>{
  const bar=menu.indexOf('nx-menu-searchbar'), chips=menu.indexOf('nxMenuChips'), grid=menu.indexOf('nxMenuGrid');
  assert.ok(bar>-1 && bar<chips && bar<grid);
  assert.ok(menu.includes('سور وقرّاء وأذكار وكلمات في المصحف'));
  assert.equal((menu.match(/nxOpenSearch\(\)/g)||[]).length,1);
  assert.ok(css.includes('#menu .nx-menu-searchbar') && css.includes('body.nx.dark #menu .nx-menu-searchbar'));
});
