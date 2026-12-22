// ---- tap or click a spot to go there ----
function terrainT(o,d,maxT){ let prev=0; for(let t=0.5;t<maxT;t+=1+t/120){ const x=o.x+d.x*t, z=o.z+d.z*t;
    if(o.y+d.y*t<TH(x,z)){ let a=prev,b=t; for(let i=0;i<14;i++){ const m=(a+b)/2; if(o.y+d.y*m<TH(o.x+d.x*m,o.z+d.z*m)) b=m; else a=m; } return b; } prev=t; }
  return null; }
function wPick(e){ setNdc(e); const objs=[]; for(const c of WK.cands){ const m=c.o.material; if(m!==screenMat&&m!==glassSolid&&m!==M2.glassS&&live(c.o)) objs.push(c.o); }
  const mh=ray.intersectObjects(objs,false).find(h=>h.face), o=ray.ray.origin, d=ray.ray.direction;
  let tg=terrainT(o,d,Math.min(1500,mh?mh.distance:1500)); if(tg!=null&&baseOn&&inFootprint(o.x+d.x*tg,o.z+d.z*tg,0.6)) tg=null;   // the basement hole
  let r=null;
  if(tg!=null&&(!mh||tg<mh.distance)){ const x=o.x+d.x*tg, z=o.z+d.z*tg; r={x,z,y:TH(x,z),floor:true}; }
  else if(mh){ const n=mh.face.normal.clone().transformDirection(mh.object.matrixWorld), p=mh.point;
    const maxY=inFootprint(p.x,p.z,0)&&toL(p.x,0,p.z).x>0?12:TH(p.x,p.z)+6;                         // floors and decks, not roofs
    if(n.y>0.6&&p.y<maxY) r={x:p.x,z:p.z,y:p.y,floor:true};
    else if(n.y<0.6){ const hl=Math.hypot(d.x,d.z)||1, x=p.x-d.x/hl*(W_R+0.4), z=p.z-d.z/hl*(W_R+0.4); r={x,z,y:floorAt(x,z,p.y-WK.h+0.05),floor:false}; } }
  if(!r||Math.hypot(r.x-WK.pos.x,r.z-WK.pos.z)>900) return null; return r; }
function wTap(e){ const r=wPick(e); if(!r) return; $('wk-tip').hidden=true; const b=new THREE.Vector3(r.x,r.y,r.z), save=WK.pos.clone();
  WK.pos.copy(b); pushOut(); b.copy(WK.pos); WK.pos.copy(save);
  const dist=b.distanceTo(save); ringAt(r.x,r.y,r.z,true);
  WK.glide={a:save,b,t0:performance.now(),dur:reduce?1:Math.max(300,Math.min(1500,dist/28*1000))}; WK.turnTo=null; requestRender(); }
let ring=null;
function ringAt(x,y,z,show){ if(!ring){ ring=new THREE.Mesh(new THREE.RingGeometry(0.52,0.72,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2; ring.renderOrder=20; scene.add(ring); }
  ring.visible=!!show; if(show) ring.position.set(x,y+0.05,z); }
function walkHover(e){ const r=wPick(e), tip=$('wk-tip');
  if(r&&r.floor){ ringAt(r.x,r.y,r.z,true); const d=Math.hypot(r.x-WK.pos.x,r.z-WK.pos.z), dy=r.y-WK.pos.y;
    tip.textContent=`${d<10?d.toFixed(1):Math.round(d)} ft away`+(Math.abs(dy)>=1?` · ${Math.abs(dy).toFixed(1)} ft ${dy>0?'up':'down'}`:''); tip.style.transform=`translate(${e.clientX+16}px,${e.clientY+14}px)`; tip.hidden=false; }
  else { ringAt(0,0,0,false); tip.hidden=true; } }

