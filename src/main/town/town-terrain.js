// ---------- town map under the model ----------
const geo=new THREE.PlaneGeometry(EXT[1]-EXT[0],EXT[3]-EXT[2]); geo.rotateX(-Math.PI/2);
const tmat=new THREE.MeshBasicMaterial({alphaTest:0.35,depthWrite:false,fog:true});
const town=new THREE.Mesh(geo,tmat); town.position.set(TC[0],-10,TC[1]); town.renderOrder=-10; town.visible=false; town.frustumCulled=false; scene.add(town);
// ---------- 12/4/26 town terrain: MassGIS LiDAR elevation (calibrated tiles) joined to the USGS LiDAR around the house ----------
const DEM={ok:false}, SEG={max:544}, U={hole:{value:0},tint:{value:new THREE.Vector3(1,1,1)},sat:{value:1},snow:{value:0},night:{value:0}};
const kT=()=>typeof P2==='object'&&P2.on?P2.k:0;
function demAt(x,z){ if(!DEM.ok) return 0; let fx=(x-DEM.e[0])/DEM.c, fz=(z-DEM.e[2])/DEM.c; fx=clamp(fx,0,DEM.nx-1.001); fz=clamp(fz,0,DEM.nz-1.001);
  const i=fx|0, j=fz|0, tx=fx-i, tz=fz-j, n=DEM.nx, H=DEM.h; return ((H[j*n+i]*(1-tx)+H[j*n+i+1]*tx)*(1-tz)+(H[(j+1)*n+i]*(1-tx)+H[(j+1)*n+i+1]*tx)*tz)/10; }
const SEASON_GLSL=`{ vec3 c=diffuseColor.rgb; float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(vec3(l),c,uSat)*uTint; c=mix(c,vec3(0.93,0.95,0.98)*(0.42+0.75*l),uSnow*(0.35+0.65*smoothstep(0.12,0.5,l))); c*=mix(vec3(1.0),vec3(0.24,0.28,0.42),uNight); diffuseColor.rgb=c; }`;
function patchTown(m){ if(m.userData.tp) return m; m.userData.tp=1; m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{uHole:U.hole,uTint:U.tint,uSat:U.sat,uSnow:U.snow,uNight:U.night});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTw=(modelMatrix*vec4(position,1.0)).xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTw; uniform float uHole,uSat,uSnow,uNight; uniform vec3 uTint;')
      .replace('void main() {','void main() {\n if(uHole>0.0&&abs(vTw.x)<uHole&&abs(vTw.y)<uHole) discard;').replace('#include <map_fragment>','#include <map_fragment>\n if(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))<0.035) diffuseColor.rgb=vec3(0.36,0.37,0.32);\n'+SEASON_GLSL); };
  m.needsUpdate=true; return m; }
function patchGround(m){ if(!m||m.userData.gp) return m; m.userData.gp=1; m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{uTint:U.tint,uSat:U.sat,uSnow:U.snow,uNight:U.night});
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSat,uSnow,uNight; uniform vec3 uTint;').replace('#include <map_fragment>','#include <map_fragment>\n'+SEASON_GLSL); };
  m.needsUpdate=true; return m; }
patchTown(tmat);
function heightsTo(g,cx,cz,off){ const p=g.attributes.position, k=kT(); for(let i=0;i<p.count;i++) p.setY(i,k?demAt(p.getX(i)+cx,p.getZ(i)+cz)*k+off:-10); p.needsUpdate=true; g.computeBoundingSphere(); }
function townGeom(e){ const w=e[1]-e[0], h=e[3]-e[2], c=DEM.ok?DEM.c:400, sx=Math.max(8,Math.min(SEG.max,Math.round(w/c))), sz=Math.max(8,Math.min(SEG.max,Math.round(h/c)));
  const g=new THREE.PlaneGeometry(w,h,sx,sz); g.rotateX(-Math.PI/2); heightsTo(g,(e[0]+e[1])/2,(e[2]+e[3])/2,-2.5); return g; }
function terrainRefresh(){ const k=kT(); U.hole.value=(typeof P2==='object'&&P2.ready&&P2.on)?2890:0; tmat.depthWrite=k>0; tmat.needsUpdate=true;
  const e=town.userData.ext; if(e){ heightsTo(town.geometry,(e[0]+e[1])/2,(e[2]+e[3])/2,-2.5); town.position.y=0; }
  if(dmesh.visible||DP.ready) heightsTo(dgeo,DP.cx,DP.cz,-2); drapeRR(); requestRender(); }
