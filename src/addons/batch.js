/* ===== x/batch.js ===== */
;(function(){
/* 12/26/26 Fewer draw calls. The house is about 400 small boxes, and a phone pays for each one separately, two or three times a
   frame. This joins the still, solid pieces that share a paint into one mesh per level. The originals stay in the scene
   exactly where they were, moved to layer 1, which the camera does not draw: taps, walking and collisions still use them
   (their raycasters see every layer) and any other code can keep changing them. Each frame a cheap check compares every
   original with how it was joined; when one is hidden, moved, repainted or removed, its joined mesh goes away at once, the
   originals draw again, and the group is joined again after things have been still for a moment.
   Patterns drawn from a piece's own coordinates (brick, siding, boards: userData.xmat) are only joined when the piece sits at
   its level's origin, so they do not shift.
   It also stops drawing the rooms when the roof is on and the camera is too far away to see through a window. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS;
if(LS.get('rp-batch','1')==='0') return;
const LEVELS=[RP.f1,RP.f2,RP.roof,RP.base,RP.local], tops=new Set(LEVELS), WAIT=1200;
const box=new THREE.Group(); box.userData.noFade=true; RP.house.add(box);     // beside the levels, so code that walks a level never meets a joined mesh
const live=new Map(), moody=new WeakMap(); let due=performance.now()+2500;
const m4=new THREE.Matrix4(), inv=new THREE.Matrix4(), n3=new THREE.Matrix3(), v=new THREE.Vector3();

function chain(o,g){ const a=[]; for(let p=o;p&&p!==g;p=p.parent) a.push(p); return a; }
const flat=x=>{ const e=x.elements; return Math.abs(e[0]-1)+Math.abs(e[5]-1)+Math.abs(e[10]-1)+Math.abs(e[12])+Math.abs(e[13])+Math.abs(e[14])+Math.abs(e[1])+Math.abs(e[2])+Math.abs(e[6])<1e-6; };
function ok(o){ const m=o.material, G=o.geometry;
  if(o.isLineSegments) return !!m&&m.isLineBasicMaterial&&!m.isLineDashedMaterial&&!m.vertexColors&&!!G&&!!G.attributes.position&&!o.userData.noBatch&&o.layers.mask===1&&(moody.get(o)||0)<=3&&G.drawRange.count===Infinity;
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(m)||!m||!G||!G.attributes.position||!G.attributes.normal) return false;
  if(m.transparent||m.userData.xmat&&!flat(m4.multiplyMatrices(inv,o.matrixWorld))||m.isShaderMaterial||m.wireframe||o.userData.noBatch||o.layers.mask!==1||(moody.get(o)||0)>3) return false;
  if(o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||G.drawRange.count!==Infinity||G.morphAttributes.position||G.attributes.position.count>4000) return false;
  return Object.keys(G.attributes).every(k=>k==='position'||k==='normal'||k==='uv'); }
function scan(g){ const by=new Map(); g.updateWorldMatrix(true,true); inv.copy(g.matrixWorld).invert(); (function walk(o){ for(const c of o.children){ if(tops.has(c)||c===box||!c.visible||c.userData.interior) continue;   // the rooms are built one mesh per finish already
    if(ok(c)){ const uv=!c.isLine&&!!c.geometry.attributes.uv&&!!(c.material.map||c.material.alphaMap||c.material.normalMap||c.material.bumpMap||c.material.roughnessMap||c.material.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey);
      const k=[g.id,c.material.uuid,+c.castShadow,+c.receiveShadow,c.renderOrder,+!!c.isLine,c.customDepthMaterial?c.customDepthMaterial.uuid:'',+uv,+!!c.userData.noAO].join('|'); let b=by.get(k); if(!b) by.set(k,b={g,k,uv,list:[]}); b.list.push(c); }
    walk(c); } })(g); return by; }

function join(b){ const line=b.list[0].isLine; let nv=0, ni=0; b.list.forEach(o=>{ const G=o.geometry; nv+=G.attributes.position.count; ni+=G.index?G.index.count:G.attributes.position.count; });
  const P=new Float32Array(nv*3), N=line?null:new Float32Array(nv*3), U=b.uv?new Float32Array(nv*2):null, I=nv>65535?new Uint32Array(ni):new Uint16Array(ni); let vo=0, io=0;
  b.g.updateWorldMatrix(true,true); inv.copy(b.g.matrixWorld).invert();
  b.list.forEach(o=>{ const G=o.geometry, p=G.attributes.position, n=G.attributes.normal, u=G.attributes.uv; m4.multiplyMatrices(inv,o.matrixWorld); n3.getNormalMatrix(m4); const flip=m4.determinant()<0;
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m4).toArray(P,(vo+i)*3); if(N) v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize().toArray(N,(vo+i)*3); if(U&&u){ U[(vo+i)*2]=u.getX(i); U[(vo+i)*2+1]=u.getY(i); } }
    const c=G.index?G.index.count:p.count, at=G.index?i=>G.index.getX(i):i=>i;
    if(line) for(let i=0;i<c;i++) I[io++]=vo+at(i); else for(let i=0;i<c;i+=3){ I[io++]=vo+at(i); I[io++]=vo+at(i+(flip?2:1)); I[io++]=vo+at(i+(flip?1:2)); }
    vo+=p.count; });
  const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(P,3)); if(N) G.setAttribute('normal',new THREE.BufferAttribute(N,3)); if(U) G.setAttribute('uv',new THREE.BufferAttribute(U,2)); G.setIndex(new THREE.BufferAttribute(I,1));
  const o0=b.list[0], M=new (line?THREE.LineSegments:THREE.Mesh)(G,o0.material); M.castShadow=o0.castShadow; M.receiveShadow=o0.receiveShadow; M.renderOrder=o0.renderOrder; if(o0.customDepthMaterial) M.customDepthMaterial=o0.customDepthMaterial; M.raycast=()=>{}; M.matrixAutoUpdate=false;
  Object.assign(M.userData,{rpBatch:true,noEdge:true,noWalk:true,noAO:!!o0.userData.noAO});
  b.M=M; b.mat=o0.material; b.snap=b.list.map(o=>({o,G:o.geometry,pv:o.geometry.attributes.position.version,cs:o.castShadow,c:chain(o,b.g).map(x=>({x,p:x.parent,a:[...x.position.toArray(),x.quaternion.x,x.quaternion.y,x.quaternion.z,x.quaternion.w,...x.scale.toArray()]}))}));
  b.list.forEach(o=>o.layers.set(1)); box.add(M); live.set(b.k,b); }
function same(s,mat){ const o=s.o; if(o.material!==mat||o.geometry!==s.G||o.castShadow!==s.cs||s.G.attributes.position.version!==s.pv) return false;
  for(const {x,p,a} of s.c){ const P=x.position, Q=x.quaternion, S=x.scale; if(!x.visible||x.parent!==p||P.x!==a[0]||P.y!==a[1]||P.z!==a[2]||Q.x!==a[3]||Q.y!==a[4]||Q.z!==a[5]||Q.w!==a[6]||S.x!==a[7]||S.y!==a[8]||S.z!==a[9]) return false; }
  return true; }
function split(b){ b.list.forEach(o=>o.layers.set(0)); box.remove(b.M); b.M.geometry.dispose(); live.delete(b.k); due=performance.now()+WAIT; setTimeout(RP.requestRender,WAIT+30); }
function joinAll(){ LEVELS.forEach(g=>{ if(!g||!shown(g)) return; const by=scan(g); by.forEach((b,k)=>{ const old=live.get(k); if(old){ b.list=b.list.concat(old.list); if(b.list.length===old.list.length) return; split(old); } if(b.list.length>1) join(b); }); }); due=0;
  window.__shadowDirty&&window.__shadowDirty(); }
function shown(g){ for(let p=g;p&&p!==RP.house;p=p.parent) if(!p.visible) return false; return true; }

// rooms can't be made out through a window past this distance
const FAR=130, hp=new THREE.Vector3(), rooms=[RP.f1,RP.f2].flatMap(f=>f.children.filter(c=>c.userData.interior)); let roomsOff=false;
RPX.onFrame(()=>{ const now=performance.now();
  RP.house.getWorldPosition(hp); const far=!RP.WALKING&&RP.roof.visible&&RP.f2.visible&&RP.f1.visible&&RP.f2.position.y<9.2&&RP.camera.position.distanceTo(hp)>FAR;
  if(far!==roomsOff){ roomsOff=far; rooms.forEach(r=>r.traverse(o=>o.layers.set(far?1:0))); }
  for(const b of [...live.values()]){ let bad=null; for(const s of b.snap) if(!same(s,b.mat)){ bad=s.o; break; } if(bad){ if(!bad.userData.fadeOrig) moody.set(bad,(moody.get(bad)||0)+1); split(b); } }
  if(due&&now>due&&!document.hidden&&!document.body.classList.contains('arriving')) joinAll();
  RP.house.updateWorldMatrix(true,false); inv.copy(RP.house.matrixWorld).invert();
  live.forEach(b=>{ b.g.updateWorldMatrix(true,false); b.M.matrix.multiplyMatrices(inv,b.g.matrixWorld); b.M.matrixWorldNeedsUpdate=true; b.M.visible=shown(b.g); });
});
window.__batch={live,ok,scan,moody,joinAll,splitAll:()=>[...live.values()].forEach(split)};
setTimeout(RP.requestRender,2600);
});

})();
