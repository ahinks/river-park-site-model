// Real 3D smoke test for the site model.
// Serves ../artifact on localhost, runs it in headless Chromium with SwiftShader WebGL,
// routes the three.js CDN files to npm copies, and stubs the claude.ai runtime (claude.use).
// Each scenario opens a deep link, waits, screenshots to tests/out/, and fails on any page error.
//
//   node smoke.cjs                 run every scenario
//   node smoke.cjs porch phone     run only scenarios whose name contains a word
//   SHOTS=2 node smoke.cjs         screenshots at deviceScaleFactor 2
//
// Map tiles (a/, p2..p5, tp/) are not in the repo, so those 404s are expected and ignored. Flat map bundles
// (t/<layer>/<key>.json, or the /_blob/ ids listed in artifact/t/index.json) answer with one blank tile.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../artifact');
const NM = path.resolve(__dirname, 'node_modules');
const OUT = path.resolve(__dirname, 'out');
const TILE_IDS = JSON.parse(fs.readFileSync(path.join(ROOT, 't/index.json'), 'utf8')), BLOBS = new Set(Object.values(TILE_IDS));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

// A fake AccuWeather answer in the connector's shape, and a reading a household visit would have shared.
const ACCU_CUR = { location: { localizedName: 'Wilbraham', localTime: '11:40 PM' }, currentConditions: { temperatureValue: 18, realFeelValue: 9, phrase: 'Light snow', extended: { wind: 'NW 12 mph', windValue: 12, gusts: '27 mph', humidityValue: 81, dewPoint: '14° F', visibility: '2 mi', pressure: '29.88 in' } }, alerts: [] };
const ACCU_DAY = { dailyForecast: [{ date: new Date().toISOString(), day: { temperature: 27, phrase: 'Snow showers', precipValue: 60 }, night: { temperature: 12, phrase: 'Clearing and cold', precipValue: 10 } }] };
const SHARED = { kind: 'rp-weather', v: 2, src: 'AccuWeather (shared live reading)', at: new Date(Date.now() - 20 * 60000).toISOString(), station: 'AccuWeather · Wilbraham', obs_time: '11:20 PM', temp_f: 21, weather: 'Cloudy', wind_mph: 6, wind_dir: 315, periods: [{ name: 'Tonight', label: 'Low', temp_f: 12, short: 'Clearing and cold', pop: 10 }], alerts: [] };

const HA = require('./ha/live-context.json'); // Home Assistant's answer, sample values

