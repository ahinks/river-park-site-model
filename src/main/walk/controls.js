// ---- camera, HUD, input ----
function setWalkFov(){ const a=camera.aspect||1; camera.fov=Math.min(110,WK.fov*(a<1?Math.min(1.55,1/Math.sqrt(a)):1)); camera.updateProjectionMatrix(); }
function camSync(){ camera.position.set(WK.pos.x,WK.eye,WK.pos.z); camera.rotation.set(WK.pitch,WK.yaw,0,'YXZ'); if(sky) sky.position.copy(camera.position); lampSync(wLevel()); }
function walkHud(){ const lv=wLevel(), room=wRoom(lv), s=lv+'|'+room; if(s===WK.hud) return; WK.hud=s;
  $('wk-level').textContent=LVLN[lv]+(room?' · '+room:''); $('wk-up').disabled=!(lv==='B'||lv==='1'); $('wk-down').disabled=!(lv==='1'||lv==='2'); }
function walkSub(){ $('wk-sub').textContent=`${fmtIn(WK.h)} tall · eyes at ${fmtIn(eyeH())}`; }
function hintMoved(){ if(WK.moved++===0) WK.hintT=setTimeout(()=>$('wk-hint').classList.add('gone'),3500); }
function walkTick(t){
  const dt=WK.last?Math.min(0.1,Math.max(0,(t-WK.last)/1000)):0.016; WK.last=t; let ch=WK.dirty; WK.dirty=false;
  if(t-WK.candT>1000){ walkCollect(); if(!WK.glide&&WK.vy===0){ const f=floorAt(WK.pos.x,WK.pos.z,WK.pos.y); if(Math.abs(f-WK.floor)>0.01){ WK.floor=f; ch=true; } } }
  const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  if(WK.turnTo){ const g=WK.turnTo, k=Math.min(1,(t-g.t0)/400), e=ease(k); WK.yaw=g.a+(g.b-g.a)*e; WK.pitch=g.pa+(g.pb-g.pa)*e; if(k>=1) WK.turnTo=null; ch=true; }
  if(WK.glide){ const g=WK.glide, k=Math.min(1,(t-g.t0)/g.dur); WK.pos.lerpVectors(g.a,g.b,ease(k)); WK.floor=WK.pos.y; WK.vy=0; ch=true;
    if(k>=1){ WK.glide=null; WK.floor=floorAt(WK.pos.x,WK.pos.z,WK.pos.y); pushOut(); setTimeout(()=>{ if(!WK.glide&&WK.hoverE===null&&ring) { ring.visible=false; requestRender(); } },500); } }
  else {
    const K=WK.keys, turn=((K.ArrowLeft||K.KeyQ)?1:0)-((K.ArrowRight||K.KeyE)?1:0);
    if(turn){ WK.yaw+=turn*W_TURN*dt; WK.turnTo=null; ch=true; }
    let f=((K.KeyW||K.ArrowUp)?1:0)-((K.KeyS||K.ArrowDown)?1:0), s=(K.KeyD?1:0)-(K.KeyA?1:0), sp=(K.ShiftLeft||K.ShiftRight)?W_RUN:W_SPEED;
    if(WK.joy.id!=null){ const jm=Math.hypot(WK.joy.x,WK.joy.y); if(jm>0.12){ f-=WK.joy.y/jm; s+=WK.joy.x/jm; sp=joySpeed(jm,WK.joy.over); } }
    const m=Math.hypot(f,s);
    if(m>0.01){ if(m>1){ f/=m; s/=m; } const sy=Math.sin(WK.yaw), cy=Math.cos(WK.yaw), dx=(-sy*f+cy*s)*sp*dt, dz=(-cy*f-sy*s)*sp*dt;
      if(ring&&ring.visible){ ring.visible=false; $('wk-tip').hidden=true; ch=true; }
      if(tryMove(dx,dz)){ ch=true; wStairs(dx,dz); } hintMoved(); }
    if(wVertical(dt)) ch=true; }
  const te=WK.pos.y+eyeH(); if(Math.abs(te-WK.eye)>0.003){ WK.eye+=(te-WK.eye)*(1-Math.exp(-dt*(WK.glide?30:13))); ch=true; } else WK.eye=te;
  if(WK.hoverE&&!WK.glide){ walkHover(WK.hoverE); ch=true; } WK.hoverE=null;
  if(ch){ camSync(); walkHud(); }
  return ch; }
