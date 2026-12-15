
/* 12/15/26 Then and now. Freezes the current 3D view, shows today's picture on the right of a draggable line and
   the chosen era live on the left (old atlases and topo maps for the town, 1952 / 1990s / 2001 aerials for the lot).
   Uses the same map buttons as the time slider and puts the view back when it closes. Deep link: #then-now. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ERAS=[['1857','m1857',null,'1857 county map'],['1870','m1870',null,'1870 Beers atlas'],['1893','t1893',null,'1893 USGS topo'],['1912','m1912',null,'1912 atlas'],
  ['1952','a1952','1952','1952 aerial'],['1979','topo79',null,'1979 USGS topo'],['1990s','bw90','1990s','1990s aerial'],['2001','aerial','2001','2001 aerial, lot only']];
const has=k=>!!document.querySelector(`#t3-bg button[data-k="${k}"]`);
const pressed=sel=>{ const b=document.querySelector(sel+'[aria-pressed="true"]'); return b; };
const press=b=>{ if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const css=document.createElement('style'); css.textContent=`
.tn{position:fixed;z-index:42;inset:0;pointer-events:none}
.tn-img{position:absolute;pointer-events:none;user-select:none;-webkit-user-select:none}
.tn-hit{position:absolute;pointer-events:auto;cursor:ew-resize;touch-action:none}
.tn-line{position:absolute;top:0;bottom:0;width:0;border-left:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 24px rgba(0,0,0,.35);pointer-events:none}
.tn-knob{position:absolute;top:50%;left:-22px;width:44px;height:44px;margin-top:-22px;border-radius:50%;background:#fff;color:#14181c;display:grid;place-items:center;box-shadow:0 4px 18px rgba(0,0,0,.4);pointer-events:auto;cursor:ew-resize;border:0;touch-action:none}
.tn-knob:focus-visible{outline:3px solid #f2c400;outline-offset:2px}
.tn-tag{position:absolute;top:14px;padding:6px 12px;border-radius:16px;background:rgba(10,14,18,.62);color:#fff;font:700 13px var(--f-ui,system-ui);white-space:nowrap;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.tn-tag small{font-weight:500;opacity:.8;margin-left:6px}
.tn-bar{position:fixed;z-index:43;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:4px;padding:6px;border-radius:26px;background:rgba(12,16,20,.66);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);color:#fff;max-width:calc(100vw - 20px);box-sizing:border-box;font:600 13px var(--f-ui,system-ui);animation:tnIn .4s cubic-bezier(.2,.7,.2,1) both}
@keyframes tnIn{from{opacity:0;transform:translate(-50%,14px)}}
.tn-yrs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory}.tn-yrs::-webkit-scrollbar{display:none}
.tn-bar button{flex:none;min-height:38px;padding:0 11px;border-radius:19px;border:0;background:transparent;color:#fff;font:inherit;cursor:pointer;scroll-snap-align:center;white-space:nowrap}
.tn-bar button[aria-pressed=true]{background:#f2c400;color:#14181c}.tn-bar .sep{width:1px;height:24px;background:rgba(255,255,255,.2);flex:none;margin:0 2px}
.tn-bar button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.tn-wait{position:fixed;z-index:43;left:50%;top:calc(70px + env(safe-area-inset-top,0px));transform:translateX(-50%);padding:6px 14px;border-radius:16px;background:rgba(10,14,18,.62);color:#fff;font:600 13px var(--f-ui,system-ui);opacity:0;transition:opacity .3s;pointer-events:none}.tn-wait.on{opacity:1}
@media (max-width:700px){.tn-bar{left:10px;right:10px;transform:none;flex-wrap:wrap;justify-content:center;border-radius:22px}.tn-yrs{width:100%}@keyframes tnIn{from{opacity:0}}.tn-tag{font-size:12px}}
@media (prefers-reduced-motion:reduce){.tn-bar{animation:none}}`;
document.head.appendChild(css);
const S={el:null,bar:null,img:null,f:0.5,era:null,prevBg:null,prevGy:null,tok:0};
const H=n=>window.RPHaptic&&window.RPHaptic(n);
function grab(tries){ return new Promise((ok,no)=>{ RP.requestRender(); requestAnimationFrame(()=>{ try{ const src=RP.renderer.domElement, c=document.createElement('canvas'); c.width=src.width; c.height=src.height; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const p=x.getImageData(c.width>>1,c.height>>1,1,1).data; if(p[3]===0&&tries>0) return grab(tries-1).then(ok,no); ok(c); }catch(e){ no(e); } }); }); }
function rect(){ return RP.renderer.domElement.getBoundingClientRect(); }
function layout(){ if(!S.el) return; const r=rect(); [S.img,S.hit].forEach(n=>{ n.style.left=r.left+'px'; n.style.top=r.top+'px'; n.style.width=r.width+'px'; n.style.height=r.height+'px'; }); place(); }
function place(){ const r=rect(), x=r.width*S.f; S.img.style.clipPath=`inset(0 0 0 ${x}px)`; S.line.style.left=(r.left+x)+'px'; S.line.style.top=r.top+'px'; S.line.style.height=r.height+'px';
  S.tl.style.left=(r.left+Math.max(10,x-S.tl.offsetWidth-14))+'px'; S.tl.style.top=(r.top+14)+'px'; S.tr.style.left=(r.left+Math.min(r.width-S.tr.offsetWidth-10,x+14))+'px'; S.tr.style.top=(r.top+14)+'px';
  S.tl.style.opacity=x>S.tl.offsetWidth+24?1:0; S.tr.style.opacity=r.width-x>S.tr.offsetWidth+24?1:0; S.knob.setAttribute('aria-valuenow',Math.round(S.f*100)); }
function sweep(from,to,ms){ if(reduce){ S.f=to; place(); return; } const t0=performance.now(); const f=t=>{ if(!S.el) return; const k=Math.min(1,(t-t0)/ms), e=1-Math.pow(1-k,3); S.f=from+(to-from)*e; place(); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function setEra(e){ S.era=e; const tok=++S.tok; S.bar.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.y===e[0]));
  S.tl.innerHTML=`${esc(e[0])}<small>${esc(e[3].replace(/^\d+s? /,''))}</small>`; H('tick');
  const w=S.wait; w.textContent=`Loading ${e[0]}…`; w.classList.add('on');
  press(document.querySelector(`#t3-bg button[data-k="${e[1]}"]`)); const gy=document.querySelector(`#gyears button[data-y="${e[2]||'2025'}"]`); setTimeout(()=>{ if(tok===S.tok) press(gy); },450);
  setTimeout(()=>{ if(tok!==S.tok||!S.el) return; w.classList.remove('on'); RP.requestRender(); sweep(Math.min(.92,S.f+.3),.5,1100); },1700); place(); }
async function open(year){ if(S.el) return; if(window.RPLandStory) window.RPLandStory.close(); if(window.RPShowcase) window.RPShowcase.stop();
  const eras=ERAS.filter(e=>has(e[1])); if(!eras.length) return;
  S.prevBg=pressed('#t3-bg button'); S.prevGy=pressed('#gyears button');
  // today's picture: aerial 2025 everywhere
  const now=document.querySelector('#t3-bg button[data-k="aerial"]'), gy25=document.querySelector('#gyears button[data-y="2025"]'); const changed=(now&&now.getAttribute('aria-pressed')!=='true')||(gy25&&gy25.getAttribute('aria-pressed')!=='true');
  press(now); press(gy25); if(changed) await new Promise(r=>setTimeout(r,1600));
  let cv; try{ cv=await grab(3); }catch(e){ console.warn('then-now',e); return; }
  const el=document.createElement('div'); el.className='tn'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Then and now');
  el.innerHTML='<img class="tn-img" alt=""><div class="tn-hit"></div><div class="tn-line"><button type="button" class="tn-knob" role="slider" aria-label="Divider between then and today" aria-valuemin="0" aria-valuemax="100"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6-6 6 6 6M15 6l6 6-6 6"/></svg></button></div><div class="tn-tag l"></div><div class="tn-tag r">Today<small>2025 aerial</small></div>';
  document.body.appendChild(el); S.el=el; S.img=el.querySelector('.tn-img'); S.hit=el.querySelector('.tn-hit'); S.line=el.querySelector('.tn-line'); S.knob=el.querySelector('.tn-knob'); S.tl=el.querySelector('.tn-tag.l'); S.tr=el.querySelector('.tn-tag.r');
  S.img.src=cv.toDataURL('image/jpeg',0.92);
  const w=document.createElement('div'); w.className='tn-wait'; w.setAttribute('role','status'); document.body.appendChild(w); S.wait=w;
  const bar=document.createElement('div'); bar.className='tn-bar'; bar.setAttribute('role','toolbar'); bar.setAttribute('aria-label','Then and now');
  bar.innerHTML=`<div class="tn-yrs" role="group" aria-label="Compare today with">${eras.map(e=>`<button type="button" data-y="${e[0]}" aria-pressed="false" title="${esc(e[3])}">${e[0]}</button>`).join('')}</div><span class="sep"></span><button type="button" data-a="move">Move view</button><button type="button" data-a="x">Done</button>`;
  document.body.appendChild(bar); S.bar=bar;
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.y) setEra(eras.find(x=>x[0]===b.dataset.y)); else if(b.dataset.a==='x') close(); else if(b.dataset.a==='move') moveView(); });
  // drag anywhere on the picture, or the knob; arrows on the knob
  const drag=e=>{ const r=rect(); S.f=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); place(); };
  let down=false; const dn=e=>{ down=true; try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){} drag(e); H('tick'); }, mv=e=>{ if(down) drag(e); }, up=()=>{ down=false; };
  [S.hit,S.knob].forEach(n=>{ n.addEventListener('pointerdown',dn); n.addEventListener('pointermove',mv); n.addEventListener('pointerup',up); n.addEventListener('pointercancel',up); });
  S.knob.addEventListener('keydown',e=>{ const d=e.key==='ArrowLeft'?-.05:e.key==='ArrowRight'?.05:e.key==='Home'?-1:e.key==='End'?1:0; if(d){ e.preventDefault(); S.f=Math.max(0,Math.min(1,S.f+d)); place(); } else if(e.key==='Escape') close(); });
  S.key=e=>{ if(e.key==='Escape') close(); }; addEventListener('keydown',S.key); addEventListener('resize',layout);
  if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek');
  S.f=1; layout(); const pick=eras.find(e=>e[0]===String(year))||eras.find(e=>e[0]==='1952')||eras[0]; setEra(pick); setTimeout(()=>S.knob&&S.knob.focus({preventScroll:true}),60); }
// leave the comparison so the camera can move, then compare again from the new spot
function moveView(){ const yr=S.era&&S.era[0]; const keepBg=S.prevBg, keepGy=S.prevGy; teardown(); S.prevBg=keepBg; S.prevGy=keepGy; S.resume=yr;
  const b=document.createElement('div'); b.className='tn-bar'; b.innerHTML='<span style="padding:0 10px">Move the view, then</span><button type="button" data-a="go" aria-pressed="true">Compare here</button><button type="button" data-a="x">Done</button>';
  document.body.appendChild(b); S.mbar=b; b.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return; b.remove(); S.mbar=null; if(t.dataset.a==='go'){ const p=S.prevBg, g=S.prevGy; open(S.resume).then(()=>{ S.prevBg=p; S.prevGy=g; }); } else restore(); }); }
function teardown(){ S.tok++; if(S.el){ S.el.remove(); S.el=null; } if(S.bar){ S.bar.remove(); S.bar=null; } if(S.wait){ S.wait.remove(); S.wait=null; } removeEventListener('keydown',S.key); removeEventListener('resize',layout); }
function restore(){ press(S.prevBg); press(S.prevGy); S.prevBg=S.prevGy=null; RP.requestRender(); }
function close(){ if(S.mbar){ S.mbar.remove(); S.mbar=null; } teardown(); restore(); }
window.RPThenNow={open,close};
// entry points: Through time (Layers), Home history, search
const add=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='Compare then and now'; b.onclick=()=>open(); a.after(b); };
add('tt-tour','tn-open'); add('hos-tour','tn-open2','areabtn');
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Tool','Then and now','Drag a line to compare an old map or aerial with today','then now compare history old map aerial 1952 1870 atlas past before after swipe',()=>open(),true); }; }
});
