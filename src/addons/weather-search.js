/* 12/15/26 Weather on the map and search arrivals.
   Live weather: the main script's NWS reader (hourly scheduled task uploads rp-weather JSON assets) is back on.
   This adds a weather button in the map controls with the current reading and a preview row (Clear, Cloudy,
   Rain, Snow, Fog, Storm) that only changes the look, never the reading. Storms add lightning flashes and,
   with sound on, distant thunder. Rain darkens and cools the view; fog adds haze.
   Search: Ctrl or Cmd + K opens search, more destinations (quick views, films, photo mode, weather previews),
   and a pulsing beacon marks where a search result lands. */
RPX.ready(RP=>{
const H=window.__hos, $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!H||!H.LIVE||!H.liveApply) return;
const L=H.LIVE, stage=RP.stage||document.body;
const css=document.createElement('style'); css.textContent=`
.wx-tint{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity 2.4s ease,background 2.4s ease}
.wx-bolt{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(120% 80% at 50% 0%,rgba(235,240,255,.95),rgba(200,210,255,.35) 60%,rgba(200,210,255,0))}
.wx-pop{position:fixed;right:calc(78px + env(safe-area-inset-right,0px));bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:40;width:min(320px,calc(100vw - 24px));box-sizing:border-box;padding:14px;border-radius:16px;background:var(--panel,rgba(250,250,250,.92));color:var(--fg,#111);border:1px solid var(--line,rgba(0,0,0,.12));box-shadow:0 18px 50px rgba(0,0,0,.28);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);transform-origin:90% 100%;animation:wxIn .32s cubic-bezier(.2,.7,.2,1) both;font:14px/1.4 var(--f-ui,system-ui)}
@keyframes wxIn{from{opacity:0;transform:translateY(8px) scale(.96)}}
.wx-pop .now{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center}
.wx-pop .now svg{width:40px;height:40px;grid-row:span 2}.wx-pop .tmp{font:700 30px/1 var(--f-num,var(--f-ui,system-ui));font-variant-numeric:tabular-nums}
.wx-pop .cnd{font-weight:600}.wx-pop .src{grid-column:1/-1;margin-top:8px;font-size:12px;opacity:.7}
.wx-pop h4{margin:14px 0 8px;font:600 13px var(--f-ui,system-ui);opacity:.8}
.wx-pop .pv{display:flex;flex-wrap:wrap;gap:6px}.wx-pop .pv button{min-height:36px;padding:0 12px;border-radius:18px;border:1px solid var(--line,rgba(0,0,0,.15));background:transparent;color:inherit;font:600 13px var(--f-ui,system-ui);cursor:pointer}
.wx-pop .pv button[aria-pressed=true]{background:var(--fg,#111);color:var(--panel,#fff);border-color:transparent}
.wx-pop button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
#mc-wx{position:relative}#mc-wx .t{position:absolute;right:2px;top:2px;font:700 9px var(--f-num,ui-monospace,monospace);opacity:.85}
.sb-beacon{position:fixed;z-index:30;width:0;height:0;pointer-events:none}.sb-beacon i{position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:3px solid #f2c400;box-shadow:0 0 18px rgba(242,196,0,.6);animation:sbP 1.6s ease-out 3 both}.sb-beacon i:nth-child(2){animation-delay:.5s}
.sb-beacon b{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:#f2c400;box-shadow:0 0 0 3px rgba(0,0,0,.35)}
@keyframes sbP{from{transform:scale(.2);opacity:1}to{transform:scale(1.7);opacity:0}}
@media (max-width:700px){.wx-pop{right:12px;bottom:calc(var(--sheet-b,120px) + 64px)}}
@media (prefers-reduced-motion:reduce){.wx-pop,.sb-beacon i{animation:none}.wx-tint{transition:none}}`;
document.head.appendChild(css);
if(getComputedStyle(stage).position==='static') stage.style.position='relative';
const tint=document.createElement('div'); tint.className='wx-tint'; tint.setAttribute('aria-hidden','true'); stage.appendChild(tint);
const bolt=document.createElement('div'); bolt.className='wx-bolt'; bolt.setAttribute('aria-hidden','true'); stage.appendChild(bolt);

// mood overlay from whatever the sky is showing (live or preview)
function mood(){ const on=L.on||L.pv; let bg='transparent', o=0;
  if(on&&L.storm){ bg='linear-gradient(180deg,rgba(18,24,34,.42),rgba(20,28,36,.22))'; o=1; }
  else if(on&&L.precip==='rain'){ bg='linear-gradient(180deg,rgba(40,52,66,.30),rgba(30,40,50,.14))'; o=1; }
  else if(on&&L.precip==='snow'){ bg='linear-gradient(180deg,rgba(225,232,240,.22),rgba(240,244,248,.10))'; o=1; }
  else if(on&&L.fog){ bg='linear-gradient(180deg,rgba(225,229,232,.42),rgba(230,233,236,.22) 60%,rgba(230,233,236,.10))'; o=1; }
  else if(on&&L.cloud>0.7){ bg='linear-gradient(180deg,rgba(90,98,106,.16),rgba(90,98,106,.06))'; o=1; }
  tint.style.background=bg; tint.style.opacity=o; storm(on&&L.storm); syncBtn(); }
// lightning: a double flash every 7 to 18 s, thunder a beat later when sound is on
let BT=0, AC=null;
function thunder(delay){ const S=window.RPSound; if(!S||!S.on||!S.on()) return; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); const c=AC, t=c.currentTime+delay, n=c.sampleRate*3, b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
  let last=0; for(let i=0;i<n;i++){ last=(last+0.02*(Math.random()*2-1))/1.02; d[i]=last*3.5; } const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=180; const g=c.createGain();
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.55,t+0.12); g.gain.exponentialRampToValueAtTime(0.001,t+2.9); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t+3); }catch(e){} }
function flash(){ if(reduce) return; const seq=[[0,.85],[70,0],[140,.6],[260,0]]; seq.forEach(([ms,o])=>setTimeout(()=>{ bolt.style.opacity=o; RP.requestRender&&RP.requestRender(); },ms)); window.RPHaptic&&window.RPHaptic('bolt'); const dl=0.8+Math.random()*1.6; thunder(dl); setTimeout(()=>window.RPHaptic&&window.RPHaptic('thunder'),dl*1000); }
function storm(on){ clearTimeout(BT); if(!on||reduce) return; const go=()=>{ if(!document.hidden) flash(); BT=setTimeout(go,7000+Math.random()*11000); }; BT=setTimeout(go,2500); }

