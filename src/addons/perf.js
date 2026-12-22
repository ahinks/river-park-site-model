/* ===== x/perf.js ===== */
;(function(){
/* 12/10/26 Performance.
   1. Shadows on demand: the sun's shadow map is redrawn only when something that casts a shadow can have changed (the camera
      or view moves, you touch a control, a level springs or fades, the sun moves). Water ripples, X-ray pulses, snow and the
      night glow animate without paying for a second full shadow render each frame.
   2. Idle: looping animations (river, X-ray pulses, snow) pause after 45 s without input, and wake on the next touch.
   3. On high-density screens (phones, retina), the canvas renders at a lower resolution while the camera is moving and
      returns to full sharpness about a quarter second after it stops. */
RPX.ready(RP=>{
const R=RP.renderer, C=RP.camera, T=RP.controls.target;
let lastInput=performance.now(), dirtyUntil=performance.now()+15000, lastShadow=0;
const touch=()=>{ lastInput=performance.now(); dirtyUntil=Math.max(dirtyUntil,lastInput+1200); };
['pointerdown','pointermove','wheel','keydown','input','change','touchstart'].forEach(e=>addEventListener(e,e2=>{ if(e2.type==='pointermove'&&!e2.buttons) { lastInput=performance.now(); return; } touch(); },{passive:true,capture:true}));
window.__active=()=>performance.now()-lastInput<45000;
window.__shadowDirty=()=>{ dirtyUntil=Math.max(dirtyUntil,performance.now()+120); };
// 1. shadows on demand
R.shadowMap.autoUpdate=false; R.shadowMap.needsUpdate=true;
const lp=new RP.THREE.Vector3(), lt=new RP.THREE.Vector3();
RPX.onFrame(()=>{ const now=performance.now(); let dirty=now<dirtyUntil;
  if(!dirty&&(lp.distanceToSquared(C.position)>1e-6||lt.distanceToSquared(T)>1e-6)) dirty=true;
  if(!dirty&&now-lastShadow>10000) dirty=true;                         // the live sun creeps; refresh now and then
  lp.copy(C.position); lt.copy(T);
  if(dirty){ R.shadowMap.needsUpdate=true; lastShadow=now; } });
// 3. lower resolution while moving, high-density screens only
const dpr=devicePixelRatio||1;
if(dpr>1.6){ let full=null, low=false, tm=0;
  const set=v=>{ const w=RP.stage.clientWidth, h=RP.stage.clientHeight; R.setPixelRatio(v); R.setSize(w,h,false); };
  RP.controls.addEventListener('change',()=>{ if(RP.WALKING) return;
    if(!low){ full=R.getPixelRatio(); if(full>1.25){ low=true; set(Math.max(1,full*0.6)); } }
    clearTimeout(tm); tm=setTimeout(()=>{ if(low){ low=false; set(full); RP.requestRender(); } },260); }); }
});

})();