// Scenarios: name, viewport, hash, wait ms, stub options, check(page) returning an error string or null.
const S = [
  { n: 'desktop-home', vp: [1280, 800], h: '', w: 9000 },
  // The opening flight must land at the house on both sizes, and a signed-out visitor gets the welcome card and no household cards.
  ...[['desktop', [1280, 800]], ['phone', [390, 844]]].map(([k, vp]) => ({ n: 'arrival-' + k, vp, h: '', w: 0, mobile: k === 'phone',
    check: async p => { await p.waitForFunction(() => window.RP && !document.body.classList.contains('arriving') && document.getElementById('hello'), null, { timeout: 90000 }).catch(() => {});
      return p.evaluate(() => { const d = RP.camera.position.distanceTo(RP.controls.target), b = document.body.classList;
        if (b.contains('arriving') || d > 330) return 'flight did not land: ' + Math.round(d) + ' ft away';
        if (!document.getElementById('hello')) return 'no welcome card';
        if (getComputedStyle(document.getElementById('hos-due').parentElement).display !== 'none') return 'empty household card shown to a visitor';
        const m = document.getElementById('mapctl').getBoundingClientRect(), s = document.getElementById('grab').getBoundingClientRect();
        return s.height && m.bottom > s.top ? 'map buttons run under the panel' : null; }); } })),
  // Start here: the toggles really toggle, and closing the film puts the light and the lot lines back.
  { n: 'start-here', vp: [1280, 800], h: '#explore', w: 3000,
    check: async p => p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), q = k => document.querySelector(`.st-t[data-k="${k}"]`), $ = i => document.getElementById(i);
      for (const k of ['xray', 'night', 'split']) { q(k).click(); await w(400); if (q(k).getAttribute('aria-pressed') !== 'true') return k + ' did not turn on'; q(k).click(); await w(400); if (q(k).getAttribute('aria-pressed') !== 'false') return k + ' did not turn off'; }
      const st = () => JSON.stringify([$('stime').value, $('stime').step, $('l-sun').checked, $('l-lines').checked, window.__gridU.uGrid.value]), a = st();
      q('film').click(); await w(600); RPShowcase.seek(41000); await w(4000); if (st() === a) return 'film did not move the clock'; RPShowcase.stop(); await w(300);
      return st() === a ? null : 'film left settings changed: ' + a + ' to ' + st(); }) },
  // The Plan tab puts the map back when you leave, and the drawers hold the expert tools.
  { n: 'plan-restore', vp: [1280, 800], h: '#explore', w: 3000,
    check: async p => p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), tab = t => document.querySelector(`#tabbar [data-tab="${t}"]`).click(), $ = i => document.getElementById(i);
      const st = () => ['l-env', 'l-wet', 'l-septic', 'l-well', 'l-labels', 'l-lines', 'l-roof'].map(i => +$(i).checked).join(''), a = st();
      tab('plan'); await w(300); if (st() === a) return 'Plan did not bring its layers'; tab('explore'); await w(300);
      if (st() !== a) return 'Plan left layers on: ' + a + ' to ' + st();
      return $('more-tools') && $('more-tools').querySelector('#presets') && $('more-layers') ? null : 'More drawers are missing'; }) },
  // Rooms: finished floors in place of the plan drawing, and the stairs and doorways still carry you.
  { n: 'rooms', vp: [1000, 640], h: '#explore', w: 3000,
    check: async p => p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); if (!window.RPInterior) return 'no interior';
      if ([RP.f1, RP.f2].some(f => f.children.some(o => o.visible && o.isMesh && o.geometry.type === 'PlaneGeometry' && o.material.map))) return 'floor plan drawing still showing';
      const lab = () => document.getElementById('wk-bar').innerText;
      // software rendering can take a second a frame here, so wait for the label rather than for a fixed time
      const see = async re => { for (let i = 0; i < 60; i++) { if (re.test(lab())) return true; await w(250); } return false; };
      RP.walkEnter('kitchen'); if (!await see(/Kitchen/)) return 'not in the kitchen: ' + lab();
      RP.stairBtn(1); if (!await see(/2nd floor/)) return 'did not go up: ' + lab(); RP.stairBtn(-1); if (!await see(/1st floor/)) return 'did not come back down: ' + lab(); RP.stairBtn(-1); if (!await see(/Basement/)) return 'did not go down: ' + lab();
      RP.walkExit(true); return null; }) },
  { n: 'phone-home', vp: [390, 844], h: '', w: 9000, mobile: true },
  // the house is drawn as a few joined meshes; hiding, walking and tapping still see every piece
  { n: 'smooth-phone', vp: [390, 844], h: '#explore', w: 12000, mobile: true, init: () => { try { localStorage.setItem('rp-ftrees', 'show'); } catch (e) {} }, check: p => p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), poll = async f => { for (let i = 0; i < 60; i++) { if (f()) return true; RP.requestRender(); await wait(250); } return false; };
    const B = window.__batch; if (!B) return 'no __batch'; if (!await poll(() => B.live.size > 20)) return 'only ' + B.live.size + ' joined groups';
    const b = [...B.live.values()].find(x => x.g === RP.f1 && x.list.length > 5 && !x.list[0].isLine), o = b.list[0], n = b.list.length;
    o.visible = false; if (!await poll(() => !B.live.has(b.k) || B.live.get(b.k) !== b)) return 'hiding a piece did not split its group';
    o.visible = true; if (!await poll(() => B.live.has(b.k) && B.live.get(b.k).list.length === n)) return 'the group was not joined again';
    __tier.use(4); if (!document.documentElement.classList.contains('slow')) return 'slow phone look not on'; __tier.use(0);
    const front = RP.TREES.filter(t => { const q = RP.local.worldToLocal(new RP.THREE.Vector3(t.x, 0, t.z)); return !t.cut && q.z > RP.HOUSE_R[3] && RP.inPoly(q.x, q.z, RP.Z.lot); }).length; if (front) return front + ' trees in the front yard';
    RP.walkEnter('kitchen'); await wait(1500); const W = __walk.WK, z0 = W.pos.z, x0 = W.pos.x; for (let i = 0; i < 80; i++) __walk.tryMove(0, -0.5); const d = Math.hypot(W.pos.x - x0, W.pos.z - z0);
    return d > 20 ? 'walked ' + d.toFixed(0) + ' ft through the kitchen wall' : ''; }) },
  { n: 'fallback-engine', vp: [1280, 800], h: '#explore', w: 3000, block: /three@0\.170\.0/, check: p => p.evaluate(() => RP.NEXT ? 'still the new engine' : window.THREE && THREE.REVISION === '128' ? '' : 'r128 not loaded') },
  { n: 'classic-engine', vp: [1280, 800], h: '#current-engine', w: 9000 },
  { n: 'porch', vp: [1280, 800], h: '#porch', w: 9000 },
  { n: 'story', vp: [1280, 800], h: '#story', w: 14000 },
  { n: 'showcase', vp: [1280, 800], h: '#showcase', w: 14000 },
  { n: 'photo', vp: [1280, 800], h: '#photo', w: 10000 },
  { n: 'then-now', vp: [1280, 800], h: '#then-now', w: 12000 },
  { n: 'hold-the-house', vp: [1280, 800], h: '#hold-the-house', w: 12000 },
  { n: 'weather-snow', vp: [1280, 800], h: '#weather-snow', w: 10000 },
  // House report: opens from #report, renders the views, builds a PDF from the household's records.
  { n: 'report', vp: [1280, 800], h: '#report', w: 6000, stub: { db: { 'systems/boiler': { name: 'Boiler', category: 'Heating', make: 'Weil-McLain', model: 'CGa', installed: '2009-10-01' }, 'maint/b1': { task: 'Boiler service', every: 12, last: '2026-10-02' }, 'projects/p1': { title: 'Septic system replacement', date: '2026-11-12', cost: 28500, capital: true, who: 'Contractor' }, 'docs/d1': { title: 'Title 5 certificate', kind: 'Septic', date: '2026-11-20' } }, write: true },
    check: async p => { if (!(await p.$('#rpr'))) return 'house report did not open';
      await p.click('#rpr-go'); // CI runners render SwiftShader frames slowly: three views can take over a minute there
      await p.waitForFunction(() => window.__rprLast, null, { timeout: 180000 }).catch(() => {});
      const r = await p.evaluate(async () => { const b = window.__rprLast; if (!b) return null; const t = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < t.length; i++) s += String.fromCharCode(t[i]); return { size: b.size, head: s.slice(0, 5), pages: (s.match(/\/Type \/Page[^s]/g) || []).length, b64: btoa(s) }; });
      if (!r) return 'no PDF was built: ' + await p.evaluate(() => (document.getElementById('rpr-m') || {}).textContent);
      fs.writeFileSync(path.join(OUT, 'house-report.pdf'), Buffer.from(r.b64, 'base64'));
      return r.head === '%PDF-' && r.pages >= 3 && r.size > 60000 ? null : `bad PDF: ${r.head} ${r.pages} pages ${r.size} bytes`; } },
  // Household visit with AccuWeather: the reading must be shared to db doc wx/now.
  { n: 'weather-share-write', vp: [1280, 800], h: '', w: 9000, stub: { mcp: true, db: {}, write: true },
    check: async p => { const d = await p.evaluate(() => window.__stubDb['wx/now']); return d && d.temp_f === 18 && /shared/.test(d.src) ? null : 'wx/now not written: ' + JSON.stringify(d); } },
  // Public viewer: no connector, no assets, only the shared reading. The card must show it.
  { n: 'weather-share-read', vp: [1280, 800], h: '', w: 9000, stub: { db: { 'wx/now': SHARED } },
    check: async p => { const t = await p.evaluate(() => { const e = document.getElementById('hos-wx'); return e && !e.hidden ? e.textContent : ''; }); return /21°/.test(t) && /shared reading/.test(t) ? null : 'shared reading not shown: ' + t.slice(0, 120); } },
  // Home Assistant card: off means no connector call at all; on shows only the listed sensors.
  { n: 'sensors-off', vp: [1280, 800], h: '', w: 9000, stub: { mcp: true, db: {}, write: true, ha: HA },
    check: async p => { const r = await p.evaluate(() => ({ calls: window.__haCalls, shown: !document.getElementById('ha')?.hidden })); return !r.calls && !r.shown ? null : 'sensors ran while off: ' + JSON.stringify(r); } },
  { n: 'sensors-on', vp: [1280, 800], h: '', w: 9000, stub: { mcp: true, db: { 'meta/ha': { on: true } }, write: true, ha: HA },
    check: async p => { await p.evaluate(() => { RP.setTab('home'); setTimeout(() => document.getElementById('ha').scrollIntoView({ block: 'center' }), 500); }); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({ t: document.getElementById('ha')?.textContent || '', db: JSON.stringify(window.__stubDb) }));
      return /Water at the water heater/.test(r.t) && !/door/i.test(r.t) && !/1,?240|Water detected/.test(r.db) ? null : 'sensor card wrong: ' + r.t.slice(0, 200); } },
  { n: 'sensors-public', vp: [1280, 800], h: '', w: 9000, stub: { ha: HA },
    check: async p => { const r = await p.evaluate(() => !!document.getElementById('ha') && !document.getElementById('ha').hidden); return r ? 'a public visitor sees the sensor card' : null; } },
  // Every flat map layer must resolve through t/index.json to upload storage.
  { n: 'file-check', vp: [1280, 800], h: '#file-check', w: 6000,
    check: async p => { const t = await p.evaluate(() => document.querySelector('#file-check b')?.textContent); return t === '15 of 15 map layers load' ? null : 'map files: ' + t; } },
];