function walkStart(){ if(baseOn&&!f1.visible) return 'family';
  const t=controls.target, c=camera.position; if(c.distanceTo(t)>170) return 'front';
  let hx=t.x-c.x, hz=t.z-c.z; const hl=Math.hypot(hx,hz); if(hl<1) return 'front'; hx/=hl; hz/=hl;
  // stand back from what you were looking at, far enough to take in the house
  for(let sb=Math.max(30,Math.min(70,hl*0.45));sb<=95;sb+=5){ const x=t.x-hx*sb, z=t.z-hz*sb, g=TH(x,z);
    if(Math.abs(x)>550||Math.abs(z)>550) break; if(inFootprint(x,z,14)||!wFree(x,z,g)) continue;
    return {x,z,yaw:Math.atan2(-hx,-hz)}; }
  return 'front'; }
function walkEnter(start){
  if(WALKING){ if(typeof start==='string') goSpot(start); return; }
  if(measuring) setMeasuring(false); if(pinMode) setPinMode(false); if(PLACE.on) placeEnd(false); hide(); clearSearch(); anim=null;
  ['hbook','pfile','area'].forEach(id=>$(id).hidden=true);
  const ck=id=>$(id).checked;
  WK.saved={pos:camera.position.clone(),tgt:controls.target.clone(),fov:camera.fov,near:camera.near,explode,k:P2.k,lay:{'l-f1':ck('l-f1'),'l-f2':ck('l-f2'),'l-roof':ck('l-roof'),'l-base':ck('l-base')}};
  local.updateMatrixWorld(true); POOLW=null; walkCollect(); if(start===undefined) start=walkStart();       // pick the start from the view you were in
  if(explode){ const x=$('explode'); x.value=0; x.dispatchEvent(new Event('input')); }                      // true scale: floors together,
  if(P2.k!==1){ const x=$('terrx'); x.value=1; x.dispatchEvent(new Event('input')); }                      // ground not exaggerated
  ['l-f1','l-f2','l-roof'].forEach(id=>setLayer(id,true));
  walkCollect();
  WALKING=true; document.body.classList.add('walking'); stage.classList.add('walk'); controls.enabled=false;
  if(PHONE.matches||matchMedia('(pointer: coarse)').matches){ renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); resize(); }
  camera.near=0.25; setWalkFov(); skyMesh().visible=true; walkSkyFog(); walkTerrainDepth(true); walkGlass(true); walkLight(true); walkEdges(); walkRails(true);
  ['wk-bar','wk-hint'].forEach(id=>$(id).hidden=false); $('wk-joy').hidden=!(PHONE.matches||matchMedia('(pointer: coarse)').matches); joyLabel();
  $('wk-hint').classList.remove('gone'); WK.moved=0; clearTimeout(WK.hintT); WK.hintT=setTimeout(()=>$('wk-hint').classList.add('gone'),12000);
  WK.hud=''; WK.fov=58; setWalkFov(); walkSub(); WK.keys={}; WK.last=0;
  if(typeof start==='string'){ const s=SPOT[start]||SPOT.front; needFloor(s[6]); wPlace(s[2],s[3],s[4],s[5],s[6]); }
  else { const ref=TH(start.x,start.z)+4.2; WK.pos.set(start.x,ref,start.z); const f=floorAt(start.x,start.z,ref); WK.pos.y=WK.floor=f; WK.vy=0; WK.yaw=start.yaw; WK.pitch=start.pitch!=null?start.pitch:-0.06; pushOut(); WK.eye=WK.pos.y+eyeH(); }
  camSync(); walkHud(); updateOffset(); requestRender(); }
