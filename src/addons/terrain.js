/* ===== x/terrain.js ===== */
;(function(){
/* 12/8/26 Terrain from USGS 3DEP 1 m LiDAR (MA_ME_MA_QL2_UTM18, 2015 flight).
   The lot (±600 ft) and the ring to 0.55 mi were already 3DEP LiDAR heights (checked: within 0.5 ft of these tiles).
   This add-on does two things:
   1. Town hills: swaps the old 100 ft grid (decoded from colored map tiles, typically 8 ft off, 20 ft at the worst tenth)
      for a 50 ft grid straight from the LiDAR (p5/t3dem50.json, 2.8 MB). Computers and Graphics = High only; phones keep the old one.
   2. Relief that follows the sun: the ground's baked northwest hillshade is replaced by shading from LiDAR slopes, at
      1.7 ft per pixel on the lot (p5/relief-near.png), 5.7 ft on the ring (p5/relief-far.png) and 50 ft town-wide, lit from
      wherever the sun is (Sun & shade, Live sky). Stone walls, old roads, the river banks and the low back yard read better.
   Slope textures store dh/dx (R) and dh/dz (G) in world feet as 0.5 + slope x 0.5. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, T3=window.__T3;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto');
const HIGH=q==='high'||(q==='auto'&&!coarse), LOW=q==='battery';
const uL={value:new THREE.Vector3(-0.55,0.63,-0.55).normalize()}, uK={value:1};
const RELIEF_GLSL=`
{ vec2 ruv=(vRW.xz+uRHw)/(2.0*uRHw);
  if(ruv.x>0.0&&ruv.x<1.0&&ruv.y>0.0&&ruv.y<1.0){ vec2 g=(texture2D(uRel,ruv).rg-0.5)/0.5*uK;
    vec3 n=normalize(vec3(-g.x,1.0,-g.y)); float d=dot(n,uL)/max(uL.y,0.18);
    diffuseColor.rgb*=clamp(1.0+uAmt*(d-1.0),0.5,1.32); }
  else {
RELIEF_FALLBACK
  } }`;   // #include must start its own line or three.js leaves it unexpanded (12/8/26 fix)
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
// shade one ground material from a slope texture centered on the house; baked = the mesh's vertex colors hold the old hillshade
function relief(mat,tex,hw,amt,baked,tag){ if(!mat||mat.userData['rl'+tag]) return; mat.userData['rl'+tag]=1;
  chain(mat,sh=>{ Object.assign(sh.uniforms,{uRel:{value:tex},uRHw:{value:hw},uAmt:{value:amt},uL,uK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>','#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW; uniform sampler2D uRel; uniform float uRHw,uAmt,uK; uniform vec3 uL;')
      .replace('#include <color_fragment>',baked?RELIEF_GLSL.replace('RELIEF_FALLBACK','#include <color_fragment>'):'#include <color_fragment>\n'+RELIEF_GLSL.replace('RELIEF_FALLBACK','')); },'relief'+tag); RP.requestRender(); }
const ld=src=>new Promise(res=>new THREE.TextureLoader().load(src,t=>{ t.flipY=false; t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=4; t.needsUpdate=true; res(t); },undefined,()=>res(null)));
// town-wide slope texture from the 50 ft grid (computed here, 1 MB of GPU memory)
function townTex(j){ const bs=atob(j.b), u8=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u8[i]=bs.charCodeAt(i); const H=new Int16Array(u8.buffer), nx=j.nx, nz=j.nz, c=j.cell;
  const n=Math.max(nx,nz), D=new Uint8Array(n*n*4), x0=j.ext[0], z0=j.ext[2], W=n*c, h=(i,k)=>H[Math.min(nz-1,Math.max(0,k))*nx+Math.min(nx-1,Math.max(0,i))]/10;
  for(let k=0;k<n;k++) for(let i=0;i<n;i++){ const o=(k*n+i)*4; if(i>=nx||k>=nz){ D[o]=D[o+1]=128; D[o+3]=255; continue; }
    const gx=(h(i+1,k)-h(i-1,k))/(2*c), gz=(h(i,k+1)-h(i,k-1))/(2*c); D[o]=Math.max(0,Math.min(255,Math.round((0.5+gx*0.5)*255))); D[o+1]=Math.max(0,Math.min(255,Math.round((0.5+gz*0.5)*255))); D[o+2]=128; D[o+3]=255; }
  const t=new THREE.DataTexture(D,n,n,THREE.RGBAFormat); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearFilter; t.needsUpdate=true;
  return {t,hw:W/2,off:[x0+W/2,z0+W/2]}; }
// the town plane is not centered on the house, so its shader shifts by the grid's center
function reliefTown(mat,T){ if(!mat||mat.userData.rlT) return; mat.userData.rlT=1;
  chain(mat,sh=>{ Object.assign(sh.uniforms,{uRel:{value:T.t},uRHw:{value:T.hw},uROff:{value:new THREE.Vector2(...T.off)},uAmt:{value:1.0},uL,uK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>','#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW; uniform sampler2D uRel; uniform float uRHw,uAmt,uK; uniform vec3 uL; uniform vec2 uROff;')
      .replace('#include <map_fragment>','#include <map_fragment>\n'+RELIEF_GLSL.replace('vRW.xz+uRHw','vRW.xz-uROff+uRHw').replace('RELIEF_FALLBACK','')); },'reliefT'); RP.requestRender(); }

const ST={near:null,far:null,dem:null};
const _d=new THREE.Vector3();
RPX.onFrame(()=>{ const s=RP.sun; if(s){ _d.copy(s.position).sub(s.target.position); if(_d.lengthSq()>1e-6){ _d.normalize(); if(_d.y<0.05) _d.y=0.05; uL.value.copy(_d).normalize(); } }
  uK.value=RP.P2.on?RP.P2.k:0; });
async function go(){
  if(!LOW){ const [a,b]=await Promise.all([ld('p5/relief-near.png'),ld('p5/relief-far.png')]); ST.near=a; ST.far=b; }
  if(HIGH&&T3&&T3.reloadDEM){ try{ const r=await fetch('p5/t3dem50.json'); if(r.ok){ const j=await r.json(); T3.reloadDEM(j); ST.dem=j; if(!LOW) ST.town=townTex(j); } }catch(e){ console.warn('terrain',e); } }
  let n=0; const t=setInterval(()=>{ n++; const tn=RP.tNear;   // the far ring mesh is the near mesh's sibling
    const far=tn&&tn.parent?tn.parent.children.find(m=>m!==tn&&m.isMesh&&m.geometry&&m.geometry.userData&&m.geometry.userData.M&&m.geometry.userData.M.hw>1000):null;
    if(tn&&tn.material.userData.gp&&ST.near) relief(tn.material,ST.near,660,1.1,true,'N');
    if(far&&far.material.userData.gp&&ST.far) relief(far.material,ST.far,2900,1.1,true,'F');
    if(ST.town&&T3.tmat) reliefTown(T3.tmat,ST.town);
    const done=(!ST.near||(tn&&tn.material.userData.rlN))&&(!ST.far||(far&&far.material.userData.rlF))&&(!ST.town||T3.tmat.userData.rlT);
    if(done||n>120) clearInterval(t); },500); }
go();
});

})();

