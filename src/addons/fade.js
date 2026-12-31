/* ===== x/fade.js ===== */
;(function(){
/* 12/10/26 Layers fade instead of snapping. After any tap on a layer switch, view, floor or Show button, anything in the scene
   that turns on fades in and anything that turns off fades out (about half a second), then every material goes back exactly
   as it was. Camera moves were already eased. Reduced motion: no fades. */
RPX.ready(RP=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const DUR=480, roots=()=>[RP.scene,RP.site,RP.house,RP.local,RP.base].filter(Boolean);
const skip=o=>o.isCamera||o.isLight||o.userData.noFade||o.type==='Scene';
const state=new Map(), fading=new Map();
function snap(){ roots().forEach(r=>r.children.forEach(o=>{ if(!skip(o)&&!fading.has(o)) state.set(o,o.visible); })); }
// each fading mesh gets its own copy of its material for the fade, so shared materials elsewhere never flicker
function cl(m){ const c=m.clone(); if(m.onBeforeCompile) c.onBeforeCompile=m.onBeforeCompile; if(m.customProgramCacheKey) c.customProgramCacheKey=m.customProgramCacheKey;
  if(m.uniforms) c.uniforms=m.uniforms; c.transparent=true; c.userData.op=m.opacity; return c; }
function fade(o,dir){ const parts=[]; let n=0; o.traverse(c=>{ if(c.material) n++; }); if(n>300) return;   // big tile sets already dissolve on their own
  o.traverse(c=>{ if(!c.material||c.userData.fadeOrig) return; c.userData.fadeOrig=c.material; c.material=Array.isArray(c.material)?c.material.map(cl):cl(c.material); parts.push(c); });
  if(!parts.length) return;
  if(dir<0) o.visible=true;
  const t0=performance.now(); fading.set(o,dir); if(window.__peelHook) window.__peelHook(o,dir);
  const each=f=>parts.forEach(c=>(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>{ m.opacity=m.userData.op*f; }));
  const done=()=>{ parts.forEach(c=>{ const cur=c.material; c.material=c.userData.fadeOrig; delete c.userData.fadeOrig; (Array.isArray(cur)?cur:[cur]).forEach(m=>{ if(!m.uniforms) m.dispose(); }); });
    if(fading.get(o)===dir){ fading.delete(o); if(dir<0) o.visible=false; state.set(o,o.visible); } RP.requestRender(); };
  const step=t=>{ const k=Math.min(1,(t-t0)/DUR), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    each(dir>0?e:1-e); if(window.__shadowDirty) window.__shadowDirty(); RP.requestRender();
    if(k<1&&fading.get(o)===dir) requestAnimationFrame(step); else done(); };
  each(dir>0?0:1); requestAnimationFrame(step); }
// watch for changes for a short while after each tap; some views switch after a short delay
let until=0, raf=0;
function watch(){ until=performance.now()+1600; if(!raf) raf=requestAnimationFrame(tick); }
function tick(){ raf=0; roots().forEach(r=>r.children.forEach(o=>{ if(skip(o)) return; const was=state.get(o);
    if(fading.has(o)) return;
    if(was===undefined){ state.set(o,o.visible); return; }
    if(was!==o.visible){ state.set(o,o.visible); fade(o,o.visible?1:-1); } }));
  if(performance.now()<until) raf=requestAnimationFrame(tick); }
snap();
const ui=e=>{ const t=e.target; if(!t||!t.closest) return; if(t.closest('input[type=checkbox],input[type=radio],button,[role=tab],label')) { snap(); watch(); } };
document.addEventListener('pointerdown',ui,true); document.addEventListener('keydown',e=>{ if(/^(Enter| |[1-5fFtT])$/.test(e.key)) { snap(); watch(); } },true);
document.addEventListener('change',()=>watch(),true);
});

})();

