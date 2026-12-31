// ======================================================================================================
// 10/19/26: TREE FALL REACH, BURIED LINES, NETWORK & SMART HOME
// Three plan tools that share one tap/trace controller. Buried lines and network gear live in the
// home book database (collections "buried" and "net"), so they are shared and Claude can read them later.
// ======================================================================================================
const XDR=window.__extraDrape=(window.__extraDrape||[]);
const xStore={ get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} } };
const ptSeg=(u,v,a,b)=>{ const dx=b[0]-a[0], dz=b[1]-a[1], L2=dx*dx+dz*dz||1e-9; let t=((u-a[0])*dx+(v-a[1])*dz)/L2; t=Math.max(0,Math.min(1,t)); return Math.hypot(a[0]+t*dx-u,a[1]+t*dz-v); };
const ptLine=(u,v,P)=>{ if(P.length===1) return Math.hypot(P[0][0]-u,P[0][1]-v); let d=1e9; for(let i=0;i<P.length-1;i++) d=Math.min(d,ptSeg(u,v,P[i],P[i+1])); return d; };
const lineLen=P=>{ let L=0; for(let i=0;i<P.length-1;i++) L+=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]); return L; };
const onRect=(u,v,r)=>[Math.max(r[0],Math.min(r[1],u)),Math.max(r[2],Math.min(r[3],v))];
const parsePts=s=>String(s||'').trim().split(/\s+/).filter(Boolean).map(x=>x.split(',').map(Number)).filter(p=>p.length===2&&p.every(Number.isFinite));
const fmtPts=P=>P.map(p=>p.map(x=>Math.round(x*10)/10).join(',')).join(' ');
const hexCss=c=>'#'+c.toString(16).padStart(6,'0');
function setLayer(id,on){ const el=$(id); if(el&&el.checked!==on){ el.checked=on; el.dispatchEvent(new Event('change',{bubbles:true})); } }
function dashes(P,dash,gap){ const out=[]; if(P.length<2) return out; let mode=true, left=dash, cur=[P[0]];
  for(let i=0;i<P.length-1;i++){ let a=P[i]; const b=P[i+1]; let segL=Math.hypot(b[0]-a[0],b[1]-a[1]);
    while(segL>1e-6){ const step=Math.min(left,segL), t=step/segL, p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      if(mode) cur.push(p); a=p; segL-=step; left-=step;
      if(left<=1e-6){ if(mode&&cur.length>1) out.push(cur); mode=!mode; left=mode?dash:gap; cur=mode?[p]:null; } } }
  if(mode&&cur&&cur.length>1) out.push(cur); return out; }
function hotSeg(k,a,b,w,y0,y1,vis,id,line,dyn){ const L=Math.hypot(b[0]-a[0],b[1]-a[1])||0.1; const m=new THREE.Mesh(new THREE.BoxGeometry(L,y1-y0,w),hotMat);
  m.position.set((a[0]+b[0])/2,(y0+y1)/2,(a[1]+b[1])/2); m.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]); m.userData.line=line; m.userData.dyn=dyn; return hotAdd(m,k,vis,id); }
function dropHot(dyn){ hotGrp.children.filter(m=>m.userData.dyn===dyn).forEach(m=>{ hotGrp.remove(m); m.geometry.dispose(); }); }

// ---------------- tap / trace controller ----------------
const placeGrp=new THREE.Group(); local.add(placeGrp); XDR.push(placeGrp);
const PLACE={on:false,mode:null,pts:[],opts:{},hover:null};
function placeStart(mode,opts){ if(measuring) setMeasuring(false); if(pinMode) setPinMode(false); hide();
  Object.assign(PLACE,{on:true,mode,pts:[],opts:opts||{},hover:null});
  $('placebar').hidden=false; $('pb-undo').hidden=mode!=='line'; $('pb-done').hidden=mode!=='line';
  stage.classList.add('measuring'); if(PHONE.matches) setSheet('peek'); placeText(); placeDraw(); }
