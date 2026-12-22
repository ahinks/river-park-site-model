// ---------- ZONING ----------
const DIST={ 'R-4':{front:60,side:35,rear:40,lot:40000,frontage:170}, 'R-6':{front:75,side:35,rear:50,lot:60000,frontage:200} };
const L={uS:Z.lot[2][0],uN:Z.lot[0][0],vF:Z.lot[1][1],vR:Z.lot[0][1]}; // south/north side lines, front/rear lines
const zoneGrp=new THREE.Group(); local.add(zoneGrp);
const wetGrp=new THREE.Group(); local.add(wetGrp);
function flat(pts,y,color,op,order){ const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))); const g=new THREE.ShapeGeometry(s); g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide})); m.position.y=y; m.renderOrder=order||4; return m; }
// MassDEP wetlands (1:12,000 photo-interpreted) and a 100 ft buffer around their edges
GEO.wetBuf.forEach(p=>wetGrp.add(flat(p,GY+0.33,0x3b8fd1,0.22,3)));
GEO.swamp.forEach(p=>wetGrp.add(flat(p,GY+0.36,0x2a6f9e,0.45,3)));
GEO.wetEdge.forEach(p=>wetGrp.add(ribbon(p,1.2,GY+0.45,0x2a7fd0,1)));
function nearest(lines,u,v){ let best=null,bd=1e9; lines.forEach(l=>l.forEach(p=>{ const d=Math.hypot(p[0]-u,p[1]-v); if(d<bd){bd=d;best=p;} })); return best; }
function segDist(lines,u,v){ let bd=1e9; lines.forEach(l=>{ for(let i=0;i<l.length-1;i++){ const [x1,z1]=l[i],[x2,z2]=l[i+1], dx=x2-x1,dz=z2-z1, L2=dx*dx+dz*dz||1;
  let t=((u-x1)*dx+(v-z1)*dz)/L2; t=Math.max(0,Math.min(1,t)); bd=Math.min(bd,Math.hypot(u-(x1+t*dx),v-(z1+t*dz))); } }); return bd; }
(function(){ const p=nearest(GEO.wetEdge,-60,-110); const s=sprite('MassDEP wetland · 100\' buffer',{h:7,size:46,weight:600,color:'#d8ecff',pri:3}); s.position.set(p[0],6,p[1]); s.userData.small=true; wetGrp.add(s); labelSprites.push(s); })();
GEO.vpools.forEach(([u,v])=>{ const m=new THREE.Mesh(new THREE.CircleGeometry(6,24),new THREE.MeshBasicMaterial({color:0x7fd3ff,transparent:true,opacity:0.8,depthWrite:false})); m.rotation.x=-Math.PI/2; m.position.set(u,GY+0.5,v); m.renderOrder=6; wetGrp.add(m);
  const s=sprite('Potential vernal pool',{h:6,size:44,weight:600,color:'#d8ecff',pri:2}); s.position.set(u,6,v); wetGrp.add(s); labelSprites.push(s); });
const riverGrp=new THREE.Group(); local.add(riverGrp); riverGrp.visible=false;
GEO.stream.forEach(p=>riverGrp.add(ribbon(p,3,GY+0.5,0x29b6d8,1)));
GEO.riverfront.forEach(p=>riverGrp.add(ribbon(p,1,GY+0.5,0x29b6d8,0.9)));
(function(){ const p=nearest(GEO.stream,0,-150); const s=sprite('Perennial stream',{h:8,size:46,weight:600,color:'#c9f1ff',pri:4}); s.position.set(p[0],6,p[1]); riverGrp.add(s); labelSprites.push(s);
  const q=nearest(GEO.riverfront,0,-100); const t=sprite('200\' riverfront area',{h:7,size:46,weight:600,color:'#c9f1ff',pri:3}); t.position.set(q[0],6,q[1]); riverGrp.add(t); labelSprites.push(t); })();
// ground contours, 1 ft, from USGS 3DEP LiDAR samples
const contGrp=new THREE.Group(); local.add(contGrp);
GEO.contours.forEach(c=>{ const major=c.z%5===0; contGrp.add(ribbon(c.p,major?0.7:0.4,GY+0.4,0xf3e3a1,major?0.95:0.7));
  const m=c.p[Math.floor(c.p.length/2)]; const s=sprite(c.z+"'",{h:3.6,size:44,weight:600,color:'#fff3c4',pri:2}); s.position.set(m[0],GY+2,m[1]); s.userData.small=true; contGrp.add(s); labelSprites.push(s); });
