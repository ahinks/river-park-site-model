// The home server, end to end over HTTP, with stand-ins for Home Assistant and the weather service.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { createApp } from '../server.mjs';
import { fromNws } from '../weather.mjs';

const quiet = { log() {}, warn() {}, error() {} }, NWS = { currentobservation: { Temp: '39', Winds: '7', Windd: '250', Gust: 'NA', Weather: 'NA', Relh: '54', name: 'Chicopee' }, time: { startPeriodName: ['Tonight', 'Friday'], tempLabel: ['Low', 'High'] }, data: { temperature: ['19', '30'], pop: [null, '40'], weather: ['Clear', 'Snow'], hazard: ['Wind Advisory'] } };
export function zip(files) {                                       // every other entry deflated, so both kinds are read
  const parts = [], cen = []; let off = 0;
  Object.entries(files).forEach(([name, v], i) => { const d = Buffer.from(v), z = i % 2 ? deflateRawSync(d) : d, nm = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46), m = i % 2 ? 8 : 0;
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(m, 8); h.writeUInt32LE(crc32(d), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(m, 10); c.writeUInt32LE(crc32(d), 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, nm, z); cen.push(c, nm); off += 30 + nm.length + z.length; });
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 8); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]); }

let ha, haMode = 'ok', haSaw, app, base, dir; const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const W = { 'x-river-park': '1' }, api = (m, what, path, body, h = W) => fetch(`${base}/api/${what}${path ? '?path=' + encodeURIComponent(path) : ''}`, { method: m, headers: h, body: body === undefined ? undefined : typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body) });
const J = async p => (await p).json(), doc = async p => (await J(api('GET', 'doc', p))).data;
const start = async (o = {}) => { const a = createApp({ data: dir, site: join(dir, 'site'), weather: { fetch_: async () => new Response(JSON.stringify(NWS)) }, log: quiet, ...o }); return [a, await listen(a.server)]; };
const raw = (url, headers) => new Promise((ok, no) => http.get(url, { headers }, r => { r.resume(); ok(r.statusCode); }).on('error', no));

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'rp-host-')); mkdirSync(join(dir, 'site')); writeFileSync(join(dir, 'site/index.html'), '<p>model'); writeFileSync(join(dir, 'site/setup.html'), '<p>setup');
  ha = http.createServer((q, r) => { haSaw = q.headers.authorization; if (haMode === 'denied') { r.writeHead(401); return r.end(); }
    r.end(JSON.stringify([{ entity_id: 'sensor.b', state: '58', attributes: { friendly_name: 'Basement temperature', unit_of_measurement: '°F', secret: 'x' } }, { entity_id: 'person.a', state: 'not_home', attributes: { friendly_name: 'Alex' } }, { entity_id: 'light.b', state: 'on', attributes: { friendly_name: 'Basement temperature' } }])); });
  const url = await listen(ha); [app, base] = await start({ ha: { url, token: 'tok' }, hosts: ['house.lan'] }); await app.wx.first;
});
after(async () => { await app.close(); ha.close(); ha.closeAllConnections(); rmSync(dir, { recursive: true }); });

