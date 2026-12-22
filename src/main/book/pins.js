// ---------- MAP PINS in the 3D view ----------
const pinGrp=new THREE.Group(); local.add(pinGrp);
window.__drawPins=function(pins){
  disposeGrp(pinGrp);
  (pins||[]).forEach(p=>{ if(!Number.isFinite(p.u)||!Number.isFinite(p.v)) return;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,5,8),new THREE.MeshLambertMaterial({color:0x333333})); pole.position.set(p.u,GY+2.5,p.v); pole.userData.pin=p.id; pinGrp.add(pole);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.9,16,12),new THREE.MeshLambertMaterial({color:0xe5484d})); head.position.set(p.u,GY+5.4,p.v); head.userData.pin=p.id; pinGrp.add(head);
    const s=sprite(p.label||'Pin',{h:4.2,size:44,weight:700,color:'#ffd9da',pri:9}); s.position.set(p.u,GY+8.2,p.v); pinGrp.add(s); labelSprites.push(s); });
  requestRender();
};
window.__flyToLocal=function(u,v){ local.updateMatrixWorld(true); const w=local.localToWorld(new THREE.Vector3(u,0,v));
  VIEWS._pin={pos:[w.x+38,42,w.z+52],tgt:[w.x,2,w.z]}; go('_pin'); };

// drop-a-pin mode, and clicking a pin in the 3D view opens it in the home book
let pinMode=false, pDown=null;
function setPinMode(on){ if(on&&measuring) setMeasuring(false); pinMode=on; $('t-pin').setAttribute('aria-pressed',String(on)); $('t-pin').textContent=on?'Cancel pin':'Drop a pin';
  $('modebar').hidden=!on&&!measuring; if(on) $('modebar').textContent='Pick the spot on the ground for the pin · Esc to cancel'; stage.classList.toggle('measuring',on||measuring); }
$('t-pin').addEventListener('click',()=>setPinMode(!pinMode));
$('t-measure').addEventListener('click',()=>{ if(measuring&&pinMode) setPinMode(false); });
$('l-pins').addEventListener('change',e=>{ pinGrp.visible=e.target.checked; requestRender(); });
addEventListener('keydown',e=>{ if(e.key==='Escape'&&pinMode) setPinMode(false); });
renderer.domElement.addEventListener('pointerdown',e=>{ if(e.button===0) pDown=[e.clientX,e.clientY]; });
renderer.domElement.addEventListener('pointerup',e=>{
  if(!pDown) return; const moved=Math.hypot(e.clientX-pDown[0],e.clientY-pDown[1]); pDown=null; if(moved>6) return;
  if(typeof PLACE==='object'&&PLACE.on){ placeTap(e); return; }
  if(pinMode){ const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone()); setPinMode(false);
    BOOK.open('pins'); BOOK.startEdit('pins','new',{u:Math.round(lp.x*10)/10,v:Math.round(lp.z*10)/10}); return; }
  if(measuring||drag) return;
  setNdc(e); if(pinGrp.visible){ const hit=ray.intersectObjects(pinGrp.children.filter(c=>c.isMesh),false)[0]; if(hit){ BOOK.focusPin(hit.object.userData.pin); return; } }
  INSPECT.pick(e);
});

