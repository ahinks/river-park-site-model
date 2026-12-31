(() => {
  'use strict';
  const KEY = 'rp-sound';
  const NAV = new Set(['mc-in', 'mc-out', 'mc-home', 'mc-town', 'mc-tilt', 'mc-fly']);
  const VIEW_SEL = '#v-site,#v-lot,#v-house,#v-street,#v-base';
  const SPLIT_SEL = 'button[data-fl="split"]';
  const last = Object.create(null);
  let on = false, ctx = null, master = null, noiseBuf = null;

  try { on = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 20;
      comp.ratio.value = 2;
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // Fast attack, exponential decay envelope.
  function shape(g, t, dur, peak, att) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // Oscillator gliding f0 -> f1 over dur.
  function tone(type, f0, f1, t, dur, peak) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    shape(g, t, dur, peak, 0.004);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Short lowpass-filtered noise burst.
  function burst(t, dur, peak) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass';
    f.frequency.value = 4000;
    shape(g, t, dur, peak, 0.003);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.01);
  }

  // Bandpass noise sweep 300 -> 1400 -> 500 Hz, Q 0.8.
  function sweep(t, dur, peak) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(1400, t + dur * 0.5);
    f.frequency.exponentialRampToValueAtTime(500, t + dur);
    shape(g, t, dur, peak, dur * 0.4);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.02);
  }

  const CUES = {
    tap: t => tone('triangle', 1800, 1200, t, 0.04, 0.5),
    toggleOn: t => { tone('sine', 660, 660, t, 0.06, 0.5); tone('sine', 990, 990, t + 0.06, 0.06, 0.5); },
    toggleOff: t => { tone('sine', 990, 990, t, 0.06, 0.5); tone('sine', 660, 660, t + 0.06, 0.06, 0.5); },
    snap: t => { tone('sine', 2400, 2400, t, 0.025, 0.4); burst(t, 0.015, 0.3); },
    whoosh: t => sweep(t, 0.6, 0.5),
    peel: t => { tone('sine', 180, 240, t, 0.25, 0.5); sweep(t, 0.3, 0.15); },
    done: t => { tone('sine', 880, 880, t, 0.3, 0.4); tone('sine', 1320, 1320, t, 0.3, 0.4); }
  };

  function play(name) {
    try {
      if (!on || document.hidden || !CUES[name]) return;
      const now = Date.now();
      if (last[name] && now - last[name] < 60) return;
      last[name] = now;
      getCtx();
      CUES[name](ctx.currentTime + 0.005);
    } catch (e) { /* never throw */ }
  }

  function setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function mountToggle() {
    try {
      const glass = document.getElementById('ds-glass');
      if (!glass || document.getElementById('ds-sound')) return;
      const gl = glass.closest('label');
      if (!gl) return;
      const lbl = document.createElement('label');
      lbl.className = gl.className;
      lbl.innerHTML = '<input type="checkbox" id="ds-sound"><span class="sw" style="background:linear-gradient(135deg,#ffe9a8,#f2c400)"></span><span class="n">Sound cues</span><span class="d">soft clicks and swooshes</span>';
      const inp = lbl.querySelector('input');
      inp.checked = on;
      gl.after(lbl);
      inp.addEventListener('change', () => {
        setOn(inp.checked);
        if (inp.checked) play('toggleOn');
      });
    } catch (e) { /* ignore */ }
  }

  function boot() {
    mountToggle();
    setTimeout(mountToggle, 2000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  document.addEventListener('click', e => {
    try {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      if (NAV.has(b.id) || b.matches(VIEW_SEL)) play('whoosh');
      else if (b.matches(SPLIT_SEL)) play('peel');
      else if (b.hasAttribute('aria-pressed')) {
        setTimeout(() => {
          try { play(b.getAttribute('aria-pressed') === 'true' ? 'toggleOn' : 'toggleOff'); } catch (err) { /* ignore */ }
        }, 0);
      } else play('tap');
    } catch (err) { /* ignore */ }
  }, { capture: true, passive: true });

  window.addEventListener('rp:snap', () => play('snap'));
  window.addEventListener('rp:done', () => play('done'));

  window.RPSound = { play, on: () => on, setOn };
})();

