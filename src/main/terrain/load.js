// ---- loading ----
const LITE=(PHONE.matches||matchMedia('(pointer: coarse)').matches)&&(()=>{ try{ return localStorage.getItem('rp-q')!=='high'; }catch(e){ return true; } })();   // phones and tablets, unless set to High
function p2Load(){
  const get=(u,t)=>fetch(u).then(r=>{ if(!r.ok) throw new Error(u+' '+r.status); return t==='json'?r.json():r.arrayBuffer(); });
  return Promise.all([get('p2/meta.json','json'),get('p2/grids.json','json')]).then(([meta,gj])=>{ const bs=atob(gj.b), u8=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u8[i]=bs.charCodeAt(i); const buf=u8.buffer;
    P2M=meta; const N=meta.near, F=meta.far, nn=N.n*N.n, nf=F.n*F.n; let o=0;
    GN=new Int16Array(buf.slice(o,o+nn*2)); o+=nn*2; GF=new Int16Array(buf.slice(o,o+nf*2)); o+=nf*2; OBS=new Uint8Array(buf,o,nn); o+=nn; CLS=new Uint8Array(buf,o,nn);
    HM=new Float32Array(MN.n*MN.n); for(let j=0;j<MN.n;j++) for(let i=0;i<MN.n;i++) HM[j*MN.n+i]=G1(-MN.hw+i*MN.cell,-MN.hw+j*MN.cell);
    HMF=new Float32Array(MF.n*MF.n); for(let j=0;j<MF.n;j++) for(let i=0;i<MF.n;i++){ const x=-MF.hw+i*MF.cell, z=-MF.hw+j*MF.cell; const b=bil(GF,F.n,(x+F.hw)/F.cell,(z+F.hw)/F.cell); HMF[j*MF.n+i]=(b||0)/10; }
    texNear=tex(LITE?'p5/near-m.jpg':'p2/near.jpg');   // 12/8/26 phones: 2048 px copy (about 13 MB less GPU memory)
     texFar=tex('p2/far.jpg'); setTimeout(cirTex,LITE?15000:0);   // phones: the infrared photo (lawn mask for walking) waits until the model is up
    [texNear,texFar].forEach(t=>{ t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; });
    const gN=gridGeom(MN,HM,610); tNear=new THREE.Mesh(gN,terrMat(texNear)); tNear.renderOrder=-2;
    const gF=gridGeom(MF,HMF,2900,(x,z,c)=>x>=-580&&x+c<=580&&z>=-580&&z+c<=580); tFar=new THREE.Mesh(gF,terrMat(texFar)); tFar.renderOrder=-3;
    const MC={hw:300,cell:4}; MC.n=Math.round(2*MC.hw/MC.cell)+1; const HC=new Float32Array(MC.n*MC.n); for(let j=0;j<MC.n;j++) for(let i=0;i<MC.n;i++) HC[j*MC.n+i]=bil(HM,MN.n,(-MC.hw+i*MC.cell+MN.hw)/MN.cell,(-MC.hw+j*MC.cell+MN.hw)/MN.cell);
    tCatch=gridGeom(MC,HC,300); tCatch.userData.normals=true;   // shadows need normals
    p2Grp.add(tFar); p2Grp.add(tNear);
    shadowCatcher.geometry.dispose(); shadowCatcher.geometry=tCatch; shadowCatcher.rotation.x=0; shadowCatcher.position.y=0;
    shadowCatcher.renderOrder=-1; shadowCatcher.material.depthWrite=false;
    const big=Math.min(4096,renderer.capabilities.maxTextureSize); if(!LITE&&big>=4096){ sun.shadow.map&&sun.shadow.map.dispose(); sun.shadow.map=null; sun.shadow.mapSize.set(4096,4096); }
    Object.assign(sun.shadow.camera,{left:-260,right:260,top:260,bottom:-260,near:20,far:1100}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias=-0.0006;
    DEFAULT_SUN.multiplyScalar(2); if(!$('l-sun').checked) sun.position.copy(DEFAULT_SUN);
    satMesh.visible=false; ground.visible=false;
    buildTrees(); buildNbrs(); envInit();
    P2.ready=true; applyTerrain(); p2Sat($('l-sat').checked); p2Layers();
    $('rec-ground').textContent=`≈ ${Math.round(meta.ref_ft)} ft at the house (NAVD88)`;
    $('trees-n').textContent=TREES.filter(t=>!t.cut).length.toLocaleString(); $('nbr-n').textContent=NBRS.length;
    if(baseOn) p2Hole(true);
    updateSun(); if(SOL.mount==='ground'&&SOL.u!=null) solarRefresh(); else window.__solarRefresh&&window.__solarRefresh();
    requestRender(); return true;
  }).catch(e=>{ P2.err=String(e&&e.message||e); console.warn('Phase 2 data did not load',e); const n=$('terr-note'); if(n){ n.hidden=false; n.textContent='The 2025 imagery, terrain and LiDAR files did not load, so this is the older flat aerial.'; } return false; });
}
function cirTex(){ if(!texCir){ texCir=tex('p2/cir.jpg'); texCir.wrapS=texCir.wrapT=THREE.ClampToEdgeWrapping; } return texCir; }
function applyTerrain(){ if(!P2.ready) return; shadeGeom(tNear.geometry); shadeGeom(tFar.geometry,-0.6); shadeGeom(tCatch,0.1); P2.ver++; placeTrees(); placeNbrs(); p2Drape(); requestRender(); }
const GYR={y:'2025',tex:{}, notes:{"1952": "July 1, 1952 \u00b7 UMass MacConnell", "1990s": "1990s B&amp;W \u00b7 MassGIS", "2001": "spring 2001 \u00b7 MassGIS", "2025": "spring 2025"}};
function gyTex(y){ if(y==='2025') return [texNear,texFar]; if(!GYR.tex[y]){ const a=tex('p3/near_'+y+'.jpg'), b=tex('p3/far_'+y+'.jpg'); [a,b].forEach(t=>{ t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; }); GYR.tex[y]=[a,b]; } return GYR.tex[y]; }
function p2Sat(on){ if(!P2.ready) return; const cir=$('l-cir').checked&&GYR.y==='2025', yt=gyTex(GYR.y); [tNear,tFar].forEach(m=>{ m.material.map=on?(m===tNear&&cir?cirTex():(m===tNear?yt[0]:yt[1])):null; m.material.color.copy(on?new THREE.Color(1,1,1):plainCol); m.material.needsUpdate=true; }); requestRender(); }
function p2Layers(){ treeGrp.visible=$('l-trees').checked; nbrGrp.visible=$('l-nbr').checked; requestRender(); }
function p2Hole(on){ if(!P2.ready) return; const m=tNear.material;
  if(on&&!holeNear){ scene.updateMatrixWorld(true); const C=document.createElement('canvas'); C.width=C.height=1024; const x=C.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,1024,1024); x.fillStyle='#000'; x.beginPath();
    [[-0.6,-0.6],[24.8,-0.6],[24.8,-6.4],[29.5,-6.4],[29.5,-0.6],[38.6,-0.6],[38.6,24.9],[-0.6,24.9]].forEach(([u,v],i)=>{ const p=local.localToWorld(new THREE.Vector3(u,0,v)); const cx=(p.x+610)/1220*1024, cy=(p.z+610)/1220*1024; i?x.lineTo(cx,cy):x.moveTo(cx,cy); });
    x.closePath(); x.fill(); holeNear=new THREE.CanvasTexture(C); }
  m.alphaMap=on?holeNear:null; m.alphaTest=on?0.5:0; m.needsUpdate=true; requestRender(); }