function walkExit(silent){ if(!WALKING) return; const S=WK.saved;
  WALKING=false; document.body.classList.remove('walking'); stage.classList.remove('walk','looking'); controls.enabled=true;
  ['wk-bar','wk-hint','wk-joy','wk-tip'].forEach(id=>$(id).hidden=true); WK.keys={}; WK.ptrs.clear(); WK.glide=null; WK.joy.id=null; $('wk-fade').classList.remove('on');
  if(ring) ring.visible=false; if(sky) sky.visible=false; walkTerrainDepth(false); walkGlass(false); walkLight(false); walkRails(false); roofInside(false); sceneBg();
  Object.entries(S.lay).forEach(([id,v])=>setLayer(id,v));
  if(S.explode){ const x=$('explode'); x.value=S.explode; x.dispatchEvent(new Event('input')); }
  if(S.k!==1){ const x=$('terrx'); x.value=S.k; x.dispatchEvent(new Event('input')); }
  if(renderer.getPixelRatio()!==Math.min(devicePixelRatio,2)){ renderer.setPixelRatio(Math.min(devicePixelRatio,2)); resize(); }
  camera.rotation.order='XYZ';
  const eye=camera.position.clone(), fwd=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  controls.target.copy(eye).addScaledVector(fwd,12);
  if(silent||reduce){ camera.near=S.near; camera.fov=S.fov; camera.updateProjectionMatrix(); if(!silent){ camera.position.copy(S.pos); controls.target.copy(S.tgt); } controls.update(); }
  else { const p0=eye, t0=controls.target.clone(), f0=camera.fov, n0=camera.near, start=performance.now(), dur=900;
    anim=t=>{ let k=Math.min(1,(t-start)/dur); k=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; camera.position.lerpVectors(p0,S.pos,k); controls.target.lerpVectors(t0,S.tgt,k);
      camera.fov=f0+(S.fov-f0)*k; camera.near=n0+(S.near-n0)*k; camera.updateProjectionMatrix(); controls.update(); if(k>=1) anim=null; }; }
  updateOffset(); requestRender(); }
// stand back from something in the yard and look at it
function walkToLocal(u,v,dist,y){ local.updateMatrixWorld(true); const t=toW(u,0,v), c=camera.position; let hx=t.x-c.x, hz=t.z-c.z, hl=Math.hypot(hx,hz);
  if(hl<1){ hx=0; hz=-1; hl=1; } hx/=hl; hz/=hl; const sb=Math.max(10,Math.min(30,(dist||60)*0.3)); if(!WALKING) walkCollect();
  for(const a of [0,0.5,-0.5,1,-1,1.6,-1.6,2.4,-2.4,Math.PI]){ const ca=Math.cos(a), sa=Math.sin(a), rx=hx*ca-hz*sa, rz=hx*sa+hz*ca, x=t.x-rx*sb, z=t.z-rz*sb, g=TH(x,z);
    if(inFootprint(x,z,2)||!wFree(x,z,g)) continue;
    const pitch=Math.max(-0.5,Math.min(0.5,Math.atan2((y||4)+TH(t.x,t.z)-(g+eyeH()),sb)));
    if(WALKING){ blink(()=>{ WK.pos.set(x,g+4.2,z); WK.pos.y=WK.floor=floorAt(x,z,g+4.2); WK.vy=0; WK.yaw=Math.atan2(-rx,-rz); WK.pitch=pitch; pushOut(); WK.eye=WK.pos.y+eyeH(); WK.dirty=true; }); }
    else walkEnter({x,z,yaw:Math.atan2(-rx,-rz),pitch});
    return; }
  walkEnter('front'); }
// thumb stick speed: 1.5 ft/s at a nudge, 8 ft/s (about 5 mph) at the ring, up to 22 ft/s (15 mph) when you pull past it
function joySpeed(m,over){ const k=Math.min(1,Math.max(0,(m-0.12)/0.88)); return 1.5+6.5*Math.pow(k,1.3)+14*Math.pow(over||0,1.2); }
function joyLabel(){ const J=WK.joy, el=$('wk-joy'), m=Math.hypot(J.x,J.y), on=J.id!=null&&m>0.12, sp=on?joySpeed(m,J.over):0, mph=Math.round(sp*0.6818);
  el.classList.toggle('run',on&&J.over>0.08); const t=on?(J.over>0.08?'Run':m>0.85?'Jog':'Walk')+` · ${Math.max(1,mph)} mph`:'Push past the ring to run'; if(el.dataset.t!==t){ el.dataset.t=t; $('wk-joy-t').textContent=t; } }
