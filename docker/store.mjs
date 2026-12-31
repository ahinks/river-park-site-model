// The home book: documents by path ("systems/boiler") in one SQLite file, and attached files beside it.
import { DatabaseSync } from 'node:sqlite';
import { createWriteStream, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { randomBytes } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { join } from 'node:path';

const KEEP = 14;                                                   // nightly database copies
export const FILE_ID = /^[a-f0-9]{32}$/;
const SEG = /^[\w.~-]{1,200}$/;                                    // one path segment
export const fail = (status, code) => Object.assign(new Error(code), { status, code });
const split = (path, even) => { const s = String(path).split('/'); if (s.length % 2 !== (even ? 0 : 1) || !s.every(x => SEG.test(x))) throw fail(400, 'bad_path'); return s; };

export function openStore(dir) {
  const files = join(dir, 'files'), backups = join(dir, 'backups');
  mkdirSync(files, { recursive: true }); mkdirSync(backups, { recursive: true });
  const db = new DatabaseSync(join(dir, 'home-book.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS docs(coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(coll,id));
    CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, type TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL);`);
  const q = {
    get: db.prepare('SELECT data FROM docs WHERE coll=? AND id=?'), list: db.prepare('SELECT id,data FROM docs WHERE coll=? ORDER BY id'),
    put: db.prepare('INSERT INTO docs VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET data=excluded.data, at=excluded.at'),
    del: db.prepare('DELETE FROM docs WHERE coll=? AND id=?'), clear: db.prepare('DELETE FROM docs WHERE coll=?'),
    file: db.prepare('SELECT type,size FROM files WHERE id=?'), addFile: db.prepare('INSERT OR REPLACE INTO files VALUES(?,?,?,?)'),
    count: db.prepare("SELECT count(*) n FROM docs WHERE coll NOT IN ('meta','wx','prefs','audit','hold')"), nfiles: db.prepare('SELECT count(*) n FROM files'),
  };
  const bus = new EventEmitter().setMaxListeners(0);
  const at = path => { const s = split(path, true), id = s.pop(); return [s.join('/'), id]; };
  const plain = v => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw fail(400, 'invalid_argument'); return v; };
  const get = path => { const r = q.get.get(...at(path)); return r ? JSON.parse(r.data) : null; };
  const set = (path, v) => { q.put.run(...at(path), JSON.stringify(plain(v)), Date.now()); bus.emit('change', path); };
  const backup = tag => {
    const f = join(backups, `${tag}-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
    readdirSync(backups).filter(x => x.startsWith(tag + '-') && x.endsWith('.db')).sort().slice(0, -KEEP).forEach(x => rmSync(join(backups, x)));
    return f; };

  return {
    dir, bus, get, set, backup,
    list: coll => { split(coll, false); return q.list.all(coll).map(r => ({ id: r.id, data: JSON.parse(r.data) })); },
    update(path, v) { const old = get(path); if (!old) throw fail(404, 'not_found'); set(path, { ...old, ...plain(v) }); },
    add(coll, v) { split(coll, false); const id = randomBytes(10).toString('hex'); set(`${coll}/${id}`, v); return id; },
    remove(path) { q.del.run(...at(path)); bus.emit('change', path); },
    file: id => { const r = FILE_ID.test(id) && q.file.get(id); return r ? { ...r, path: join(files, id) } : null; },
    async addFile(stream, type) {
      const id = randomBytes(16).toString('hex'), tmp = join(files, id + '.part');
      try { await pipeline(stream, createWriteStream(tmp)); renameSync(tmp, join(files, id)); } catch (e) { rmSync(tmp, { force: true }); throw e; }
      const size = statSync(join(files, id)).size; q.addFile.run(id, type, size, Date.now()); return { id, sizeBytes: size, contentType: type }; },
    stats: () => ({ records: q.count.get().n, files: q.nfiles.get().n }),
    /* Put a home book backup in place. It is the same .json the page's own backup makes. Every section named in the backup
       is replaced; a copy of the database is kept first. blobs: file id -> Buffer. All of it happens, or none of it. */
    importBook(j, blobs = new Map()) {
      const cols = j?.collections; if (!cols || typeof cols !== 'object') throw fail(400, 'not_a_backup');
      const flat = r => { if (r && r.data && r.id && typeof r.data === 'object') return [r.id, r.data]; const { id, ...d } = r; return [id, d]; };
      const rows = Object.entries(cols).flatMap(([c, l]) => { if (!Array.isArray(l)) throw fail(400, 'not_a_backup'); return l.map(r => [c, ...flat(r)]); });
      if (!rows.length) throw fail(400, 'empty_backup');
      rows.forEach(([c, id]) => split(`${c}/${id}`, true)); Object.keys(cols).forEach(c => split(c, false));
      const kept = backup('before-import'), now = Date.now(), days = new Map();
      for (const e of j.history || []) { const { bid, i, who, ...x } = e, d = new Date(e.at); if (isNaN(d)) continue;
        const day = d.toLocaleDateString('sv-SE'), k = `d${day.replace(/-/g, '')}-${String(who || 'anon').replace(/\W/g, '').slice(-12) || 'anon'}`;
        if (!days.has(k)) days.set(k, { day, who: who || null, e: [] }); days.get(k).e.push(x); }
      const types = new Map((j.files || []).map(f => [f.id, f.type || 'application/octet-stream'])), good = [...blobs].filter(([id]) => FILE_ID.test(id));
      for (const [id, b] of good) writeFileSync(join(files, id), b);
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const c of Object.keys(cols)) if (c !== 'meta') q.clear.run(c);
        for (const [c, id, d] of rows) q.put.run(c, id, JSON.stringify(plain(d)), now);
        if (days.size) { q.clear.run('audit'); for (const [id, d] of days) { d.e.sort((a, b) => a.at - b.at); q.put.run('audit', id, JSON.stringify(d), now); } }
        if (j.design) q.put.run('prefs', 'design', JSON.stringify({ v: j.design, at: now, dev: 'import' }), now);
        for (const [id, b] of good) q.addFile.run(id, types.get(id) || 'application/octet-stream', b.length, now);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      for (const p of [...Object.keys(cols), 'audit', 'prefs']) bus.emit('change', p + '/*');
      return { records: rows.length, files: good.length, kept }; },
    close: () => db.close(),
  };
}