// map button and popover
const PV=[['','Live'],['clear','Clear'],['overcast','Cloudy'],['rain','Rain'],['light snow','Snow'],['fog','Fog'],['thunderstorm','Storm']];
const mc=document.querySelector('.mapctl'); let btn=null;
function syncBtn(){ if(!btn) return; const d=L.cur, w=L.pv||(d&&d.weather)||'clear'; btn.innerHTML=(H.wxIcon?H.wxIcon(w,false):'')+(!L.pv&&d&&d.temp_f!=null?`<span class="t">${esc(Math.round(d.temp_f))}°</span>`:'');
  const s=svg=>svg; const q=btn.querySelector('svg'); if(q){ q.setAttribute('width','20'); q.setAttribute('height','20'); }
  btn.setAttribute('aria-label',L.pv?'Weather preview: '+(PV.find(p=>p[0]===L.pv)||['',''])[1]:'Weather'); }
if(mc&&!$('mc-wx')){ btn=document.createElement('button'); btn.id='mc-wx'; btn.title='Weather'; btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-haspopup','dialog');
  const ph=$('mc-photo'); ph?mc.insertBefore(btn,ph):mc.appendChild(btn); btn.onclick=()=>pop(); syncBtn(); }
let P=null;
function pop(){ if(P){ shut(); return; } P=document.createElement('div'); P.className='wx-pop'; P.setAttribute('role','dialog'); P.setAttribute('aria-label','Weather');
  const d=L.cur, age=d?(Date.now()-Date.parse(d.at))/3600e3:0;
  P.innerHTML=(d?`<div class="now">${H.wxIcon?H.wxIcon(d.weather,false):''}<div class="tmp">${d.temp_f!=null?esc(Math.round(d.temp_f))+'°F':'—'}</div><div class="cnd">${esc(d.weather||'')}${d.wind_mph?`, wind ${esc(d.wind_mph)} mph`:''}</div><div class="src">${esc(d.station||'National Weather Service')}, ${esc(d.obs_time||'')}${age>2?`. Last reading ${Math.round(age)} h ago.`:''}</div></div>`
    :`<div class="now"><div class="cnd">${L.on?'No current reading. The sky shows fair weather until a fresh National Weather Service reading arrives (they update hourly).':'Live weather is off (Layers > Display).'}</div></div>`)+
    `<h4>Preview the sky</h4><div class="pv" role="group" aria-label="Preview the sky">${PV.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${(L.pv||'')===k}">${t}</button>`).join('')}</div>`;
  document.body.appendChild(P); btn&&btn.setAttribute('aria-expanded','true');
  P.addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(!b) return; setPv(b.dataset.k); P.querySelectorAll('[data-k]').forEach(x=>x.setAttribute('aria-pressed',x===b)); });
  setTimeout(()=>{ const f=P&&P.querySelector('[aria-pressed=true]'); f&&f.focus(); document.addEventListener('pointerdown',out,true); },30); addEventListener('keydown',esck); }
function out(e){ if(P&&!P.contains(e.target)&&e.target!==btn&&!(btn&&btn.contains(e.target))) shut(); }
function esck(e){ if(e.key==='Escape'&&P){ shut(); btn&&btn.focus(); } }
function shut(){ if(!P) return; P.remove(); P=null; btn&&btn.setAttribute('aria-expanded','false'); document.removeEventListener('pointerdown',out,true); removeEventListener('keydown',esck); }
function setPv(k){ L.pv=k||null; H.liveApply(); mood(); }
// follow the main script's updates (it re-applies every reading)
const _la=H.liveApply; H.liveApply=function(){ const r=_la.apply(this,arguments); mood(); return r; };
setInterval(()=>{ syncBtn(); },60000); setTimeout(mood,1800); setTimeout(mood,6000);
window.RPWeather={preview:setPv,flash};

// ---------- search: shortcut, more places, arrival beacon ----------
const q=$('q');
addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')&&q){ e.preventDefault(); if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('full'); q.focus(); q.select(); } });
if(q&&!q.dataset.hint){ q.dataset.hint='1'; if(!(RP.PHONE&&RP.PHONE.matches)) q.setAttribute('aria-keyshortcuts','Control+K Meta+K /'); }
const pv=k=>{ const b=document.querySelector(`#pro-views [data-pv="${k}"]`); b&&b.click(); };
{ const _xs=window.__xSearch; window.__xSearch=add=>{ _xs&&_xs(add);
  [['Front yard','Quick view','front yard lawn street curb appeal','front'],['Back yard','Quick view','back yard backyard rear lawn pool','back'],['Septic view','Quick view, X-ray on','septic tank leach field x-ray buried','septic'],['Well view','Quick view, X-ray on','well water pump x-ray','well'],['Electric panel','Quick view, basement','panel breaker breakers electric electrical basement service','panel']]
    .forEach(([t,s,kw,k])=>add('view','View',t,s,kw,()=>pv(k),true));
  window.RPShowcase&&add('tool','Tool','Showcase film','One minute cinematic of the property','showcase film movie cinematic tour video flyover',()=>window.RPShowcase.start(),true);
  window.RPLandStory&&add('tool','Tool','Story of the land','Narrated film, 15,000 years in 8 chapters','story land history film lake hitchcock nipmuc mills farm twohig narrated',()=>window.RPLandStory.open(0),true);
  window.RPPhoto&&add('tool','Tool','Photo mode','Hide the interface and save a picture','photo picture screenshot camera snapshot wallpaper image',()=>window.RPPhoto.on(),true);
  add('tool','Tool','Weather','Live NWS reading and sky previews','weather forecast temperature rain snow storm fog cloudy live sky',()=>pop(),true);
  [['Rain','rain'],['Snow','light snow'],['Storm','thunderstorm'],['Fog','fog']].forEach(([t,k])=>add('tool','Weather preview',`Preview: ${t}`,'Changes the sky only','weather preview '+t.toLowerCase(),()=>setPv(k),true)); }; }
