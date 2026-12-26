/* Génère une galerie de contrôle des 264 icônes @islamicons/svg (24/28/48 px, clair et sombre) */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const icons = require(path.join(root, 'node_modules', '@islamicons', 'svg', 'icons.json')).icons;
const groups = {};
for (const [name, meta] of Object.entries(icons)) {
  (groups[meta.category] = groups[meta.category] || []).push({ name, ...meta });
}

let html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>معرض أيقونات @islamicons/svg — ${Object.keys(icons).length} أيقونة</title>
<link rel="icon" href="icons/islamicons/quran.svg" type="image/svg+xml" />
<link rel="stylesheet" href="icons/islamicons.css" />
<style>
  body{margin:0;padding:20px;background:#F4F7F5;color:#123B2A;font-family:Tajawal,system-ui,sans-serif}
  h1{font-size:22px;margin:0 0 6px}
  p.lead{margin:0 0 20px;color:#557066}
  h2{font-size:17px;margin:26px 0 10px;border-bottom:1px solid #D7E5DE;padding-bottom:6px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
  .row{display:flex;gap:8px;align-items:center;border:1px solid #DFE9E3;border-radius:12px;padding:10px;background:#fff}
  .row.dark{background:#162621;border-color:#355046;color:#DDF2E7}
  .sizes{display:flex;align-items:center;gap:8px;flex:none}
  .s24{width:24px;height:24px}.s28{width:28px;height:28px}.s48{width:48px;height:48px}
  .meta{min-width:0;flex:1;text-align:right}
  .meta b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .meta small{display:block;font-size:11px;opacity:.65;direction:ltr;text-align:right}
</style>
</head>
<body>
<h1>معرض أيقونات @islamicons/svg (v1.8.0)</h1>
<p class="lead">${Object.keys(icons).length} أيقونة أصلية من الحزمة، معروضة بمقاسات 24 / 28 / 48 بكسل على خلفية فاتحة وداكنة — الملفات منسوخة كما هي دون تعديل.</p>
`;

for (const [cat, list] of Object.entries(groups)) {
  html += `<h2>${cat} (${list.length})</h2><div class="grid">\n`;
  for (const it of list.sort((a, b) => a.name.localeCompare(b.name))) {
    const sizes = [24, 28, 48].map(s => `<span class="ic ic-${it.name} s${s}"></span>`).join('');
    html += `  <div class="row"><div class="sizes">${sizes}</div><div class="meta"><b>${it.title}</b><small>${it.name}.svg</small></div></div>\n`;
    html += `  <div class="row dark"><div class="sizes">${sizes}</div><div class="meta"><b>${it.title}</b><small>${it.name}.svg</small></div></div>\n`;
  }
  html += `</div>\n`;
}
html += `</body>\n</html>\n`;
fs.writeFileSync(path.join(root, 'icon-gallery.html'), html, 'utf8');
console.log(`Galerie générée : ${Object.keys(icons).length} icônes`);