// MassGIS roof outlines traced from 2011 aerial photos
const roofpGrp=new THREE.Group(); local.add(roofpGrp); roofpGrp.visible=false;
roofpGrp.add(ribbon(GEO.roofHouse,0.6,GY+0.6,0xff5fa2,1)); roofpGrp.add(ribbon(GEO.roofShed,0.6,GY+0.6,0xff5fa2,1));
(function(){ const r=GEO.roofShed, cu=r.slice(0,4).reduce((a,p)=>a+p[0],0)/4, cv=r.slice(0,4).reduce((a,p)=>a+p[1],0)/4;
  const s=sprite('Shed in 2011 aerial',{h:4.5,size:44,weight:700,color:'#ffd0e4',pri:4}); s.position.set(cu,GY+6,cv); s.userData.small=true; roofpGrp.add(s); labelSprites.push(s); })();
// elevation lookup: house-frame feet -> state plane metres -> LiDAR grid (ft, NAVD88)
const XF=GEO.xf, CT=Math.cos(XF.th), STH=Math.sin(XF.th);
function l2sp(u,v){ const x=u-19.0, z=v-12.17, X=x*CT+z*STH, Zw=-x*STH+z*CT, a=X-XF.ma[0], b=-Zw-XF.ma[1];
  return [XF.c[0]*a-XF.c[1]*b+XF.mb[0], XF.c[0]*b+XF.c[1]*a+XF.mb[1]]; }
function elevSP(E,N){ const G=GEO.elev, fx=(E-G.e0)/G.step, fy=(N-G.n0)/G.step;
  if(fx<0||fy<0||fx>G.nx-1||fy>G.ny-1) return null;
  const i=Math.min(G.nx-2,Math.floor(fx)), j=Math.min(G.ny-2,Math.floor(fy)), tx=fx-i, ty=fy-j, z=(a,b)=>G.z[b*G.nx+a];
  return (z(i,j)*(1-tx)+z(i+1,j)*tx)*(1-ty)+(z(i,j+1)*(1-tx)+z(i+1,j+1)*tx)*ty; }
const elevL=(u,v)=>elevSP(...l2sp(u,v));
function elevW(x,z){ const p=local.worldToLocal(new THREE.Vector3(x,0,z)); return elevL(p.x,p.z); }
let envFront=0, curDist='R-4';
function buildZone(name){
  curDist=name;
  zoneGrp.children.slice().forEach(c=>{zoneGrp.remove(c); if(c.geometry) c.geometry.dispose();});
  const D=DIST[name];
  const env=[[L.uS+D.side,L.vR+D.rear],[L.uN-D.side,L.vR+D.rear],[L.uN-D.side,L.vF-D.front],[L.uS+D.side,L.vF-D.front]];
  envFront=L.vF-D.front;
  zoneGrp.add(flat(env,GY+0.3,0x7ad151,0.16));
  zoneGrp.add(ribbon(env.concat([env[0]]),0.9,GY+0.5,0x9be06a,1));
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  [['Front '+D.front+"'",(L.uS+L.uN)/2+22,L.vF-D.front/2],["Side "+D.side+"'",L.uS+D.side/2,-50],["Side "+D.side+"'",L.uN-D.side/2,-50],["Rear "+D.rear+"'",(L.uS+L.uN)/2,L.vR+D.rear/2]]
    .forEach(([t,u,v])=>{ const s=sprite(t,{h:6,size:44,weight:600,color:'#e9ffd9',pri:2}); s.position.set(u,5,v); s.userData.small=true; zoneGrp.add(s); labelSprites.push(s); });
  if(typeof dimLine==='function'){ const w=(L.uN-D.side)-(L.uS+D.side), dd=(L.vF-D.front)-(L.vR+D.rear);
    dimLine([L.uS+D.side,L.vR+D.rear-3],[L.uN-D.side,L.vR+D.rear-3],GY+0.6,zoneGrp); dimLine([L.uN-D.side+3,L.vR+D.rear],[L.uN-D.side+3,L.vF-D.front],GY+0.6,zoneGrp);
    sizeTag(`Buildable ${fmtFt(w)} x ${fmtFt(dd)}`,(L.uS+L.uN)/2,(L.vR+D.rear+L.vF-D.front)/2,4,zoneGrp); }
}
