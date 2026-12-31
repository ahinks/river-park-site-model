// One door for both files Setup accepts: the map pack (.zip) and a home book backup (.zip or .json).
import { mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { openZip } from './zip.mjs';
import { fail } from './store.mjs';

export const MARK = 'river-park-maps.json';                        // inside the map pack: {format, files}
export async function importFile(path, store) {
  const fh = await open(path), { buffer } = await fh.read(Buffer.alloc(2), 0, 2, 0); await fh.close();
  if (buffer.toString() !== 'PK') {
    let j; try { j = JSON.parse(await readFile(path, 'utf8')); } catch { throw fail(400, 'not_a_backup'); }
    return { kind: 'book', ...store.importBook(j) };
  }
  const zip = await openZip(path);
  try {
    if (zip.has(MARK)) return { kind: 'maps', files: await unpackMaps(zip, join(store.dir, 'maps')) };
    if (!zip.has('home-book.json')) throw fail(400, 'not_a_backup');
    const j = JSON.parse((await zip.read('home-book.json')).toString('utf8')), blobs = new Map();
    for (const f of j.files || []) if (zip.has(f.path)) blobs.set(f.id, await zip.read(f.path));
    return { kind: 'book', missing: (j.files || []).length - blobs.size, ...store.importBook(j, blobs) };
  } finally { await zip.close(); }
}

// Unpack beside the current maps, then swap, so a failed upload leaves the old ones in place.
async function unpackMaps(zip, dir) {
  const next = dir + '.new', old = dir + '.old', root = resolve(next) + sep;
  await rm(next, { recursive: true, force: true });
  const want = JSON.parse((await zip.read(MARK)).toString('utf8')).files; let n = 0;
  for (const name of zip.names) {
    const to = resolve(next, name); if (!to.startsWith(root)) throw fail(400, 'bad_zip');
    await mkdir(dirname(to), { recursive: true }); await writeFile(to, await zip.read(name)); if (name !== MARK) n++;
  }
  if (n !== want) throw fail(400, 'maps_incomplete');
  await rm(old, { recursive: true, force: true }); if (existsSync(dir)) await rename(dir, old);
  await rename(next, dir); await rm(old, { recursive: true, force: true }); return n;
}
