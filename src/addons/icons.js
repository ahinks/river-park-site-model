/* RP map icon set: one line-icon family for every map button. */
(()=>{
const I = {
  zoomIn: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M8 10.5h5M10.5 8v5M16 16l5.5 5.5"/>',
  zoomOut: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M8 10.5h5M16 16l5.5 5.5"/>',
  tilt3d: '<path d="M12 2.5l8 4.5v9l-8 4.5-8-4.5v-9z"/><path d="M4 7l8 4.5 8-4.5M12 11.5v9"/>',
  tilt2d: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-2.8 3-2.8 16 0 19M12 2.5c2.8 3 2.8 16 0 19"/>',
  home: '<path d="M3 10.5L12 3l9 7.5V21H3z"/><path d="M10 21v-5h4v5"/>',
  trees: '<path d="M12 3l6 8h-3l4 5.5H5l4-5.5H6z"/><path d="M12 16.5V21"/>',
  night: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  xray: '<path d="M2.5 12C5 7.5 8.5 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 2.5v2M20 2.5v2M4 19.5v2M20 19.5v2"/>',
  fly: '<path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-3.5-7.5L3.5 10z"/>',
  site: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  lot: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 8h8v8H8z"/>',
  house: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
  street: '<path d="M7 2.5v19M17 2.5v19"/><path d="M12 3v3.5M12 10.25v3.5M12 17.5v3.5"/>',
  basement: '<path d="M12 3v15M7 13l5 5 5-5"/><path d="M3 21h18"/>',
  layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5l9 4.5 9-4.5"/>',
  floor2: '<path d="M4 4h16v6H4zM4 14h16v6H4z"/>',
  floor1: '<path d="M4 9h16v6H4z"/>',
  split: '<rect x="3" y="4" width="4.5" height="16" rx="1"/><rect x="16.5" y="4" width="4.5" height="16" rx="1"/><path d="M11 12H8.5M10 10.5L8.5 12 10 13.5M13 12h2.5M14 10.5l1.5 1.5-1.5 1.5"/>',
  clean: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17v4M17 19h4"/>',
  utilities: '<path d="M9 3v5M15 3v5"/><path d="M6.5 8h11v4a5.5 5.5 0 0 1-11 0z"/><path d="M12 17.5V21"/>',
  zoning: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  survey: '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  measure: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  pin: '<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
  clear: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  paint: '<path d="M20.5 3.5l-9 9"/><path d="M11.5 12.5c-2.5 0-4 1.5-4 3.5 0 1.5-1 2.5-2 3 1.5 1 6 1.5 7.5.5 1-1 1-2.5.5-3.5z"/>',
  reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 3.5V8.5h5"/>',
  rotate: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V8.5h-5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  trace: '<circle cx="5" cy="19" r="1.4" fill="currentColor"/><circle cx="19" cy="5" r="1.4" fill="currentColor"/><path d="M6.5 17.5C9 12 15 12 17.5 6.5"/>',
  check: '<circle cx="12" cy="12" r="9.5"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
  network: '<circle cx="12" cy="5.5" r="2.5"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M10.5 7.5l-3.5 8.5M13.5 7.5l3.5 8.5M8 18.5h8"/>',
  plus: '<path d="M12 4.5v15M4.5 12h15"/>',
  list: '<path d="M9 6.5h11.5M9 12h11.5M9 17.5h11.5"/><circle cx="4.5" cy="6.5" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1" fill="currentColor"/>',
  download: '<path d="M12 3.5v12M7 10.5l5 5 5-5"/><path d="M3.5 15.5v3.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3.5"/>',
  shield: '<path d="M12 2.5l8 3v6c0 4.8-3.4 8.6-8 10-4.6-1.4-8-5.2-8-10v-6z"/>',
  wrench: '<path d="M14.5 4.5a5 5 0 0 0-6.2 6.5L3.5 16a2.1 2.1 0 0 0 3 3l5-4.8A5 5 0 0 0 19.5 9.5l-2.5 2.5-2.8-.5-.5-2.8 2.5-2.5z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z"/><path d="M12 6.5v14"/>',
  file: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8 13h8M8 17h5"/>',
  zip: '<rect x="3" y="3.5" width="18" height="5" rx="1"/><path d="M5 8.5v11.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 12.5h4"/>',
  area: '<path d="M5 6l8-3 6 5-2 9-9 2-3-6z"/><circle cx="5" cy="6" r="1.4" fill="currentColor"/><circle cx="19" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="19" r="1.4" fill="currentColor"/>',
  height: '<path d="M12 21V4M8 8l4-4 4 4M3 21h18"/>',
  profile: '<path d="M3 3.5v17h18"/><path d="M6.5 15l4-5 3.5 3.5 4.5-6"/>',
  camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.5l1.5-2.5h6l1.5 2.5h2.5a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  ar: '<path d="M12 7.5l4 2.3v4.5l-4 2.3-4-2.3V9.8z"/><path d="M3 8V4.5h3.5M17.5 4.5H21V8M21 16v3.5h-3.5M6.5 19.5H3V16"/>',
  save: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21L12 16.5 6.5 21V4.5a1 1 0 0 1 1-1z"/>',
  close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>'
};

const ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ri"';
const svg = name => '<svg '+ATTRS+'>'+(I[name]||'')+'</svg>';
window.RPIcons = {I, svg};

const CSS = '.ri{width:18px;height:18px;flex:none;vertical-align:-3px}' +
  'button .ri+span, button .ri + *{margin-left:0}' +
  'button.has-ri{display:inline-flex;align-items:center;gap:6px;justify-content:center}' +
  '.views button.has-ri,.floors button.has-ri,.presets button.has-ri{flex-direction:column;gap:2px;padding-top:6px;padding-bottom:5px;line-height:1.1}.views button.has-ri .ri,.floors button.has-ri .ri,.presets button.has-ri .ri{width:17px;height:17px;vertical-align:0}' +
  '.mapctl button .ri{width:20px;height:20px}' +
  '@media (prefers-reduced-motion:no-preference){button.has-ri .ri{transition:transform .18s ease}button.has-ri:active .ri{transform:scale(.9)}}';
try {
  if (!document.getElementById('ri-css')) {
    const st = document.createElement('style');
    st.id = 'ri-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
} catch (e) {}

const MC = {'mc-in':'zoomIn','mc-out':'zoomOut','mc-town':'globe','mc-home':'home','mc-trees':'trees','mc-night':'night','mc-xray':'xray','mc-fly':'fly'};
const TXT = [
  ['#v-site','site'], ['#v-lot','lot'], ['#v-house','house'], ['#v-street','street'], ['#v-base','basement'],
  ['[data-fl="all"]','layers'], ['[data-fl="2"]','floor2'], ['[data-fl="1"]','floor1'], ['[data-fl="B"]','basement'], ['[data-fl="split"]','split'],
  ['[data-p="clean"]','clean'], ['[data-p="util"]','utilities'], ['[data-p="plan"]','zoning'], ['[data-p="survey"]','survey'],
  ['#t-measure','measure'], ['#t-clear','clear'], ['#t-pin','pin'],
  ['#paint-front','paint'], ['#paint-reset','reset'], ['#g-rot','rotate'],
  ['#s-best','target'], ['#s-far','target'], ['#g-best','target'],
  ['#bu-trace','trace'], ['#bu-check','check'], ['#nt-plan','network'], ['#nt-add','plus'], ['[data-bt="net"]','list'],
  ['#ha-kit','download'], ['#open-emerg','shield'], ['#open-maint','wrench'], ['#open-book','book'], ['#open-file','file'],
  ['#bk-zip','zip'], ['#bk-json','download'], ['#t3-fly','globe'], ['#open-area','site'], ['#sv-save','save'],
  ['#t-area','area'], ['#t-height','height'], ['#t-profile','profile'], ['#ar-glb','ar'], ['#ar-usdz','ar']
];

const safe = fn => { try { fn(); } catch (e) {} };

// Map controls: replace the existing svg (or text) and keep aria-label/title.
function setMc(mc){
  for (const id in MC){
    const name = MC[id];
    const b = mc.querySelector('#'+id);
    if (!b || (b.dataset.ri === name && b.querySelector('.ri'))) continue;
    const old = b.querySelector('svg');
    if (old) old.outerHTML = svg(name); else b.innerHTML = svg(name);
    b.dataset.ri = name;
  }
}

// Text buttons: prepend an icon, never touch the text or listeners.
function setTxt(root){
  for (const [sel, name] of TXT) safe(() => {
    const b = root.querySelector(sel);
    if (!b || b.querySelector('.ri')) return;
    b.insertAdjacentHTML('afterbegin', svg(name));
    b.classList.add('has-ri');
  });
}

// Close-only buttons: swap the x glyph for the close icon.
function setClose(root){
  for (const b of root.querySelectorAll('button.x')) safe(() => {
    const t = b.textContent.trim();
    if ((t === '×' || t === '✕') && !b.querySelector('.ri')) {
      b.textContent = '';
      b.insertAdjacentHTML('beforeend', svg('close'));
      b.classList.add('has-ri');
    }
  });
}

function apply(root = document){
  safe(() => { const mc = root.querySelector('#mapctl'); if (mc) setMc(mc); });
  safe(() => setTxt(root));
  safe(() => setClose(root));
  safe(watch);
}

// Re-apply map controls when other scripts rebuild #mapctl (debounced).
let obsT = 0, watched = null;
const obs = new MutationObserver(() => {
  clearTimeout(obsT);
  obsT = setTimeout(() => safe(() => {
    const mc = document.getElementById('mapctl');
    if (mc) setMc(mc);
  }), 100);
});
function watch(){
  const mc = document.getElementById('mapctl');
  if (mc && mc !== watched) { watched = mc; obs.observe(mc, {childList: true}); }
}

function init(){
  apply();
  setTimeout(() => apply(), 1500);
  setTimeout(() => apply(), 5000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