function placeText(){ const o=PLACE.opts, n=PLACE.pts.length;
  $('pb-text').textContent=PLACE.mode==='line'?(n?(o.more||'Tap each bend, then Finish'):(o.first||'Tap where the line starts')):(o.prompt||'Tap the spot');
  $('pb-len').textContent=PLACE.mode==='line'&&n>1?fmtFt(lineLen(PLACE.pts)):''; $('pb-done').disabled=n<2; $('pb-undo').disabled=!n; }
function placeEnd(ok){ const pts=PLACE.pts.slice(), o=PLACE.opts, mode=PLACE.mode;
  Object.assign(PLACE,{on:false,pts:[],hover:null}); $('placebar').hidden=true; stage.classList.remove('measuring'); disposeGrp(placeGrp); requestRender();
  if(ok&&o.done) o.done(mode==='line'?pts:pts[0]); if(o.end) o.end(ok); }
function placeDraw(){ disposeGrp(placeGrp); const P=PLACE.pts.concat(PLACE.hover&&PLACE.mode==='line'&&PLACE.pts.length?[PLACE.hover]:[]), col=PLACE.opts.color||0xffd400;
  if(P.length>1){ const w=Math.max(0.5,lineW()*0.5); [ribbon(P,w*2.4,GY+0.66,0x111111,0.5),ribbon(P,w,GY+0.72,col,1)].forEach(o=>{ o.material.depthTest=false; o.renderOrder=13; placeGrp.add(o); }); }
  PLACE.pts.forEach(p=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.7,0.4,16),new THREE.MeshBasicMaterial({color:col,depthTest:false})); m.position.set(p[0],GY+0.8,p[1]); m.renderOrder=14; placeGrp.add(m); });
  requestRender(); }
function planeHit(e,yl){ setNdc(e); local.updateMatrixWorld(true); const w=local.localToWorld(new THREE.Vector3(0,yl,0)), p=new THREE.Vector3();
  return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-w.y),p)?p:null; }
function placeTap(e){ const p=PLACE.opts.y!=null?planeHit(e,PLACE.opts.y):groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone()); PLACE.pts.push([Math.round(lp.x*10)/10,Math.round(lp.z*10)/10]); try{ window.dispatchEvent(new CustomEvent('rp:snap')); }catch(_e){}
  if(PLACE.mode!=='line'){ placeEnd(true); return; } placeText(); placeDraw(); }
let phQ=false;
renderer.domElement.addEventListener('pointermove',e=>{ if(!PLACE.on||PLACE.mode!=='line'||!PLACE.pts.length||e.pointerType!=='mouse') return; const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone()); PLACE.hover=[lp.x,lp.z];
  if(!phQ){ phQ=true; requestAnimationFrame(()=>{ phQ=false; if(PLACE.on) placeDraw(); }); } });
renderer.domElement.addEventListener('dblclick',e=>{ if(PLACE.on&&PLACE.mode==='line'&&PLACE.pts.length>=2){ e.preventDefault(); placeEnd(true); } });
$('pb-undo').addEventListener('click',()=>{ PLACE.pts.pop(); placeText(); placeDraw(); });
$('pb-done').addEventListener('click',()=>placeEnd(true));
$('pb-x').addEventListener('click',()=>placeEnd(false));
addEventListener('keydown',e=>{ if(!PLACE.on) return; const tgt=e.target, typing=tgt&&(tgt.tagName==='INPUT'||tgt.tagName==='TEXTAREA'||tgt.tagName==='SELECT');
  if(e.key==='Escape'){ e.stopPropagation(); placeEnd(false); }
  else if(!typing&&e.key==='Enter'&&PLACE.mode==='line'&&PLACE.pts.length>=2) placeEnd(true);
  else if(!typing&&(e.key==='Backspace'||e.key==='z')&&PLACE.pts.length){ e.preventDefault(); PLACE.pts.pop(); placeText(); placeDraw(); } },true);
function needWrite(){ if(BOOK.canWrite) return true; alert('Saving needs a signed-in view of this page with edit access.'); return false; }