// wire the existing layer code to the new ground
const _setBasement=setBasement; setBasement=function(on){ _setBasement(on); p2Hole(on); if(P2.ready){ satMesh.visible=false; ground.visible=false; } };
const _groundHit=groundHit; groundHit=function(e){ if(P2.ready&&P2.on){ setNdc(e); const h=ray.intersectObjects([tNear,tFar],false)[0]; if(h) return h.point.clone().setY(0); } return _groundHit(e); };
elevW=function(x,z){ if(P2.ready) return P2M.ref_ft+G1(x,z); const p=local.worldToLocal(new THREE.Vector3(x,0,z)); return elevL(p.x,p.z); };
$('l-sat').addEventListener('change',e=>{ if(P2.ready){ satMesh.visible=false; ground.visible=false; p2Sat(e.target.checked); } });
$('gyears').addEventListener('click',e=>{ const b=e.target.closest('button[data-y]'); if(!b) return; GYR.y=b.dataset.y;
  $('gyears').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); $('sat-yr').innerHTML=GYR.notes[GYR.y]||GYR.y;
  if(P2.ready){ const s=$('l-sat'); if(!s.checked){ s.checked=true; s.dispatchEvent(new Event('change')); } p2Sat(true); } });
$('l-cir').addEventListener('change',()=>{ if(P2.ready){ const s=$('l-sat'); if(!s.checked){ s.checked=true; s.dispatchEvent(new Event('change')); } p2Sat(true); } });
$('l-terr').addEventListener('change',e=>{ P2.on=e.target.checked; applyTerrain(); });
$('terrx').addEventListener('input',e=>{ P2.k=+e.target.value; $('terrx-v').textContent=P2.k+'×'; if(!P2.on){ P2.on=true; $('l-terr').checked=true; } applyTerrain(); });
$('l-trees').addEventListener('change',p2Layers);
$('l-ftrees').checked=!FTREE_CUT;
$('l-ftrees').addEventListener('change',e=>{ FTREE_CUT=!e.target.checked; try{ localStorage.setItem('rp-ftrees',FTREE_CUT?'cut':'show'); }catch(_){}
  e.target.closest('label').querySelector('.d').textContent=FTREE_CUT?'removed':'shown';
  if(!P2.ready) return; placeTrees(); envInit(); window.__solarRefresh&&window.__solarRefresh(); if(INSPECT.key==='tree') INSPECT.hide(); requestRender(); }); $('l-nbr').addEventListener('change',p2Layers);
