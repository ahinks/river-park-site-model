/* ===== x/peel.js ===== */
;(function(){
/* 12/10/26 Floor peel. The floors move on a spring instead of jumping: Split pulls the levels apart with a slight overshoot,
   and when you switch floors the levels being hidden lift away as they fade (roof highest, then the 2nd floor; the 1st floor
   lifts a little) while the basement drops in from below. Works with the layer fades in x/fade.js. Reduced motion: no motion. */
RPX.ready(RP=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const K=210, C=20;                                   // spring stiffness and damping: about 0.7 damping ratio, a small overshoot
const LIFT=new Map([[RP.roof,22],[RP.f2,14],[RP.f1,8],[RP.base,-10]]);
const S=new Map(); [...LIFT.keys()].forEach(o=>{ if(o) S.set(o,{y:o.position.y,v:0,page:o.position.y,w:o.position.y,off:0}); });
let raf=0, last=0;
function kick(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(step); } }
function step(t){ raf=0; const dt=Math.min(0.033,(t-last)/1000); last=t; let moving=false;
  S.forEach((s,o)=>{ if(o.position.y!==s.w){ s.page=o.position.y; }               // the page moved it (Split, layout): new target
    const tgt=s.page+s.off, a=-K*(s.y-tgt)-C*s.v; s.v+=a*dt; s.y+=s.v*dt;
    if(Math.abs(s.y-tgt)<0.002&&Math.abs(s.v)<0.002){ s.y=tgt; s.v=0; } else moving=true;
    o.position.y=s.y; s.w=s.y; });
  if(RP.f2&&RP.clipU){ RP.f2.updateMatrixWorld(true); RP.clipU.uInv.value.copy(RP.f2.matrixWorld).invert(); }
  if(window.__shadowDirty) window.__shadowDirty(); RP.requestRender(); if(moving) raf=requestAnimationFrame(step); }
// fade.js calls this when a level starts fading in (dir 1) or out (dir -1)
window.__peelHook=(o,dir)=>{ const s=S.get(o); if(!s) return; const L=LIFT.get(o);
  if(o.position.y!==s.w) s.page=o.position.y;
  if(dir>0){ s.y=s.page+L; s.v=0; s.off=0; } else { s.off=L; setTimeout(()=>{ s.off=0; s.y=s.page; s.v=0; o.position.y=s.page; s.w=s.page; },700); }
  kick(); };
// Split and the floor slider: watch for the page moving a level
RPX.onFrame(()=>{ S.forEach((s,o)=>{ if(o.position.y!==s.w){ const p=o.position.y; o.position.y=s.y; s.page=p; s.w=s.y; kick(); } }); });
});

})();

