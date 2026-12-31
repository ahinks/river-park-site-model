/* ===== x/look.js ===== */
;(function(){
/* 12/8/26 Look: closer-up realism, mostly for walk mode.
   1. Ground detail: the 15 cm aerial is soft at eye level, so the near terrain gets three layers of tiling noise that fade out by
      about 220 ft from the camera (orbit views are far enough away that nothing changes there).
   2. Grass: instanced tufts around you while walking, colored from the aerial under each tuft (so they match the lawn, follow
      the season tint and go dark at night), skipped where the photo is pavement, roof or water, and off the house, decks,
      pool, shed and driveway.
   3. Trees: lumpy multi-lobe crowns and tiered evergreens in place of the single blobs and cones, bare branches when the
      leaves are off, and a slow sway while walking. Same LiDAR positions, heights and picking as before.
   Graphics = Battery (or a phone in Auto) gets fewer tufts, low-poly crowns and no sway. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto');
const LOW=q==='battery'||(q==='auto'&&coarse), HIGH=q==='high'||(q==='auto'&&!coarse);
const uTime={value:0};
let s=11; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;

// ---------- shared: tileable noise texture (R coarse, G mid, B fine streaks) ----------
const DET=(()=>{ const N=256, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'), im=x.createImageData(N,N);
  const lat=(g,seed)=>{ let t=seed; const a=new Float32Array(g*g); for(let i=0;i<a.length;i++){ t=(t*16807)%2147483647; a[i]=t/2147483647; } return a; };
  const vn=(a,g,u,v)=>{ const fx=u*g, fy=v*g, i=Math.floor(fx), j=Math.floor(fy), tx=fx-i, ty=fy-j, sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty), I=k=>((k%g)+g)%g;
    const A=a[I(j)*g+I(i)], B=a[I(j)*g+I(i+1)], C=a[I(j+1)*g+I(i)], D=a[I(j+1)*g+I(i+1)]; return A+(B-A)*sx+(C-A)*sy+(A-B-C+D)*sx*sy; };
  const L=[[4,lat(4,3)],[8,lat(8,5)],[16,lat(16,7)],[32,lat(32,9)],[64,lat(64,13)]];
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const u=i/N, v=j/N;
    const r=0.5*vn(L[0][1],4,u,v)+0.3*vn(L[1][1],8,u,v)+0.2*vn(L[2][1],16,u,v);
    const g=0.55*vn(L[2][1],16,u,v)+0.45*vn(L[3][1],32,u,v);
    const b=0.6*vn(L[4][1],64,u,v)+0.4*vn(L[3][1],32,u*1,v*0.5+u*0.1);
    const k=(j*N+i)*4; im.data[k]=r*255; im.data[k+1]=g*255; im.data[k+2]=b*255; im.data[k+3]=255; }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=Math.min(8,RP.renderer.capabilities.getMaxAnisotropy()); return t; })();
const uDet={value:DET}, uDetK={value:1};
const DETAIL_GLSL=`
{ float dd=distance(vDW,cameraPosition), dk=uDetK*(1.0-smoothstep(45.0,220.0,dd));
  if(dk>0.001){ float n1=texture2D(uDet,vDW.xz/23.0).r, n2=texture2D(uDet,vDW.xz/6.1+0.37).g, n3=texture2D(uDet,vDW.xz/1.7+0.71).b;
    vec3 det=vec3((0.80+0.40*n1)*(0.88+0.24*n2)*(0.90+0.20*n3)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*det,dk); } }`;

// wrap an existing onBeforeCompile (the season / night patch) instead of replacing it
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag+'|'+(prev?prev.toString().length:0); mat.needsUpdate=true; }

// ---------- 1. ground detail on the near terrain ----------
function groundDetail(){ const m=RP.tNear&&RP.tNear.material; if(!m||m.userData.det) return !!(m&&m.userData.det); if(!m.userData.gp) return false;   // wait for the season patch
  m.userData.det=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,{uDet,uDetK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDW;').replace('#include <project_vertex>','#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDW; uniform sampler2D uDet; uniform float uDetK;').replace('#include <map_fragment>','#include <map_fragment>\n'+DETAIL_GLSL); },'det');
  RP.requestRender(); return true; }

// ---------- 2. grass tufts around you in walk mode ----------
const G={mesh:null,mask:null,mw:0,c:null,R:LOW?55:HIGH?100:75,N:LOW?9000:HIGH?42000:22000,failed:false};
function tuftGeo(){ const pos=[], col=[], B=LOW?5:8;
  for(let i=0;i<B;i++){ const a=rnd()*Math.PI*2, r=0.28*Math.sqrt(rnd()), x=Math.cos(a)*r, z=Math.sin(a)*r, h=0.75+0.5*rnd(), w=0.035+0.02*rnd(), ya=rnd()*Math.PI, lean=(rnd()-0.5)*0.35;
    const cx=Math.cos(ya)*w, cz=Math.sin(ya)*w, tx=x+Math.cos(a)*lean*h, tz=z+Math.sin(a)*lean*h;
    pos.push(x-cx,0,z-cz, x+cx,0,z+cz, tx,h,tz); col.push(0.55,0.55,0.55, 0.6,0.6,0.6, 1.18,1.18,1.18); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
// lawn mask from the color-infrared photo (same flight, same extent): live grass is bright red there; woods floor, pavement and roofs aren't
function grassMask(){ const img=RP.texCir&&RP.texCir.image; if(!img||!img.width) return false;
  try{ const W=1220, c=document.createElement('canvas'); c.width=c.height=W; const x=c.getContext('2d'); x.drawImage(img,0,0,W,W); const d=x.getImageData(0,0,W,W).data, M=new Uint8Array(W*W);
    for(let k=0;k<W*W;k++){ const r=d[k*4],g=d[k*4+1],b=d[k*4+2]; M[k]=r>95&&r>g*1.45&&r>b*1.25?1:0; }
    G.mask=M; G.mw=W; return true; }catch(e){ G.failed=true; return false; } }
const _v=new THREE.Vector3();
function blocked(x,z){ const p=RP.local.worldToLocal(_v.set(x,0,z)), u=p.x, v=p.z;
  if(u>-16.5&&u<41&&v>-3.5&&v<25) return true;                         // house, porch, chimney
  if(u>-3.6&&u<10.4&&v>-12.8&&v<0.5) return true;                       // rear deck
  if(u>40&&u<60&&v>-50&&v<-9) return Math.hypot(u-46.9,v+34.6)<15.5||(v>-21);   // pool and its deck
  if(u>33&&u<44.5&&v>-83&&v<-65.8) return true;                         // shed
  if(RP.inPoly(u,v,RP.Z.drive)) return true;                            // driveway
  return false; }
function grassBuild(cx,cz){ const m=G.mesh, M=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0), W=G.mw; let n=0;
  for(let i=0;i<G.N;i++){ const a=rnd()*Math.PI*2, r=G.R*Math.pow(rnd(),0.72), x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r;
    const px=Math.floor((x+610)/1220*W), pz=Math.floor((z+610)/1220*W); if(px<0||pz<0||px>=W||pz>=W||!G.mask[pz*W+px]) continue;
    if(blocked(x,z)) continue;
    const k=1+r/55, h=(0.32+0.2*rnd())*k; P.set(x,RP.TH(x,z)-0.04,z); Q.setFromAxisAngle(Y,rnd()*6.283); S.set(k,h,k); M.compose(P,Q,S); m.setMatrixAt(n++,M); }
  m.count=n; m.instanceMatrix.needsUpdate=true; G.c=[cx,cz]; RP.requestRender(); }
function grassInit(){ if(G.mesh||G.failed||!RP.tNear||!RP.texNear||!RP.texCir) return; if(!grassMask()) return;
  const mat=new THREE.MeshBasicMaterial({map:RP.texNear,vertexColors:true,side:THREE.DoubleSide});
  if(window.__T3&&window.__T3.patchGround) window.__T3.patchGround(mat);   // season tint, snow, night like the ground
  chain(mat,sh=>{ sh.uniforms.uTime=uTime;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]); float hh=position.y*position.y;
        transformed.x+=sin(uTime*1.8+ip.x*0.45+ip.z*0.21)*0.16*hh; transformed.z+=cos(uTime*1.3+ip.z*0.38+ip.x*0.1)*0.11*hh;`)
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+(RP.NEXT?'#ifdef USE_MAP\nvMapUv=vec2((instanceMatrix[3][0]+610.0)/1220.0,1.0-(instanceMatrix[3][2]+610.0)/1220.0);\n#endif':'#ifdef USE_UV\nvUv=vec2((instanceMatrix[3][0]+610.0)/1220.0,1.0-(instanceMatrix[3][2]+610.0)/1220.0);\n#endif'));
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vec3(0.93,1.07,0.86);'); },'grass');
  const m=new THREE.InstancedMesh(tuftGeo(),mat,G.N); m.count=0; m.frustumCulled=false; m.visible=false; m.renderOrder=-1; m.raycast=()=>{};
  RP.tNear.parent.add(m); G.mesh=m; }
function grassTick(){ if(!G.mesh) return; const on=RP.WALKING&&RP.tNear&&RP.tNear.visible&&RP.tNear.material.map===RP.texNear&&RP.P2.on&&RP.P2.k===1;
  G.mesh.visible=!!on; if(!on) return; const c=RP.camera.position; if(!G.c||Math.hypot(c.x-G.c[0],c.z-G.c[1])>G.R*0.28) grassBuild(c.x,c.z); }

// ---------- 3. trees ----------
function noisy(g,amt,seed){ const p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), n=Math.sin(x*12.9+y*78.2+z*37.7+seed)*43758.5453, f=1+amt*((n-Math.floor(n))-0.5)*2; p.setXYZ(i,x*f,y*f,z*f); } return g; }
function merge(parts){ let n=0; parts.forEach(g=>n+=g.attributes.position.count); const pos=new Float32Array(n*3), nor=new Float32Array(n*3), col=new Float32Array(n*3); let o=0;
  parts.forEach(g=>{ pos.set(g.attributes.position.array,o*3); nor.set(g.attributes.normal.array,o*3); col.set(g.attributes.color.array,o*3); o+=g.attributes.position.count; });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.computeBoundingSphere(); return g; }
// crown spans about y -1..1, radius 1 (the instance scale sets real size); soft normals and darker undersides read as foliage
function crownGeo(){ const det=LOW?0:1, L=[[0,0.1,0,0.62]]; for(let k=0;k<5;k++){ const a=k/5*Math.PI*2+rnd()*0.6, rr=0.42+0.12*rnd(); L.push([Math.cos(a)*0.46,-0.25+0.5*rnd(),Math.sin(a)*0.46,rr]); } L.push([0.08,0.52,-0.05,0.46]);
  const parts=L.map(([cx,cy,cz,r],i)=>{ const g=noisy(new THREE.IcosahedronGeometry(r,det),0.1,i*7.1).toNonIndexed(), p=g.attributes.position, nrm=new Float32Array(p.count*3), col=new Float32Array(p.count*3);
    for(let j=0;j<p.count;j++){ const x=p.getX(j)+cx, y=p.getY(j)+cy, z=p.getZ(j)+cz; p.setXYZ(j,x,y,z);
      const a=new THREE.Vector3(x-cx,y-cy,z-cz).normalize(), b=new THREE.Vector3(x,y,z).normalize(), nn=a.multiplyScalar(0.45).add(b.multiplyScalar(0.55)).normalize(); nrm.set([nn.x,nn.y,nn.z],j*3);
      const ao=0.68+0.4*Math.min(1,Math.max(0,(y+1)/2))+0.1*Math.min(1,Math.hypot(x,z)); col.set([ao,ao,ao],j*3); }
    g.setAttribute('normal',new THREE.BufferAttribute(nrm,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; });
  return merge(parts); }
// evergreen spans y -0.5..0.5, radius 1 at the base, in drooping tiers
function pineGeo(){ const T=LOW?3:5, parts=[];
  for(let i=0;i<T;i++){ const f=i/T, r=1.02*(1-f*0.78), h=0.42-f*0.12, base=-0.5+f*0.8, g=new THREE.ConeGeometry(r,h,LOW?7:10,1,true).toNonIndexed(), p=g.attributes.position, col=new Float32Array(p.count*3);
    g.rotateY(rnd()*3); for(let j=0;j<p.count;j++){ let y=p.getY(j)+base+h/2; const rr=Math.hypot(p.getX(j),p.getZ(j)); if(rr>r*0.9) y-=0.05; p.setY(j,y); const c=0.62+0.5*Math.min(1,(p.getY(j)-base)/h); col.set([c,c,c],j*3); }
    g.computeVertexNormals(); g.setAttribute('color',new THREE.BufferAttribute(col,3)); parts.push(g); }
  return merge(parts); }
// bare branches for leaf-off deciduous trees, in the crown's unit space
function branchGeo(){ const parts=[], up=new THREE.Vector3(0,1,0);
  const limb=(a,b,r0,r1)=>{ const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=B.clone().sub(A), L=d.length(), g=new THREE.CylinderGeometry(r1,r0,L,LOW?4:5,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,d.clone().normalize())); g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2); const n=g.toNonIndexed(); n.computeVertexNormals();
    const col=new Float32Array(n.attributes.position.count*3).fill(1); n.setAttribute('color',new THREE.BufferAttribute(col,3)); parts.push(n); };
  limb([0,-1.05,0],[0,0.2,0],0.07,0.035);
  for(let k=0;k<5;k++){ const a=k/5*Math.PI*2+rnd()*0.5, y0=-0.75+0.25*rnd(), e=[Math.cos(a)*0.82,0.15+0.5*rnd(),Math.sin(a)*0.82]; limb([0,y0,0],e,0.045,0.016);
    for(let t=0;t<2;t++){ const s0=[e[0]*0.55,y0+(e[1]-y0)*0.55,e[2]*0.55], b=a+(t?0.7:-0.7); limb(s0,[Math.cos(b)*0.75,e[1]+0.25,Math.sin(b)*0.75],0.022,0.008); } }
  limb([0,0.1,0],[0.1,0.85,0.05],0.03,0.01);
  return merge(parts); }
const TR={done:false,bare:null};
function windPatch(mat,amp,tag){ chain(mat,sh=>{ sh.uniforms.uTime=uTime;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  { vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]); float w=max(0.0,position.y+1.0)*0.5;
    transformed.x+=sin(uTime*0.9+ip.x*0.05+ip.z*0.031)*${amp}*w; transformed.z+=cos(uTime*0.67+ip.z*0.047)*${amp*0.8}*w; }
  #endif`); },tag); }
function trees(){ if(TR.done||!RP.iDec||!RP.iEv) return; TR.done=true;
  const iD=RP.iDec, iE=RP.iEv, oD=iD.geometry, oE=iE.geometry;
  iD.geometry=crownGeo(); iE.geometry=pineGeo(); oD.dispose(); oE.dispose();
  RP.decMat.vertexColors=true; RP.evMat.vertexColors=true;
  if(!LOW){ windPatch(RP.decMat,0.03,'wd'); windPatch(RP.evMat,0.02,'we'); }
  RP.decMat.needsUpdate=true; RP.evMat.needsUpdate=true;
  const bm=new THREE.MeshLambertMaterial({color:0x6a5a4c}); if(!LOW) windPatch(bm,0.03,'wb');
  const b=new THREE.InstancedMesh(branchGeo(),bm,iD.count); b.instanceMatrix=iD.instanceMatrix; b.frustumCulled=false; b.castShadow=true; b.receiveShadow=true; b.raycast=()=>{}; b.visible=false;
  RP.treeGrp.add(b); TR.bare=b; RP.requestRender(); }
function treeTick(){ if(!TR.bare) return; const off=!!RP.P2.leafOff; TR.bare.visible=off;
  if(off&&RP.decMat.opacity>0.3){ RP.decMat.opacity=0.24; } }

// ---------- wiring ----------
RPX.onFrame(()=>{ uTime.value=performance.now()/1000; grassTick(); treeTick(); });
let tries=0; const boot=setInterval(()=>{ tries++; try{ const gd=groundDetail(); trees(); if(RP.P2.ready&&RP.texCir&&RP.texCir.image&&RP.texCir.image.width) grassInit(); if((gd&&TR.done&&(G.mesh||G.failed))||tries>120) clearInterval(boot); }catch(e){ console.warn('look',e); clearInterval(boot); } },500);
// keep things moving while you walk, on computers only (phones save battery)
if(!LOW) setInterval(()=>{ if(RP.WALKING&&!document.hidden) RP.requestRender(); },40);
});

})();

