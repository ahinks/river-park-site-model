/* Reads Home Assistant for the page. The token stays in this process: the page only gets the sensors named in SLOTS
   (src/addons/home-assistant.js). Readings can show that nobody is home, so they are never stored or logged. */
import { createRequire } from 'node:module';
import { fail } from './store.mjs';
const { SLOTS } = createRequire(import.meta.url)('../src/addons/home-assistant.js');
const norm = s => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' '), NAMES = new Set(SLOTS.map(s => norm(s.name)));

export const pick = states => states.map(e => ({ names: [norm(e.attributes?.friendly_name)], domain: String(e.entity_id).split('.')[0], state: String(e.state), attr: { unit_of_measurement: e.attributes?.unit_of_measurement || '' } }))
  .filter(e => (e.domain === 'sensor' || e.domain === 'binary_sensor') && NAMES.has(e.names[0]));

export function homeAssistant({ url, token }, fetch_ = fetch) {
  const on = !!(url && token);
  return { on, async read() {
    if (!on) throw fail(404, 'server_not_connected');
    let r; try { r = await fetch_(new URL('/api/states', url), { headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(10e3), redirect: 'error' }); } catch { throw fail(502, 'server_unavailable'); }
    if (r.status === 401 || r.status === 403) throw fail(502, 'needs_reauth');
    if (!r.ok) throw fail(502, 'server_unavailable');
    let j; try { j = await r.json(); } catch { j = null; } if (!Array.isArray(j)) throw fail(502, 'bad_shape');
    return pick(j);
  } };
}