test('a first visit goes to setup, and /?go skips it', async () => {
  const r = await fetch(base + '/', { redirect: 'manual' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/setup');
  assert.equal(await (await fetch(base + '/?go')).text(), '<p>model'); });

test('documents: add, read, update, list, delete', async () => {
  const { id } = await J(api('POST', 'coll', 'notes', { a: 1 })); await api('PATCH', 'doc', 'notes/' + id, { b: 2 });
  assert.deepEqual(await doc('notes/' + id), { a: 1, b: 2 }); assert.equal((await J(api('GET', 'coll', 'notes'))).docs.length, 1);
  await api('DELETE', 'doc', 'notes/' + id); assert.equal(await doc('notes/' + id), null);
  assert.equal((await api('PATCH', 'doc', 'notes/none', { b: 2 })).status, 404); assert.equal((await api('PUT', 'doc', 'notes/x', [1])).status, 400); assert.equal((await api('PUT', 'doc', 'notes', {})).status, 400); });

test('other sites cannot write, and only known names are answered', async () => {
  assert.equal((await api('PUT', 'doc', 'notes/x', { a: 1 }, {})).status, 403); assert.equal(await doc('notes/x'), null);
  assert.equal(await raw(base + '/api/status', { host: 'evil.example' }), 421); assert.equal(await raw(base + '/api/status', { host: 'house.lan:8092' }), 200); });

test('paths stay inside the site and map folders', async () => {
  for (const p of ['/..%2fhome-book.db', '/%2e%2e/home-book.db', '/_blob/..%2f..%2fhome-book.db']) assert.equal(await raw(base + p, {}), 404, p); });

test('an open page hears about a change', async () => {
  const c = new AbortController(), r = await fetch(base + '/api/events', { signal: c.signal }), rd = r.body.getReader(); await rd.read();
  api('PUT', 'doc', 'notes/live', { a: 1 }); let t = ''; while (!t.includes('data:')) t += new TextDecoder().decode((await rd.read()).value);
  assert.match(t, /data: notes\/live/); c.abort(); await api('DELETE', 'doc', 'notes/live'); });

test('uploads come back, ranges work, and web pages never open inline', async () => {
  const f = await J(api('POST', 'files', '', '0123456789', { ...W, 'content-type': 'video/mp4' })), u = base + '/_blob/' + f.id;
  const r = await fetch(u, { headers: { range: 'bytes=2-4' } }); assert.equal(r.status, 206); assert.equal(await r.text(), '234'); assert.equal(await (await fetch(u, { headers: { range: 'bytes=-3' } })).text(), '789');
  for (const t of ['text/html', 'image/svg+xml']) { const h = await J(api('POST', 'files', '', '<script>', { ...W, 'content-type': t })), g = await fetch(base + '/_blob/' + h.id); assert.equal(g.headers.get('content-disposition'), 'attachment', t); } });

test('Home Assistant: only named sensors, never the token or anyone\'s whereabouts', async () => {
  const j = await J(api('GET', 'ha')); assert.equal(haSaw, 'Bearer tok');
  assert.deepEqual(j.entities, [{ names: ['basement temperature'], domain: 'sensor', state: '58', attr: { unit_of_measurement: '°F' } }]); assert.deepEqual(await doc('meta/ha'), { on: true });
  haMode = 'denied'; assert.equal((await J(api('GET', 'ha'))).code, 'needs_reauth'); haMode = 'ok'; });

test('weather is saved in the shape the page reads', async () => {
  const w = await doc('wx/now'); assert.equal(w.kind, 'rp-weather'); assert.equal(w.temp_f, 39); assert.equal(w.weather, 'Clear'); assert.equal(w.gust_mph, null); assert.equal(w.alerts[0].name, 'Wind Advisory'); assert.equal(w.periods[1].pop, 40);
  assert.throws(() => fromNws({ ...NWS, currentobservation: { Temp: 'NA' } })); });

const ID = 'a'.repeat(32), BOOK = { format: 'river-park-home-book', collections: { systems: [{ id: 'boiler', name: 'Boiler', files: [{ id: ID, name: 'b.jpg' }] }], notes: [] }, history: [{ at: Date.UTC(2026, 11, 1, 17), op: 'add', c: 'systems', id: 'boiler', who: 'u1', bid: 'x', i: 0 }], files: [{ id: ID, name: 'b.jpg', type: 'image/jpeg', path: 'files/b.jpg' }], design: { 'rp-paint': 'red' } };
test('a home book backup goes in whole, replaces what it names, and keeps a copy first', async () => {
  await api('PUT', 'doc', 'notes/old', { a: 1 }); await api('PUT', 'doc', 'systems/gone', { a: 1 });
  const r = await J(api('POST', 'import', '', zip({ 'home-book.json': JSON.stringify(BOOK), 'files/b.jpg': 'JPEG' }))); assert.deepEqual(r, { kind: 'book', missing: 0, records: 1, files: 1 });
  assert.equal((await doc('systems/boiler')).name, 'Boiler'); assert.equal(await doc('systems/gone'), null); assert.equal(await doc('notes/old'), null);
  const p = await fetch(base + '/_blob/' + ID); assert.equal(p.headers.get('content-type'), 'image/jpeg'); assert.equal(await p.text(), 'JPEG');
  const { docs: [a] } = await J(api('GET', 'coll', 'audit')); assert.equal(a.data.day, '2026-12-01'); assert.equal(a.data.e[0].op, 'add'); assert.equal((await doc('prefs/design')).v['rp-paint'], 'red');
  assert.ok(readdirSync(join(dir, 'backups')).some(f => f.startsWith('before-import'))); });

test('a bad backup changes nothing', async () => {
  for (const [b, code] of [['{"collections":{"systems":[]}}', 'empty_backup'], ['nope', 'not_a_backup'], [zip({ 'a.txt': 'x' }), 'not_a_backup'], [zip({ 'home-book.json': JSON.stringify(BOOK) }).subarray(0, 200), 'bad_zip']]) assert.equal((await J(api('POST', 'import', '', b))).code, code);
  assert.equal((await doc('systems/boiler')).name, 'Boiler'); });

test('a map pack goes in, and a short or damaged one leaves the old maps alone', async () => {
  const M = 'river-park-maps.json', B = 'b'.repeat(32), good = zip({ [M]: '{"files":2}', 'p2/meta.json': '{"v":1}', ['_blob/' + B]: '{"z":1}' });
  assert.deepEqual(await J(api('POST', 'import', '', good)), { kind: 'maps', files: 2 }); assert.equal(await (await fetch(base + '/p2/meta.json')).text(), '{"v":1}'); assert.equal((await fetch(base + '/_blob/' + B)).headers.get('content-type'), 'application/json');
  assert.equal((await J(api('POST', 'import', '', zip({ [M]: '{"files":3}', 'p2/meta.json': '{"v":2}' })))).code, 'maps_incomplete');
  const hurt = Buffer.from(good); hurt[hurt.indexOf('{"v":1}') + 2] ^= 1; assert.equal((await api('POST', 'import', '', zip({ [M]: '{"files":1}', '../evil': 'x' }))).status, 400);
  await api('POST', 'import', '', hurt); assert.equal(await (await fetch(base + '/p2/meta.json')).text(), '{"v":1}'); });

test('a password covers everything but the health check', async () => {
  const d2 = mkdtempSync(join(tmpdir(), 'rp-pass-')), a = createApp({ data: d2, site: join(dir, 'site'), password: 'pw', weather: false, log: quiet }), u = await listen(a.server);
  assert.equal(await raw(u + '/setup', {}), 401); assert.equal(await raw(u + '/healthz', {}), 200); assert.equal(await raw(u + '/setup', { authorization: 'Basic ' + btoa('x:pw') }), 200); assert.equal(await raw(u + '/setup', { authorization: 'Basic ' + btoa('x:no') }), 401);
  await a.close(); rmSync(d2, { recursive: true }); });
