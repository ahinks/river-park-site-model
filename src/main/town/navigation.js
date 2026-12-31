// ---------- navigation: left-drag moves the ground, right or Shift drag tilts and turns ----------
controls.mouseButtons={LEFT:THREE.MOUSE.PAN, MIDDLE:THREE.MOUSE.DOLLY, RIGHT:THREE.MOUSE.ROTATE};
controls.touches={ONE:THREE.TOUCH.PAN, TWO:THREE.TOUCH.DOLLY_ROTATE};
controls.maxDistance=60000; controls.rotateSpeed=0.7; controls.screenSpacePanning=false;

const rc=new THREE.Raycaster(), v2=new THREE.Vector2(), pl=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function hitAt(cx,cy,y){ const r=el.getBoundingClientRect(); v2.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);
  rc.setFromCamera(v2,camera); pl.constant=-y; const p=new THREE.Vector3(); return rc.ray.intersectPlane(pl,p)?p:null; }
// zoom toward whatever is under the pointer
function zoomAt(cx,cy,k){ anim=null; const t=controls.target, off=camera.position.clone().sub(t), d0=off.length();
  const d1=clamp(d0*k,controls.minDistance,controls.maxDistance), f=d1/d0; if(Math.abs(f-1)<1e-4) return;
  let p=cx==null?null:hitAt(cx,cy,t.y); if(p&&p.distanceTo(t)>d0*4) p=null;
  if(p) t.sub(p).multiplyScalar(f).add(p);
  camera.position.copy(t).add(off.multiplyScalar(f)); controls.update(); requestRender(); }
el.addEventListener('wheel',e=>{ if(WALKING) return; e.preventDefault(); e.stopImmediatePropagation();
  let dy=e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*400:e.deltaY; if(e.ctrlKey) dy*=6;   // trackpad pinch
  zoomAt(e.clientX,e.clientY,Math.exp(clamp(dy,-240,240)*0.0016)); },{passive:false,capture:true});
// the +/- buttons and keys zoom at the middle of the screen
window.zoomBy=function(k){ const r=el.getBoundingClientRect(); zoomAt(r.left+r.width/2,r.top+r.height/2,k); };

// smooth flight: out, across, and back down for long hops
function flyTo(x,z,d1,ph1,az1,y1){ const t0=controls.target.clone(), off=camera.position.clone().sub(t0), d0=off.length();
  const ph0=Math.acos(clamp(off.y/d0,-1,1)), a0=Math.atan2(off.x,off.z), t1=new THREE.Vector3(x,y1==null?t0.y:y1,z);
  if(ph1==null) ph1=ph0; let a1=az1==null?a0:az1; while(a1-a0>Math.PI) a1-=2*Math.PI; while(a1-a0<-Math.PI) a1+=2*Math.PI;
  const span=t0.distanceTo(t1), hop=Math.max(d0,d1,span*0.9), L0=Math.log(d0), L1=Math.log(d1), up=Math.max(0,Math.log(hop)-Math.max(L0,L1));
  const dur=reduce?0:Math.min(2400,750+Math.log2(1+span/Math.max(d0,d1,1))*420)*(window.__flyK||1), start=performance.now();
  document.querySelectorAll('.views button').forEach(b=>b.setAttribute('aria-pressed','false'));
  const step=k=>{ const s=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2, tt=new THREE.Vector3().lerpVectors(t0,t1,s);
    const d=Math.exp((1-k)*L0+k*L1+4*k*(1-k)*up), ph=ph0+(ph1-ph0)*k, a=a0+(a1-a0)*k;
    controls.target.copy(tt); camera.position.set(tt.x+d*Math.sin(ph)*Math.sin(a), tt.y+d*Math.cos(ph), tt.z+d*Math.sin(ph)*Math.cos(a)); controls.update(); };
  if(!dur){ step(1); requestRender(); return; }
  anim=t=>{ let k=Math.min(1,(t-start)/dur); k=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; step(k); if(k>=1) anim=null; }; requestRender(); }
window.__flyTo=flyTo; window.__dbg=()=>({DP,vis:dmesh.visible,tk,town:town.visible,map:!!dmat.map,fl:$('t3-flood').checked,t:[controls.target.x|0,controls.target.z|0]});
// double-click flies in to that spot (the line tool keeps its own double-click)
el.addEventListener('dblclick',e=>{ if(WALKING||isPlacing()||isMeasuring()) return; const t=controls.target, p=hitAt(e.clientX,e.clientY,t.y); if(!p) return;
  const d=camera.position.distanceTo(t); if(p.distanceTo(t)>d*5) return; flyTo(p.x,p.z,Math.max(controls.minDistance*3,d*0.4)); });
// 2D / 3D
function polar(){ const off=camera.position.clone().sub(controls.target); return Math.acos(clamp(off.y/off.length(),-1,1)); }
const tiltB=$('mc-tilt'), townB=$('mc-town');
tiltB.addEventListener('click',()=>{ const t=controls.target, d=camera.position.distanceTo(t), flat=polar()<0.12; flyTo(t.x,t.z,d,flat?0.95:0.02); });
const EXT=T3D.ext, TC=[(EXT[0]+EXT[1])/2,(EXT[2]+EXT[3])/2];
function townView(){ flyTo(TC[0],TC[1],30000,0.62,0); }
townB.addEventListener('click',townView);
addEventListener('keydown',e=>{ if(WALKING||e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)||document.activeElement.isContentEditable) return;
  if(e.key==='t'||e.key==='T'){ e.preventDefault(); tiltB.click(); } else if(e.key==='g'||e.key==='G'){ e.preventDefault(); townView(); } });

