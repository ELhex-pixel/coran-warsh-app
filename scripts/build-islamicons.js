/* Copie les SVG originaux de @islamicons/svg et génère les classes CSS .ic-* */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'node_modules', '@islamicons', 'svg', 'icons');
const dstDir = path.join(root, 'icons', 'islamicons');
fs.mkdirSync(dstDir, { recursive: true });

const names = fs.readdirSync(srcDir).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
for (const name of names) {
  fs.copyFileSync(path.join(srcDir, name + '.svg'), path.join(dstDir, name + '.svg'));
}

let css = `/* Famille officielle @islamicons/svg (v1.8.0) — ${names.length} fichiers SVG originaux, colorés via currentColor */\n`;
css += `.ic{display:inline-block;flex:none;width:22px;height:22px;background-color:currentColor;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain;vertical-align:middle}\n`;
css += `.ic-sm{width:18px;height:18px}\n.ic-lg{width:26px;height:26px}\n`;
for (const name of names) {
  css += `.ic-${name}{-webkit-mask-image:url("islamicons/${name}.svg");mask-image:url("islamicons/${name}.svg")}\n`;
}
css += `/* Tailles dans les contextes existants */\n`;
css += `body.nx .nx-logo .ic{width:26px;height:26px}\n`;
css += `body.nx .tab-icon .ic{width:23px;height:23px}\n`;
css += `body.nx .nx-tile-icon .ic{width:28px;height:28px}\n`;
css += `body.nx .nx-menu-card .nx-menu-icon .ic{width:22px;height:22px}\n`;
css += `body.nx .nx-menu-card.tall .nx-menu-icon .ic{width:26px;height:26px}\n`;
css += `body.nx .nx-shortcut .ic{width:23px;height:23px}\n`;
css += `body.nx .nx-wird-icon .ic{width:24px;height:24px}\n`;
css += `body.nx .task-icon .ic{width:20px;height:20px}\n`;
css += `body.nx .nx-content-search .ic,body.nx .nx-menu-foot .ic{width:18px;height:18px}\n`;

fs.writeFileSync(path.join(root, 'icons', 'islamicons.css'), css, 'utf8');

/* Met à jour la liste des icônes pré-mises en cache par le service worker */
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8');
const eol = sw.includes('\r\n') ? '\r\n' : '\n';
const list = names.map(name => `  './icons/islamicons/${name}.svg',`).join(eol);
const updated = sw.replace(
  /(\s*\/\/ BEGIN_ISLAMICONS\r?\n)[\s\S]*?(\s*\/\/ END_ISLAMICONS)/,
  (_, before, after) => `${before}${list}${eol}${after}`
);
fs.writeFileSync(swPath, updated, 'utf8');
console.log(`${names.length} icônes copiées, ${names.length} classes CSS générées et cache SW mis à jour`);
