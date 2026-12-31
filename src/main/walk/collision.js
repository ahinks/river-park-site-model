// ---- what you can bump into and stand on ----
function wSolid(m){ if(!m||Array.isArray(m)||m===doorMat||m===poolWater) return false;
  if(m===screenMat||m===glassSolid||m===M2.glassS) return true;
  return m.visible!==false&&m.depthWrite!==false&&!m.isShadowMaterial&&!m.isMeshDepthMaterial; }
function walkCollect(){ scene.updateMatrixWorld(true); const out=[];
  [f1,f2,roof,base,yard,well,garGrp,solarGrp,gardenGrp,nbrGrp].forEach(g=>g.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||!o.geometry||o.geometry.type==='PlaneGeometry'||o.userData.noWalk||!wSolid(o.material)) return;   // floor-plan images are see-through outside the walls; the slabs carry you
    if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); out.push({o,b:new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)}); }));
  WK.cands=out; WK.candT=performance.now(); walkTerrainDepth(true); }
function live(o){ if(!o.visible) return false; let x=o; while(x.parent){ x=x.parent; if(!x.visible) return false; } return x===scene; }
function wNear(x,z,rad,y0,y1){ const r=[]; for(const c of WK.cands){ const b=c.b; if(x<b.min.x-rad||x>b.max.x+rad||z<b.min.z-rad||z>b.max.z+rad||b.max.y<y0||b.min.y>y1) continue; if(live(c.o)) r.push(c.o); } return r; }
let POOLW=null;
function wCircles(x,z){ const out=[];
  if(treeGrp.visible) for(const t of TREES){ if(t.cut) continue; const dx=t.x-x, dz=t.z-z; if(dx*dx+dz*dz>900) continue;
    let r=Math.max(0.35,Math.min(1.4,t.h/70))*1.25;                                               // trunk, as drawn
    if(t.ev&&t.h-Math.max(6,t.h*0.78)<WK.h*0.8) r=Math.max(r,Math.max(2.5,Math.min(t.r,t.h*0.32))*0.7);   // low evergreen skirts
    out.push([t.x,t.z,r]); }
  if(yard.visible){ if(!POOLW){ const p=toW(46.9,0,-34.6); POOLW=[p.x,p.z,13.1]; } out.push(POOLW); }   // can stand on the ledge, not the water
  return out; }
function pushCircles(x,z){ const C=wCircles(x,z); for(let it=0;it<2;it++) for(const [cx,cz,r] of C){ const dx=x-cx, dz=z-cz, d=Math.hypot(dx,dz), m=r+W_R; if(d<m){ const k=d>1e-4?m/d:0; x=d>1e-4?cx+dx*k:cx+m; z=d>1e-4?cz+dz*k:z; } } return [x,z]; }
// highest surface under (x,z) that is below the top of your head; outside the house the ground counts too
function floorAt(x,z,feet,objs){ const top=feet+WK.h+0.25; wRay.set(_wv.set(x,top,z),DOWN); wRay.near=0; wRay.far=WK.h+60;
  const hs=wRay.intersectObjects(objs||wNear(x,z,0.5,feet-60,top),false); let f=null;
  for(const h of hs){ if(!h.face) continue; const m=h.object.material; if((m===trimMat||m===screenMat)&&inGap(h.point)) continue;   // porch knee walls under the screen doors
    _wd.copy(h.face.normal).transformDirection(h.object.matrixWorld); if(_wd.y>0.35){ f=h.point.y; break; } }
  if(f==null) return TH(x,z);
  return inHouse(x,z)?f:Math.max(f,TH(x,z)); }
