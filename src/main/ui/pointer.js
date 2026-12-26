// ---------- POINTER: drag the garage, measure distances ----------
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0); ray.layers.enableAll();
function setNdc(e){ const r=renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera); }
function groundHit(e){ setNdc(e); const p=new THREE.Vector3(); return ray.ray.intersectPlane(groundPlane,p)?p:null; }
function garageHit(e){ if(!GAR||!garGrp.visible) return false; setNdc(e); const ms=garGrp.children.filter(c=>c.userData.garage); return ray.intersectObjects(ms,false).length>0; }
let drag=null;
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||measuring||(typeof PLACE==='object'&&PLACE.on)) return;
  if(!garageHit(e)) return;
  const p=groundHit(e); if(!p) return;
  const lp=local.worldToLocal(p.clone());
  drag={id:e.pointerId,du:lp.x-GAR.u0,dv:lp.z-GAR.v0,x:e.clientX,y:e.clientY,u0:GAR.u0,v0:GAR.v0};
  controls.enabled=false; e.stopPropagation(); e.preventDefault();
  stage.setPointerCapture&&stage.setPointerCapture(e.pointerId);
},true);
addEventListener('pointermove',e=>{
  if(drag&&e.pointerId===drag.id){ const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone());
    const u=Math.round(lp.x-drag.du), v=Math.round(lp.z-drag.dv);
    if(u!==GAR.u0||v!==GAR.v0){ GAR.u0=u; GAR.v0=v; buildGarage(); } return; }
  if(e.target===renderer.domElement&&e.pointerType==='mouse'){
    if(measuring){ measureHover(e); return; }
    stage.classList.toggle('grab',garageHit(e));
  }
});
function endDrag(e){ if(!drag||e.pointerId!==drag.id) return; const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6&&GAR&&GAR.u0===drag.u0&&GAR.v0===drag.v0; drag=null; controls.enabled=true; saveGar();
  try{ stage.releasePointerCapture(e.pointerId); }catch(_){} if(tap) INSPECT.show('garage'); else if(INSPECT.key==='garage') INSPECT.refresh(); }
addEventListener('pointerup',endDrag); addEventListener('pointercancel',endDrag);

// measuring: click two points on the ground; each pair is kept until cleared
let measuring=false, mStart=null, mDown=null; const measures=[];
const mGrp=new THREE.Group(); scene.add(mGrp); const mPreview=new THREE.Group(); scene.add(mPreview);
function mSeg(a,b,grp,label){
  const w=Math.max(0.5,lineW()*0.55);
  grp.add(ribbon([a,b],w*2.2,0.34,0x111111,0.6)); grp.add(ribbon([a,b],w,0.4,0xffd400,1));
  [a,b].forEach(([x,z])=>{ const d=new THREE.Mesh(new THREE.CircleGeometry(w*1.6,20),new THREE.MeshBasicMaterial({color:0xffd400,depthWrite:false})); d.rotation.x=-Math.PI/2; d.position.set(x,0.45,z); d.renderOrder=9; grp.add(d); });
  if(label){ const s=sprite(label,{h:5,size:48,weight:700,color:'#ffd400',pri:11}); s.position.set((a[0]+b[0])/2,2.5,(a[1]+b[1])/2); grp.add(s); labelSprites.push(s); }
}
function clearGrp(g){ disposeGrp(g); }
function drawMeasures(){ clearGrp(mGrp); measures.forEach((m,i)=>mSeg(m.a,m.b,mGrp,`${i+1} · ${fmtFt(Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1]))}`)); requestRender(); }
function listMeasures(){
  const dz=m=>{ const a=elevW(m.a[0],m.a[1]), b=elevW(m.b[0],m.b[1]); return a==null||b==null?'':` · ${b-a>=0?'rises':'falls'} ${Math.abs(b-a).toFixed(1)} ft`; };
  $('mlist').innerHTML=measures.map((m,i)=>`<li><span class="mn">${i+1}</span><span class="mv">${fmtFt(Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1]))}${dz(m)}</span><button data-i="${i}" aria-label="Remove measurement ${i+1}">×</button></li>`).join('');
  $('t-clear').disabled=!measures.length;
}
$('mlist').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; measures.splice(+b.dataset.i,1); drawMeasures(); listMeasures(); });
function setMeasuring(on){ if(on&&typeof pinMode!=='undefined'&&pinMode) setPinMode(false); measuring=on; mStart=null; clearGrp(mPreview); $('t-measure').setAttribute('aria-pressed',String(on)); $('t-measure').textContent=on?'Stop measuring':'Measure distance';
  $('modebar').hidden=!on; stage.classList.toggle('measuring',on); stage.classList.remove('grab'); requestRender(); }
$('t-measure').addEventListener('click',()=>setMeasuring(!measuring));
$('t-clear').addEventListener('click',()=>{ measures.length=0; drawMeasures(); listMeasures(); });
addEventListener('keydown',e=>{ if(e.key==='Escape'&&measuring){ if(mStart){ mStart=null; clearGrp(mPreview); requestRender(); } else setMeasuring(false); } });
function measureHover(e){ if(!mStart) return; const p=groundHit(e); if(!p) return; clearGrp(mPreview);
  const b=[p.x,p.z]; mSeg(mStart,b,mPreview,fmtFt(Math.hypot(b[0]-mStart[0],b[1]-mStart[1]))); requestRender(); }
