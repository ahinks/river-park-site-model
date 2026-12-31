// ---- drape the flat overlays, labels and yard objects onto the terrain ----
function densify(g,maxLen){ g=g.index?g.toNonIndexed():g; const P=g.attributes.position.array, U=g.attributes.uv?g.attributes.uv.array:null;
  let tris=[]; for(let t=0;t<P.length/9;t++){ const v=[0,1,2].map(i=>({p:[P[t*9+i*3],P[t*9+i*3+1],P[t*9+i*3+2]],u:U?[U[t*6+i*2],U[t*6+i*2+1]]:null})); tris.push(v); }
  const out=[], mid=(a,b)=>({p:a.p.map((x,i)=>(x+b.p[i])/2),u:a.u?[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2]:null}), d2=(a,b)=>(a.p[0]-b.p[0])**2+(a.p[1]-b.p[1])**2+(a.p[2]-b.p[2])**2, L2=maxLen*maxLen;
  let guard=0; while(tris.length&&guard++<200000){ const t=tris.pop(); const e=[d2(t[0],t[1]),d2(t[1],t[2]),d2(t[2],t[0])], m=Math.max(...e); if(m<=L2||out.length>60000){ out.push(t); continue; }
    const k=e.indexOf(m), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], n=mid(a,b); tris.push([a,n,c],[n,b,c]); }
  const ng=new THREE.BufferGeometry(), pos=new Float32Array(out.length*9); out.forEach((t,i)=>t.forEach((v,j)=>pos.set(v.p,i*9+j*3)));
  ng.setAttribute('position',new THREE.BufferAttribute(pos,3));
  if(U){ const uv=new Float32Array(out.length*6); out.forEach((t,i)=>t.forEach((v,j)=>uv.set(v.u,i*6+j*2))); ng.setAttribute('uv',new THREE.BufferAttribute(uv,2)); }
  return ng; }
const _v=new THREE.Vector3(), _m=new THREE.Matrix4(), _b=new THREE.Box3(), _c=new THREE.Vector3();
function isOverlay(o){ return (o.isMesh&&!o.isInstancedMesh&&o.material&&!Array.isArray(o.material)&&o.material.depthWrite===false&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position); }
function drapeOne(o){ if(o.userData.drV===P2.ver) return; const first=o.userData.drV===undefined; o.userData.drV=P2.ver;
  if(o.geometry&&o.geometry.attributes.aOff){ const p=o.geometry.attributes.position, f=o.geometry.attributes.aOff; for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i); p.setY(i,o.userData.line+Math.max(TH(x,z),TH(x+f.getX(i)*4,z+f.getY(i)*4))+(P2.on?0.12:0)); } p.needsUpdate=true; return; }
  if(o.isSprite){ if(first) o.userData.py0=o.position.y; o.updateMatrixWorld(true); o.getWorldPosition(_v); o.position.y=o.userData.py0+TH(_v.x,_v.z); return; }
  if(isOverlay(o)){ o.updateMatrixWorld(true);
    if(first){ const g=o.geometry; let bb=(g.computeBoundingBox(),g.boundingBox), span=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z);
      const ng=densify(g,span>400?12:4); if(ng!==g){ o.geometry=ng; g.dispose(); } o.userData.base=Float32Array.from(o.geometry.attributes.position.array); }
    const P=o.geometry.attributes.position.array, B=o.userData.base, M=o.matrixWorld; _m.copy(M).invert();
    for(let i=0;i<P.length;i+=3){ _v.set(B[i],B[i+1],B[i+2]).applyMatrix4(M); _v.y+=TH(_v.x,_v.z)+(P2.on?0.12:0); _v.applyMatrix4(_m); P[i]=_v.x; P[i+1]=_v.y; P[i+2]=_v.z; }
    o.geometry.attributes.position.needsUpdate=true; o.geometry.computeBoundingSphere(); return; }
  if(first) o.userData.py0=o.position.y; o.position.y=o.userData.py0; o.updateMatrixWorld(true); _b.setFromObject(o);
  if(_b.isEmpty()){ o.getWorldPosition(_c); } else _b.getCenter(_c); o.position.y=o.userData.py0+TH(_c.x,_c.z); }
function garShift(){ if(!GAR) return 0; if(!/^[AC]$/.test(GAR.k)) return 0; const r=garRect(); local.updateMatrixWorld(true); const p=local.localToWorld(new THREE.Vector3((r[0]+r[1])/2,0,(r[2]+r[3])/2)); return TH(p.x,p.z); }
function solShift(){ if(SOL.mount==='house') return 0; if(SOL.mount==='garage') return garShift(); if(SOL.u==null) return 0; const p=local.localToWorld(new THREE.Vector3(SOL.u,0,SOL.v)); return TH(p.x,p.z); }
let DRAPE=null;
function p2Drape(){ if(!P2.ready) return; if(!DRAPE) DRAPE=[lineGroup,labels,yard,yardLabels,septic,well,zoneGrp,wetGrp,riverGrp,contGrp,roofpGrp,drive,pinGrp,hotGrp,selGrp,mGrp,mPreview,gardenGrp,...(window.__extraDrape||[])];
  let any=false; DRAPE.forEach(g=>g.children.forEach(o=>{ if(o.userData.drV!==P2.ver){ drapeOne(o); any=true; } }));
  [fill,platMesh].forEach(o=>{ if(o.userData.drV!==P2.ver){ drapeOne(o); any=true; } });
  garGrp.position.y=garShift(); solarGrp.position.y=solShift(); return any; }

