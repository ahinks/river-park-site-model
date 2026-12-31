/* ===== x/yard-finish.js ===== */
;(function(){
/* 12/24/26 The yard up close.
   1. Turf: inside the lot the 6 in. photo pixels turn to mush near the ground, so the lawn gets clumps, blades and small tone
      shifts that hold from about 10 to 300 ft. The photo still sets the color.
   2. Shrubs under the front windows. Their spots and kind are a guess, there to ground the house; not a record of what grows there.
   3. The trees on this lot, from the LiDAR, stay up when the Trees layer is off. The removed front-yard trees stay out. */
RPX.ready(RP=>{
const THREE=RP.THREE, L=RP.local, X=window.__T3, SNOW=X&&X.U?X.U.snow:{value:0}, NIGHT=X&&X.U?X.U.night:{value:0};

// ---------- 1. turf ----------
const uTInv={value:new THREE.Matrix4()}; L.updateMatrixWorld(true); uTInv.value.copy(L.matrixWorld).invert();
const TURF=`
{ vec2 q=(uTInv*vec4(vDW,1.0)).xz; vec2 e=min(q-vec2(-79.0,-124.0),vec2(73.0,76.0)-q); float inL=smoothstep(-2.0,6.0,min(e.x,e.y));
  float d=distance(vDW,cameraPosition), k=inL*(1.0-smoothstep(150.0,330.0,d))*(1.0-uTSnow)*(1.0-gdPave);
  vec3 c=diffuseColor.rgb; float lum=dot(c,vec3(0.3,0.59,0.11)); k*=smoothstep(0.012,0.05,lum);
  if(k>0.001){ vec2 p=vDW.xz; float near=1.0-smoothstep(35.0,110.0,d);
    float a=gN(p*0.22+3.0), b=gN(p*0.75+gN(p*0.4)*1.6), s=gN(vec2(p.x*2.6+b*1.5,p.y*2.1)), f=gN(vec2(p.x*9.0+s*2.0,p.y*5.5));
    vec3 turf=mix(vec3(0.105,0.135,0.045),vec3(0.185,0.185,0.075),smoothstep(0.25,0.8,a*0.6+b*0.4))*clamp(lum/0.15,0.0,1.5);
    vec3 o=mix(c,turf,0.42); o*=(0.80+0.24*b+0.18*s)*mix(1.0,0.74+0.52*f,near); diffuseColor.rgb=mix(c,o,k); } }`;
function turf(){ const m=RP.tNear&&RP.tNear.material; if(!m||!m.userData.lawn) return false; if(m.userData.turf) return true; m.userData.turf=1;
  const prev=m.onBeforeCompile, pk=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=(sh,r)=>{ prev.call(m,sh,r); Object.assign(sh.uniforms,{uTInv,uTSnow:SNOW,uTOn});
    // after the lawn patch and the surface sorting, before the survey grid and snow
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform mat4 uTInv; uniform float uTSnow,uTOn;').replace('#include <color_fragment>','#include <color_fragment>\nif(uTOn>0.5)'+TURF); };
  m.customProgramCacheKey=()=>pk()+'|turf'; m.needsUpdate=true; RP.requestRender(); return true; }
const uTOn={value:1}; let n=0; const iv=setInterval(()=>{ if(turf()||++n>120) clearInterval(iv); },500);
RPX.onFrame(()=>{ if(RP.tNear) uTOn.value=RP.tNear.material.map===RP.texNear?1:0; });   // the old maps are left alone

// ---------- 2. shrubs ----------
const site=new THREE.Group(); site.userData.noFade=true; RP.site.add(site);
let seed=23; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function shrubGeo(){ const parts=[]; for(let i=0;i<7;i++){ const g=new THREE.IcosahedronGeometry(0.5+0.18*rnd(),2), a=i/7*6.283, r=i?0.42:0; const P=g.attributes.position;
    for(let k=0;k<P.count;k++){ const x=P.getX(k),y=P.getY(k),z=P.getZ(k), j=1+0.10*Math.sin(x*17+y*11)*Math.sin(z*19+y*7); P.setXYZ(k,x*j+Math.cos(a)*r,y*j*0.9+0.42+(i?0:0.16),z*j+Math.sin(a)*r); }
    parts.push(g.index?g.toNonIndexed():g); }
  const pos=[], col=[]; parts.forEach(g=>{ const P=g.attributes.position; for(let k=0;k<P.count;k++){ const y=P.getY(k), c=(0.45+0.6*Math.min(1,Math.max(0,y)))*(0.85+0.3*rnd()); pos.push(P.getX(k),y,P.getZ(k)); col.push(c,c,c); } g.dispose(); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
const spots=[[1.6,2.0],[4.4,1.6],[7.4,1.75],[10.4,1.6],[13.6,1.9],[24.4,1.9],[27.2,1.6],[30.3,1.75],[33.3,1.6],[36.4,2.0]];
const shrubMat=new THREE.MeshLambertMaterial({color:0x4c6a35,vertexColors:true}), shrubs=new THREE.InstancedMesh(shrubGeo(),shrubMat,spots.length);
shrubs.castShadow=shrubs.receiveShadow=true; shrubs.raycast=()=>{}; shrubs.frustumCulled=false; site.add(shrubs);
// a mulch bed under them, following the ground
const bedMat=new THREE.MeshLambertMaterial({color:0x6b3426});   // red brown bark mulch
[[0.2,15.4],[22.4,37.9]].forEach(([u0,u1])=>{ const N=24, pos=[], idx=[]; for(let i=0;i<=N;i++){ const u=u0+(u1-u0)*i/N, w=2.9+0.35*Math.sin(u*1.3)+0.2*Math.sin(u*3.1); [24.3,24.3+w*Math.min(1,Math.min(i,N-i)*0.5+0.35)].forEach(v=>{ const p=L.localToWorld(new THREE.Vector3(u,0,v)); pos.push(p.x,RP.TH(p.x,p.z)+0.12,p.z); }); }
  for(let i=0;i<N;i++){ const a=i*2; idx.push(a,a+1,a+2,a+2,a+1,a+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N3=g.attributes.normal; for(let i=0;i<N3.count;i++) if(N3.getY(i)<0) N3.setXYZ(i,-N3.getX(i),-N3.getY(i),-N3.getZ(i));
  const o=new THREE.Mesh(g,bedMat); bedMat.side=THREE.DoubleSide; o.receiveShadow=true; o.raycast=()=>{}; site.add(o); });
function place(){ const m=new THREE.Matrix4(), q=new THREE.Quaternion(), s=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0); seed=91;
  spots.forEach(([u,r],i)=>{ const p=L.localToWorld(new THREE.Vector3(u,0,24.4+1.45+0.25*rnd())); p.y=RP.TH(p.x,p.z)-0.1; q.setFromAxisAngle(Y,rnd()*6.28); s.set(r*1.0,r*(0.92+0.2*rnd()),r*1.0); m.compose(p,q,s); shrubs.setMatrixAt(i,m); const c=0.88+0.24*rnd(); shrubs.setColorAt(i,new THREE.Color(c,c,c*0.95)); });
  shrubs.instanceMatrix.needsUpdate=true; if(shrubs.instanceColor) shrubs.instanceColor.needsUpdate=true; }
place();
const green=new THREE.Color(0x4c6a35), white=new THREE.Color(0xe8edf0);
RPX.onFrame(()=>{ shrubMat.color.copy(green).lerp(white,Math.min(0.65,SNOW.value*0.65)).multiplyScalar(1-0.55*NIGHT.value); });

// ---------- 3. this lot's own trees ----------
// The photo was taken with the leaves off, so they stand bare like the woods around them; summer and fall add the crowns.
function bareTree(){ const pos=[], nor=[], A=new THREE.Vector3(), B=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  const limb=(a,dir,len,r0,r1,sides)=>{ const b=a.clone().addScaledVector(dir,len); A.crossVectors(dir,Math.abs(dir.y)>0.95?new THREE.Vector3(1,0,0):up).normalize(); B.crossVectors(dir,A).normalize();
    const ring=(c,r,k)=>{ const t=k/sides*Math.PI*2, n=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)); return [c.clone().addScaledVector(n,r),n]; };
    for(let k=0;k<sides;k++){ const [p0,n0]=ring(a,r0,k),[p1,n1]=ring(a,r0,k+1),[p2,n2]=ring(b,r1,k),[p3,n3]=ring(b,r1,k+1); [[p0,n0],[p2,n2],[p1,n1],[p1,n1],[p2,n2],[p3,n3]].forEach(([p,n])=>{ pos.push(p.x,p.y,p.z); nor.push(n.x,n.y,n.z); }); } return b; };
  const grow=(a,dir,len,r,depth)=>{ let p=a, d=dir.clone(); const seg=depth>2?3:2; for(let i=0;i<seg;i++){ const r1=r*(1-0.26/seg*1.4); p=limb(p,d,len/seg,r,r1,depth>2?7:depth>1?5:3); r=r1; d.add(new THREE.Vector3((rnd()-0.5)*0.22,0.05,(rnd()-0.5)*0.22)).normalize();
      if(depth>0&&(i>0||depth<3)){ const n=depth>2?2:1, a0=rnd()*6.28; for(let k=0;k<n;k++){ const t=a0+k*2.6, s=new THREE.Vector3(Math.cos(t),0.75+0.5*rnd(),Math.sin(t)).normalize(); grow(p,s.lerp(d,0.35).normalize(),len*(0.5+0.18*rnd()),r*0.5,depth-1); } } }
    if(depth>0) for(let k=0;k<3;k++){ const t=rnd()*6.28, s=new THREE.Vector3(Math.cos(t)*0.6,0.9,Math.sin(t)*0.6).normalize(); grow(p,s.lerp(d,0.4).normalize(),len*(0.48+0.2*rnd()),r*0.62,depth-1); } };
  grow(new THREE.Vector3(0,-0.01,0),new THREE.Vector3(0,1,0),0.52,0.0125,4);
  let top=0, wide=0; for(let i=0;i<pos.length;i+=3){ top=Math.max(top,pos[i+1]); wide=Math.max(wide,Math.hypot(pos[i],pos[i+2])); } for(let i=0;i<pos.length;i++) pos[i]/=top;
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.userData.wide=wide/top; return g; }
const barkMat=new THREE.MeshLambertMaterial({color:0x81766a}); seed=5; const forms=[bareTree(),bareTree(),bareTree()];
const bare=[], crowns=[]; let ver=-1; const leafy=()=>{ const r=document.querySelector('input[name="ds-season"]:checked'); return !!r&&/summer|fall/.test(r.value); };
function lotTrees(){ if(!RP.iDec||!RP.TREES.length) return; bare.concat(crowns).forEach(o=>site.remove(o)); bare.length=crowns.length=0;
  const inLot=t=>{ if(t.cut) return false; const p=L.worldToLocal(new THREE.Vector3(t.x,0,t.z)); return RP.inPoly(p.x,p.z,RP.Z.lot); }, m=new THREE.Matrix4(), c=new THREE.Color(), q=new THREE.Quaternion(), T=RP.TREES.filter(t=>inLot(t)&&!t.ev);
  forms.forEach((g,f)=>{ const list=T.filter((t,i)=>i%3===f); if(!list.length) return; const o=new THREE.InstancedMesh(g,barkMat,list.length);
    list.forEach((t,j)=>{ const w=Math.max(t.h*0.55,Math.min(t.h*0.95,Math.max(6,t.r)/g.userData.wide)); q.setFromAxisAngle(new THREE.Vector3(0,1,0),t.i*2.4); m.compose(new THREE.Vector3(t.x,RP.TH(t.x,t.z)-0.2,t.z),q,new THREE.Vector3(w,t.h,w)); o.setMatrixAt(j,m); }); bare.push(o); });
  [[RP.iDec,RP.decIdx],[RP.iEv,RP.evIdx]].forEach(([src,list])=>{ const k=[]; list.forEach((t,i)=>{ if(inLot(t)) k.push(i); }); if(!k.length) return;
    const o=new THREE.InstancedMesh(src.geometry,src.material,k.length); k.forEach((i,j)=>{ src.getMatrixAt(i,m); o.setMatrixAt(j,m); if(src.instanceColor){ src.getColorAt(i,c); o.setColorAt(j,c); } }); crowns.push(o); });
  bare.concat(crowns).forEach(o=>{ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; o.raycast=()=>{}; site.add(o); }); }
RPX.onFrame(()=>{ if(RP.P2.ver!==ver&&RP.iDec){ ver=RP.P2.ver; place(); setTimeout(()=>{ lotTrees(); RP.requestRender(); },400); }
  const eras=RP.tNear&&RP.tNear.material.map!==RP.texNear, v=!RP.treeGrp.visible&&!eras, lf=v&&leafy(); bare.forEach(o=>{ o.visible=v; }); crowns.forEach(o=>{ o.visible=lf; });
  barkMat.color.set(0x81766a).multiplyScalar(1-0.6*NIGHT.value); });
// ---------- 4. the pool cover: on from October to April, or whenever fall or winter is picked, off for summer ----------
let cov=null; RPX.onFrame(()=>{ const r=document.querySelector('input[name="ds-season"]:checked'), s=r?r.value:'', m=new Date().getMonth(), on=s==='summer'?false:s==='fall'||s==='winter'?true:m>8||m<4; if(on===cov) return; cov=on; RP.poolCover.visible=on; window.__shadowDirty&&window.__shadowDirty(); RP.requestRender(); });
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});

})();