function walkZoom(k){ WK.fov=Math.max(24,Math.min(95,WK.fov*k)); setWalkFov(); requestRender(); }
{ const _go=go; go=function(n,i){ if(WALKING) walkExit(true); return _go(n,i); }; }
{ const _zb=zoomBy; zoomBy=function(k){ if(WALKING){ walkZoom(k); return; } _zb(k); }; }
{ const _uo=updateOffset; updateOffset=function(){ if(WALKING){ viewOffT={x:0,y:0}; requestRender(); return; } _uo(); }; }
addEventListener('resize',()=>{ if(WALKING) setWalkFov(); });
$('compass').addEventListener('click',e=>{ if(!WALKING) return; e.stopImmediatePropagation(); let b=Math.round(WK.yaw/(2*Math.PI))*2*Math.PI; WK.turnTo={a:WK.yaw,b,pa:WK.pitch,pb:-0.05,t0:performance.now()}; requestRender(); },true);
$('v-walk').addEventListener('click',()=>walkEnter());
$('wk-exit').addEventListener('click',()=>walkExit());
$('wk-up').addEventListener('click',()=>stairBtn(1)); $('wk-down').addEventListener('click',()=>stairBtn(-1));
(function(){ const sel=$('wk-goto'); sel.innerHTML='<option value="" selected disabled>Go to…</option>'+SPOTS.map(([g,l])=>`<optgroup label="${g}">${l.map(s=>`<option value="${s[0]}">${s[1]}</option>`).join('')}</optgroup>`).join('');
  sel.addEventListener('change',()=>{ const k=sel.value; sel.selectedIndex=0; sel.blur(); goSpot(k); });
  const hs=$('wk-h'), H=[3,3.5,4,4.5,5,5.33,5.67,6,6.33,6.67]; hs.innerHTML=H.map(h=>`<option value="${h}"${Math.abs(h-WK.h)<0.02?' selected':''}>${fmtIn(h)}</option>`).join('');
  if(!H.some(h=>Math.abs(h-WK.h)<0.02)){ WK.h=6; hs.value='6'; }
  hs.addEventListener('change',()=>{ WK.h=+hs.value; try{ localStorage.setItem('rp-walk-h',String(WK.h)); }catch(e){} hs.blur(); walkSub(); WK.dirty=true; requestRender(); });
  const coarse=PHONE.matches||matchMedia('(pointer: coarse)').matches;
  $('wk-hint').innerHTML=coarse?'Stick to walk, pull past the ring to run · swipe to turn · tap a spot to go there':'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to walk · <kbd>Shift</kbd> jog · drag to look · click a spot to go there · scroll to zoom · <kbd>Esc</kbd> exit'; })();
