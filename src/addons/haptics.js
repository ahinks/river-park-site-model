/* 12/15/26 Haptics everywhere. One pattern list (window.RPHaptic(name)), a Display switch (LS rp-haptic, on by default),
   and taps wired to tabs, layer switches, map controls, the phone sheet, search, films, photo mode and weather.
   Phones only: Android Chrome vibrates; iPhone browsers have no vibration API, so nothing happens there. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), coarse=matchMedia('(pointer: coarse)').matches, can=!!navigator.vibrate&&coarse;
const PAT={tick:6,tap:10,toggle:[8],on:[6,30,12],off:[12],select:12,snap:8,land:[4,40,8],chapter:[10,70,10],card:10,
  welcome:[12,90,12,90,28],shutter:[18,30,8],bolt:[35,45,70],thunder:[90,40,140,60,60],error:[30,60,30],sheet:5};
let on=RPX.LS.get('rp-haptic','1')!=='0', last=0;
function H(n){ if(!on||!can||document.hidden) return; const now=performance.now(); if(now-last<35&&!/welcome|thunder|bolt|shutter/.test(n)) return; last=now;
  try{ navigator.vibrate(PAT[n]!=null?PAT[n]:n); }catch(e){} }
window.RPHaptic=H;
// Display switch, next to depth of field or glass menus
const anchor=$('ds-dof')||$('ds-glass');
if(anchor&&!$('ds-hap')&&can){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-hap"><span class="sw" style="background:radial-gradient(circle,#f2c400 25%,#9ab 100%)"></span><span class="n">Haptics</span><span class="d">small taps on your phone as you use the model</span>';
  anchor.closest('label').after(l); const c=$('ds-hap'); c.checked=on; c.addEventListener('change',()=>{ on=c.checked; RPX.LS.set('rp-haptic',on?'1':'0'); if(on) H('on'); }); }
if(!can) return;
// app-wide taps (capture, so they fire even when a handler stops the event)
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target; if(!t) return;
  if(t.closest('.floors button[data-fl],#mc-tilt,.views button')) return; // premium block already buzzes these
  const tab=t.closest('[role=tab]'); if(tab){ H('tick'); return; }
  const mc=t.closest('.mapctl button'); if(mc){ const p=mc.getAttribute('aria-pressed'); H(p==='false'?'on':p==='true'?'off':'tap'); return; }
  if(t.closest('#results [data-r]')){ H('select'); return; }
  if(t.closest('.pro-views button,[data-pv],.sr-end button,.ls-intro button,.ls-n button,.wx-pop [data-k],.ph-bar [data-l],.ph-bar [data-f],.ph-bar [data-x]')){ H('tap'); return; }
  if(t.closest('.areabtn,.res,.preset,#presets button')) H('tick'); },true);
document.addEventListener('change',e=>{ const t=e.target; if(t&&t.type==='checkbox'&&t.id!=='ds-hap') H(t.checked?'toggle':'tick'); else if(t&&(t.type==='radio')) H('tick'); },true);
document.addEventListener('input',e=>{ const t=e.target; if(t&&t.type==='range'){ const s=t.step&&t.step!=='any'?+t.step:0, v=+t.value; if(!s||Math.round(v/s)%Math.max(1,Math.round((+t.max-+t.min)/s/20))===0) H('tick'); } },true);
addEventListener('rp:fly',()=>setTimeout(()=>H('land'),1300));
addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')) H('tick'); });
// phone sheet: a tick when it settles on a new detent
const panel=$('panel'); if(panel&&window.MutationObserver){ let s=panel.dataset.sheet; new MutationObserver(()=>{ if(panel.dataset.sheet!==s){ s=panel.dataset.sheet; H('sheet'); } }).observe(panel,{attributes:true,attributeFilter:['data-sheet']}); }
});


