// The live sky and weather card. On claude.ai this comes from the viewer's AccuWeather connector; here the server reads the free
// National Weather Service point forecast and writes it to the same document (wx/now), which every open page follows.
const URL_ = 'https://forecast.weather.gov/MapClick.php?lat=42.0554&lon=-72.4526&FcstType=json';
const num = x => { const v = parseFloat(x); return Number.isFinite(v) ? v : null; };

export function fromNws(j, now = new Date()) {
  const o = j.currentobservation, d = j.data, t = j.time, hz = d.hazard || [];
  const temp = num(o.Temp); if (temp == null) throw new Error('no temperature in the reading');
  return { kind: 'rp-weather', v: 2, src: 'National Weather Service', at: now.toISOString(), station: 'NWS · ' + (o.name || o.id || 'nearest station'), obs_time: o.Date || '',
    temp_f: temp, feel_f: num(o.WindChill), dew_f: num(o.Dewp), rh: num(o.Relh), wind_mph: num(o.Winds), wind_dir: num(o.Windd), gust_mph: num(o.Gust) || null,
    weather: /^(NA|)$/.test(o.Weather || '') ? d.weather[0] : o.Weather, vis_mi: num(o.Visibility), pres_inhg: num(o.SLP),
    periods: t.startPeriodName.slice(0, 6).map((name, i) => ({ name, label: t.tempLabel[i], temp_f: num(d.temperature[i]), short: d.weather[i], pop: num(d.pop[i]) || 0 })),
    alerts: hz.filter(Boolean).map(name => ({ name, cat: '', until: '', end: null, text: '' })), soon: null };
}

export function startWeather(store, { every = 15 * 60e3, fetch_ = fetch, log = console } = {}) {
  const state = { ok: null, at: null };
  const pull = async () => {
    try {
      const r = await fetch_(URL_, { headers: { 'user-agent': 'site-model-weather' }, signal: AbortSignal.timeout(30e3) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      store.set('wx/now', fromNws(await r.json())); state.ok = true; state.at = Date.now();
    } catch (e) { if (state.ok !== false) log.warn('weather:', e.message); state.ok = false; }
  };
  const id = setInterval(pull, every); id.unref(); return { state, first: pull(), stop: () => clearInterval(id) };
}