// leaves follow the date picked for sun and shade (off for Dec 21 and Mar 20)
function syncLeaves(){ const md=document.querySelector('input[name="sday"]:checked').value; setLeaves($('l-sun').checked&&(md==='12-21'||md==='3-20')); }
const _updateSun=updateSun; updateSun=function(){ _updateSun(); syncLeaves(); const n=$('sun-note'); if(n&&P2.ready) n.textContent=n.textContent.replace(" Trees aren't modeled.",P2.leafOff?' Bare trees let about half the sun through.':''); };
// tap a tree or a neighbor's house
window.__p2Pick=e=>{ if(!P2.ready) return null; setNdc(e); const cand=[]; if(treeGrp.visible) cand.push(iDec,iEv); if(nbrGrp.visible) cand.push(...nbrGrp.children.flatMap(g=>g.children));
  const h=ray.intersectObjects(cand,false)[0]; if(!h) return null;
  if(h.object===iDec) return {k:'tree',id:decIdx[h.instanceId].i}; if(h.object===iEv) return {k:'tree',id:evIdx[h.instanceId].i}; return {k:'nbr',id:h.object.parent.userData.nbr}; };
const toLocalUV=(x,z)=>{ const p=local.worldToLocal(new THREE.Vector3(x,0,z)); return [p.x,p.z]; };
const fromHouse=(x,z)=>{ const [u,v]=toLocalUV(x,z); return Math.round(Math.max(0,ptRect(u,v,HOUSE_R))); };
INFO.tree={kick:'Tree · USGS LiDAR 2015',t:id=>{ const t=TREES[id]; return t?`${t.ev?'Evergreen':'Deciduous'} tree, ≈${Math.round(t.h)} ft`:'Tree'; },
  s:id=>{ const t=TREES[id]; return t?`${fromHouse(t.x,t.z)} ft from the house · ${compassPt(((Math.atan2(t.x,-t.z)/RAD)%360+360)%360)}`:''; },
  f:id=>{ const t=TREES[id]; if(!t) return []; return [['Height',`≈${Math.round(t.h)} ft (top of canopy)`],['Crown',`≈${Math.round(t.r*2)} ft across`],['Kind',t.ev?'Evergreen (green in the March and April 2025 infrared)':'Deciduous (bare in the spring 2025 photos)'],['Ground',`${(P2M.ref_ft+G1(t.x,t.z)).toFixed(0)} ft NAVD88`]]; },
  note:"Heights come from the 2015 LiDAR flight, so trees may be taller now. Trees within about 300 ft that are gone in the 2025 photos were taken out. It's a model, not an arborist's survey.",
  fly:id=>{ const t=TREES[id]; if(!t) return null; const [u,v]=toLocalUV(t.x,t.z); return [u,v,t.h*0.5,Math.max(60,t.h*1.8)]; }};
INFO.nbr={kick:'Neighbor · USGS LiDAR 2015',t:'Neighbor building',s:id=>{ const n=NBRS[id]; return n?`${fromHouse(n.cx,n.cz)} ft from your house`:''; },
  f:id=>{ const n=NBRS[id]; if(!n) return []; return [['Footprint',`≈${Math.round(n.L)}' x ${Math.round(n.W)}'`],['Eaves',`≈${Math.round(n.eave)} ft`],['Ridge',`≈${Math.round(n.ridge)} ft`]]; },
  note:'Box and roof shapes are fitted to the 2015 LiDAR returns. Houses built after 2015 show only in the photo.',
  fly:id=>{ const n=NBRS[id]; if(!n) return null; const [u,v]=toLocalUV(n.cx,n.cz); return [u,v,8,110]; }};
