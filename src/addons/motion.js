/* ===== x/motion.js ===== */
;(function(){
/* 12/9/26 Motion and trees.
   - Trees button in the map controls (same switch as Layers > Trees).
   - The LiDAR trees only cover the neighborhood, so they fade out as you zoom past it (2,200 to 3,400 ft away) and come back as you zoom in.
   - Wind: crowns sway a little when you are close. Desktop only, off for reduced motion and Battery mode, and it rests after 45 s without input.
   - A short fly-in on the first load of a visit, and panels ease in. Reduced motion turns all of this off. */
RPX.ready(RP=>{
const THREE=RP.THREE, C=RP.camera, ctl=RP.controls, cb=document.getElementById('l-trees');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches||(RP.PHONE&&RP.PHONE.matches);
const q=RPX.LS.get('rp-q','auto');
let lastInput=performance.now();
['pointerdown','wheel','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{ lastInput=performance.now(); },{passive:true,capture:true}));

// ---- trees button
const bar=document.getElementById('mapctl');
if(bar&&cb&&!document.getElementById('mc-trees')){
  const b=document.createElement('button'); b.id='mc-trees'; b.title='Trees on or off'; b.setAttribute('aria-label','Show trees');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c-3 0-5 2.3-5 5 0 .6.1 1.1.3 1.6A4 4 0 0 0 9 17h6a4 4 0 0 0 1.7-7.4c.2-.5.3-1 .3-1.6 0-2.7-2-5-5-5z"/><path d="M12 11v10"/></svg>';
  const sync=()=>{ b.setAttribute('aria-pressed',String(cb.checked)); b.classList.toggle('off',!cb.checked); };
  b.addEventListener('click',()=>{ cb.click(); sync(); });
  cb.addEventListener('change',sync); sync();
  const town=document.getElementById('mc-town'); town?bar.insertBefore(b,town):bar.appendChild(b);
}

// ---- fade the neighborhood trees with distance
const NEAR=2200, FAR=3400; let base=null, fState=1;
function fade(){ const D=RP.iDec; if(!D||!cb||!cb.checked) return; const G=D.parent, mats=[RP.iDec.material,RP.iEv.material,RP.iTrunk.material];
  const d=C.position.distanceTo(ctl.target), f=Math.max(0,Math.min(1,(FAR-d)/(FAR-NEAR)));
  G.visible=f>0;
  if(f>=1){ if(base){ mats.forEach((m,i)=>{ const t=m.transparent; m.transparent=base[i].t; m.opacity=base[i].o; if(t!==m.transparent) m.needsUpdate=true; }); base=null; } fState=1; return; }
  if(!base) base=mats.map(m=>({t:m.transparent,o:m.opacity}));
  if(Math.abs(f-fState)>0.01||f===0){ mats.forEach((m,i)=>{ if(!m.transparent){ m.transparent=true; m.needsUpdate=true; } m.opacity=base[i].o*f; }); fState=f; } }
RPX.onFrame(fade);

// ---- wind in the crowns
const WIND=!reduce&&!coarse&&q!=='battery';
const uW={value:0}, uA={value:0};
function sway(m,tag){ if(!m||m.userData.wind) return; m.userData.wind=1; const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r);
    sh.uniforms.uWind=uW; sh.uniforms.uWA=uA;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind,uWA;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ vec3 ip=vec3(instanceMatrix[3]); float h=clamp(position.y+0.6,0.0,1.6), ph=ip.x*0.045+ip.z*0.037;\n  transformed.x+=uWA*h*(sin(uWind*1.1+ph)*0.6+sin(uWind*2.3+ph*1.7)*0.25);\n  transformed.z+=uWA*h*cos(uWind*0.9+ph*1.3)*0.5; }\n#endif'); };
  const pk=m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.customProgramCacheKey=()=>(pk?pk():'')+'|wind'+tag; m.needsUpdate=true; }
if(WIND){ let on=false, tick=0;
  const loop=t=>{ requestAnimationFrame(loop); const D=RP.iDec; if(!D) return;
    if(!D.material.userData.wind){ sway(D.material,'d'); sway(RP.iEv.material,'e'); }
    const d=C.position.distanceTo(ctl.target);
    const want=cb&&cb.checked&&D.parent.visible&&d<1800&&!document.hidden&&t-lastInput<45000;
    // ease the sway in and out so it never snaps
    const a=want?0.045:0; uA.value+=(a-uA.value)*0.05; if(Math.abs(uA.value-a)<0.0005) uA.value=a;
    on=want||uA.value>0; if(!on) return;
    uW.value=t/1000; if((++tick)%2===0) RP.requestRender(); };
  requestAnimationFrame(loop); }

// ---- first-visit fly-in
if(!reduce&&!sessionStorage.getItem('rp-intro')){ try{ sessionStorage.setItem('rp-intro','1'); }catch(e){}
  const t0=ctl.target.clone(), p1=C.position.clone(), off=p1.clone().sub(t0), a=0.45;
  const p0=t0.clone().add(off.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-a).multiplyScalar(2.1)).add(new THREE.Vector3(0,off.length()*0.35,0));
  const dur=coarse?1300:1900, s0=performance.now(); let stop=false; const halt=()=>{ stop=true; };
  ['pointerdown','wheel','keydown','touchstart'].forEach(e=>addEventListener(e,halt,{once:true,passive:true,capture:true}));
  C.position.copy(p0); ctl.update(); RP.requestRender();
  const step=t=>{ if(stop) return; let k=Math.min(1,(t-s0)/dur); k=1-Math.pow(1-k,3);
    // swing along an arc around the target, not a straight line
    const v=off.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-a*(1-k)).multiplyScalar(1+1.1*(1-k)); v.y+=off.length()*0.35*(1-k);
    C.position.copy(t0).add(v); ctl.update(); RP.requestRender(); if(k<1) requestAnimationFrame(step); };
  requestAnimationFrame(step); }
});

})();

