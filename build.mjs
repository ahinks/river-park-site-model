// The one build step. Assembles src/ into the files the artifact serves, in artifact/.
//
//   node build.mjs           build artifact/
//   node build.mjs --check   fail if artifact/ is not what src/ builds (CI runs this)
//
// An include line pulls in another file, relative to the file it is in (index.html, main/main.js and
// addons/all.js are the tables of contents). One include per line, nothing else on it:
//   //@include path     in scripts      /*@include path*/   in styles      <!--@include path-->   in markup
// The build also syntax-checks every script and sets each ?b= cache stamp to a hash of the file it points at,
// so a stamp changes exactly when its file does. No packages needed, only Node.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)), SRC = join(ROOT, 'src'), OUT = join(ROOT, 'artifact');
const INCLUDE = /^(?:\/\/@include (\S+)|\/\*@include (\S+)\*\/|<!--@include (\S+)-->)$/;
const used = new Set();

function assemble(file) {
  if (used.has(file)) throw new Error(`${relative(ROOT, file)} is included twice`);
  used.add(file);
  return readFileSync(file, 'utf8').split('\n').map(line => {
    const m = line.match(INCLUDE);
    if (!m) { if (line.includes('@include ')) throw new Error(`Bad include in ${relative(ROOT, file)}: ${line}`); return line; }
    return assemble(resolve(dirname(file), m[1] || m[2] || m[3])).replace(/\n$/, '');
  }).join('\n');
}

const out = {
  'x/all.js': assemble(join(SRC, 'addons/all.js')),
  'x/x.css': assemble(join(SRC, 'styles/addons.css')),
  'n/boot.js': assemble(join(SRC, 'engine/boot.js')),
  't/index.json': assemble(join(SRC, 'data/tile-index.json')),
};
out['index.html'] = assemble(join(SRC, 'index.html')).replace(/([\w-]+\/[\w-]+\.(?:js|css|json))\?b=\w+/g, (_, f) => {
  if (!out[f]) throw new Error(`index.html stamps ${f}, which the build does not make`);
  return `${f}?b=${createHash('sha256').update(out[f]).digest('hex').slice(0, 10)}`;
});

// A source file nobody includes is a mistake: it would silently never ship.
const orphans = readdirSync(SRC, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => join(f.parentPath, f.name)).filter(f => !used.has(f));
if (orphans.length) throw new Error('Not included anywhere: ' + orphans.map(f => relative(ROOT, f)).join(', '));

const tmp = mkdtempSync(join(tmpdir(), 'rp-build-'));
try {
  const scripts = [['x/all.js', out['x/all.js'], 'js'], ['n/boot.js', out['n/boot.js'], 'mjs']];
  [...out['index.html'].matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].forEach(([, attrs, body], i) => {
    if (body.trim() && !/importmap|application\/json/.test(attrs)) scripts.push([`index.html script ${i + 1}`, body, /type="module"/.test(attrs) ? 'mjs' : 'js']);
  });
  for (const [name, code, ext] of scripts) {
    const f = join(tmp, 'check.' + ext); writeFileSync(f, code);
    try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
    catch (e) { throw new Error(`Syntax error in ${name}\n${e.stderr}`); }
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }

const read = f => { try { return readFileSync(join(OUT, f), 'utf8'); } catch { return null; } };
const stale = Object.keys(out).filter(f => read(f) !== out[f]);
if (process.argv.includes('--check')) {
  if (stale.length) { console.error('Out of date, run "node build.mjs": ' + stale.join(', ')); process.exit(1); }
  console.log(`artifact/ matches src/ (${used.size} source files)`);
} else {
  for (const f of stale) { mkdirSync(dirname(join(OUT, f)), { recursive: true }); writeFileSync(join(OUT, f), out[f]); }
  console.log(`${used.size} source files. ` + (stale.length ? 'Wrote ' + stale.join(', ') : 'Nothing changed'));
}
