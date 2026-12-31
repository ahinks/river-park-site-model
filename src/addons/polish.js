/* ===== x/polish.js ===== */
;(function(){
/* 12/10/26 Polish: map crossfades, play the sun through a day, and a livelier story of the land.
   - Every map switch (Aerial, Topo, the old maps, the Through time slider and the tour) dissolves from the old picture
     to the new one: a snapshot of the last frame fades out once the new map has loaded.
   - "Play the day" sweeps the Sun & shade time slider from sunrise to evening.
   - Story tour: the house is hidden before 1966 and rises out of the ground at the River Park Drive stop, the camera drifts
     slowly at each stop, and a thin bar shows time to the next stop.
   Reduced motion: no dissolve, no drift, no rise; Play the day steps by the hour. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), T3=window.__T3, R=RP.renderer, gl=R&&R.domElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
const battery=()=>RPX.LS.get('rp-q','')==='battery';

// ---- crossfade on map switches
let ov=null, grabQ=null;
if(R&&gl&&!reduce){
  const r0=R.render.bind(R);
  R.render=(s,c)=>{ r0(s,c); if(grabQ&&R.getRenderTarget()===null&&!grabQ.q){ grabQ.q=1; queueMicrotask(()=>{ const g=grabQ; grabQ=null; g&&g.done(); }); } };
  ov=document.createElement('canvas'); ov.className='xf-ov'; ov.setAttribute('aria-hidden','true'); gl.after(ov); }
function grab(){ return new Promise(res=>{ if(!ov){ res(false); return; }
  const to=setTimeout(()=>{ grabQ=null; res(false); },250);
  grabQ={done(){ clearTimeout(to); try{ ov.width=gl.width; ov.height=gl.height; ov.getContext('2d').drawImage(gl,0,0);
      Object.assign(ov.style,{left:gl.offsetLeft+'px',top:gl.offsetTop+'px',width:gl.clientWidth+'px',height:gl.clientHeight+'px'});
      ov.classList.remove('go'); ov.style.opacity='1'; ov.hidden=false; res(true); }catch(e){ res(false); } }};
  RP.requestRender(); }); }
function release(){ if(!ov||ov.hidden) return; requestAnimationFrame(()=>requestAnimationFrame(()=>{ ov.classList.add('go'); ov.style.opacity='0'; RP.requestRender(); })); }
if(ov){ ov.hidden=true; ov.addEventListener('transitionend',()=>{ if(ov.style.opacity==='0') ov.hidden=true; }); }
let seq=0;
async function fadeAround(fn){ const s=++seq, had=await grab(); let r; try{ r=await fn(); } finally { if(had&&s===seq) release(); } return r; }
if(T3&&T3.setTown){ const st=T3.setTown;
  T3.setTown=(k,lot)=>(k===T3.getTk()?st(k,lot):fadeAround(()=>st(k,lot)));
  // the Layers buttons call the page's own setTown: dissolve those too
  const bg=$('t3-bg'); bg&&bg.addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(!b||b.dataset.k===T3.getTk()||!ov) return;
    e.stopImmediatePropagation(); T3.setTown(b.dataset.k); },true); }

// ---- play the sun through a day
const st=$('stime'), sunOn=$('l-sun');
if(st&&sunOn&&!$('xs-play')){ const lab=st.previousElementSibling, b=document.createElement('button');
  b.type='button'; b.id='xs-play'; b.className='xs-play'; b.textContent='Play the day'; b.setAttribute('aria-pressed','false');
  (lab||st).after(b); let raf=0, tm=0;
  const set=v=>{ st.value=v; st.dispatchEvent(new Event('input',{bubbles:true})); };
  const stop=()=>{ cancelAnimationFrame(raf); clearTimeout(tm); raf=tm=0; st.step='15'; st.value=Math.round(+st.value/15)*15; b.textContent='Play the day'; b.setAttribute('aria-pressed','false'); };
  b.addEventListener('click',()=>{ if(raf||tm){ stop(); return; }
    if(!sunOn.checked){ sunOn.checked=true; sunOn.dispatchEvent(new Event('change',{bubbles:true})); }
    const a=+st.min, z=+st.max; let v=+st.value>=z-30?a:+st.value; b.textContent='Pause'; b.setAttribute('aria-pressed','true');
    if(reduce){ const hop=()=>{ v=Math.min(z,v+60); set(v); tm=v<z?setTimeout(hop,700):0; if(!tm) stop(); }; hop(); return; }
    st.step='1'; const span=30000*(z-v)/(z-a), t0=performance.now(), v0=v, every=coarse||battery()?3:1; let n=0;
    const tick=t=>{ const k=Math.min(1,(t-t0)/Math.max(1,span)); if(++n%every===0||k>=1) set(v0+(z-v0)*k); raf=k<1?requestAnimationFrame(tick):0; if(!raf) stop(); };
    raf=requestAnimationFrame(tick); });
  st.addEventListener('pointerdown',()=>{ if(raf||tm) stop(); }); }

// ---- story of the land
const Tour=window.__tour, H=RP.house;
if(Tour&&H){ const go0=Tour.go.bind(Tour), end0=Tour.end.bind(Tour), hold0=Tour.hold.bind(Tour), C=RP.controls;
  const y0=H.position.y, nb=$('l-nbr'); let nbWas=null, rise=0, drift=0;
  const setNbr=on=>{ if(nb&&nb.checked!==on){ nb.checked=on; nb.dispatchEvent(new Event('change',{bubbles:true})); } };
  const stopDrift=()=>{ clearTimeout(drift); drift=0; C.autoRotate=false; };
  ['pointerdown','wheel','keydown'].forEach(ev=>gl&&gl.addEventListener(ev,stopDrift,{passive:true}));
  function bar(){ const el=Tour.el; if(!el) return; let p=$('tour-bar'); if(!p){ p=document.createElement('div'); p.id='tour-bar'; p.className='tour-bar'; p.innerHTML='<i></i>'; el.appendChild(p); }
    const i=p.firstChild; i.style.animation='none'; void i.offsetWidth; i.style.animation=''; i.style.animationDuration=(+el.dataset.dur||17000)+'ms'; p.classList.toggle('run',!!Tour.play); }
  function riseHouse(){ cancelAnimationFrame(rise); H.visible=true; if(reduce){ H.position.y=y0; RP.requestRender(); return; }
    H.position.y=y0-34; const t0=performance.now()+2400;
    const f=t=>{ const k=Math.max(0,Math.min(1,(t-t0)/5200)), e=1-Math.pow(1-k,3); H.position.y=y0-34*(1-e); RP.requestRender(); rise=k<1?requestAnimationFrame(f):0; };
    rise=requestAnimationFrame(f); }
  Tour.go=function(i){ const r=go0(i); if(this.i<0) return r;
    if(nbWas===null&&nb) nbWas=nb.checked;
    const ty=$('tour-y'); if(ty) ty.style.fontSize=ty.textContent.length>14?'17px':ty.textContent.length>7?'21px':''; const ds=(this.el&&this.el.dataset)||{}, y=+ds.y||2026, build=!!ds.build; window.__flyK=1.8;
    cancelAnimationFrame(rise); rise=0;
    if(build){ setNbr(nbWas!==false); riseHouse(); }
    else if(y<1963){ H.visible=false; setNbr(false); }
    else { H.visible=true; H.position.y=y0; setNbr(nbWas!==false); }
    RP.requestRender(); stopDrift();
    if(!reduce&&!battery()&&this.play) drift=setTimeout(()=>{ if(Tour.i>=0&&Tour.play){ C.autoRotate=true; C.autoRotateSpeed=coarse?0.14:0.2; RP.requestRender(); } },4200);
    bar(); return r; };
  Tour.hold=function(){ hold0(); stopDrift(); const p=$('tour-bar'); p&&p.classList.remove('run'); };
  const pl=()=>$('tour-pl'); document.addEventListener('click',e=>{ if(e.target!==pl()) return; if(Tour.play) bar(); else { stopDrift(); const p=$('tour-bar'); p&&p.classList.remove('run'); } });
  Tour.end=function(){ window.__flyK=1; end0(); stopDrift(); cancelAnimationFrame(rise); rise=0; H.visible=true; H.position.y=y0; if(nbWas!==null){ setNbr(nbWas); nbWas=null; } RP.requestRender(); }; }
});

})();

