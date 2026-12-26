/* 12/15/26 Showcase film and Photo mode.
   Showcase: a one minute cinematic of the property with fact cards. Facts come from the main script's records:
   lot 30,000 sf (0.6887 ac), 150 x 200 ft; permit No. 53 on May 15, 1966; 1,715 sf living (924 + 791); MassDEP well 636687
   (109 ft, drilled March 30, 1966); yard at 233 ft; Lake Hitchcock shore (USGS GQ-678). It drives the existing
   X-ray and Night buttons and puts them back when it ends. Music uses the land story score when sound is on.
   Photo mode: hides the interface, offers four looks and an optional title strip, and saves a PNG at screen resolution. */
RPX.ready(RP=>{
const T=RP.THREE, T3=window.__T3, $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!T||!T3||!T3.flyTo||!RP.local||!RP.renderer) return;
const cam=RP.camera, ctl=RP.controls, H=RP.local; H.updateMatrixWorld(true); const hw=H.localToWorld(new T.Vector3(19,0,12));
const PH=()=>!!(RP.PHONE&&RP.PHONE.matches)||innerWidth<700;
const press=(id,on)=>{ const b=$(id); if(!b) return false; const p=b.getAttribute('aria-pressed')==='true'; if(p!==on){ b.click(); return true; } return false; };
const bg=k=>{ const b=document.querySelector(`#t3-bg button[data-k="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const wide=()=>Math.min(1.8,Math.max(1,0.8*innerHeight/Math.max(1,innerWidth)));   // step back on a tall screen so the subject fits
const fly=(d,pol,az)=>T3.flyTo(hw.x,hw.z,d<2000?d*wide():d,pol,az);
const css=document.createElement('style'); css.textContent=`
.sr-lb{position:fixed;left:0;right:0;height:9vh;z-index:46;background:#020406;pointer-events:none;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.7,.2,1)}.sr-lb.t{top:0;transform-origin:top}.sr-lb.b{bottom:0;transform-origin:bottom}.sr-on .sr-lb{transform:scaleY(1)}
.sr-on #panel,.sr-on .mapctl,.sr-on #hint,.sr-on #compass,.sr-on #tech-hud,.sr-on .tabbar{opacity:0!important;pointer-events:none!important;transition:opacity .6s}
.sr-film{position:fixed;inset:0;z-index:47;pointer-events:none;color:#fff;font-family:var(--f-ui,system-ui)}
.sr-film::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgb(3 7 10 / .74),rgb(3 7 10 / .30) 36%,transparent 62%)}.sr-film:has(.sr-title)::before{background:radial-gradient(ellipse at center,rgb(3 7 10 / .58),rgb(3 7 10 / .18) 62%,transparent)}
.sr-on .pins3d{opacity:0!important;pointer-events:none}.sr-on .pins3d *{pointer-events:none!important}
.sr-card{position:absolute;left:max(28px,6vw);bottom:calc(9vh + 28px);max-width:min(560px,calc(100vw - 56px));text-shadow:0 2px 30px rgba(0,0,0,.6)}
.sr-card b{display:block;font:700 clamp(54px,11vw,120px)/.9 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.sr-card span{display:block;margin-top:12px;font:500 clamp(15px,3.6vw,21px)/1.35 var(--f-ui,system-ui);color:#e4ebf0;max-width:30ch}
.sr-card small{display:block;margin-top:8px;font:400 12.5px/1.4 var(--f-num,ui-monospace,monospace);color:#c4d0d9}
.sr-card>*{opacity:0;transform:translateY(18px);filter:blur(6px);transition:opacity .9s ease,transform 1.1s cubic-bezier(.2,.7,.2,1),filter .9s ease}.sr-card.in>*{opacity:1;transform:none;filter:none}.sr-card.in>:nth-child(2){transition-delay:.18s}.sr-card.in>:nth-child(3){transition-delay:.36s}
.sr-card.out>*{opacity:0;transform:translateY(-10px);transition-duration:.5s;transition-delay:0s}
.sr-title{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px}
.sr-title.end{place-items:end center;padding-bottom:calc(9vh + 5vh)}.sr-film:has(.sr-title.end)::before{background:linear-gradient(to top,rgb(3 7 10 / .86),rgb(3 7 10 / .4) 38%,transparent 64%)}
.sr-title h2{margin:0;font:700 clamp(34px,8vw,82px)/1 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.03em}
.sr-title p{margin:12px 0 0;font:500 clamp(14px,3.6vw,19px)/1.4 var(--f-ui,system-ui);color:#cfd9e1}
.sr-title small{display:block;margin-top:10px;font:400 12px var(--f-num,ui-monospace,monospace);color:#9fb0bd;letter-spacing:.04em}
.sr-title>div>*{opacity:0;transform:translateY(14px);transition:opacity 1.2s ease,transform 1.4s cubic-bezier(.2,.7,.2,1)}.sr-title.in>div>*{opacity:1;transform:none}.sr-title.in>div>:nth-child(2){transition-delay:.35s}.sr-title.in>div>:nth-child(3){transition-delay:.7s}.sr-title.out{opacity:0;transition:opacity .8s ease}
.sr-ctl{position:absolute;right:max(16px,3vw);top:calc(9vh + 14px);display:flex;gap:8px;pointer-events:auto}
.sr-ctl button,.sr-end button{min-height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(255,255,255,.28);background:rgba(10,14,18,.45);color:#fff;font:600 13px var(--f-ui,system-ui);cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.sr-ctl button:focus-visible,.sr-end button:focus-visible,.ph-bar button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.sr-bar{position:absolute;left:0;bottom:9vh;height:2px;background:#f2c400;width:0}
.sr-end{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px;pointer-events:auto}.sr-end .pri{background:#f2c400;border-color:#f2c400;color:#14181c}
body.ph-on .ph-hide{visibility:hidden!important}
.ph-bar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:6px;padding:6px;border-radius:30px;background:rgba(12,16,20,.62);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);color:#fff;font:600 13px var(--f-ui,system-ui);max-width:calc(100vw - 20px);box-sizing:border-box;animation:phIn .45s cubic-bezier(.2,.7,.2,1) both}
@keyframes phIn{from{opacity:0;transform:translate(-50%,16px)}}
.ph-bar button{min-height:40px;padding:0 12px;border-radius:20px;border:0;background:transparent;color:#fff;font:inherit;cursor:pointer;white-space:nowrap}
.ph-bar button[aria-pressed=true]{background:rgba(255,255,255,.18)}
.ph-bar .ph-shut{width:54px;height:54px;min-height:0;padding:0;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 5px #11161a;margin:0 4px}
.ph-bar .ph-shut:active{transform:scale(.92)}
.ph-looks{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.ph-flash{position:fixed;inset:0;z-index:61;background:#fff;pointer-events:none;opacity:0}.ph-flash.go{animation:phF .5s ease-out}@keyframes phF{0%{opacity:.85}100%{opacity:0}}
.ph-thumb{position:fixed;z-index:62;right:16px;bottom:calc(90px + env(safe-area-inset-bottom,0px));width:120px;border-radius:10px;border:2px solid #fff;box-shadow:0 10px 40px rgba(0,0,0,.5);animation:phT 2.6s cubic-bezier(.2,.7,.2,1) forwards;pointer-events:none}
@keyframes phT{0%{transform:scale(2.2) translate(-30%,-30%);opacity:0}15%{opacity:1}25%{transform:none}85%{opacity:1}100%{opacity:0;transform:translateY(10px)}}
.ph-msg{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;color:#fff;font:500 13px var(--f-ui,system-ui);text-shadow:0 1px 10px rgba(0,0,0,.7);text-align:center;width:calc(100vw - 32px)}
@media (max-width:700px){.ph-bar{flex-wrap:wrap;justify-content:center;gap:4px 10px;border-radius:24px;width:calc(100vw - 20px)}.ph-looks{width:100%;justify-content:center}.ph-bar [data-f]{order:1}.ph-bar .ph-shut{order:2;width:56px;height:56px}.ph-bar [data-x]{order:3}.ph-bar button{padding:0 10px;font-size:12px}.ph-msg{bottom:calc(140px + env(safe-area-inset-bottom,0px))}.ph-thumb{bottom:calc(150px + env(safe-area-inset-bottom,0px));width:96px}.sr-ctl{top:calc(9vh + 8px)}}
@media (prefers-reduced-motion:reduce){.sr-lb,.sr-card>*,.sr-title>div>*{transition:none}.ph-bar,.ph-thumb,.ph-flash.go{animation:none}}`;
document.head.appendChild(css);

// ---------- showcase film ----------
const SHOTS=[
 {t:0,title:['28 River Park Drive','Hampden, Massachusetts','42.0554° N, 72.4524° W'],go:()=>{ bg('aerial'); fly(9000,0.8); }},
 {t:6500,card:['0.69 acre','Lot 4: 150 ft on River Park Drive, 200 ft deep','30,000 sf, from the deed and plan'],go:()=>fly(1300,0.62)},
 {t:14000,card:['1966','Permit No. 53, issued May 15, 1966','Hampden building permit'],go:()=>{ S.ln&&lines(false); fly(330,0.98); }},
 {t:21500,card:['1,715 sf','A gambrel colonial: 924 sf down, 791 sf up, 3 bedrooms','Measured plan. The assessor lists 1,786 sf.'],go:()=>fly(150,1.17),orbit:0.06},
 {t:29000,card:['109 ft','Private well, drilled March 30, 1966. Water stands 10 ft down.','MassDEP well 636687. Some line routes are estimates.'],go:()=>{ window.__noLabels=false; press('mc-xray',true)&&(S.x=true); fly(210,0.82); },orbit:0.05},
 {t:37000,card:['233 ft','Above sea level, on the old shore of Glacial Lake Hitchcock','USGS GQ-678; yard elevation from LiDAR'],go:()=>{ window.__noLabels=true; if(S.x){ press('mc-xray',false); S.x=false; } fly(150,1.3,0.95); },orbit:0.07},
 {t:45500,end:true,go:()=>fly(210,1.25)}];
// one afternoon passes during the film: shadows stretch, the sun sets on the last card and the windows come on (film ms, minutes of the day)
const CLOCK=[[0,930],[14000,1020],[29000,1110],[36500,1185],[44500,1330],[52000,1350]];
function clock(t){ const st=$('stime'), i=Math.max(0,CLOCK.findIndex((c,k)=>k===CLOCK.length-1||t<CLOCK[k+1][0])), A=CLOCK[i], B=CLOCK[Math.min(CLOCK.length-1,i+1)], f=B===A?1:Math.min(1,(t-A[0])/(B[0]-A[0]));
  st.value=A[1]+(B[1]-A[1])*f; st.dispatchEvent(new Event('input',{bubbles:true})); }
function clockOn(){ const st=$('stime'), sun=$('l-sun'); if(!st||!sun) return; press('mc-night',false); S.clk={v:st.value,sun:sun.checked,step:st.step,at:-1e9}; st.step='any'; if(!sun.checked){ sun.checked=true; sun.dispatchEvent(new Event('change',{bubbles:true})); } clock(0); }
function clockOff(){ const st=$('stime'), sun=$('l-sun'), c=S.clk; if(!c) return; S.clk=null; st.step=c.step; st.value=c.v; st.dispatchEvent(new Event('input',{bubbles:true})); sun.checked=c.sun; sun.dispatchEvent(new Event('change',{bubbles:true})); }
// the lot lines and the survey grid are drafting aids: only the acreage card needs them
const lines=v=>{ const e=$('l-lines'); if(e&&e.checked!==v) e.click(); }, grid=v=>{ const g=window.__gridU; if(g) g.uGrid.value=v; };
const LEN=52000; const S={el:null,t:0,last:0,raf:0,i:-1,x:false,n:false,hold:false,lb:null};
function score(on){ const M=window.RPScore; if(!M) return; if(on&&RPX.LS.get('rp-ls-sound','0')==='1'){ M.start(); M.set('k66'); setTimeout(()=>S.el&&M.set('warm'),36000); } else M.stop(); }
function card(c){ const box=S.el.querySelector('.sr-card'); box.classList.add('out'); setTimeout(()=>{ if(!S.el) return; box.className='sr-card'; window.RPHaptic&&window.RPHaptic('card'); box.innerHTML=`<b>${esc(c[0])}</b><span>${esc(c[1])}</span><small>${esc(c[2])}</small>`; void box.offsetWidth; box.classList.add('in'); },reduce?0:450); }
function title(t,end){ const d=document.createElement('div'); d.className='sr-title'+(end?' end':''); d.innerHTML=`<div><h2>${esc(t[0])}</h2><p>${esc(t[1])}</p>${t[2]?`<small>${esc(t[2])}</small>`:''}${end?'<div class="sr-end"><button type="button" class="pri" data-a="story">Play the story of the land</button><button type="button" data-a="again">Watch again</button><button type="button" data-a="x">Done</button></div>':''}</div>`;
  S.el.appendChild(d); requestAnimationFrame(()=>d.classList.add('in')); window.RPHaptic&&window.RPHaptic(end?'welcome':'card'); if(end) d.addEventListener('click',e=>{ const a=e.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a; if(k==='again'){ stop(); start(); } else { stop(); if(k==='story'&&window.RPLandStory) window.RPLandStory.open(0); } });
  return d; }
function hold(){ S.hold=true; }
function start(){ if(S.el) return; if(window.RPLandStory) window.RPLandStory.close(); const el=document.createElement('div'); el.className='sr-film'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Showcase film');
  el.innerHTML='<div class="sr-card"></div><div class="sr-ctl"><button type="button" data-a="x">Close</button></div><div class="sr-bar"></div>'; document.body.appendChild(el); S.el=el;
  S.lb=['t','b'].map(k=>{ const d=document.createElement('div'); d.className='sr-lb '+k; document.body.appendChild(d); return d; }); requestAnimationFrame(()=>document.body.classList.add('sr-on'));
  el.querySelector('[data-a="x"]').onclick=stop; el.addEventListener('keydown',e=>{ if(e.key==='Escape') stop(); }); setTimeout(()=>el.querySelector('[data-a="x"]').focus(),60);
  RP.stage.addEventListener('pointerdown',hold,{passive:true}); RP.stage.addEventListener('wheel',hold,{passive:true});
  if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek');
  const fz=$('t3-flood'); S.fz=!!(fz&&fz.checked); if(S.fz) fz.click();   // flood tint off for a clean picture; put back at the end
  clockOn(); S.ln=!!($('l-lines')||{}).checked; S.gr=window.__gridU?window.__gridU.uGrid.value:0; grid(0); window.__noLabels=true; S.t=0; S.i=-1; S.hold=false; S.last=performance.now(); score(true); try{ window.dispatchEvent(new CustomEvent('rp:fly')); }catch(e){}
  const f=now=>{ if(!S.el) return; const dt=Math.min(100,now-S.last); S.last=now; S.t+=dt; if(S.clk&&S.t-S.clk.at>160&&S.t<LEN){ S.clk.at=S.t; clock(S.t); }
    while(S.i+1<SHOTS.length&&S.t>=SHOTS[S.i+1].t){ S.i++; const s=SHOTS[S.i]; S.hold=false; try{ s.go(); }catch(e){ console.warn('showcase',e); }
      const old=S.el.querySelector('.sr-title'); if(old){ old.classList.add('out'); setTimeout(()=>old.remove(),900); }
      if(s.title) title(s.title); else if(s.card) card(s.card); else if(s.end){ const b=S.el.querySelector('.sr-card'); b.classList.add('out'); title(['Welcome home',window.RPVisitor&&window.RPVisitor()?'Built in 1966. Now have a look around yourself.':'Built in 1966. Yours since November 2026.'],true); } }
    const s=SHOTS[Math.max(0,S.i)]; if(s.orbit&&!reduce&&!S.hold&&S.t-s.t>2400){ const a=s.orbit*dt/1000, tg=ctl.target, p=cam.position, x=p.x-tg.x, z=p.z-tg.z, ca=Math.cos(a), sa=Math.sin(a); p.x=tg.x+x*ca-z*sa; p.z=tg.z+x*sa+z*ca; ctl.update(); RP.requestRender(); }
    S.el.querySelector('.sr-bar').style.width=Math.min(100,S.t/LEN*100)+'%';
    S.raf=requestAnimationFrame(f); };
  S.raf=requestAnimationFrame(f); }
function stop(){ if(!S.el) return; cancelAnimationFrame(S.raf); score(false); if(S.fz){ const fz=$('t3-flood'); if(fz&&!fz.checked) fz.click(); S.fz=false; } clockOff(); if(S.ln) lines(true); grid(S.gr); window.__noLabels=false; if(S.x) press('mc-xray',false); if(S.n) press('mc-night',false); S.x=S.n=false;
  document.body.classList.remove('sr-on'); const el=S.el, lb=S.lb; S.el=null; S.lb=null; el.style.transition='opacity .5s'; el.style.opacity='0'; setTimeout(()=>{ el.remove(); lb&&lb.forEach(d=>d.remove()); },900);
  RP.stage.removeEventListener('pointerdown',hold); RP.stage.removeEventListener('wheel',hold); }
window.RPShowcase={start,stop,seek:t=>{ S.t=t; }};

// ---------- photo mode ----------
const LOOK={natural:['Natural',''],golden:['Golden','saturate(1.18) sepia(.16) contrast(1.06) brightness(1.04)'],crisp:['Crisp','contrast(1.14) saturate(1.12)'],mono:['Mono','grayscale(1) contrast(1.18) brightness(1.03)']};
const PM={on:false,look:'natural',frame:true,bar:null,keep:null};
function photoOn(){ if(PM.on) return; if(S.el) stop(); if(window.RPLandStory) window.RPLandStory.close(); PM.on=true;
  const cv=RP.renderer.domElement, keep=new Set(); for(let n=cv;n&&n!==document.body;n=n.parentElement) keep.add(n);
  PM.hid=[]; const walk=p=>{ [...p.children].forEach(c=>{ if(keep.has(c)){ if(c!==cv) walk(c); } else if(!/^(SCRIPT|STYLE|LINK)$/.test(c.tagName)){ c.classList.add('ph-hide'); PM.hid.push(c); } }); }; walk(document.body);
  document.body.classList.add('ph-on');
  const b=document.createElement('div'); b.className='ph-bar'; b.setAttribute('role','toolbar'); b.setAttribute('aria-label','Photo mode');
  b.innerHTML=`<div class="ph-looks" role="group" aria-label="Look">${Object.entries(LOOK).map(([k,v])=>`<button type="button" data-l="${k}" aria-pressed="${k===PM.look}">${v[0]}</button>`).join('')}</div><button type="button" class="ph-shut" aria-label="Take photo"></button><button type="button" data-f aria-pressed="${PM.frame}">Title</button><button type="button" data-x>Done</button>`;
  document.body.appendChild(b); PM.bar=b;
  b.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
    if(t.dataset.l){ PM.look=t.dataset.l; b.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===t)); cv.style.transition='filter .5s ease'; cv.style.filter=LOOK[PM.look][1]; }
    else if(t.hasAttribute('data-f')){ PM.frame=!PM.frame; t.setAttribute('aria-pressed',PM.frame); }
    else if(t.hasAttribute('data-x')) photoOff(); else if(t.classList.contains('ph-shut')) snap(); });
  PM.key=e=>{ if(e.key==='Escape') photoOff(); }; addEventListener('keydown',PM.key);
  cv.style.filter=LOOK[PM.look][1]; setTimeout(()=>b.querySelector('.ph-shut').focus(),50); RP.requestRender(); }
function photoOff(){ if(!PM.on) return; PM.on=false; (PM.hid||[]).forEach(c=>c.classList.remove('ph-hide')); PM.hid=null; document.body.classList.remove('ph-on'); PM.bar&&PM.bar.remove(); PM.bar=null;
  removeEventListener('keydown',PM.key); const cv=RP.renderer.domElement; cv.style.filter=''; document.querySelectorAll('.ph-msg').forEach(n=>n.remove()); RP.requestRender(); }
function msg(t){ document.querySelectorAll('.ph-msg').forEach(n=>n.remove()); const m=document.createElement('div'); m.className='ph-msg'; m.setAttribute('role','status'); m.textContent=t; document.body.appendChild(m); setTimeout(()=>m.remove(),5000); }
// grab the WebGL canvas right after the engine draws it (same frame), retrying if the buffer came back empty
function grab(tries){ return new Promise((ok,no)=>{ RP.requestRender(); requestAnimationFrame(()=>{ try{ const src=RP.renderer.domElement, w=src.width, h=src.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const px=x.getImageData(w>>1,h>>1,1,1).data, px2=x.getImageData(w>>2,h>>2,1,1).data; if(px[3]===0&&px2[3]===0&&tries>0) return grab(tries-1).then(ok,no); ok(c); }catch(e){ no(e); } }); }); }
async function snap(){ const fl=document.createElement('div'); fl.className='ph-flash'; document.body.appendChild(fl); void fl.offsetWidth; fl.classList.add('go'); setTimeout(()=>fl.remove(),600);
  try{ window.RPSound&&window.RPSound.play&&window.RPSound.play('snap'); }catch(e){} window.RPHaptic&&window.RPHaptic?window.RPHaptic&&window.RPHaptic('shutter'):(()=>{ try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){} })();
  let raw; try{ raw=await grab(3); }catch(e){ msg('Could not capture the view here.'); return; }
  const w=raw.width, h=raw.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), f=LOOK[PM.look][1];
  if(f&&'filter' in x){ x.filter=f; } x.drawImage(raw,0,0); x.filter='none';
  const g=x.createRadialGradient(w/2,h/2,Math.min(w,h)*0.35,w/2,h/2,Math.hypot(w,h)*0.62); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.38)'); x.fillStyle=g; x.fillRect(0,0,w,h);
  if(PM.frame){ const u=Math.max(1,Math.min(w,h)/900), pad=36*u, gr=x.createLinearGradient(0,h-170*u,0,h); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,0.55)'); x.fillStyle=gr; x.fillRect(0,h-170*u,w,170*u);
    const ff=getComputedStyle(document.body).fontFamily||'system-ui'; x.fillStyle='#fff'; x.textBaseline='alphabetic'; x.font=`700 ${Math.round(34*u)}px ${ff}`; x.fillText('28 River Park Drive',pad,h-pad-30*u);
    x.fillStyle='rgba(235,240,244,.85)'; x.font=`500 ${Math.round(17*u)}px ${ff}`; x.fillText('Hampden, Massachusetts   '+new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}),pad,h-pad);
    x.fillStyle='#f2c400'; x.fillRect(pad,h-pad-76*u,40*u,4*u); }
  const blob=await new Promise(r=>c.toBlob(r,'image/png')); if(!blob){ msg('Could not save the photo here.'); return; }
  const url=URL.createObjectURL(blob), im=new Image(); im.className='ph-thumb'; im.alt=''; im.src=url; document.body.appendChild(im); setTimeout(()=>{ im.remove(); URL.revokeObjectURL(url); },2800);
  let dl=null; try{ dl=await claude.use('downloads'); }catch(_){}
  if(!dl){ msg('Saving works in the signed-in page on claude.ai or in the Claude app.'); return; }
  try{ const d=new Date(), n=`28-river-park-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}.png`;
    const r=await dl.save({filename:n,data:blob}); msg(r&&r.status==='delivered'?'Photo sent.':'Photo saved.'); }catch(e){ msg(e&&e.code==='declined'?'Not saved.':'Could not save the photo here.'); } }
window.RPPhoto={on:photoOn,off:photoOff};

// ---------- entry points ----------
const mc=document.querySelector('.mapctl');
if(mc&&!$('mc-photo')){ const b=document.createElement('button'); b.id='mc-photo'; b.title='Photo mode'; b.setAttribute('aria-label','Photo mode');
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.3" r="3.6"/></svg>';
  b.onclick=photoOn; mc.appendChild(b); }
const addBtn=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='Watch the showcase film (1 min)'; b.onclick=start; a.after(b); };
addBtn('ls-open2','sr-open2','areabtn'); addBtn('ls-open','sr-open');
});


