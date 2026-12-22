/* ===== x/models.js ===== */
;(function(){
/* 12/11/26 Model detail pass.
   1. Gutters (aluminum K-style, per the inspection) along both eaves, with downspouts at the corners (spots assumed).
   2. Neighbor houses get facades: windows (two rows on taller houses), corner boards, a foundation band, a front door.
   3. X-ray pipes inside the footprint now move with the basement when floors split or peel. */
RPX.ready(RP=>{
const THREE=RP.THREE, L=RP.local;
// ---------- 1. gutters and downspouts ----------
setTimeout(()=>{ try{
  if(!RP.roof||RP.roof.userData.gutters) return; RP.roof.userData.gutters=1;
  L.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(L.matrixWorld).invert(), bb=new THREE.Box3(), tmp=new THREE.Box3(), M=new THREE.Matrix4();
  RP.roof.traverse(o=>{ if(!o.isMesh||!o.geometry) return; const g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); M.multiplyMatrices(inv,o.matrixWorld); tmp.copy(g.boundingBox).applyMatrix4(M);
    if(tmp.max.x>39.5) return; bb.union(tmp); });
  if(bb.isEmpty()) return;
  const mat=new THREE.MeshLambertMaterial({color:0xf1f1ee}), eY=bb.min.y, u0=Math.max(bb.min.x,-1), u1=Math.min(bb.max.x,39);
  const toRoof=p=>RP.roof.worldToLocal(L.localToWorld(p));
  const piece=(geo,u,y,v,parent)=>{ const m=new THREE.Mesh(geo,mat); m.castShadow=true; const p=parent===RP.roof?toRoof(new THREE.Vector3(u,y,v)):(parent.worldToLocal(L.localToWorld(new THREE.Vector3(u,y,v)))); m.position.copy(p); parent.add(m); return m; };
  [bb.min.z-0.18,bb.max.z+0.18].forEach(v=>{ piece(new THREE.BoxGeometry(u1-u0,0.42,0.42),(u0+u1)/2,eY-0.12,v,RP.roof); });
  const f1=RP.f1||RP.house, gy=RP.GY;
  [[u0+0.4,bb.min.z-0.18],[u1-0.4,bb.min.z-0.18],[u0+0.4,bb.max.z+0.18],[u1-0.4,bb.max.z+0.18]].forEach(([u,v])=>{
    const h=eY-0.3-gy; piece(new THREE.BoxGeometry(0.26,h,0.2),u,gy+h/2,v,f1);
    piece(new THREE.BoxGeometry(0.26,0.2,1.2),u,gy+0.12,v+(v<12?-0.5:0.5),f1); });
  RP.requestRender(); window.__shadowDirty&&window.__shadowDirty();
}catch(e){ console.warn('gutters',e); } },900);

// ---------- 2. neighbor facades ----------
const done=new WeakSet();
function facade(w){ const P=w.geometry.parameters; if(!P||done.has(w)) return; done.add(w);
  const m=w.material.clone(), H=P.height, LL=P.width, WW=P.depth, two=H>13.5?1:0;
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vP; varying vec3 vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vP=position; vN=normal;');
    sh.fragmentShader=`varying vec3 vP; varying vec3 vN;\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(abs(vN.y)<0.5){ bool sx=abs(vN.x)>0.5; float s=sx?vP.z:vP.x, fw=sx?${WW.toFixed(2)}:${LL.toFixed(2)}, h=vP.y+${(H/2).toFixed(2)};
      vec3 c=diffuseColor.rgb;
      c*=0.94+0.06*step(0.5,fract(h/0.6));                                   // lap siding courses
      if(abs(s)>fw*0.5-0.45) c=vec3(0.93,0.93,0.9);                          // corner boards
      if(h<1.0) c=vec3(0.55,0.55,0.53);                                        // foundation
      float cell=fract((s+fw*0.5)/8.5), inRow=(h>3.0&&h<7.2)?1.0:0.0;
      ${two?'if(h>11.6&&h<15.4) inRow=1.0;':''}
      if(inRow>0.5&&abs(s)<fw*0.5-2.6&&cell>0.33&&cell<0.67){ float fr=(cell<0.36||cell>0.64||fract(h)<0.06)?1.0:0.0; c=fr>0.5?vec3(0.95):vec3(0.16,0.2,0.24)+0.12*smoothstep(3.0,7.2,mod(h,8.6)); }
      if(!sx&&vN.z>0.5&&abs(s+fw*0.18)<1.6&&h>0.9&&h<7.6) c=(abs(s+fw*0.18)>1.35||h>7.35)?vec3(0.95):vec3(0.32,0.2,0.14);  // front door
      diffuseColor.rgb=c; }`); };
  m.customProgramCacheKey=()=>'nbrfac'+LL.toFixed(1)+'_'+WW.toFixed(1)+'_'+H.toFixed(1);
  w.material=m; }
function scan(){ let n=0; RP.scene.traverse(o=>{ if(o.userData&&o.userData.nbr!==undefined){ const w=o.children.find(c=>c.isMesh&&c.geometry&&c.geometry.type==='BoxGeometry'&&c.geometry.parameters&&c.geometry.parameters.height>6); if(w){ facade(w); n++; } } }); if(n) RP.requestRender(); return n; }
let tries=0; const iv=setInterval(()=>{ if(scan()||++tries>20) clearInterval(iv); },3000);

// ---------- 3. X-ray inside the footprint follows the basement ----------
setTimeout(()=>{ const X=window.__xrayGrp, B=RP.base; if(!X||!B) return;
  const inner=new THREE.Group(), c=new THREE.Vector3(), bx=new THREE.Box3();
  X.children.slice().forEach(o=>{ if(o.isSprite) c.copy(o.position); else { if(!o.geometry) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); bx.getCenter(c); }
    if(c.x>-0.5&&c.x<38.6&&c.z>-0.6&&c.z<24.9&&c.y<1.5){ X.remove(o); inner.add(o); } });
  X.add(inner); const y0=B.position.y;
  RPX.onFrame(()=>{ const dy=B.position.y-y0; if(Math.abs(inner.position.y-dy)>1e-3) inner.position.y=dy; });
},2500);
});
})();

