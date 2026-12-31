/* ===== x/tiles.js ===== */
;(function(){
/* 12/9/26 Aerial 2025 out to 20 miles, sharp at every zoom.
   Replaces the single 4096 px town photo (about 4 m per pixel) with a quadtree of 512 px tiles (a/index.json, packed in image sheets a/s/*.webp):
   levels 0-5 everywhere in the 20 mile circle (down to 4 m per pixel), 6 within 4 miles (2 m), 7 within 1.5 miles (1 m),
   8 within 0.6 miles (0.5 m). Massachusetts: MassGIS spring 2025 15 cm orthos. Connecticut and gaps: Sentinel-2,
   1 April 2025 (10 m), color matched to the MassGIS photos. Heights: the town LiDAR grid, then USGS 1 arc-second
   (a/dem20.json) out to 20 miles. Only tiles near the view load; a capped cache disposes the rest.
   Active when the town map is Aerial 2025.
   12/9/26 USGS topo uses the same scheme (tp/, 8x8-tile sheets from level 4 to stay under the 512-file limit, levels 0-6, 2 m within 4 miles): MassGIS 1:25,000 scans for Massachusetts,
   USGS historical 1:24,000 GeoTIFFs (1953-84 editions) for Connecticut and the state-line strip, shifted from NAD27 by an
   offset measured against the MassGIS scans (pipeline: site-model-src/pipeline/topo.py, pack.py).
   Other town maps keep the old single image. */
RPX.ready(RP=>{
const T3=window.__T3; if(!T3||!T3.patchTown) return;
const THREE=RP.THREE, LS=RPX.LS;
const coarse=matchMedia('(pointer: coarse)').matches||(RP.PHONE&&RP.PHONE.matches);
const CAP=coarse?60:160, SEG=16, PX=512;
let D20=null, dOK=false, H=105600;
function dec(j){ const bs=atob(j.b), u=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u[i]=bs.charCodeAt(i); return Object.assign(j,{h:new Int16Array(u.buffer)}); }
function d20(x,z){ const D=D20; let fx=(x-D.ext[0])/D.cell, fz=(z-D.ext[2])/D.cell; fx=Math.min(D.nx-1.001,Math.max(0,fx)); fz=Math.min(D.nz-1.001,Math.max(0,fz));
  const i=fx|0, j=fz|0, tx=fx-i, tz=fz-j, n=D.nx, A=D.h; return ((A[j*n+i]*(1-tx)+A[j*n+i+1]*tx)*(1-tz)+(A[(j+1)*n+i]*(1-tx)+A[(j+1)*n+i+1]*tx)*tz)/10; }
// town LiDAR inside its grid, 1 arc-second outside, blended over the last 2000 ft so there is no step
function hgt(x,z){ const D=T3.DEM; if(!D20) return D&&D.ok?T3.demAt(x,z):0; if(!D||!D.ok) return d20(x,z);
  const e=D.e, w=Math.min(x-e[0],e[1]-x,z-e[2],e[3]-z); if(w<=0) return d20(x,z); const t=Math.min(1,w/2000); return t*T3.demAt(x,z)+(1-t)*d20(x,z); }
function geo(L,i,j,k){ const S=2*H/2**L, x0=-H+i*S, z0=-H+j*S, g=new THREE.PlaneGeometry(S,S,SEG,SEG); g.rotateX(-Math.PI/2);
  const p=g.attributes.position, cx=x0+S/2, cz=z0+S/2;
  for(let v=0;v<p.count;v++){ const x=p.getX(v)+cx, z=p.getZ(v)+cz; p.setY(v,k?hgt(x,z)*k-2.5-L*0.02:-10-L*0.02); }
  p.needsUpdate=true; g.computeBoundingSphere(); return {g,cx,cz}; }
const cam=new THREE.Vector3(), fr=new THREE.Frustum(), pm=new THREE.Matrix4(), box=new THREE.Box3();
// one tile set per town map: dir holds index.json and s/*.webp sheets
function TileSet(dir){
const G=new THREE.Group(); G.visible=false; RP.scene.add(G);   // no group renderOrder: it would sort the tiles ahead of the sky dome, which then paints over them
const have=new Map(), SH=new Map(), cache=new Map();   // cache: key -> {mesh, tex, ready, used, kV, L, i, j}
// image sheets: one per level for 0-3, then 4x4 (aerial) or 8x8 (topo) blocks of 512 px tiles; recent decoded sheets stay cached
const DETAIL=coarse?2.2:1.25;   // screen pixels per map pixel before finer tiles are fetched; phones pack 2.6 or more real pixels into each, so a step coarser looks the same
const BUDGET=(coarse?16:48)*1048576;   // decoded sheet pixels kept for reuse (a 4096 px sheet is 16 M)
const sheet=n=>{ let e=SH.get(n); if(!e){ e={px:0,p:null}; e.p=fetch(dir+'/s/'+n+'.webp').then(r=>{ if(!r.ok) throw 0; return r.blob(); }).then(b=>createImageBitmap(b)).then(bm=>{ e.px=bm.width*bm.height; trim(); return bm; }).catch(x=>{ SH.delete(n); throw x; }); }
  SH.delete(n); SH.set(n,e); return e.p; };
function trim(){ let t=0; for(const e of SH.values()) t+=e.px; for(const [k,e] of SH){ if(t<=BUDGET||SH.size<=1) break; SH.delete(k); t-=e.px; e.p.then(bm=>bm.close&&bm.close()).catch(()=>{}); } }
function tile(L,i,j){ const key=L+'/'+j+'/'+i; let c=cache.get(key); if(c) return c;
  const k=T3.kT(), {g,cx,cz}=geo(L,i,j,k);
  const m=T3.patchTown(new THREE.MeshBasicMaterial({fog:true,polygonOffset:true,polygonOffsetFactor:-L,polygonOffsetUnits:-L*2}));
  // keep real shadows: the town patch turns near-black pixels grey, which only suits the old image's no-data holes
  const ob=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{ ob.call(m,sh,r); sh.fragmentShader=sh.fragmentShader.replace(/\n if\(max\(diffuseColor\.r[^\n]*/,''); }; m.customProgramCacheKey=()=>'tiles';
  const mesh=new THREE.Mesh(g,m); mesh.position.set(cx,0,cz); mesh.renderOrder=-10+L*0.01; mesh.frustumCulled=true; mesh.visible=false; mesh.raycast=()=>{};
  c={mesh,ready:false,used:0,kV:k,L,i,j}; cache.set(key,c); G.add(mesh);
  const r=have.get(L+'/'+j+'/'+i);
  if(!r){ c.failed=true; return c; }
  sheet(r[2]).then(bm=>{ const cv=document.createElement('canvas'); cv.width=cv.height=PX; cv.getContext('2d').drawImage(bm,r[3]*PX,r[4]*PX,PX,PX,0,0,PX,PX);
    const t=new THREE.CanvasTexture(cv); if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace; else t.encoding=THREE.sRGBEncoding;
    t.anisotropy=RP.renderer.capabilities.getMaxAnisotropy(); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    m.map=t; m.needsUpdate=true; c.tex=t; c.ready=true; RP.requestRender(); }).catch(()=>{ c.failed=true; });
  return c; }
function drop(){ if(cache.size<=CAP) return; const a=[...cache.entries()].filter(([,c])=>c.L>2&&!c.mesh.visible).sort((x,y)=>x[1].used-y[1].used);
  for(const [key,c] of a.slice(0,cache.size-CAP)){ G.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); c.tex&&c.tex.dispose(); cache.delete(key); } }
let frame=0;
function update(){ frame++; const C=RP.camera; C.updateMatrixWorld(); pm.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse); fr.setFromProjectionMatrix(pm); cam.copy(C.position);
  const k=T3.kT(), fov=C.fov*Math.PI/180, hpx=RP.renderer.domElement.clientHeight||800, want=[];
  (function walk(L,i,j){ const S=2*H/2**L, x0=-H+i*S, z0=-H+j*S;
    box.min.set(x0,-500,z0); box.max.set(x0+S,2000,z0+S); if(!fr.intersectsBox(box)) return;
    const dx=Math.max(x0-cam.x,0,cam.x-(x0+S)), dz=Math.max(z0-cam.z,0,cam.z-(z0+S)), dist=Math.max(1,Math.hypot(dx,dz,cam.y-(k?hgt(cam.x,cam.z)*k:0)));
    const texel=S/PX, onScreen=texel/(2*dist*Math.tan(fov/2)/hpx);   // screen pixels per texel
    const kids=[[2*i,2*j],[2*i+1,2*j],[2*i,2*j+1],[2*i+1,2*j+1]].filter(([a,b])=>have.has((L+1)+'/'+b+'/'+a));
    if(onScreen>DETAIL&&kids.length===4){ kids.forEach(([a,b])=>walk(L+1,a,b)); return; }
    want.push([L,i,j]); })(0,0,0);
  const show=new Set();
  for(const [L,i,j] of want){ let l=L, a=i, b=j, c=tile(l,a,b); c.used=frame;
    // while it loads, show the closest parent we already have; ask only for the small top sheets, not every level in between
    while(!c.ready&&l>0){ l--; a>>=1; b>>=1; const p=cache.get(l+'/'+b+'/'+a); if(p||l<2||c.failed){ c=p||tile(l,a,b); c.used=frame; } }
    if(c.ready) show.add(c); }
  for(const c of cache.values()){ const on=show.has(c); if(on&&c.kV!==k){ c.mesh.geometry.dispose(); c.mesh.geometry=geo(c.L,c.i,c.j,k).g; c.kV=k; } c.mesh.visible=on; }
  drop(); }
fetch(dir+'/index.json').then(r=>r.json()).then(ix=>{ for(const L in ix.lv) for(const r of ix.lv[L]) have.set(L+'/'+r[1]+'/'+r[0],r); RP.requestRender(); }).catch(e=>console.warn('tiles',dir,e));
return {G, ready:()=>dOK&&have.size>0, update}; }
// town map key -> tile set; the old town image and its near-view drape step aside while one is on
const SETS={aerial:TileSet('a'), topo79:TileSet('tp')};
// Flood zones over the tiles: the old town image baked FEMA in, the tiles need their own drape (p4/fema.webp over the town map extent, transparent outside zones)
let FL=null, flK=null;
function flood(on){ const cb=document.getElementById('t3-flood'); on=on&&cb&&cb.checked;
  if(!on){ if(FL) FL.visible=false; return; }
  if(!FL){ const e=T3.T3D.ext, w=e[1]-e[0], d=e[3]-e[2], g=new THREE.PlaneGeometry(w,d,200,200); g.rotateX(-Math.PI/2);
    const t=new THREE.Texture(); fetch('p4/fema.webp').then(r=>r.blob()).then(b=>createImageBitmap(b,{imageOrientation:'flipY'})).then(bm=>{ t.image=bm; t.flipY=false; t.needsUpdate=true; RP.requestRender(); }).catch(e=>console.warn('flood',e)); if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace; else t.encoding=THREE.sRGBEncoding;
    t.anisotropy=RP.renderer.capabilities.getMaxAnisotropy();
    const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.5,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-24});
    // skip the lot ring, which has its own flood drape
    m.onBeforeCompile=sh=>{ sh.uniforms.uHole=T3.U.hole;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFw=(modelMatrix*vec4(position,1.0)).xz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFw; uniform float uHole;').replace('void main() {','void main() {\n if(uHole>0.0&&abs(vFw.x)<uHole&&abs(vFw.y)<uHole) discard;'); };
    m.customProgramCacheKey=()=>'tflood';
    FL=new THREE.Mesh(g,m); FL.position.set((e[0]+e[1])/2,0,(e[2]+e[3])/2); FL.renderOrder=-9; FL.frustumCulled=false; FL.raycast=()=>{}; RP.scene.add(FL); }
  const k=T3.kT(); if(flK!==k){ flK=k; const p=FL.geometry.attributes.position, cw=FL.geometry.parameters.width/200, cd=FL.geometry.parameters.height/200; for(let v=0;v<p.count;v++){ const x=p.getX(v)+FL.position.x, z=p.getZ(v)+FL.position.z; let h=-1e9; if(k){ for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) h=Math.max(h,hgt(x+a*cw*0.5,z+b*cd*0.5)); } p.setY(v,k?h*k+5:-9); } p.needsUpdate=true; }   // 12/10/26: each vertex takes the highest ground within half a cell, plus 5 ft, so the sheet never dips under the tiles (that dip striped the flood shading)
  FL.visible=true; }
RPX.onFrame(()=>{ const tk=T3.getTk(); let any=false;
  for(const k in SETS){ const S=SETS[k], on=tk===k&&S.ready(); any=any||on;
    if(on){ T3.town.visible=false; if(T3.dmesh) T3.dmesh.visible=false; try{ S.update(); }catch(e){ console.warn('tiles',e); } } S.G.visible=on; }
  try{ flood(any); }catch(e){ console.warn('flood',e); } });
fetch('a/dem20.json').then(r=>r.ok?r.json():null).then(d=>{ if(d) D20=dec(d); }).catch(()=>{}).then(()=>{ dOK=true; RP.requestRender(); });
// let the view travel the whole 20 miles
if(T3.T3D) T3.T3D.rext=[-H,H,-H,H];
RP.controls.maxDistance=Math.max(RP.controls.maxDistance,160000);
});
})();

