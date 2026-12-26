// ---- trees (instanced) and neighbor houses ----
const treeGrp=new THREE.Group(); site.add(treeGrp); const nbrGrp=new THREE.Group(); site.add(nbrGrp);
const leafOn=new THREE.Color(0x5b7d38), leafOffC=new THREE.Color(0x8d8174);
const decMat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.93});
const evMat=new THREE.MeshLambertMaterial({color:0xffffff});
const trunkMat=new THREE.MeshLambertMaterial({color:0x5b4a3c});
const stip=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), im=x.createImageData(64,64);
  for(let i=0;i<64*64;i++){ const v=Math.random()<0.5?255:0; im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v; im.data[i*4+3]=255; } x.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(3,3); return t; })();
const decDepthOn=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
const decDepthOff=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:stip,alphaTest:0.5});   // bare crowns let about half the sun through
let iDec=null, iEv=null, iTrunk=null, TREES=[], decIdx=[], evIdx=[];
function buildTrees(){ const T=P2M.trees; TREES=T.map((t,i)=>({i,x:t[0],z:t[1],h:t[2],r:t[3],ev:!!t[4]}));
  decIdx=TREES.filter(t=>!t.ev); evIdx=TREES.filter(t=>t.ev);
  iDec=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),decMat,decIdx.length); iEv=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,9),evMat,evIdx.length);
  iTrunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1.25,1,6),trunkMat,TREES.length);
  [iDec,iEv,iTrunk].forEach(m=>{ m.frustumCulled=false; m.castShadow=true; m.receiveShadow=true; treeGrp.add(m); });
  iDec.customDepthMaterial=decDepthOn;
  const c=new THREE.Color(); let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  decIdx.forEach((t,k)=>{ const v=0.86+0.24*rnd(); c.setRGB(v,v*(0.97+0.06*rnd()),v*0.95); iDec.setColorAt(k,c); });
  evIdx.forEach((t,k)=>{ const v=0.8+0.25*rnd(); c.setRGB(0.20*v,0.36*v,0.22*v); iEv.setColorAt(k,c); });
  placeTrees(); }
function placeTrees(){ if(!iDec) return; const m=new THREE.Matrix4(), q=new THREE.Quaternion(), p=new THREE.Vector3(), sc=new THREE.Vector3(), Z0=new THREE.Matrix4().makeScale(0,0,0);
  markFrontTrees();
  decIdx.forEach((t,k)=>{ if(t.cut){ iDec.setMatrixAt(k,Z0); t.base=TH(t.x,t.z); return; } const g=TH(t.x,t.z), ch=Math.max(6,t.h*0.62), r=Math.max(3,Math.min(t.r,t.h*0.45)); p.set(t.x,g+t.h-ch/2,t.z); sc.set(r,ch/2,r); m.compose(p,q,sc); iDec.setMatrixAt(k,m); t.base=g; });
  evIdx.forEach((t,k)=>{ if(t.cut){ iEv.setMatrixAt(k,Z0); t.base=TH(t.x,t.z); return; } const g=TH(t.x,t.z), ch=Math.max(6,t.h*0.78), r=Math.max(2.5,Math.min(t.r,t.h*0.32)); p.set(t.x,g+t.h-ch/2,t.z); sc.set(r,ch,r); m.compose(p,q,sc); iEv.setMatrixAt(k,m); t.base=g; });
  TREES.forEach((t,k)=>{ if(t.cut){ iTrunk.setMatrixAt(k,Z0); return; } const g=TH(t.x,t.z), top=t.h*(t.ev?0.35:0.5), w=Math.max(0.35,Math.min(1.4,t.h/70)); p.set(t.x,g+top/2-0.1,t.z); sc.set(w,top+0.2,w); m.compose(p,q,sc); iTrunk.setMatrixAt(k,m); });
  [iDec,iEv,iTrunk].forEach(x=>{ x.instanceMatrix.needsUpdate=true; if(x.instanceColor) x.instanceColor.needsUpdate=true; }); requestRender(); }
// 12/26/26 the owner says there are no trees in front of the house. The 2015 LiDAR still has two there, so everything on lot 59 in
// front of the front wall always stays out of the model and out of the solar shade (this used to be a switch).
const FTREE_CUT=true; try{ localStorage.removeItem('rp-ftrees'); }catch(e){}
function markFrontTrees(){ scene.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(local.matrixWorld).invert(), q=new THREE.Vector3();
  TREES.forEach(t=>{ q.set(t.x,0,t.z).applyMatrix4(inv); t.front=q.z>HOUSE_R[3]&&inPoly(q.x,q.z,Z.lot); t.cut=FTREE_CUT&&t.front; });
  const tn=$('trees-n'); if(tn) tn.textContent=TREES.filter(t=>!t.cut).length.toLocaleString(); }
function setLeaves(off){ P2.leafOff=off; decMat.color.copy(off?leafOffC:leafOn); decMat.opacity=off?0.42:0.93; decMat.depthWrite=!off; decMat.needsUpdate=true;
  if(iDec) iDec.customDepthMaterial=off?decDepthOff:decDepthOn; requestRender(); }
const wallN=new THREE.MeshLambertMaterial({color:0xe6e2da});
let NBRS=[];
function buildNbrs(){ NBRS=P2M.blds.map((b,i)=>{ const [cx,cz,L,W,th,eave,ridge,,col]=b; const g=new THREE.Group(); g.position.set(cx,0,cz); g.rotation.y=-th; g.userData.nbr=i;
    const e=Math.max(8,eave), rg=Math.max(e+0.5,ridge), roofM=new THREE.MeshLambertMaterial({color:new THREE.Color(col).multiplyScalar(1.05)});
    const w=new THREE.Mesh(new THREE.BoxGeometry(L-1,e+0.3,W-1),wallN); w.position.y=(e+0.3)/2-0.3; w.castShadow=w.receiveShadow=true; g.add(w);
    if(rg-e>2){ const s=new THREE.Shape([new THREE.Vector2(-W/2-0.6,0),new THREE.Vector2(W/2+0.6,0),new THREE.Vector2(0,rg-e)].map(v=>v)); const rgm=new THREE.ExtrudeGeometry(s,{depth:L,bevelEnabled:false});
      rgm.rotateY(Math.PI/2); rgm.translate(-L/2,e,0); const r=new THREE.Mesh(rgm,roofM); r.castShadow=r.receiveShadow=true; g.add(r); }
    else { const r=new THREE.Mesh(new THREE.BoxGeometry(L,0.6,W),roofM); r.position.y=e+0.3; r.castShadow=true; g.add(r); }
    nbrGrp.add(g); return {g,cx,cz,L,W,eave,ridge}; }); placeNbrs(); }
function placeNbrs(){ NBRS.forEach(n=>{ n.g.position.y=TH(n.cx,n.cz); }); }