fetch('t3dem.json').then(r=>r.ok?r.json():null).then(j=>{ if(!j) return; const bs=atob(j.b), u8=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u8[i]=bs.charCodeAt(i);
  Object.assign(DEM,{h:new Int16Array(u8.buffer),e:j.ext,c:j.cell,nx:j.nx,nz:j.nz,ok:true});
  const e=town.userData.ext; if(e){ town.geometry.dispose(); town.geometry=townGeom(e); town.position.set((e[0]+e[1])/2,0,(e[2]+e[3])/2); } terrainRefresh(); }).catch(()=>{});
{ const _TH=TH; TH=function(x,z){ if(typeof P2==='object'&&P2.ready&&P2.on&&Math.abs(x)<MF.hw-10&&Math.abs(z)<MF.hw-10) return _TH(x,z); return DEM.ok?demAt(x,z)*kT():_TH(x,z); }; }

const TT={}; let tk='none';
const loadImg=src=>new Promise(res=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=src; });
const IMG={}; const img=src=>IMG[src]||(IMG[src]=loadImg(src));
let townSeq=0;
const LEXT=k=>{ const L=T3D.layers.find(l=>l[0]===k); return L&&L[3]||T3D.ext; };
// 12/8/26 phone speed pass: phones and Battery/Balanced-on-touch draw town maps at half size (4096 -> 2048 px, about 60 MB less GPU memory each) and keep only the one in use
const LOWMEM=(()=>{ let q='auto'; try{ q=localStorage.getItem('rp-q')||'auto'; }catch(e){} return q==='battery'||(q!=='high'&&(matchMedia('(pointer: coarse)').matches||innerWidth<=640)); })();
async function townTex(k,fl){ const id=k+(fl?'+f':''); if(TT[id]) return TT[id];
  const [a,b]=await Promise.all([img('p4/'+k+'.webp'), fl?img('p4/fema.webp'):null]); if(!a) return null;
  const sc=LOWMEM&&a.width>2048?2048/a.width:1, cv=document.createElement('canvas'); cv.width=Math.round(a.width*sc); cv.height=Math.round(a.height*sc); const g=cv.getContext('2d'); g.drawImage(a,0,0,cv.width,cv.height);
  if(b){ const e=LEXT(k), f=LEXT('fema'), sx=cv.width/(e[1]-e[0]), sz=cv.height/(e[3]-e[2]);
    g.globalAlpha=0.5; g.drawImage(b,(f[0]-e[0])*sx,(f[2]-e[2])*sz,(f[1]-f[0])*sx,(f[3]-f[2])*sz); }
  const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy(); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
  if(LOWMEM) Object.keys(TT).forEach(x=>{ TT[x].dispose(); delete TT[x]; });
  return TT[id]=t; }
const GMAP={aerial:'2025',bw90:'1990s',a1952:'1952'};
function setLotGround(k){ if(k==='none') return; const y=GMAP[k]||k; GYR.y=y;
  document.querySelectorAll('#gyears button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.y===y)));
  const L=T3D.layers.find(l=>l[0]===k); $('sat-yr').innerHTML=GYR.notes[y]||(L?L[1]:y);
  if(P2.ready&&$('l-sat').checked) p2Sat(true); }
async function setTown(k,lot){ tk=k; const s=++townSeq; try{ localStorage.setItem('rp-t3',k); }catch(_){}
  document.querySelectorAll('#t3-bg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)));
  const L=T3D.layers.find(l=>l[0]===k); $('t3-cred').innerHTML=L&&L[2]?L[2]:'';
  if(lot!==false) setLotGround(k);
  DP.key=''; if(k==='none'){ town.visible=false; requestRender(); return; }
  const t=await townTex(k,$('t3-flood').checked); if(s!==townSeq||!t) return;
  const e=LEXT(k); if(town.userData.ext!==e||town.userData.seg!==SEG.max){ town.geometry.dispose(); town.userData.ext=e; town.userData.seg=SEG.max; town.geometry=townGeom(e); town.position.set((e[0]+e[1])/2,0,(e[2]+e[3])/2); }
  tmat.map=t; tmat.needsUpdate=true; town.visible=true; requestRender(); }