renderer.domElement.addEventListener('pointerdown',e=>{ if(measuring&&e.button===0) mDown=[e.clientX,e.clientY]; });
renderer.domElement.addEventListener('pointerup',e=>{
  if(!measuring||!mDown) return; const moved=Math.hypot(e.clientX-mDown[0],e.clientY-mDown[1]); mDown=null; if(moved>6) return;
  const p=groundHit(e); if(!p) return; const pt=[p.x,p.z];
  if(!mStart){ mStart=pt; $('modebar').textContent='Now pick the end point · Esc to cancel'; measureHover(e); requestRender(); return; }
  measures.push({a:mStart,b:pt}); mStart=null; clearGrp(mPreview); drawMeasures(); listMeasures();
  $('modebar').textContent='Pick two points on the ground · Esc to stop';
});

// keep labels from piling up: draw the most important ones first, hide any that would overlap
const _wp=new THREE.Vector3(), _sp=new THREE.Vector3();
// a yard label on the far side of the house is hidden: does the line from the camera to it pass through the house?
const _hb=new THREE.Box3(new THREE.Vector3(-14,0,0.5),new THREE.Vector3(37.5,17,23.8)), _hr=new THREE.Ray(), _hp=new THREE.Vector3();
function behindHouse(p){ if(explode>0||!roof.visible) return false; local.worldToLocal(_hr.origin.copy(camera.position)); local.worldToLocal(_hp.copy(p)); if(_hb.containsPoint(_hp)) return false;
  const L=_hp.distanceTo(_hr.origin); _hr.direction.copy(_hp).sub(_hr.origin).normalize(); const h=_hr.intersectBox(_hb,_hs); return !!h&&h.distanceTo(_hr.origin)<L; }
const _hs=new THREE.Vector3();
function shown(o){ for(let x=o.parent;x;x=x.parent){ if(!x.visible) return false; } return true; }
function declutter(d){
  if(WALKING||window.__noLabels){ labelSprites.forEach(s=>s.visible=false); return; }
  const W=renderer.domElement.clientWidth, H=renderer.domElement.clientHeight, tf=Math.tan(camera.fov*Math.PI/360);
  const cand=[];
  labelSprites.forEach(s=>{
    let want=true; if(s.userData.small) want = s.userData.dim ? (SHOW_DIMS && d<320) : (s.userData.pri<=3 ? d<260 : d<650);
    if(s.userData.dim&&!SHOW_DIMS) want=false;
    if(!want||!shown(s)){ s.visible=false; return; }
    s.getWorldPosition(_wp); _sp.copy(_wp).project(camera);
    if(_sp.z>1||_sp.x<-1.2||_sp.x>1.2||_sp.y<-1.2||_sp.y>1.2){ s.visible=false; return; }
    if(s.userData.small&&d<650&&behindHouse(_wp)){ s.visible=false; return; }
    const dist=camera.position.distanceTo(_wp), hp=s.scale.y/(2*dist*tf)*H, wp=hp*s.userData.aspect;
    cand.push({s,dist,x:(_sp.x+1)/2*W,y:(1-_sp.y)/2*H,hw:wp*0.42,hh:hp*0.4});
  });
  cand.sort((a,b)=>(b.s.userData.pri-a.s.userData.pri)||(a.dist-b.dist));
  const placed=[];
  cand.forEach(c=>{ const hit=placed.some(p=>Math.abs(p.x-c.x)<p.hw+c.hw+4&&Math.abs(p.y-c.y)<p.hh+c.hh+3);
    c.s.visible=!hit; if(!hit) placed.push(c); });
}

// rendering on demand
function requestRender(){ need=true; }
controls.addEventListener('change',requestRender);
function resize(){ const w=stage.clientWidth,h=stage.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; applyViewOffset(); camera.updateProjectionMatrix(); if(typeof P1==='object') P1.relayout(); requestRender(); }
addEventListener('resize',resize);
const mq=matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener?mq.addEventListener('change',()=>{sceneBg();requestRender();}):null);
new MutationObserver(()=>{sceneBg();requestRender();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const needle=document.getElementById('needle');
function frame(t){
  requestAnimationFrame(frame);
  if(WALKING){ if(walkTick(t)) need=true; }
  else { if(anim){ anim(t); need=true; } if(controls.update()) need=true; }
  if(stepViewOffset()) need=true;
  if(!need) return; need=false;
  const d=WALKING?60:camera.position.distanceTo(controls.target);
  const w=lineW(); LINEW.value=w; if(Math.abs(w-lastW)/w>0.15){ lastW=w; if(measures.length) drawMeasures(); }
  const ls=Math.max(0.3, d/320);
  labelSprites.forEach(s=>{ s.scale.set(s.userData.h*s.userData.aspect*ls, s.userData.h*ls, 1); });
  if(typeof P2==='object'&&P2.ready) p2Drape();
  declutter(d);
  needle.setAttribute('transform',`rotate(${THREE.MathUtils.radToDeg(WALKING?WK.yaw:controls.getAzimuthalAngle())})`);
  window.__fh&&window.__fh(d);
  renderer.render(scene,camera);
}
