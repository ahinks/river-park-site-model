// The hosted page in a real browser: add a home book and maps through Setup, open the model, and use it. Nothing may load from
// outside this server.   node docker/localize.mjs && node docker/test/browser.cjs     (needs tests/node_modules for playwright)
//   MAPS=river-park-maps.zip BOOK=backup.zip node docker/test/browser.cjs    use real files, and then also expect every map layer
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [path.join(__dirname, '../../tests'), __dirname] }));
const OUT = path.join(__dirname, 'out'), listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const BOOK = { collections: { systems: [{ id: 'boiler', name: 'Boiler', category: 'Heating' }], maint: [{ id: 'm1', task: 'Boiler service', every: 12, last: '2026-10-02' }] } };

(async () => {
  const { createApp } = await import('../server.mjs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-browser-')); fs.mkdirSync(OUT, { recursive: true });
  const ha = http.createServer((q, r) => r.end(JSON.stringify([{ entity_id: 'sensor.b', state: '58', attributes: { friendly_name: 'Basement temperature', unit_of_measurement: '°F' } }, { entity_id: 'binary_sensor.w', state: 'off', attributes: { friendly_name: 'Water heater leak' } }])));
  const app = createApp({ data: dir, site: path.join(__dirname, '../site'), ha: { url: await listen(ha), token: 't' } }), base = await listen(app.server); await app.wx.first;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const bad = [], check = (name, ok, more) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || more == null ? '' : ': ' + more}`); if (!ok) bad.push(name); };
  const open = async (url, vp = { width: 1280, height: 800 }) => { const p = await (await browser.newContext({ viewport: vp })).newPage();
    p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) check('outside request', false, r.url()); });
    p.on('pageerror', e => check('script error', false, e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) check('console error', false, m.text().slice(0, 200)); });
    await p.goto(base + url); return p; };
  try {
    const s = await open('/'); check('first visit lands on Setup', s.url().endsWith('/setup'));
    const bookFile = process.env.BOOK || path.join(dir, 'book.json'); if (!process.env.BOOK) fs.writeFileSync(bookFile, JSON.stringify(BOOK));
    await s.setInputFiles('#f-book', bookFile); await s.waitForSelector('#s-book.ok'); await s.waitForSelector('#s-ha.ok');
    if (process.env.MAPS) { await s.setInputFiles('#f-maps', process.env.MAPS); await s.waitForSelector('#s-maps.ok', { timeout: 120000 }); }
    await s.screenshot({ path: path.join(OUT, 'setup.png') }); await s.setViewportSize({ width: 360, height: 740 });
    check('Setup fits a phone', await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await s.screenshot({ path: path.join(OUT, 'setup-phone.png') }); await s.context().close();

    const p = await open('/?go'); await p.waitForFunction(() => window.RP && RP.BOOK && RP.BOOK.live && RP.BOOK.ready && !document.getElementById('rp-load'), null, { timeout: 90000 });
    const want = app.store.list('systems').length, got = await p.evaluate(() => [RP.BOOK.data.systems.length, RP.BOOK.canWrite, RP.NEXT !== undefined && !!RP.NEXT]);
    check('home book loads, can be edited, new 3D engine', got[0] === want && got[1] && got[2], JSON.stringify(got));
    await p.waitForSelector('#ha:not([hidden])', { state: 'attached', timeout: 60000 }).catch(() => {});
    const card = await p.evaluate(() => (document.getElementById('ha') || {}).innerText || (document.getElementById('ha') || {}).textContent || ''); check('Home Assistant card shows readings', /58 °F/.test(card) && /Dry/.test(card), card);
    const wx = await p.evaluate(() => document.getElementById('hos-wx').textContent); check('weather card shows a reading', /°/.test(wx) && !/shared/.test(wx), wx);

    // The other device is a light page: two 3D views at once starve each other on software rendering.
    const q = await open('/setup', { width: 390, height: 844 }); await q.addScriptTag({ url: '/host.js' }); await q.evaluate(async () => (await claude.use('db')).collection('todos').add({ text: 'From the phone' }));
    check('a change on another device shows up here', await p.waitForFunction(() => RP.BOOK.data.todos.some(n => n.text === 'From the phone'), null, { timeout: 30000, polling: 500 }).then(() => true, () => false)); await q.context().close();
    const up = await p.evaluate(async () => { const A = await claude.use('assets'), f = await A.upload(new File(['hi'], 'a.txt', { type: 'text/plain' })); return (await fetch(f.url)).text(); }); check('an attachment uploads and opens', up === 'hi', up);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.evaluate(() => window.__backup('zip'))]); const zip = path.join(dir, 'round.zip'); await dl.saveAs(zip);
    const back = await fetch(base + '/api/import', { method: 'POST', headers: { 'x-river-park': '1' }, body: fs.readFileSync(zip) }).then(r => r.json()); check('the page\'s own backup can be put back', back.kind === 'book' && back.records >= want, JSON.stringify(back));
    if (process.env.MAPS) { await p.evaluate(() => { location.hash = 'file-check'; window.RPFileCheck(); }); await p.waitForFunction(() => /^\d+ of/.test(document.querySelector('#file-check b')?.textContent), null, { timeout: 60000 }); const t = await p.textContent('#file-check b'); check('every map layer loads', t === '15 of 15 map layers load', t); await p.click('#file-check button'); }
    await p.waitForTimeout(process.env.MAPS ? 8000 : 1500); await p.screenshot({ path: path.join(OUT, 'model.png') });
  } catch (e) { check('run', false, e.message); }
  await browser.close(); await app.close(); ha.close(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad.length ? `\n${bad.length} failed` : '\nAll passed'); process.exit(bad.length ? 1 : 0);
})();