// short horizontal rays at knee, chest and head height, straight ahead and 29° to each side
function bodyHit(p,dx,dz,len,objs){ let best=null; const hts=[W_STEP+0.15,WK.h*0.5,WK.h-0.12];
  for(const a of [0,0.5,-0.5]){ const c=Math.cos(a), s=Math.sin(a), rx=dx*c-dz*s, rz=dx*s+dz*c, L=a?len*0.92:len;
    for(const hy of hts){ wRay.set(_wv.set(p.x,p.y+hy,p.z),_wd.set(rx,0,rz)); wRay.near=0; wRay.far=L;
      for(const h of wRay.intersectObjects(objs,false)){ if(!h.face) continue; const n=h.face.normal.clone().transformDirection(h.object.matrixWorld); if(Math.abs(n.y)>0.75||inGap(h.point)) continue;
        let nx=n.x, nz=n.z; const nl=Math.hypot(nx,nz)||1; nx/=nl; nz/=nl; if(nx*rx+nz*rz>0){ nx=-nx; nz=-nz; }
        if(!best||h.distance<best.d) best={d:h.distance,nx,nz}; break; } } }
  return best; }
function tryMove(dx,dz){ const p=WK.pos, L0=Math.hypot(dx,dz); if(L0<1e-6) return false;
  const objs=wNear(p.x,p.z,W_R+L0+1.5,p.y-W_STEP-60,p.y+WK.h+0.5); let mx=dx, mz=dz, ok=false;
  for(let it=0;it<4;it++){ const L=Math.hypot(mx,mz); if(L<1e-5) break; const hit=bodyHit(p,mx/L,mz/L,L+W_R,objs); if(!hit){ ok=true; break; }
    const into=mx*hit.nx+mz*hit.nz; if(into>=0){ ok=true; break; } mx-=hit.nx*into; mz-=hit.nz*into; }   // slide along the wall
  if(!ok) return false;
  const [nx,nz]=pushCircles(p.x+mx,p.z+mz), f=floorAt(nx,nz,p.y,objs);
  if(f>p.y+W_STEP) return false;                                                                   // a ledge, a counter or no headroom
  p.x=nx; p.z=nz; WK.floor=f; return true; }
function pushOut(){ const p=WK.pos, objs=wNear(p.x,p.z,W_R+1,p.y-1,p.y+WK.h);
  for(let k=0;k<8;k++){ const a=k*Math.PI/4, dx=Math.cos(a), dz=Math.sin(a);
    for(const hy of [W_STEP+0.15,WK.h*0.5]){ wRay.set(_wv.set(p.x,p.y+hy,p.z),_wd.set(dx,0,dz)); wRay.near=0; wRay.far=W_R;
      const h=wRay.intersectObjects(objs,false).find(h=>!inGap(h.point)); if(h){ const k2=W_R-h.distance+0.02; p.x-=dx*k2; p.z-=dz*k2; } } }
  const c=pushCircles(p.x,p.z); p.x=c[0]; p.z=c[1]; }
function wFree(x,z,feet){ const objs=wNear(x,z,W_R+1,feet-1,feet+WK.h); for(let k=0;k<8;k++){ const a=k*Math.PI/4;
    wRay.set(_wv.set(x,feet+WK.h*0.5,z),_wd.set(Math.cos(a),0,Math.sin(a))); wRay.near=0; wRay.far=W_R; if(wRay.intersectObjects(objs,false).some(h=>!inGap(h.point))) return false; }
  const c=pushCircles(x,z); return Math.hypot(c[0]-x,c[1]-z)<0.05; }
function wVertical(dt){ const p=WK.pos;
  if(WK.vy!==0||p.y>WK.floor+0.01){
    if(WK.vy===0&&p.y-WK.floor<=W_STEP+0.05){ p.y=WK.floor; return true; }                       // stairs and small steps: settle, the eye smooths it
    WK.vy-=W_G*dt; p.y+=WK.vy*dt; if(p.y<=WK.floor){ p.y=WK.floor; WK.vy=0; } return true; }        // off a ledge: fall
  if(p.y<WK.floor-0.01){ p.y=WK.floor; return true; } return false; }

