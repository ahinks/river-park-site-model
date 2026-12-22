// ---------- flood zones on the lot's terrain ----------
let FLM=null;
function floodLot(on){ if(!P2.ready||!tNear||!tFar) return false;
  if(!FLM){ const mk=(m,src)=>{ const t=tex(src); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
      const mat=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,fog:true});
      const o=new THREE.Mesh(m.geometry,mat); o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.copy(m.scale); o.renderOrder=-1; m.parent.add(o); return o; };
    FLM=[mk(tNear,'p3/near_fema.webp'),mk(tFar,'p3/far_fema.webp')]; }
  FLM.forEach(o=>{ o.visible=on; }); requestRender(); return true; }
function setFlood(on){ try{ localStorage.setItem('rp-t3fl',on?'1':'0'); }catch(_){}
  if(!floodLot(on)){ const w=setInterval(()=>{ if(floodLot($('t3-flood').checked)) clearInterval(w); },700); }
  if(tk!=='none') setTown(tk,false); DP.key=''; }
