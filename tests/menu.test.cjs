const test=require('node:test'); const assert=require('node:assert'); const fs=require('node:fs'); const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const menu=html.slice(html.indexOf('id="menu"'),html.indexOf('id="search"'));
const css=fs.readFileSync(path.join(root,'style-new.css'),'utf8');
test('v127 القائمة: 16 cartes, 2 groupes, 6 rangées, aucun tall/wide',()=>{
  assert.equal((menu.match(/nx-menu-card/g)||[]).length,16);
  assert.equal((menu.match(/nx-menu-group/g)||[]).length,2);
  assert.equal((menu.match(/nx-setting-row/g)||[]).length,6);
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
