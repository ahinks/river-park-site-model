// ---- 10/23/26 exterior paint: the outside faces of the walls get their own siding material, so the paint picker leaves interior walls alone ----
const sideMat=new THREE.MeshLambertMaterial({color:0xeef0ed}), sideMatC=clipped(sideMat);
const PAINT_MATS={side:[sideMat,sideMatC],trim:[trimMat,M2.trim],shutter:[shutterMat,M2.shutter],door:[doorMat]}, PAINT_SPLIT={walls:0,split:0,ext:0,inn:0};
(function(){
  local.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(local.matrixWorld).invert();
  const swap=new Map([[wallMat1,sideMat],[wallMat2,sideMat],[M2.wall,sideMatC]]);
  // inside the house = over the main footprint, under the 2nd floor ceiling or the gambrel (dormer included); the porch counts as outside
  const hr=(u,v)=>{ let h; if(v<G.bB) h=G.eY+(v-G.eB)*(G.bY-G.eY)/(G.bB-G.eB); else if(v<G.rV) h=G.bY+(v-G.bB)*(G.rY-G.bY)/(G.rV-G.bB);
    else if(v<G.bF) h=G.bY+(G.bF-v)*(G.rY-G.bY)/(G.bF-G.rV); else h=G.eY+(G.eF-v)*(G.bY-G.eY)/(G.eF-G.bF);
    if(u>G.DU0&&u<G.DU1&&v<G.rV) h=Math.max(h,dormerY(v)); return h; };
  const inside=p=>p.x>0.02&&p.x<38.02&&p.z>0.02&&p.z<24.32&&p.y>-1.5&&(p.y<9||p.y<hr(p.x,p.z)+0.2);
  const M=new THREE.Matrix4(), N=new THREE.Matrix3(), a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), n=new THREE.Vector3(), t=new THREE.Vector3();
  const sub=(g,list)=>{ const out=new THREE.BufferGeometry(); for(const k in g.attributes){ const at=g.attributes[k], s=at.itemSize, arr=new at.array.constructor(list.length*3*s);
      list.forEach((f,i)=>arr.set(at.array.subarray(f*3*s,(f+1)*3*s),i*3*s)); out.setAttribute(k,new THREE.BufferAttribute(arr,s)); } return out; };
  swap.set(slabMat,sideMat);   // the edge of the 2nd floor deck between the floors is sided too; the 1st floor sill band stays
  const meshes=[]; [f1,f2,roof].forEach(g=>g.traverse(o=>{ if(o.isMesh&&(o.material===slabMat?g===f2:swap.has(o.material))) meshes.push(o); }));
  meshes.forEach(o=>{
    M.multiplyMatrices(inv,o.matrixWorld); N.getNormalMatrix(M);
    const old=o.geometry, g=old.index?old.toNonIndexed():old, P=g.attributes.position, NO=g.attributes.normal, ext=[], inn=[];
    for(let f=0;f<P.count/3;f++){
      a.fromBufferAttribute(P,3*f).applyMatrix4(M); b.fromBufferAttribute(P,3*f+1).applyMatrix4(M); c.fromBufferAttribute(P,3*f+2).applyMatrix4(M);
      n.fromBufferAttribute(NO,3*f).add(t.fromBufferAttribute(NO,3*f+1)).add(t.fromBufferAttribute(NO,3*f+2)).applyMatrix3(N).normalize();
      (Math.abs(n.y)<0.7&&!inside(t.copy(a).add(b).add(c).divideScalar(3).addScaledVector(n,0.35))?ext:inn).push(f); }
    if(!ext.length){ if(g!==old) g.dispose(); return; }
    const sm=swap.get(o.material);
    if(!inn.length){ o.material=sm; if(g!==old) g.dispose(); return; }
    const gi=sub(g,inn), ge=sub(g,ext); o.geometry=gi; old.dispose(); if(g!==old) g.dispose();
    const m=new THREE.Mesh(ge,sm); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.castShadow=o.castShadow; m.receiveShadow=o.receiveShadow; if(o.customDepthMaterial) m.customDepthMaterial=o.customDepthMaterial; m.userData={...o.userData}; o.parent.add(m);
    PAINT_SPLIT.split++; PAINT_SPLIT.ext+=ext.length; PAINT_SPLIT.inn+=inn.length;
  });
  PAINT_SPLIT.walls=meshes.length;
})();


