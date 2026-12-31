/* Turns the built page (artifact/) into the copy the home server serves: libraries and fonts come from /vendor/ instead of a CDN,
   so the model still opens when the internet is out, and host.js loads first.   node docker/localize.mjs <out folder> */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), nm = join(here, 'node_modules'), out = resolve(process.argv[2] || join(here, 'site')), v = join(out, 'vendor');
const SWAP = [
  ['https://cdn.jsdelivr.net/npm/three@0.170.0/', '/vendor/three/'], ['https://cdn.jsdelivr.net/npm/three@0.128.0/', '/vendor/three128/'],
  ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', '/vendor/three128/build/three.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', '/vendor/jspdf.umd.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js', '/vendor/unused-js-yaml.js'],   // only the claude.ai connector needs it
];
rmSync(out, { recursive: true, force: true }); mkdirSync(v, { recursive: true });
cpSync(join(here, '../artifact'), out, { recursive: true });
for (const p of ['build/three.module.min.js', 'examples/jsm']) cpSync(join(nm, 'three', p), join(v, 'three', p), { recursive: true });
for (const p of ['build/three.min.js', 'examples/js']) cpSync(join(nm, 'three128', p), join(v, 'three128', p), { recursive: true });
cpSync(join(nm, 'jspdf/dist/jspdf.umd.min.js'), join(v, 'jspdf.umd.min.js'));

// fonts: the same three families, renamed to the names the page's styles use
const FONTS = [['@fontsource-variable/archivo', ['wdth.css'], 'Archivo'], ['@fontsource-variable/instrument-sans', ['wdth.css'], 'Instrument Sans'], ['@fontsource/ibm-plex-mono', ['400.css', '500.css', '600.css'], 'IBM Plex Mono']];
let css = ''; mkdirSync(join(v, 'fonts'));
for (const [pkg, sheets, name] of FONTS) for (const s of sheets) {
  css += readFileSync(join(nm, pkg, s), 'utf8').split(/(?=@font-face)/).filter(b => b.includes('@font-face')).map(b => b
    .replace(/font-family:\s*[^;]+;/, `font-family:"${name}";`).replace(/url\(\.\/files\/([^)]+?\.woff2)\)/g, (_, f) => { cpSync(join(nm, pkg, 'files', f), join(v, 'fonts', f)); return `url(${f})`; }).replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '')).join('\n');
}
if ((css.match(/@font-face/g) || []).length < 5) throw new Error('A font is missing from the packages');
writeFileSync(join(v, 'fonts/fonts.css'), css);

for (const f of ['index.html', 'x/all.js', 'n/boot.js', 'x/x.css']) {
  let t = readFileSync(join(out, f), 'utf8'); for (const [a, b] of SWAP) t = t.replaceAll(a, b);
  if (f === 'index.html') {
    t = t.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="/vendor/fonts/fonts.css">');
    const n = t.length; t = t.replace('<html lang="en"><head><meta charset="utf-8">', m => m + '\n<script src="/host.js"></script>'); if (t.length === n) throw new Error('No place for host.js in index.html');
  }
  const cdn = t.match(/https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com|fonts\.g\w+\.com)[^"'\s]*/); if (cdn) throw new Error(`${f} still loads ${cdn[0]}`);
  writeFileSync(join(out, f), t);
}
for (const f of readdirSync(join(here, 'web'))) cpSync(join(here, 'web', f), join(out, f));
console.log('Page ready in ' + out);