// a pulsing beacon where the camera lands after a search pick
const res=$('results'); let bT=0, bEl=null;
function beacon(){ clearTimeout(bT); bT=setTimeout(()=>{ let v; try{ v=RP.controls.target.clone().project(RP.camera); }catch(e){ return; } if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1) return;
  const r=RP.renderer.domElement.getBoundingClientRect(); bEl&&bEl.remove(); bEl=document.createElement('div'); bEl.className='sb-beacon'; bEl.setAttribute('aria-hidden','true'); bEl.innerHTML='<i></i><i></i><b></b>';
  bEl.style.left=(r.left+(v.x+1)/2*r.width)+'px'; bEl.style.top=(r.top+(1-v.y)/2*r.height)+'px'; document.body.appendChild(bEl); window.RPHaptic&&window.RPHaptic('land'); const e=bEl; setTimeout(()=>e.remove(),5200);
  const kill=()=>{ e.remove(); stage.removeEventListener('pointerdown',kill); }; stage.addEventListener('pointerdown',kill,{passive:true}); },1900); }
if(res&&q){ res.addEventListener('click',e=>{ if(e.target.closest('[data-r]')) beacon(); },true); q.addEventListener('keydown',e=>{ if(e.key==='Enter'&&q.value.trim()) beacon(); },true); }
});


