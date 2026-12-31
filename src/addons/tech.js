/* ===== x/tech.js ===== */
;(function(){
/* 12/10/26 Technical look (Layers > Display > Technical look, on by default), after digital-twin and 3D-map apps:
   - crisp edge outlines on the house, porch, basement and outbuildings
   - a survey grid on the ground in the house's own frame (10 ft lines, 50 ft majors), fading out about 120 ft from the house
   - a monospace readout: the view centre's latitude and longitude, heading, tilt, camera height and a scale bar
   Pipes, labels, glass and map overlays get no outlines. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, $=id=>document.getElementById(id), T3=window.__T3;
let on=LS.get('rp-tech','1')==='1';
// ---- outlines
const edgeMat=new THREE.LineBasicMaterial({color:0x0d1317,transparent:true,opacity:0.42});
window.__techEdge=edgeMat;   // x/interior.js hides the outlines while you walk
const edges=[]; let built=false;
// one merged line set per level (a handful of draw calls instead of hundreds); pieces that hide on their own (the chimney
// stack, anything outside the footprint) keep their own outline so it hides with them
function build(){ if(built) return; built=true; const inv=new THREE.Matrix4(), mm=new THREE.Matrix4(), v=new THREE.Vector3(), w=new THREE.Vector3();
  [RP.f1,RP.f2,RP.roof,RP.base].filter(Boolean).forEach(g=>{ g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); const pos=[];
    g.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.userData.noEdge||!o.geometry||!o.geometry.attributes.position) return;
      const m=Array.isArray(o.material)?o.material[0]:o.material; if(!m||m.transparent||m.depthWrite===false) return;
      if(o.geometry.attributes.position.count>6000) return;
      const eg=new THREE.EdgesGeometry(o.geometry,28);
      if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      let solo=bb.max.x>39.5||bb.min.x<-0.3&&g!==RP.f1; for(let p=o.parent;p&&p!==g;p=p.parent) if(!p.visible) solo=true;
      if(solo){ const e=new THREE.LineSegments(eg,edgeMat); e.raycast=()=>{}; e.userData.noEdge=true; e.renderOrder=1; o.add(e); edges.push(e); return; }
      mm.multiplyMatrices(inv,o.matrixWorld); const P=eg.attributes.position;
      for(let i=0;i<P.count;i+=2){ v.fromBufferAttribute(P,i).applyMatrix4(mm); w.fromBufferAttribute(P,i+1).applyMatrix4(mm); if(!RP.onSeam(v,w)) pos.push(v.x,v.y,v.z,w.x,w.y,w.z); } eg.dispose(); });
    if(!pos.length) return; const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const e=new THREE.LineSegments(geo,edgeMat); e.raycast=()=>{}; e.userData.noEdge=true; e.renderOrder=1; e.frustumCulled=false; g.add(e); edges.push(e); }); }
// ---- readout
const hud=document.createElement('div'); hud.id='tech-hud'; hud.setAttribute('aria-hidden','true');
hud.innerHTML='<span data-k="ll"></span><span data-k="hdg"></span><span data-k="tilt"></span><span data-k="alt"></span><span class="sc"><i></i><b data-k="sc"></b></span>';
document.body.appendChild(hud);
const st=document.createElement('style'); st.textContent=`
#tech-hud{position:fixed;right:calc(78px + env(safe-area-inset-right,0px));bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:3;display:flex;gap:12px;align-items:center;
  padding:6px 10px;border-radius:8px;background:var(--glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgb(255 255 255 / .08);
  font:500 10.5px/1.2 ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;letter-spacing:.02em;color:var(--fg);font-variant-numeric:tabular-nums;pointer-events:none;
  transition:opacity .3s}
#tech-hud.off{opacity:0}
#tech-hud span{white-space:nowrap} #tech-hud [data-k="hdg"],#tech-hud [data-k="tilt"],#tech-hud [data-k="alt"]{opacity:.72}
#tech-hud .sc{display:flex;align-items:center;gap:6px} #tech-hud .sc i{display:block;height:5px;border:1px solid currentColor;border-top:0}
@media (max-width:700px){ #tech-hud{display:none} }
body.walking #tech-hud{display:none}`;
document.head.appendChild(st);
const K={}; hud.querySelectorAll('[data-k]').forEach(e=>K[e.dataset.k]=e); const bar=hud.querySelector('.sc i');
const nice=f=>{ const p=10**Math.floor(Math.log10(f)), n=f/p; return (n>=5?5:n>=2?2:1)*p; };
let lastT=0; const fwd=new THREE.Vector3();
function readout(){ if(!on||!T3||!T3.w2ll) return; const now=performance.now(); if(now-lastT<120) return; lastT=now;
  const c=RP.camera, t=RP.controls.target, d=c.position.distanceTo(t);
  const [la,lo]=T3.w2ll(t.x,t.z); fwd.subVectors(t,c.position); fwd.y=0; fwd.normalize();
  const [la2,lo2]=T3.w2ll(t.x+fwd.x*100,t.z+fwd.z*100);
  let hdg=Math.atan2((lo2-lo)*Math.cos(la*Math.PI/180),la2-la)*180/Math.PI; hdg=(hdg+360)%360;
  const tilt=Math.acos(Math.max(-1,Math.min(1,(c.position.y-t.y)/Math.max(1e-6,d))))*180/Math.PI;
  const g=RP.TH?RP.TH(c.position.x,c.position.z):0, alt=c.position.y-g;
  const ftPerPx=2*d*Math.tan(c.fov*Math.PI/360)/Math.max(1,innerHeight), want=ftPerPx*90, v=nice(want), px=Math.round(v/ftPerPx);
  K.ll.textContent=`${Math.abs(la).toFixed(5)}°${la>=0?'N':'S'} ${Math.abs(lo).toFixed(5)}°${lo>=0?'E':'W'}`;
  K.hdg.textContent=`HDG ${String(Math.round(hdg)%360).padStart(3,'0')}°`; K.tilt.textContent=`TILT ${Math.round(tilt)}°`;
  K.alt.textContent=`ALT ${alt>=5280?(alt/5280).toFixed(1)+' mi':Math.round(alt)+' ft'}`;
  bar.style.width=px+'px'; K.sc.textContent=v>=5280?(v/5280)+' mi':v+' ft'; }
// ---- switch
function apply(){ build(); edges.forEach(e=>e.visible=on); if(window.__gridU) window.__gridU.uGrid.value=on?1:0; hud.classList.toggle('off',!on); RP.requestRender(); }
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab&&!$('ds-tech')){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-tech"><span class="sw" style="background:#9fd3ff"></span><span class="n">Technical look</span><span class="d">outlines, grid, readout</span>';
  lab.before(l); const cb=l.querySelector('input'); cb.checked=on; cb.addEventListener('change',()=>{ on=cb.checked; LS.set('rp-tech',on?'1':'0'); apply(); }); }
RPX.onFrame(readout);
setTimeout(apply,1500);   // after the basement and other add-ons have built their meshes
});

})();

