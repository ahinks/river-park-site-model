/* ===== x/perf.js ===== */
;(function(){
/* 12/10/26 Performance.
   1. Shadows on demand: the sun's shadow map is redrawn only when something that casts a shadow can have changed (the camera
      or view moves, you touch a control, a level springs or fades, the sun moves). Water ripples, X-ray pulses, snow and the
      night glow animate without paying for a second full shadow render each frame.
   2. Idle: looping animations (river, X-ray pulses, snow) pause after 45 s (15 s on phones) without input, and wake on the next touch.
   3. On high-density screens (phones, retina), the canvas renders at a lower resolution while the camera is moving and
      returns to full sharpness about a quarter second after it stops. */
RPX.ready(RP=>{
const R=RP.renderer, C=RP.camera, T=RP.controls.target;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=RPX.LS.get('rp-q','auto'), phone=coarse&&q==='auto';
let lastInput=performance.now(), dirtyUntil=performance.now()+15000, lastShadow=0;
const touch=()=>{ lastInput=performance.now(); dirtyUntil=Math.max(dirtyUntil,lastInput+1200); };
['pointerdown','pointermove','wheel','keydown','input','change','touchstart'].forEach(e=>addEventListener(e,e2=>{ if(e2.type==='pointermove'&&!e2.buttons) { lastInput=performance.now(); return; } touch(); },{passive:true,capture:true}));
window.__active=()=>performance.now()-lastInput<(phone?15000:45000);
window.__shadowDirty=()=>{ dirtyUntil=Math.max(dirtyUntil,performance.now()+120); };
// is the view moving? (orbiting, flying or walking)
const lp=new RP.THREE.Vector3(), lt=new RP.THREE.Vector3(), lr=new RP.THREE.Quaternion(); let movedAt=0;
// 1. shadows on demand. On phones a moving view refreshes them about 5 times a second instead of every frame, and once more when it stops.
R.shadowMap.autoUpdate=false; R.shadowMap.needsUpdate=true; const GAP=phone?200:0; let owed=false;
RPX.onFrame(()=>{ const now=performance.now(), moved=lp.distanceToSquared(C.position)>1e-6||lt.distanceToSquared(T)>1e-6;
  if(lp.distanceTo(C.position)>2e-4*Math.max(5,C.position.distanceTo(T))||1-Math.abs(lr.dot(C.quaternion))>1e-8) movedAt=now;   // the last crawl of a coasting view counts as still
  lp.copy(C.position); lt.copy(T); lr.copy(C.quaternion);
  if(moved||now<dirtyUntil||now-lastShadow>10000) owed=true;           // the live sun creeps; refresh now and then
  if(owed&&now-lastShadow>=GAP){ R.shadowMap.needsUpdate=true; lastShadow=now; owed=false; } });
const setPR=v=>{ if(Math.abs(R.getPixelRatio()-v)<0.01) return; R.setPixelRatio(v); R.setSize(RP.stage.clientWidth,RP.stage.clientHeight,false); };
const dpr=devicePixelRatio||1;
if(phone){
  /* 4. Phones: hold a smooth frame rate, spend the leftover on looks.
     While the view moves, the contact shading (a second full pass over the scene) is off; it fades back in when you stop.
     Frame times are timed while moving. If they stay long, step down one level: less resolution in motion, then a smaller
     shadow map, then less resolution at rest and no contact shading. The level is remembered, and each visit starts one
     better, so one slow day does not stick. */
  const TIERS=[{move:1,k:1,sm:2048,ao:1},{move:0.67,k:1,sm:2048,ao:1},{move:0.67,k:1,sm:1024,ao:1},{move:0.6,k:0.84,sm:1024,ao:0},{move:0.5,k:0.67,sm:1024,ao:0}];
  const ao=()=>window.__NXAO, S=window.__slow; let cut=1, tier=Math.max(0,Math.min(TIERS.length-1,+RPX.LS.get('rp-tier','0')-1||0)), full=0, low=false, last=0, n=0, sum=0, tm=0, fadeAt=0; const settle=performance.now()+9000;   // loading makes the first seconds uneven, so they are not timed
  const use=i=>{ tier=i; const t=TIERS[i]; S.k=t.k; S.sm=t.sm; RPX.LS.set('rp-tier',String(i)); document.documentElement.classList.toggle('slow',i>0); };
  use(tier); if(tier) window.__hos.applyQuality();
  const wake=()=>{ clearTimeout(tm); tm=setTimeout(RP.requestRender,230); };   // the view may stop asking for frames, so ask for the one that sharpens it
  let busy=false; const rest=now=>{ busy=false;
    if(low){ low=false; setPR(full); } if(!RP.WALKING) window.__hos.applyQuality(); fadeAt=now; last=0; n=sum=0; RP.requestRender(); };
  RPX.onFrame(()=>{ const now=performance.now(), t=TIERS[tier], moving=now-movedAt<200, A=ao();
    if(moving){ busy=true; wake();
      if(A) A.enabled=false;
      const want=document.body.classList.contains('arriving')?Math.min(t.move,0.75):t.move;   // the opening flight always gets the lighter picture
      if(!low&&want<1){ low=true; full=R.getPixelRatio(); cut=0; } if(low&&cut!==want){ cut=want; setPR(full*want); }
      if(last&&now>settle){ const dt=now-last; if(dt<700){ sum+=Math.min(dt,250); n++; } if(n>=40||(n>=8&&sum>1500)){ const avg=sum/n; n=sum=0; if(avg>27&&tier<TIERS.length-1){ use(tier+1); } } } last=now; return; }
    if(busy) rest(now); if(!A) return; const k=t.ao?Math.min(1,(now-fadeAt)/260):0; A.enabled=k>0; if(k>0){ A.blendIntensity=k; if(k<1) RP.requestRender(); } });
  window.__tier={get i(){ return tier; },use,TIERS};
}
else if(dpr>1.6){ // 3. lower resolution while moving, high-density screens only
  let full=null, low=false, tm=0;
  RP.controls.addEventListener('change',()=>{ if(RP.WALKING) return;
    if(!low){ full=R.getPixelRatio(); if(full>1.25){ low=true; setPR(Math.max(1,full*0.6)); } }
    clearTimeout(tm); tm=setTimeout(()=>{ if(low){ low=false; setPR(full); RP.requestRender(); } },260); }); }
});

})();