function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (BLOBS.has(u.replace('/_blob/', '')) || (/^\/t\/\w+\/\w+\.json$/.test(u))) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"10/300/375":""}'); }
      const f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

// Runs in the page before any script: a minimal claude.use() runtime.
function stubRuntime(o) {
  const mem = window.__stubDb = Object.assign({}, o.db || {});
  const subs = {};
  const snap = k => ({ exists: k in mem, data: () => mem[k], id: k.split('/').pop() });
  const doc = k => ({
    get: async () => snap(k),
    set: async v => { if (!o.write) throw { code: 'forbidden' }; mem[k] = JSON.parse(JSON.stringify(v)); (subs[k] || []).forEach(f => f(snap(k))); },
    update: async v => { if (!o.write) throw { code: 'forbidden' }; mem[k] = Object.assign({}, mem[k], v); },
    delete: async () => { if (!o.write) throw { code: 'forbidden' }; delete mem[k]; },
    onSnapshot: (f) => { (subs[k] = subs[k] || []).push(f); setTimeout(() => f(snap(k)), 0); return () => {}; },
  });
  const coll = c => {
    const q = { where: () => q, orderBy: () => q, limit: () => q,
      get: async () => { const docs = Object.keys(mem).filter(k => k.startsWith(c + '/') && k.split('/').length === c.split('/').length + 1).map(snap); return { docs, empty: !docs.length, forEach: f => docs.forEach(f), size: docs.length }; },
      onSnapshot: f => { setTimeout(async () => f(await q.get()), 0); return () => {}; },
      doc: id => doc(c + '/' + id), add: async v => doc(c + '/' + Math.random().toString(36).slice(2)).set(v) };
    return q;
  };
  const db = { doc, collection: coll };
  const mcp = { callTool: async (srv, tool) => {
    if (tool === 'widgets-current-claude') return { structuredContent: o.accu.cur };
    if (tool === 'widgets-daily-claude') return { structuredContent: o.accu.day };
    return { structuredContent: null };
  }, watchTool: (srv, tool, input, h) => { window.__haCalls = (window.__haCalls || 0) + 1; setTimeout(() => h({ type: 'data', result: { payload: o.ha } }), 20); return () => {}; } };
  const user = { id: async () => 'u-test', can: async () => !!o.write, profile: async () => ({ name: 'Test' }) };
  const N = { db: o.db ? db : null, mcp: o.mcp ? mcp : null, user: o.db ? user : null, assets: null, downloads: { save: async () => ({}) }, sample: null };
  window.claude = { use: name => new Promise(r => setTimeout(() => r(N[name] || null), 30)) };
}

