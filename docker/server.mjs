/* Hosts the site model at home: the page, its map files, the home book, weather and Home Assistant.
   It answers the same calls claude.ai answers for the page (see web/host.js), so the page itself is the same code in both places.
   Only Node is needed. Settings are environment variables; see docs/MAINTAINING.md. */
import http from 'node:http';
import { createReadStream, createWriteStream, existsSync, readFileSync, statSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILE_ID, fail, openStore } from './store.mjs';
import { MARK, importFile } from './import.mjs';
import { startWeather } from './weather.mjs';
import { homeAssistant } from './home-assistant.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
const INLINE = /^(image\/(png|jpeg|webp|gif|avif|heic)|video\/|audio\/|application\/pdf$|text\/plain|application\/json$)/;   // the rest downloads instead of opening
const JSON_MAX = 5e6, FILE_MAX = 200e6, IMPORT_MAX = 2e9;
const sha = s => createHash('sha256').update(s).digest();

export function createApp({ data, site, password = '', hosts = [], ha = {}, weather = {}, log = console }) {
  const store = openStore(data), HA = homeAssistant(ha), wx = weather === false ? null : startWeather(store, weather), maps = join(data, 'maps');
  const okHosts = new Set(['localhost', ...hosts.map(h => h.toLowerCase())]), pass = password && sha(password);
  let frames = "'self'"; try { if (ha.url) frames += ' ' + new URL(ha.url).origin; } catch { log.warn('HA_URL is not a web address'); }
  const CSP = `default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors ${frames}`;
  const tick = setInterval(() => { try { store.backup('nightly'); } catch (e) { log.error('backup:', e.message); } }, 864e5); tick.unref();

  const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
  const body = async req => { let n = 0; const c = []; for await (const b of req) { if ((n += b.length) > JSON_MAX) throw fail(413, 'too_large'); c.push(b); }
    try { return JSON.parse(Buffer.concat(c).toString('utf8')); } catch { throw fail(400, 'invalid_argument'); } };
  const capped = (req, max) => { if (+req.headers['content-length'] > max) throw fail(413, 'too_large'); let n = 0; return async function* () { for await (const b of req) { if ((n += b.length) > max) throw fail(413, 'too_large'); yield b; } }; };

  function send(req, res, file, type, cache, upload = false) {
    const st = statSync(file), tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`, h = { 'content-type': type, etag: tag, 'cache-control': cache, 'accept-ranges': 'bytes' };
    if (upload && !INLINE.test(type)) h['content-disposition'] = 'attachment';
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
    let start = 0, end = st.size - 1, code = 200; const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) { start = m[1] ? +m[1] : Math.max(0, st.size - +m[2]); end = m[1] && m[2] ? Math.min(+m[2], end) : end;
      if (start > end) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); return res.end(); } code = 206; h['content-range'] = `bytes ${start}-${end}/${st.size}`; }
    h['content-length'] = end - start + 1; res.writeHead(code, h); if (req.method === 'HEAD' || !st.size) return res.end();
    pipeline(createReadStream(file, { start, end }), res).catch(() => {}); }
  const under = (root, path) => { const f = resolve(root, '.' + path); return f.startsWith(resolve(root) + sep) && existsSync(f) && statSync(f).isFile() ? f : null; };
  const status = () => { let n = 0; try { n = JSON.parse(readFileSync(join(maps, MARK), 'utf8')).files; } catch { /* no maps yet */ } return { ...store.stats(), maps: n, homeAssistant: HA.on, weather: wx ? wx.state.ok : null, password: !!pass }; };

  async function api(req, res, url) {
    const what = url.pathname.slice(5), path = url.searchParams.get('path') || '', M = req.method;
    // A page on another site can't set this header without asking first, and this server never says yes.
    if (M !== 'GET' && req.headers['x-river-park'] !== '1') throw fail(403, 'forbidden');
    if (what === 'status' && M === 'GET') return json(res, 200, status());
    if (what === 'doc') {
      if (M === 'GET') return json(res, 200, { data: path === 'meta/ha' ? { on: HA.on } : store.get(path) });
      if (M === 'PUT') store.set(path, await body(req)); else if (M === 'PATCH') store.update(path, await body(req)); else if (M === 'DELETE') store.remove(path); else throw fail(405, 'method');
      return json(res, 200, { ok: true }); }
    if (what === 'coll' && M === 'GET') return json(res, 200, { docs: store.list(path) });
    if (what === 'coll' && M === 'POST') return json(res, 200, { id: store.add(path, await body(req)) });
    if (what === 'files' && M === 'POST') return json(res, 200, await store.addFile(capped(req, FILE_MAX), String(req.headers['content-type'] || 'application/octet-stream').slice(0, 100)));
    if (what === 'import' && M === 'POST') { const tmp = join(data, `import-${Date.now()}.tmp`);
      try { await pipeline(capped(req, IMPORT_MAX), createWriteStream(tmp)); const { kept, ...r } = await importFile(tmp, store); return json(res, 200, r); } finally { await rm(tmp, { force: true }); } }
    if (what === 'ha' && M === 'GET') return json(res, 200, { entities: await HA.read(), at: Date.now() });
    if (what === 'events' && M === 'GET') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write('retry: 3000\n\n');
      const on = p => res.write(`data: ${p}\n\n`), beat = setInterval(() => res.write(': \n\n'), 25e3);
      store.bus.on('change', on); return res.on('close', () => { clearInterval(beat); store.bus.off('change', on); }); }
    throw fail(404, 'not_found');
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x'); let p; try { p = decodeURIComponent(url.pathname); } catch { throw fail(400, 'bad_path'); }
      if (p === '/healthz') return json(res, 200, { ok: true });
      const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
      if (!isIP(host) && !okHosts.has(host)) { res.writeHead(421, { 'content-type': 'text/plain' }); return res.end(`This server does not know the name ${host.slice(0, 80)}. Open it by its IP address, or add the name to SITE_HOSTS.`); }
      if (pass) { const [, b] = /^Basic (.+)$/.exec(req.headers.authorization || '') || [], given = b ? Buffer.from(b, 'base64').toString('utf8') : '';
        if (!timingSafeEqual(sha(given.slice(given.indexOf(':') + 1)), pass)) { if (b) await new Promise(r => setTimeout(r, 700)); res.writeHead(401, { 'www-authenticate': 'Basic realm="28 River Park", charset="UTF-8"' }); return res.end('Password needed'); } }
      res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer'); res.setHeader('content-security-policy', CSP);
      if (p.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'method');
      if (p.startsWith('/_blob/')) { const id = p.slice(7), f = store.file(id); if (f) return send(req, res, f.path, f.type, 'private, max-age=31536000, immutable', true);
        const m = FILE_ID.test(id) && under(maps, '/_blob/' + id); if (!m) throw fail(404, 'not_found');
        return send(req, res, m, readFileSync(m).subarray(0, 4).toString() === '%PDF' ? 'application/pdf' : 'application/json', 'private, max-age=31536000, immutable'); }
      if (p === '/' && url.search !== '?go') { const s = status(); if (!s.maps && !s.records) { res.writeHead(302, { location: '/setup' }); return res.end(); } }
      const own = under(site, p === '/' ? '/index.html' : p === '/setup' ? '/setup.html' : p), f = own || under(maps, p);
      if (!f) throw fail(404, 'not_found');
      send(req, res, f, TYPES[extname(f)] || 'application/octet-stream', own ? 'no-cache' : 'private, max-age=86400');
    } catch (e) {
      if (!e.status) log.error(req.method, String(req.url).split('?')[0], e);
      if (res.headersSent) return res.destroy();
      json(res, e.status || 500, { code: e.status ? e.code : 'internal' });
    }
  });
  server.requestTimeout = 30 * 60e3;                               // the map pack is large, and Wi-Fi can be slow
  return { server, store, wx, close: () => { clearInterval(tick); wx?.stop(); server.closeAllConnections(); return new Promise(r => server.close(() => { store.close(); r(); })); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const E = process.env, here = dirname(fileURLToPath(import.meta.url));
  const app = createApp({ data: E.DATA_DIR || '/data', site: E.SITE_DIR || join(here, 'site'), password: E.SITE_PASSWORD, hosts: (E.SITE_HOSTS || '').split(',').map(s => s.trim()).filter(Boolean), ha: { url: E.HA_URL, token: E.HA_TOKEN } });
  app.server.listen(+E.PORT || 8092, () => console.log(`Site model on port ${+E.PORT || 8092}. Home Assistant ${E.HA_URL && E.HA_TOKEN ? 'is set' : 'is not set'}. Password ${E.SITE_PASSWORD ? 'is on' : 'is off'}.`));
  for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => app.close().then(() => process.exit(0)));
}
