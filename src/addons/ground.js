/* ===== x/ground.js ===== */
;(function(){
/* 12/10/26 Ground, water and seasons. Everything is made in the shader or from data already in the page (no image files).
   1. Ground near the house: the aerial is sorted by color into lawn (green or dormant tan), pavement (dark gray) and gravel or concrete
      (light gray), and each gets its own fine pattern: blades and a faint mowing stripe, asphalt grain, and pebbles.
      Fades out by about 450 ft from the camera, so the Lot and House views show it and the Site view is unchanged.
   2. Moving river: the MassDEP perennial stream line (the Scantic, about 300 ft away) gets a soft water ribbon with ripples
      that flow downhill. Downhill comes from the LiDAR ground at the two ends. It sits over the aerial, so where the mapped
      line and the photo disagree you may see the ribbon a little off the real channel.
   3. Seasons (Display > Season): Fall gives each leafy tree its own red, orange, gold or late-green color.
      Winter deepens the snow on the ground, keeps paved areas plowed and wet-dark, frosts the roof and evergreens,
      partly ices the river and adds falling snow near the camera.
   Reduced motion: the river and snow stay still. Graphics = Battery: fewer flakes, slower updates. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, X=window.__T3;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto'), LOW=q==='battery'||(q==='auto'&&coarse);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const U={time:{value:0},snow:X&&X.U?X.U.snow:{value:0},night:X&&X.U?X.U.night:{value:0},ice:{value:0}};
const season=()=>{ const r=document.querySelector('input[name="ds-season"]:checked'); return r?r.value:LS.get('rp-season','spring'); };
const NOISE=`float gH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y); }`;

// ---------- 1. ground surfaces ----------
const GRID=window.__gridU={uGrid:{value:0},uInvL:{value:new THREE.Matrix4()}};
const gridSync=()=>{ RP.local.updateMatrixWorld(true); GRID.uInvL.value.copy(RP.local.matrixWorld).invert(); }; gridSync(); setTimeout(gridSync,3000);
const SURF_PRE=`
float gdPave=0.0; vec3 gdRaw=diffuseColor.rgb;
{ vec3 c=diffuseColor.rgb; float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), sat=mx-mn, l=dot(c,vec3(0.299,0.587,0.114));
  float dd=distance(vDW,cameraPosition), k=1.0-smoothstep(120.0,450.0,dd);
  float gray=1.0-smoothstep(0.05,0.11,sat);
  float grass=(1.0-gray)*step(c.b,max(c.r,c.g))*smoothstep(0.08,0.16,l);   // green or dormant tan turf; not water, not pavement
  float asph=gray*(1.0-smoothstep(0.30,0.42,l))*smoothstep(0.10,0.16,l);
  float grav=gray*smoothstep(0.38,0.52,l);
  gdPave=max(asph,grav);
  if(k>0.001){ vec2 p=vDW.xz;
    float blade=gN(vec2(p.x*7.0+gN(p*0.9)*2.0,p.y*1.6))*0.6+gN(p*18.0)*0.4;
    float stripe=0.5+0.5*sin((p.x*0.62+p.y*0.78)*0.35);
    vec3 gcol=c*(0.82+0.32*blade)*(0.96+0.08*stripe);
    float grit=gN(p*22.0)*0.6+gN(p*61.0)*0.4;
    vec3 acol=c*(0.86+0.26*grit)*(0.97+0.06*gN(p*0.7));
    vec2 cell=floor(p*4.0), f=fract(p*4.0)-0.5; float r=gH(cell), peb=1.0-smoothstep(0.18,0.34+0.1*r,length(f+vec2(gH(cell+3.1),gH(cell+7.7))*0.3-0.15));
    vec3 vcol=c*(0.84+0.2*gN(p*9.0))+vec3(0.10,0.09,0.07)*peb*(r-0.35);
    vec3 o=c; o=mix(o,gcol,grass); o=mix(o,acol,asph); o=mix(o,vcol,grav);
    diffuseColor.rgb=mix(c,o,k); } }`;
const SURF_POST=`
if(uSnow>0.0){ vec3 wet=gdRaw*0.78*mix(vec3(1.0),vec3(0.24,0.28,0.42),uNight);
  diffuseColor.rgb=mix(diffuseColor.rgb,wet,gdPave*uSnow*0.8);
  float sp=step(0.985,gH(floor(vDW.xz*6.0)))*(1.0-gdPave)*uSnow*(1.0-uNight)*(1.0-smoothstep(40.0,160.0,distance(vDW,cameraPosition)));
  diffuseColor.rgb+=vec3(0.25)*sp; }
// 12/10/26 survey grid in the house's own frame: 10 ft lines, 50 ft majors, fading out past about 120 ft from the house
if(uGrid>0.0){ vec2 q=(uInvL*vec4(vDW,1.0)).xz, c=q-vec2(19.0,12.0); float rr=length(c), fade=uGrid*(1.0-smoothstep(70.0,160.0,rr))*(1.0-smoothstep(500.0,1400.0,distance(vDW,cameraPosition)));
  vec2 g1=abs(fract(q/10.0-0.5)-0.5)/fwidth(q/10.0), g5=abs(fract(q/50.0-0.5)-0.5)/fwidth(q/50.0);
  float l1=1.0-min(min(g1.x,g1.y),1.0), l5=1.0-min(min(g5.x,g5.y),1.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.93,1.0),(l1*0.07+l5*0.17)*fade); }`;
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
function ground(){ const m=RP.tNear&&RP.tNear.material; if(!m) return false; if(m.userData.surf) return true; if(!m.userData.det) return false;   // after the season and detail patches
  m.userData.surf=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,GRID); sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGrid; uniform mat4 uInvL;\n'+NOISE)
      .replace('#include <map_fragment>','#include <map_fragment>\n'+SURF_PRE).replace('#include <color_fragment>','#include <color_fragment>\n'+SURF_POST); },'surf');
  RP.requestRender(); return true; }

// ---------- 2. moving river ----------
const R={mesh:null,ver:-1,pts:null};
function riverBuild(){ const L=RP.GEO&&RP.GEO.stream; if(!L||!L.length||!RP.P2.ready) return false;
  RP.local.updateMatrixWorld(true); let pts=[];
  L.forEach(line=>{ for(let i=0;i<line.length-1;i++){ const a=line[i], b=line[i+1], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));
    for(let k=0;k<n;k++){ const t=k/n; pts.push(RP.local.localToWorld(new THREE.Vector3(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t))); } } });
  const e=L[L.length-1][L[L.length-1].length-1]; pts.push(RP.local.localToWorld(new THREE.Vector3(e[0],0,e[1])));
  if(RP.TH(pts[0].x,pts[0].z)<RP.TH(pts[pts.length-1].x,pts[pts.length-1].z)) pts.reverse();      // flow from the high end to the low end
  R.pts=pts; const n=pts.length, W=26, A=5, pos=new Float32Array(n*A*3), uv=new Float32Array(n*A*2), idx=[]; let s=0;
  for(let i=0;i<n;i++){ const p=pts[i], a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)], dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    if(i) s+=pts[i].distanceTo(pts[i-1]);
    for(let j=0;j<A;j++){ const f=j/(A-1)-0.5, k=i*A+j; pos[k*3]=p.x+nx*W*f; pos[k*3+2]=p.z+nz*W*f; uv[k*2]=s; uv[k*2+1]=f+0.5; } }
  for(let i=0;i<n-1;i++) for(let j=0;j<A-1;j++){ const a=i*A+j, b=a+1, c=a+A, d=c+1; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(idx);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uIce:U.ice,uNight:U.night},
    vertexShader:`varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec2 vUv; varying vec3 vW; uniform float uTime,uIce,uNight; ${NOISE}
      void main(){ float edge=smoothstep(0.0,0.3,vUv.y)*smoothstep(1.0,0.7,vUv.y), sp=mix(1.6,0.25,uIce);
        vec2 p=vec2(vUv.x-uTime*sp,(vUv.y-0.5)*26.0);
        float r=gN(p*vec2(0.16,0.34))*0.55+gN(p*vec2(0.55,1.1)+vec2(uTime*0.3,0.0))*0.3+gN(p*2.1)*0.15;
        vec3 c=mix(vec3(0.09,0.20,0.22),vec3(0.30,0.44,0.44),r); c+=vec3(0.55,0.6,0.58)*smoothstep(0.78,0.9,r)*(1.0-uIce);
        c=mix(c,vec3(0.80,0.86,0.90)*(0.9+0.1*gN(p*0.8)),uIce*smoothstep(0.1,0.45,abs(vUv.y-0.5)+0.25*gN(p*0.2)));
        c*=mix(vec3(1.0),vec3(0.24,0.28,0.42),uNight);
        gl_FragColor=vec4(c,edge*0.62); }`});
  const m=new THREE.Mesh(g,mat); m.renderOrder=-1; m.frustumCulled=false; m.raycast=()=>{}; RP.scene.add(m); R.mesh=m; return true; }
function riverDrape(){ if(!R.mesh||R.ver===RP.P2.ver) return; R.ver=RP.P2.ver; const P=R.mesh.geometry.attributes.position.array;
  for(let i=0;i<P.length;i+=3) P[i+1]=RP.TH(P[i],P[i+2])+0.35; R.mesh.geometry.attributes.position.needsUpdate=true; R.mesh.geometry.computeBoundingSphere(); }
function riverOn(){ const t=RP.tNear; return !!(R.mesh&&t&&t.visible&&RP.P2.on&&t.material.map===RP.texNear); }

// ---------- 3. seasons ----------
const F={orig:null,applied:''}, PAL=[[0.78,0.18,0.10],[0.86,0.36,0.08],[0.92,0.62,0.12],[0.80,0.70,0.18],[0.55,0.20,0.12],[0.42,0.52,0.18]];
const ROOF0=RP.roofMat.color.clone(), SNOWROOF=new THREE.Color(0xe9eef2), EVE=new THREE.Color(0x000000), EVW=new THREE.Color(0x2e3436);
function fall(on){ const m=RP.iDec; if(!m||!m.instanceColor) return; const a=m.instanceColor.array; if(!F.orig) F.orig=Float32Array.from(a);
  if(on){ let s=5; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<a.length/3;i++){ const c=PAL[Math.floor(rnd()*PAL.length)], v=0.85+0.3*rnd(); a[i*3]=c[0]*v*1.6; a[i*3+1]=c[1]*v*1.6; a[i*3+2]=c[2]*v*1.6; } }
  else a.set(F.orig);
  m.instanceColor.needsUpdate=true; }
const SN={pts:null};
function snowBuild(){ const N=LOW?900:2600, pos=new Float32Array(N*3); for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-0.5)*240; pos[i*3+1]=Math.random()*120; pos[i*3+2]=(Math.random()-0.5)*240; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  SN.pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:0.45,transparent:true,opacity:0.85,depthWrite:false}));
  SN.pts.frustumCulled=false; SN.pts.raycast=()=>{}; SN.pts.visible=false; RP.scene.add(SN.pts); }
function snowTick(dt){ if(!SN.pts||!SN.pts.visible) return; const P=SN.pts.geometry.attributes.position.array, c=RP.camera.position, t=U.time.value;
  for(let i=0;i<P.length;i+=3){ P[i+1]-=dt*3.2; P[i]+=Math.sin(t*0.8+i)*dt*0.6;
    if(P[i+1]<-60) P[i+1]+=120; }
  SN.pts.position.set(Math.floor(c.x/240)*240,c.y-60,Math.floor(c.z/240)*240);
  // wrap flakes into a 240 ft box centred on the camera
  const ox=c.x-SN.pts.position.x, oz=c.z-SN.pts.position.z;
  for(let i=0;i<P.length;i+=3){ if(P[i]-ox>120) P[i]-=240; else if(P[i]-ox<-120) P[i]+=240; if(P[i+2]-oz>120) P[i+2]-=240; else if(P[i+2]-oz<-120) P[i+2]+=240; }
  SN.pts.geometry.attributes.position.needsUpdate=true; }
function seasonTick(){ const s=season(), win=s==='winter';
  if(F.applied!==s&&RP.iDec&&RP.iDec.instanceColor){ fall(s==='fall'); F.applied=s; }
  if(s==='fall'&&RP.decMat.color.getHex()!==0xffffff){ RP.decMat.color.set(0xffffff); }
  if(win&&U.snow.value>0&&U.snow.value<0.85) U.snow.value=0.85;
  const rh=RP.roofMat.color.getHex(); if(win&&rh===ROOF0.getHex()) RP.roofMat.color.copy(SNOWROOF); else if(!win&&rh===SNOWROOF.getHex()) RP.roofMat.color.copy(ROOF0);
  if(RP.evMat.emissive){ const want=win?EVW:EVE; if(!RP.evMat.emissive.equals(want)) RP.evMat.emissive.copy(want); }
  U.ice.value=win?0.7:0;
  if(SN.pts) SN.pts.visible=win&&!still&&RP.camera.position.distanceTo(RP.controls.target)<4000; }

// ---------- wiring ----------
let last=performance.now();
RPX.onFrame(()=>{ const now=performance.now(), dt=Math.min(0.1,(now-last)/1000); last=now; if(!still) U.time.value=now/1000;
  seasonTick(); riverDrape(); if(R.mesh) R.mesh.visible=riverOn(); snowTick(dt); });
document.addEventListener('change',e=>{ if(e.target&&e.target.name==='ds-season') setTimeout(()=>{ F.applied=''; seasonTick(); RP.requestRender(); },60); });
let tries=0; const boot=setInterval(()=>{ tries++; try{ const g=ground(), r=R.mesh||riverBuild(); if(!SN.pts) snowBuild(); if((g&&r)||tries>160) clearInterval(boot); }catch(e){ console.warn('ground',e); clearInterval(boot); } },500);
// keep the water and snow moving while they're on screen (not with reduced motion, not in a hidden tab)
if(!still) setInterval(()=>{ if(document.hidden||(window.__active&&!window.__active())) return; const near=RP.camera.position.distanceTo(RP.controls.target)<3500;
  if((SN.pts&&SN.pts.visible)||(R.mesh&&R.mesh.visible&&near)) RP.requestRender(); },LOW?90:45);
});

})();