// look by dragging the scene (two fingers pinch the lens), tap to go; the rest of the app's canvas handlers stay out of it
(function(){ const cv=renderer.domElement;
  addEventListener('pointerdown',e=>{ if(!WALKING||e.target!==cv) return; e.stopPropagation(); const ae=document.activeElement; if(ae&&ae!==document.body&&ae.blur) ae.blur();
    WK.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),moved:false,multi:WK.ptrs.size>0});
    if(WK.ptrs.size===2){ const [a,b]=[...WK.ptrs.values()]; a.multi=b.multi=true; WK.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),fov:WK.fov}; }
    try{ cv.setPointerCapture(e.pointerId); }catch(_){} stage.classList.add('looking'); },true);
  addEventListener('pointermove',e=>{ if(!WALKING) return; const P=WK.ptrs.get(e.pointerId);
    if(!P){ if(e.target===cv){ e.stopPropagation(); if(e.pointerType==='mouse'){ WK.hoverE={clientX:e.clientX,clientY:e.clientY}; requestRender(); } } return; }
    e.stopPropagation(); const dx=e.clientX-P.x, dy=e.clientY-P.y; P.x=e.clientX; P.y=e.clientY; if(Math.hypot(P.x-P.sx,P.y-P.sy)>6) P.moved=true;
    if(WK.ptrs.size>=2&&WK.pinch){ const [a,b]=[...WK.ptrs.values()], d=Math.hypot(a.x-b.x,a.y-b.y); if(d>10){ WK.fov=Math.max(24,Math.min(95,WK.pinch.fov*WK.pinch.d/d)); setWalkFov(); } }
    else { const k=camera.fov*Math.PI/180/Math.max(200,cv.clientHeight), ky=e.pointerType==='touch'?Math.max(k,Math.PI/Math.max(200,cv.clientWidth)):k;   // touch: a full-width swipe turns you around
      WK.yaw-=dx*ky; WK.pitch=Math.max(-1.4,Math.min(1.4,WK.pitch-dy*k)); WK.turnTo=null; }   // swipe right to turn right, up to look up
    if(P.moved){ $('wk-tip').hidden=true; if(ring&&ring.visible) ring.visible=false; } WK.dirty=true; requestRender(); },true);
  const end=e=>{ if(!WALKING) return; const P=WK.ptrs.get(e.pointerId); if(!P) return; e.stopPropagation(); WK.ptrs.delete(e.pointerId); if(WK.ptrs.size<2) WK.pinch=null;
    if(!WK.ptrs.size) stage.classList.remove('looking');
    if(e.type==='pointerup'&&!P.moved&&!P.multi&&performance.now()-P.t<700){ let used=false; try{ used=!!(window.__wTapHook&&window.__wTapHook(e)); }catch(_){} if(!used) wTap(e); } };
  addEventListener('pointerup',end,true); addEventListener('pointercancel',end,true);
  cv.addEventListener('wheel',e=>{ if(!WALKING) return; e.preventDefault(); e.stopImmediatePropagation(); walkZoom(Math.exp(e.deltaY*0.0012)); },{passive:false,capture:true});
  cv.addEventListener('contextmenu',e=>{ if(WALKING) e.preventDefault(); });
  cv.addEventListener('pointerleave',()=>{ $('wk-tip').hidden=true; if(WALKING&&ring&&ring.visible&&!WK.glide){ ring.visible=false; requestRender(); } });
  const MK=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  addEventListener('keydown',e=>{ if(!WALKING||e.ctrlKey||e.metaKey||e.altKey) return; const tg=document.activeElement&&document.activeElement.tagName; if(/^(INPUT|TEXTAREA|SELECT)$/.test(tg)) return;
    if(MK.has(e.code)){ WK.keys[e.code]=true; e.preventDefault(); requestRender(); return; }
    if(e.key==='Escape'){ e.stopImmediatePropagation(); walkExit(); return; }
    if(e.code==='PageUp'){ e.preventDefault(); stairBtn(1); return; } if(e.code==='PageDown'){ e.preventDefault(); stairBtn(-1); return; }
    if(e.key==='/'||e.key==='\\') e.stopImmediatePropagation(); },true);
  addEventListener('keyup',e=>{ if(WK.keys[e.code]){ WK.keys[e.code]=false; } });
  addEventListener('blur',()=>{ WK.keys={}; });
  const joy=$('wk-joy'), knob=r=>{ joy.style.setProperty('--jx',r[0]+'px'); joy.style.setProperty('--jy',r[1]+'px'); };
  const jm=e=>{ const r=joy.getBoundingClientRect(), R=r.width/2-16; let dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); const l=Math.hypot(dx,dy);
    WK.joy.over=l>R?Math.min(1,(l-R)/(R*1.1)):0; if(l>R){ dx*=R/l; dy*=R/l; } knob([dx,dy]); WK.joy.x=dx/R; WK.joy.y=dy/R; joyLabel(); requestRender(); };
  joy.addEventListener('pointerdown',e=>{ WK.joy.id=e.pointerId; try{ joy.setPointerCapture(e.pointerId); }catch(_){} jm(e); e.preventDefault(); });
  joy.addEventListener('pointermove',e=>{ if(e.pointerId===WK.joy.id) jm(e); });
  const je=e=>{ if(e.pointerId!==WK.joy.id) return; WK.joy.id=null; WK.joy.x=WK.joy.y=0; WK.joy.over=0; knob([0,0]); joyLabel(); };
  joy.addEventListener('pointerup',je); joy.addEventListener('pointercancel',je); })();
{ const _xs=window.__xSearch; window.__xSearch=add=>{ _xs&&_xs(add);
  add('view','View','Walk around','First person at true scale','walk walkthrough first person tour inside interior eye level human scale feet tall street view',()=>walkEnter(),false);
  SPOTS.forEach(([g,l])=>l.forEach(s=>add('view','Walk',`Walk to: ${s[1]}`,g,`walk ${s[1]} ${g} room`,()=>walkEnter(s[0]),false))); }; }
window.__walk={WK,walkEnter,walkExit,goSpot,tryMove,floorAt,wFree,wLevel,wRoom,SPOTS,SPOT,ARRIVE,STAIRS,toL,toW,walkCollect,stairBtn,wPick,eyeH,walkTick,wPlace,yawOfLocal};