(async () => {
  const want = process.argv.slice(2);
  const run = S.filter(s => !want.length || want.some(w => s.n.includes(w)));
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let failed = 0; const t0 = Date.now();
  for (const s of run) {
    const ctx = await browser.newContext({ viewport: { width: s.vp[0], height: s.vp[1] }, deviceScaleFactor: +(process.env.SHOTS || 1), isMobile: !!s.mobile, hasTouch: !!s.mobile });
    // Playwright tries the newest route first, so the catch-all abort goes in first.
    await ctx.route(/^https:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)$/, (r, q) => r.fulfill({ path: path.join(NM, 'three', q.url().match(/three@0\.170\.0\/(.*)$/)[1].split('?')[0]), contentType: 'text/javascript' }));
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/(.*)$/, (r, q) => r.fulfill({ path: path.join(NM, 'three128', q.url().match(/three@0\.128\.0\/(.*)$/)[1].split('?')[0]), contentType: 'text/javascript' }));
    await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/jspdf\/2\.5\.1\/jspdf\.umd\.min\.js/, r => r.fulfill({ path: path.join(NM, 'jspdf/dist/jspdf.umd.min.js'), contentType: 'text/javascript' }));
    await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: path.join(NM, 'three128/build/three.min.js'), contentType: 'text/javascript' }));
    if (s.block) await ctx.route(s.block, r => r.abort());
    await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/js-yaml\/4\.1\.0\//, r => r.fulfill({ path: path.join(NM, 'js-yaml/dist/js-yaml.min.js'), contentType: 'text/javascript' }));
    const st = Object.assign({ accu: { cur: ACCU_CUR, day: ACCU_DAY } }, s.stub || {});
    await ctx.addInitScript(stubRuntime, st);
    if (s.init) await ctx.addInitScript(s.init);
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_|fonts\.g/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
    const ts = Date.now();
    await page.goto(base + 'index.html' + s.h, { waitUntil: 'load', timeout: 60000 }).catch(e => errs.push('goto: ' + e.message));
    const ready = await page.waitForFunction(() => window.RP && !document.getElementById('rp-load'), null, { timeout: 45000 }).then(() => Date.now() - ts).catch(() => null);
    if (ready == null) errs.push('never became ready (loader still up after 45 s)');
    await page.waitForTimeout(s.w);
    if (s.check && !errs.length) { const r = await s.check(page).catch(e => 'check threw: ' + e.message); if (r) errs.push('check: ' + r); }
    await page.screenshot({ path: path.join(OUT, s.n + '.png') }).catch(() => {});
    const ok = !errs.length; if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${s.n.padEnd(22)} ready ${ready == null ? '—' : (ready / 1000).toFixed(1) + ' s'}`);
    errs.slice(0, 6).forEach(e => console.log('      ' + e));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`\n${run.length - failed}/${run.length} passed in ${((Date.now() - t0) / 1000).toFixed(0)} s. Screenshots: tests/out/`);
  process.exit(failed ? 1 : 0);
})();
