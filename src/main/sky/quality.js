// ======================= quality presets =======================
const QK={high:{pr:2,sm:4096,seg:544,anim:1},balanced:{pr:1.5,sm:2048,seg:300,anim:1},battery:{pr:1,sm:1024,seg:150,anim:0}};
let QMODE=LS.get('rp-q','auto');
const qRes=()=>QMODE!=='auto'?QMODE:(PHONE.matches||matchMedia('(pointer: coarse)').matches?'balanced':'high');
// SLOW: what addons/perf.js learned about this phone (k scales the resolution, sm caps the shadow map)
const SLOW=window.__slow={k:1,sm:4096};
function applyQuality(){ const q=QK[qRes()], pr=Math.min(devicePixelRatio,q.pr)*SLOW.k, sm=Math.min(q.sm,SLOW.sm);
  if(!WALKING&&Math.abs(renderer.getPixelRatio()-pr)>0.01){ renderer.setPixelRatio(pr); if(typeof resize==='function') resize(); }
  if(sun.shadow.mapSize.x!==sm){ sun.shadow.mapSize.set(sm,sm); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } }
  X.setSeg(q.seg); WATER.anim=!!q.anim; requestRender(); }

