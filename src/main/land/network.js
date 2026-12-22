// ======================================================================================================
// NETWORK & SMART HOME: gear in 3D (x-ray), Wi-Fi estimate per floor, camera views, cable runs, sensor reach
// ======================================================================================================
const NK={
  'Network rack':{col:0x3d4650,poe:0,hub:true,note:'Modem, router, PoE switch and a UPS. A UPS keeps the network and cameras up through short outages; the well pump still needs a generator.'},
  'Wi-Fi access point':{col:0xf4f4f0,poe:20,ap:true,wired:true,note:'Ceiling mount on PoE. Aim for −67 dBm or better wherever you use phones and laptops; video calls want it.'},
  'Outdoor access point':{col:0xf4f4f0,poe:15,ap:true,wired:true,note:'Wall or eave mount, weather rated, on PoE. Covers the deck, pool and yard.'},
  'Camera':{col:0x23272b,poe:8,cam:true,wired:true,note:'PoE camera. Keep the view off neighbors\' windows. Use Turn left and Turn right to aim it.'},
  'Doorbell camera':{col:0x23272b,poe:6,cam:true,wired:true,note:'Wide view of the step and walk. Many run on the old doorbell wires; PoE models need a cable run.'},
  'Ethernet jack':{col:0x4f9be8,poe:0,wired:true,note:'A wired drop for a TV, desk or game console.'},
  'Smart home hub':{col:0x8b5cf6,poe:0,wired:true,zb:true,note:'Home Assistant with a Zigbee or Thread radio. Put the radio on a USB extension, away from the rack and up near the joists.'},
  'Leak sensor':{col:0x1f8fd1,sensor:true,note:'Battery puck on the floor next to the appliance. Pair it with an automatic shutoff valve on the main line to stop a leak, not just report it.'},
  'Temperature sensor':{col:0x31a354,sensor:true,note:'Alerts if the basement gets near freezing, for example if the boiler quits in January.'},
  'Well pressure sensor':{col:0x1f78d1,sensor:true,note:'A pressure transducer on the tank tee. Shows pump cycling and falling pressure before the taps run dry.'},
  'Smoke & CO alarm':{col:0xe0352b,sensor:true,note:'Interconnected alarms that also report to the hub.'},
  'Door sensor':{col:0x7f8c8d,sensor:true,note:'Contact sensor on a door or window.'},
  'Other':{col:0x9aa0a6,note:''}};
const NFLOORS={'Basement':{i:0,y:()=>BF,ceil:-1.6},'1st floor':{i:1,y:()=>0,ceil:7.6},'2nd floor':{i:2,y:()=>f2.position.y,ceil:7.2},'Outside':{i:-1,y:()=>GY}};
const aimDeg=(u,v,tu,tv)=>Math.round(Math.atan2(tv-v,tu-u)*180/Math.PI);
const NS=(id,name,kind,floor,u,v,x)=>Object.assign({id:'seed-'+id,name,kind,floor,status:'Idea',u,v},x||{});
const NET_SEED=[
  NS('rack','Network rack','Network rack','Basement',37.0,4.4,{notes:'North wall of the utility side, beside the electrical panel. Where the internet line comes in decides the final spot.'}),
  NS('hub','Home Assistant + Zigbee','Smart home hub','Basement',37.0,7.6),
  NS('ap1','AP 1 · 1st floor','Wi-Fi access point','1st floor',12.5,12.2,{notes:'Ceiling, middle of the south half. Also reaches the basement family room right below it.'}),
  NS('ap2','AP 2 · 2nd floor','Wi-Fi access point','2nd floor',27.5,11.0,{notes:'Ceiling in the upstairs hall, at the opposite end from AP 1.'}),
  NS('ap3','AP 3 · outdoor (optional)','Outdoor access point','Outside',30.0,-0.6,{notes:'Under the eave on the back wall, facing the deck and pool. In this model it takes the yard from about a third to about four fifths good at 5 GHz. Skip it if you don\'t use Wi-Fi outside.'}),
  NS('camdrive','Cam · driveway','Camera','Outside',-0.6,23.6,{yaw:aimDeg(-0.6,23.6,-24,45),fov:100,range:75}),
  NS('door','Doorbell','Doorbell camera','Outside',21.0,24.9,{yaw:90,fov:150,range:30}),
  NS('cambackn','Cam · pool & back yard','Camera','Outside',38.6,-0.6,{yaw:aimDeg(38.6,-0.6,40,-60),fov:100,range:80}),
  NS('cambacks','Cam · back deck & south yard','Camera','Outside',-16.4,-3.4,{yaw:aimDeg(-16.4,-3.4,5,-45),fov:115,range:60}),
  NS('camnorth','Cam · north side','Camera','Outside',38.6,23.9,{yaw:aimDeg(38.6,23.9,46,-6),fov:100,range:50}),
  NS('lk-wh','Leak · water heater','Leak sensor','Basement',32.2,14.2),
  NS('lk-well','Leak · well tank','Leak sensor','Basement',34.8,20.1),
  NS('lk-soft','Leak · softener','Leak sensor','Basement',29.0,21.0),
  NS('lk-wash','Leak · washer','Leak sensor','Basement',20.5,4.2),
  NS('lk-boil','Leak · boiler','Leak sensor','Basement',35.5,9.8),
  NS('tmp','Temp · basement','Temperature sensor','Basement',30.4,9.2),
  NS('wp','Well pressure','Well pressure sensor','Basement',34.0,22.9)];
window.__netSeed=NET_SEED;
const netGrp=new THREE.Group(); local.add(netGrp); netGrp.visible=false;
const netHeatIn=new THREE.Group(); local.add(netHeatIn);
const netHeatOut=new THREE.Group(); local.add(netHeatOut); XDR.push(netHeatOut);
const camGrp=new THREE.Group(); local.add(camGrp); XDR.push(camGrp);
const netById={};
let NETTOOL=false;
const WIFI={floor:xStore.get('rp-wfl','off'),band:xStore.get('rp-wband','5')};
function netRows(){ const D=BOOK.data.net||[]; return D.length||(BOOK.live&&BOOK.ready)?D:NET_SEED; }
const isSeed=r=>String(r.id).startsWith('seed-');
function devY(r){ const F=NFLOORS[r.floor]||NFLOORS['1st floor'], k=NK[r.kind]||NK.Other;
  if(r.floor==='Outside') return k.cam||k.ap?GY+9:GY+1;
  if(k.ap||(k.cam)) return F.y()+F.ceil; if(k.hub) return F.y(); if(k.zb) return F.y()+5.5; if(k.sensor) return F.y()+0.3; return F.y()+1.5; }
const xr=m=>{ m.depthTest=false; return m; };
function netBuild(){ disposeGrp(netGrp); dropHot('net'); Object.keys(netById).forEach(k=>delete netById[k]);
  const vis=()=>netGrp.visible;
  netRows().forEach(r=>{ netById[r.id]=r; if(!Number.isFinite(+r.u)||!Number.isFinite(+r.v)) return; const u=+r.u, v=+r.v, k=NK[r.kind]||NK.Other, y=devY(r), g=new THREE.Group(); g.position.set(u,y,v); netGrp.add(g);
    const mat=new THREE.MeshBasicMaterial({color:k.col}), edge=new THREE.MeshBasicMaterial({color:0x111111});
    xr(mat); xr(edge); let mesh;
    if(k.hub){ const e2=new THREE.Mesh(new THREE.BoxGeometry(2.1,4.4,1.8),edge); e2.position.y=2.2; g.add(e2); mesh=new THREE.Mesh(new THREE.BoxGeometry(1.9,4.2,1.6),mat); mesh.position.y=2.2; }
    else if(k.ap){ g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95,0.95,0.22,24),edge)); mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.8,0.8,0.3,24),mat);
      const led=new THREE.Mesh(new THREE.CircleGeometry(0.22,12),xr(new THREE.MeshBasicMaterial({color:0x3aa0ff}))); led.rotation.x=Math.PI/2; led.position.y=-0.17; g.add(led); led.renderOrder=17; }
    else if(k.cam){ const a=(+r.yaw||0)*Math.PI/180; mesh=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.55,0.55),mat); mesh.rotation.y=-a;
      const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.3,12),xr(new THREE.MeshBasicMaterial({color:0x6fb3ff}))); lens.rotation.z=Math.PI/2; lens.position.set(0.65,0,0); const lg=new THREE.Group(); lg.rotation.y=-a; lg.add(lens); g.add(lg); lens.renderOrder=17; }
    else if(k.zb){ mesh=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.5,0.9),mat); }
    else if(k.sensor){ g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5,14,10),edge)); mesh=new THREE.Mesh(new THREE.SphereGeometry(0.42,14,10),mat); }
    else { mesh=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.8,0.25),mat); }
    g.add(mesh); g.children.forEach(c=>{ if(!c.renderOrder) c.renderOrder=15; }); mesh.renderOrder=16;
    const s=sprite(r.name||r.kind,{h:2.6,size:44,weight:700,color:k.sensor?'#cfe6ff':'#ffffff',pri:k.sensor?2:4}); s.position.set(0,(k.hub?5.6:1.6),0); s.material.depthTest=false; s.renderOrder=18; s.userData.small=true; g.add(s); labelSprites.push(s);
    const h=hotCyl('netdev',u,v,k.sensor?1.1:1.6,y-1.2,y+(k.hub?5:1.2),vis); h.userData.id=r.id; h.userData.dyn='net'; });
  netRuns(); netPlaceY(); requestRender(); }
// 11/17/26: draw the Ethernet runs (blue) and the internet line from the modem to the rack (orange).
// Route: up from the rack to the basement ceiling, along the joists, then straight up under 1st floor drops,
// up the wall between the stairs and the living room for 2nd floor drops, and out through the rim joist for outside gear.
function netRuns(){ const rows=netRows(), rack=rows.find(r=>r.kind==='Network rack'&&Number.isFinite(+r.u)); if(!rack) return;
  const G=new THREE.Group(); netGrp.add(G);
  const CEIL=-1.35, RIS=[23.55,16.2], ru=+rack.u, rv=+rack.v, ry=devY(rack)+4.4, F2=f2.position.y+0.6;
  const mRun=xr(new THREE.MeshBasicMaterial({color:0x2f80ed,transparent:true,opacity:.95})), mIsp=xr(new THREE.MeshBasicMaterial({color:0xf59e0b,transparent:true,opacity:.95}));
  const seg=(a,b,m,rad)=>{ const A=new THREE.Vector3(a[0],a[1],a[2]), B=new THREE.Vector3(b[0],b[1],b[2]), L=A.distanceTo(B); if(L<0.05) return;
    const c=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,L,8),m); c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()); c.renderOrder=14; G.add(c); };
  const path=(pts,m,rad)=>{ for(let i=1;i<pts.length;i++) seg(pts[i-1],pts[i],m,rad||0.13); };
  const tag=(t,u,y,v,col)=>{ const s=sprite(t,{h:2.3,size:42,weight:700,color:col||'#ffffff',pri:3}); s.position.set(u,y,v); s.material.depthTest=false; s.renderOrder=18; s.userData.small=true; G.add(s); labelSprites.push(s); };
  const base=[[ru,ry,rv],[ru,CEIL,rv]]; let up2=false;
  rows.forEach(r=>{ const k=NK[r.kind]||{}; if(r===rack||!Number.isFinite(+r.u)||!Number.isFinite(+r.v)) return; const u=+r.u, v=+r.v, y=devY(r);
    if(/modem/i.test(r.name||'')){ path([[u,y,v],[u,CEIL,v],[ru,CEIL,v],[ru,CEIL,rv],[ru,ry,rv]],mIsp,0.17); tag('Internet line: bring it to the rack',(u+ru)/2,CEIL+1.2,v+0.6,'#ffd28a'); return; }
    if(!k.wired) return;
    if(r.floor==='2nd floor'){ up2=true; path(base.concat([[RIS[0],CEIL,rv],[RIS[0],CEIL,RIS[1]],[RIS[0],F2,RIS[1]],[RIS[0],F2,v],[u,F2,v],[u,y,v]]),mRun); }
    else if(r.floor==='Outside'){ const wu=Math.min(38.04,Math.max(0,u)), wv=Math.min(24.34,Math.max(0,v)); path(base.concat([[wu,CEIL,rv],[wu,CEIL,wv],[wu,y,wv],[u,y,v]]),mRun); }
    else { path(base.concat([[u,CEIL,rv],[u,CEIL,v],[u,y,v]]),mRun); } });
  if(up2) tag('Riser: wall between the stairs and living room',RIS[0],(CEIL+F2)/2,RIS[1],'#cfe3ff');
  tag('Rack',ru,ry+1.6,rv,'#ffffff'); }
function netPlaceY(){ const rows=netRows(); let i=0;
  netGrp.children.forEach(g=>{ const r=rows.filter(x=>Number.isFinite(+x.u)&&Number.isFinite(+x.v))[i++]; if(r) g.position.y=devY(r); });
  hotGrp.children.filter(m=>m.userData.dyn==='net').forEach(m=>{ const r=netById[m.userData.id]; if(!r) return; const k=NK[r.kind]||NK.Other, y=devY(r); m.userData.py0=undefined; m.userData.drV=undefined; m.position.y=(y-1.2+y+(k.hub?5:1.2))/2; });
  netHeatIn.children.forEach(m=>{ if(m.userData.fl!=null) m.position.y=NFLOORS[m.userData.fl].y()+0.3; }); }
// ---- Wi-Fi model ----
const BANDS={'2.4':{f:2437,tx:20,int:3,ext:7,flr:10,fnd:18},'5':{f:5500,tx:23,int:4,ext:10,flr:14,fnd:25},'6':{f:6105,tx:23,int:5,ext:12,flr:16,fnd:30}};
const NEXP=2.4;
function wallSet(fp){ const B=fp.footprint, nearB=(p)=>{ for(let i=0,j=B.length-1;i<B.length;j=i++) if(ptSeg(p[0],p[1],B[j],B[i])<0.6) return true; return false; };
  const inner=fp.walls.map(w=>w.outer).filter(P=>P.filter(nearB).length/P.length<0.5).map(P=>({P,bb:[Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[1]))]}));
  return {fp:B,inner}; }
const WALLS={0:{fp:[[0,0],[0,24.34],[38.04,24.34],[38.04,0]],inner:[[[23.4,0.7],[23.75,0.7],[23.75,8.5],[23.4,8.5]],[[23.4,11.6],[23.75,11.6],[23.75,23.64],[23.4,23.64]]].map(P=>({P,bb:[23.4,23.75,P[0][1],P[2][1]]}))},1:wallSet(HS.fp1),2:wallSet(HS.fp2)};
function segX(ax,az,bx,bz,cx,cz,dx,dz){ const d1=(bx-ax)*(cz-az)-(bz-az)*(cx-ax), d2=(bx-ax)*(dz-az)-(bz-az)*(dx-ax), d3=(dx-cx)*(az-cz)-(dz-cz)*(ax-cx), d4=(dx-cx)*(bz-cz)-(dz-cz)*(bx-cx); return ((d1>0)!==(d2>0))&&((d3>0)!==(d4>0)); }
function polyCross(a,b,P){ let n=0; for(let i=0,j=P.length-1;i<P.length;j=i++) if(segX(a[0],a[1],b[0],b[1],P[j][0],P[j][1],P[i][0],P[i][1])) n++; return n; }
function innerWalls(a,b,W){ const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]); let n=0;
  W.inner.forEach(w=>{ if(w.bb[1]<x0||w.bb[0]>x1||w.bb[3]<z0||w.bb[2]>z1) return; const c=polyCross(a,b,w.P); if(c) n+=Math.ceil(c/2); }); return n; }
function rssi(ap,t,B){ const a=[ap.u,ap.v], b=[t.u,t.v], dm=Math.max(0.5,Math.hypot(ap.u-t.u,ap.v-t.v,ap.y-t.y)*0.3048);
  let L=20*Math.log10(B.f)-27.55+10*NEXP*Math.log10(dm); const af=ap.fi, tf=t.fi;
  if(af>=0&&tf>=0){ L+=Math.abs(af-tf)*B.flr+innerWalls(a,b,WALLS[tf])*B.int+polyCross(a,b,WALLS[tf].fp)*B.ext; if(af!==tf) L+=innerWalls(a,b,WALLS[af])*B.int*0.5; }
  else if(af>=0&&tf<0){ if(af===0) L+=B.fnd+innerWalls(a,b,WALLS[0])*B.int; else L+=innerWalls(a,b,WALLS[af])*B.int+Math.max(1,polyCross(a,b,WALLS[af].fp))*B.ext; }
  else if(af<0&&tf>=0){ L+=Math.max(1,polyCross(a,b,WALLS[tf].fp))*B.ext+innerWalls(a,b,WALLS[tf])*B.int+(tf===0?B.fnd:0); }
  else { const c=polyCross(a,b,WALLS[1].fp); if(c) L+=c*B.ext+innerWalls(a,b,WALLS[1])*B.int; }
  return B.tx-L; }
function apList(){ return netRows().filter(r=>(NK[r.kind]||{}).ap&&Number.isFinite(+r.u)).map(r=>({r,u:+r.u,v:+r.v,y:devY(r),fi:(NFLOORS[r.floor]||NFLOORS['1st floor']).i})); }
const WIFI_FL={B:0,'1':1,'2':2,yard:-1};
function wifiGrid(fl,cell){ const fi=WIFI_FL[fl], B=BANDS[WIFI.band]||BANDS['5'], APS=apList();
  let u0,u1,v0,v1,inside; if(fi>=0){ const P=WALLS[fi].fp; u0=Math.min(...P.map(p=>p[0])); u1=Math.max(...P.map(p=>p[0])); v0=Math.min(...P.map(p=>p[1])); v1=Math.max(...P.map(p=>p[1])); inside=(u,v)=>inPoly(u,v,P); }
  else { u0=-79; u1=73.2; v0=-124.4; v1=76.4; inside=(u,v)=>inPoly(u,v,Z.lot)&&!inPoly(u,v,HS.fp1.footprint); }
  const nx=Math.ceil((u1-u0)/cell), nz=Math.ceil((v1-v0)/cell), val=new Float32Array(nx*nz).fill(NaN);
  const ty=fi>=0?(fi===0?BF:fi===1?0:9)+3.5:GY+4;
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const u=u0+(i+0.5)*cell, v=v0+(j+0.5)*cell; if(!inside(u,v)) continue; let best=-200;
    for(const ap of APS){ const s=rssi(ap,{u,v,y:ty,fi},B); if(s>best) best=s; } val[j*nx+i]=APS.length?best:-200; }
  return {u0,v0,nx,nz,cell,val,fi}; }
const wcol=s=>s>=-60?[38,166,91]:s>=-67?[150,200,70]:s>=-75?[242,166,58]:s>=-82?[226,72,62]:[120,60,60];
function wifiStats(fl){ const G=wifiGrid(fl,fl==='yard'?6:1.5); let n=0,good=0,ok=0; G.val.forEach(s=>{ if(Number.isNaN(s)) return; n++; if(s>=-67) good++; else if(s>=-75) ok++; }); return {n,good:n?good/n:0,ok:n?ok/n:0}; }
function wifiDraw(){ disposeGrp(netHeatIn); disposeGrp(netHeatOut); $('wf-legend').hidden=WIFI.floor==='off'||!NETTOOL;
  if(!NETTOOL||WIFI.floor==='off'){ requestRender(); return; }
  const fl=WIFI.floor, G=wifiGrid(fl,fl==='yard'?2:0.5), cv=document.createElement('canvas'); cv.width=G.nx; cv.height=G.nz; const x=cv.getContext('2d'), im=x.createImageData(G.nx,G.nz);
  for(let k=0;k<G.val.length;k++){ const s=G.val[k]; if(Number.isNaN(s)) continue; const c=wcol(s); im.data[k*4]=c[0]; im.data[k*4+1]=c[1]; im.data[k*4+2]=c[2]; im.data[k*4+3]=fl==='yard'?150:200; }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(cv); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearFilter; t.encoding=THREE.sRGBEncoding;
  const W=G.nx*G.cell, H=G.nz*G.cell, g=new THREE.PlaneGeometry(W,H); g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide})); m.position.set(G.u0+W/2,0,G.v0+H/2); m.renderOrder=6;
  if(G.fi>=0){ m.userData.fl=G.fi===0?'Basement':G.fi===1?'1st floor':'2nd floor'; m.position.y=NFLOORS[m.userData.fl].y()+0.3; netHeatIn.add(m); } else { m.position.y=GY+0.4; netHeatOut.add(m); }
  requestRender(); }
function wifiFloorLayers(fl){ if(fl==='B'){ setLayer('l-roof',false); setLayer('l-f2',false); setLayer('l-f1',false); setLayer('l-base',true); }
  else if(fl==='1'){ setLayer('l-base',false); setLayer('l-roof',false); setLayer('l-f2',false); setLayer('l-f1',true); }
  else if(fl==='2'){ setLayer('l-base',false); setLayer('l-roof',false); setLayer('l-f1',true); setLayer('l-f2',true); }
  else { setLayer('l-base',false); setLayer('l-f1',true); setLayer('l-f2',true); setLayer('l-roof',true); } }
// ---- cameras ----
const CAM_OBST=()=>{ const o=[HOUSE_R,PORCH_R,[38.04,40.6,10,14.7],[33.8,43.8,-82.4,-66.4]]; if(GAR) o.push(garRect()); return o; };
function rayRect(o,d,r){ let t0=0,t1=1e9; for(const [oc,dc,lo,hi] of [[o[0],d[0],r[0],r[1]],[o[1],d[1],r[2],r[3]]]){ if(Math.abs(dc)<1e-9){ if(oc<lo||oc>hi) return null; } else { let a=(lo-oc)/dc,b=(hi-oc)/dc; if(a>b){ const z=a; a=b; b=z; } t0=Math.max(t0,a); t1=Math.min(t1,b); if(t0>t1) return null; } } return t0>1e-6?t0:null; }
function camOrigin(r){ const a=(+r.yaw||0)*Math.PI/180; return [+r.u+Math.cos(a)*0.8,+r.v+Math.sin(a)*0.8]; }
function camSees(r,p){ const o=camOrigin(r), dx=p[0]-o[0], dz=p[1]-o[1], d=Math.hypot(dx,dz), rg=+r.range||60, fov=+r.fov||100; if(d>rg) return false;
  let da=Math.atan2(dz,dx)*180/Math.PI-(+r.yaw||0); da=((da+540)%360)-180; if(Math.abs(da)>fov/2) return false;
  const dir=[dx/d,dz/d]; return !CAM_OBST().some(R=>{ const t=rayRect(o,dir,R); return t!=null&&t<d-0.3; }); }
const CAM_PAL=[0x4fc3f7,0xffb74d,0xba68c8,0x81c784,0xf06292,0x4db6ac,0xfff176,0x9575cd];
function camsOutside(){ return netRows().filter(r=>(NK[r.kind]||{}).cam&&r.floor==='Outside'&&Number.isFinite(+r.u)); }
function camDraw(){ disposeGrp(camGrp); if(!NETTOOL||!$('nt-fov').checked||!$('l-net').checked){ requestRender(); return; }
  camsOutside().forEach((r,ci)=>{ const o=camOrigin(r), rg=+r.range||60, fov=+r.fov||100, a0=(+r.yaw||0)-fov/2, pts=[o], col=CAM_PAL[ci%CAM_PAL.length];
    for(let a=a0;a<=a0+fov+0.01;a+=2){ const rad=a*Math.PI/180, d=[Math.cos(rad),Math.sin(rad)]; let L=rg; CAM_OBST().forEach(R=>{ const t=rayRect(o,d,R); if(t!=null&&t<L) L=t; }); pts.push([o[0]+d[0]*L,o[1]+d[1]*L]); }
    camGrp.add(flat(pts,GY+0.36,col,0.22,5)); camGrp.add(ribbon(pts.concat([o]),0.35,GY+0.5,col,0.9)); });
  requestRender(); }
const CAM_SPOTS=[['Front door',[18.9,26.5]],['Driveway by the house',[-23.5,22]],['Driveway at the street',[-23.5,74]],['Back deck',[3.4,-7]],['Pool deck stairs',[37,-14]],['Shed door',[38.8,-64.8]],['North side yard',[47,12]],['Back yard, south half',[-20,-50]]];
// ---- cable runs ----
const FP_R=[0,38.04,0,24.34];
function cableRuns(){ const rows=netRows(), rack=rows.find(r=>r.kind==='Network rack'&&Number.isFinite(+r.u)); if(!rack) return null; const ry=devY(rack)+4, out=[];
  rows.forEach(r=>{ const k=NK[r.kind]||{}; if(!k.wired||r===rack||!Number.isFinite(+r.u)) return; const u=+r.u, v=+r.v, y=devY(r);
    const dH=ptRect(u,v,FP_R), dP=ptRect(u,v,PORCH_R), off=Math.min(dH,dP), wallPt=dP<dH?onRect(u,v,PORCH_R):onRect(u,v,FP_R), yard=r.floor==='Outside'&&off>3;
    const ru=+rack.u, rv=+rack.v, horiz=yard?Math.abs(wallPt[0]-ru)+Math.abs(wallPt[1]-rv)+Math.hypot(u-wallPt[0],v-wallPt[1]):Math.abs(u-ru)+Math.abs(v-rv);
    const vert=Math.abs(y-ry)+(r.floor==='Outside'&&!yard?2:4);
    const ft=Math.round((horiz+vert)*1.1+10); out.push({r,ft,yard,poe:k.poe||0}); });
  return {rack,out}; }
function hubReach(){ const rows=netRows(), hubs=rows.filter(r=>(NK[r.kind]||{}).zb&&Number.isFinite(+r.u)), sens=rows.filter(r=>(NK[r.kind]||{}).sensor&&Number.isFinite(+r.u));
  return sens.map(s=>{ let best=null; hubs.forEach(h=>{ const fd=Math.abs((NFLOORS[s.floor]||{i:1}).i-(NFLOORS[h.floor]||{i:1}).i), d=Math.hypot(+s.u-(+h.u),+s.v-(+h.v),devY(s)-devY(h)); if(!best||d+fd*20<best.d+best.fd*20) best={h,d,fd}; });
    return {s,best,ok:!!best&&best.d<=40&&best.fd<=1}; }); }
function netUI(){ const rows=netRows(), cnt=k=>rows.filter(r=>(NK[r.kind]||{})[k]).length, V=$('nt-verdict');
  const aps=cnt('ap'), cams=cnt('cam'), sens=cnt('sensor'), seed=rows.length&&rows.every(isSeed);
  V.className='verdict '+(rows.length?'ok':'none');
  V.innerHTML=rows.length?`<b>${rows.length} devices${seed?' suggested':''}</b><span>${aps} access point${aps===1?'':'s'}, ${cams} camera${cams===1?'':'s'}, ${sens} sensor${sens===1?'':'s'}${seed?'. A starting idea; save it to change it.':'.'}</span>`:'<b>No gear yet</b><span>Add a device, or start from the suggested layout.</span>';
  // Wi-Fi coverage per floor
  const st=[['Basement','B'],['1st floor','1'],['2nd floor','2'],['Yard','yard']].map(([n,f])=>({n,s:wifiStats(f)}));
  $('wf-checks').innerHTML=aps?st.map(({n,s})=>{ const p=Math.round(s.good*100), cls=p>=90?'ok':p>=70?'warn':'bad'; return `<li><span class="chip ${cls}">${p}%</span><span class="ck">${n}</span><span class="cv">${p}% good · ${Math.round(s.ok*100)}% fair</span></li>`; }).join(''):'<li><span class="chip info">None</span><span class="ck">No access points placed</span></li>';
  // cameras
  const camsO=camsOutside();
  $('nt-cams').innerHTML=CAM_SPOTS.map(([n,p])=>{ const by=camsO.filter(r=>camSees(r,p)); return `<li><span class="chip ${by.length?'ok':'bad'}">${by.length?(by.length>1?by.length+' cams':'Seen'):'Blind'}</span><span class="ck">${n}</span>${by.length?`<span class="cv">${escH(by.map(r=>r.name).join(', '))}</span>`:''}</li>`; }).join('');
  // cable runs
  const C=cableRuns();
  if(!C){ $('nt-cable').innerHTML='<p class="small" style="padding:0">Place a network rack to work out the cable runs.</p>'; }
  else { const tot=C.out.reduce((a,x)=>a+x.ft,0), poe=C.out.reduce((a,x)=>a+x.poe,0), long=C.out.reduce((a,x)=>x.ft>a.ft?x:a,{ft:0}), ports=C.out.length, sw=ports+2<=8?8:ports+2<=16?16:24, yard=C.out.filter(x=>x.yard), over=C.out.filter(x=>x.ft>328);
    $('nt-cable').innerHTML=`<dl class="rec soil" style="border-top:0;padding-top:0"><dt>Runs</dt><dd>${ports} from the rack</dd><dt>Cable</dt><dd>≈${tot.toLocaleString()} ft · ${Math.max(1,Math.ceil(tot/1000))} × 1,000 ft box</dd><dt>Longest</dt><dd>${long.ft?`${long.ft} ft (${escH(long.r.name)})`:'—'}</dd><dt>Switch</dt><dd>${sw}-port PoE, ≥${Math.ceil(poe*1.25/10)*10} W budget</dd></dl>`
      +`<table class="scmp"><thead><tr><th>Device</th><th>Run</th></tr></thead><tbody>${C.out.sort((a,b)=>b.ft-a.ft).map(x=>`<tr><td>${escH(x.r.name)}${x.yard?' · <b>buried</b>':''}</td><td>${x.ft} ft</td></tr>`).join('')}</tbody></table>`
      +(over.length?`<p class="small" style="color:var(--bad-fg)">${over.length} run${over.length>1?'s are':' is'} over Ethernet's 328 ft (100 m) limit.</p>`:'')
      +(yard.length?`<p class="small">${yard.length} run${yard.length>1?'s go':' goes'} under the yard. Use conduit and direct-burial cable, and trace it in Buried lines.</p>`:''); }
  // sensors to hub
  const HR=hubReach(), bad=HR.filter(x=>!x.ok);
  $('nt-hub').innerHTML=HR.length?`<li><span class="chip ${bad.length?'warn':'ok'}">${HR.length-bad.length}/${HR.length}</span><span class="ck">Sensors near a hub</span><span class="cv">${bad.length?`Add a plug-in Zigbee repeater near: ${escH(bad.map(x=>x.s.name).join(', '))}`:'All within about 40 ft and one floor of the hub.'}</span></li>`:'';
  // list
  $('nt-list').innerHTML=rows.map(r=>{ const k=NK[r.kind]||NK.Other; return `<div class="relrow" role="button" tabindex="0" data-net="${escH(r.id)}"><span class="dot" style="background:${hexCss(k.col===0xf4f4f0?0xb9c2c4:k.col)}"></span><span class="t">${escH(r.name||r.kind)}<small>${escH([r.kind,r.floor,r.status].filter(Boolean).join(' · '))}</small></span></div>`; }).join('');
  const canSeed=BOOK.canWrite&&BOOK.ready&&!(BOOK.data.net||[]).length;
  $('nt-seedbtn').hidden=!canSeed; $('nt-add').disabled=false; }
function netRefresh(){ netBuild(); if(NETTOOL){ netUI(); wifiDraw(); camDraw(); } if(selKey==='netdev') INSPECT.refresh(); }
function netAdd(){ if(!needWrite()) return; lay('l-net')(); const fl=WIFI.floor==='B'?'Basement':WIFI.floor==='2'?'2nd floor':WIFI.floor==='yard'?'Outside':'1st floor';
  placeStart('point',{prompt:`Tap the spot (${fl.toLowerCase()}; you can change the floor next)`,color:0x8b5cf6,done:p=>{ BOOK.open('net'); BOOK.startEdit('net','new',{floor:fl,status:'Planned',u:p[0],v:p[1]}); }}); }
async function netSeedSave(){ if(!needWrite()) return; $('nt-seedbtn').disabled=true; try{ await BOOK.addMany('net',NET_SEED.map(({id,...r})=>r)); }catch(e){ alert('Could not save the layout.'); } $('nt-seedbtn').disabled=false; }
$('nt-add').addEventListener('click',netAdd);
$('nt-seedbtn').addEventListener('click',netSeedSave);
$('nt-list').addEventListener('click',e=>{ const r=e.target.closest('[data-net]'); if(r) show('netdev',{id:r.dataset.net,fly:true}); });
$('nt-list').addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.dataset.net){ e.preventDefault(); e.target.click(); } });
function netVis(){ netGrp.visible=$('l-net').checked&&NETTOOL; requestRender(); }
$('nt-plan').addEventListener('click',()=>{ const n=$('l-net'); if(!n.checked){ n.checked=true; n.dispatchEvent(new Event('change')); }
  try{ setPresetView('clean'); }catch(e){} ['l-roof','l-f2','l-f1','l-yard'].forEach(id=>setLayer(id,false)); setLayer('l-base',true); local.updateMatrixWorld(true);
  const t=toW(24,-1,9), p=toW(-8,46,46); VIEWS._sv={pos:[p.x,p.y,p.z],tgt:[t.x,t.y,t.z]}; go('_sv'); });
$('l-net').addEventListener('change',()=>{ netVis(); camDraw(); });
$('nt-fov').addEventListener('change',camDraw);
document.querySelectorAll('input[name="wfl"]').forEach(r=>{ r.checked=r.value===WIFI.floor; r.addEventListener('change',()=>{ WIFI.floor=r.value; xStore.set('rp-wfl',r.value); wifiFloorLayers(r.value); wifiDraw(); if(r.value==='yard') go('lot'); else if(r.value!=='off') wifiView(); }); });
function wifiView(){ local.updateMatrixWorld(true); const t=local.localToWorld(new THREE.Vector3(19,WIFI.floor==='B'?BF:WIFI.floor==='2'?9:0,12.17)); const d=camera.position.clone().sub(controls.target); let fx=d.x,fz=d.z,fl=Math.hypot(fx,fz); if(fl<1){ fx=0.6; fz=0.8; fl=1; }
  VIEWS._wf={pos:[t.x+fx/fl*24,t.y+62,t.z+fz/fl*24],tgt:[t.x,t.y,t.z]}; go('_wf'); }
document.querySelectorAll('input[name="wband"]').forEach(r=>{ r.checked=r.value===WIFI.band; r.addEventListener('change',()=>{ WIFI.band=r.value; xStore.set('rp-wband',r.value); wifiDraw(); if(NETTOOL) netUI(); }); });
const netRec=id=>netById[id];
async function netPatch(id,p){ const r=netRec(id); if(!r) return; if(isSeed(r)){ alert('Save the suggested layout first (Plan > Network), then you can move and aim each device.'); return; } if(!needWrite()) return; try{ await BOOK.update('net',id,p); }catch(e){ alert('Could not save.'); } }
INFO.netdev={kick:'Network & smart home',t:id=>{ const r=netRec(id); return r?(r.name||r.kind):'Device'; },s:id=>{ const r=netRec(id); return r?[r.kind,r.floor,r.status].filter(Boolean).join(' · '):''; },
  f:id=>{ const r=netRec(id); if(!r) return []; const k=NK[r.kind]||{}, f=[];
    const C=cableRuns(), run=C&&C.out.find(x=>x.r.id===r.id); if(run) f.push(['Cable from the rack',`≈${run.ft} ft${run.yard?', partly buried':''}`]); if(k.poe) f.push(['PoE draw',`≈${k.poe} W`]);
    if(k.cam){ const a=(+r.yaw||0)*Math.PI/180; f.push(['Aimed',`${compassPt(bearingOf(new THREE.Vector3(Math.cos(a),0,Math.sin(a))))} (${Math.round(bearingOf(new THREE.Vector3(Math.cos(a),0,Math.sin(a))))}°)`],['View',`${+r.fov||100}°, about ${+r.range||60} ft`]);
      if(r.floor==='Outside'){ const sp=CAM_SPOTS.filter(([,p])=>camSees(r,p)).map(([n])=>n); f.push(['Sees',sp.length?sp.join(', '):'None of the key spots']); } }
    if(k.ap){ const B=BANDS[WIFI.band]; f.push(['Band shown',`${WIFI.band} GHz, ≈${B.tx} dBm EIRP`]); }
    if(k.sensor){ const h=hubReach().find(x=>x.s.id===r.id); if(h) f.push(['To the hub',h.best?`≈${Math.round(h.best.d)} ft${h.best.fd?`, ${h.best.fd} floor`:''}${h.ok?' ✓':', add a repeater'}`:'No hub placed']); }
    ['make','model','ip','mac','port'].forEach(x=>{ if(r[x]) f.push([{make:'Make',model:'Model',ip:'IP',mac:'MAC',port:'Switch port'}[x],r[x]]); });
    return f; },
  note:id=>{ const r=netRec(id); if(!r) return ''; return ((NK[r.kind]||{}).note||'')+(r.notes?' '+r.notes:'')+(isSeed(r)?' Suggested spot, not saved yet.':''); },
  fly:id=>{ const r=netRec(id); return r&&Number.isFinite(+r.u)?[+r.u,+r.v,Math.max(0,devY(r)),70]:null; },
  acts:id=>{ const r=netRec(id), cam=r&&(NK[r.kind]||{}).cam; return [['Edit',()=>{ const r=netRec(selId); if(!r) return; if(isSeed(r)){ alert('Save the suggested layout first (Plan > Network).'); return; } BOOK.focus('net',r.id); }],
        ['Move',()=>{ const id=selId, r=netRec(id); if(!r) return; if(isSeed(r)){ netPatch(id,{}); return; } placeStart('point',{prompt:'Tap the new spot',color:0x8b5cf6,done:p=>netPatch(id,{u:p[0],v:p[1]})}); }],
        ['Turn left 15°',()=>{ const r=netRec(selId); if(r&&(NK[r.kind]||{}).cam) netPatch(selId,{yaw:((+r.yaw||0)-15+540)%360-180}); }],
        ['Turn right 15°',()=>{ const r=netRec(selId); if(r&&(NK[r.kind]||{}).cam) netPatch(selId,{yaw:((+r.yaw||0)+15+540)%360-180}); }],
        ['Network tool',()=>{ hide(); setTab('plan','network'); }]].filter(a=>cam||!/^Turn/.test(a[0])); }};
LAYER_OF.netdev=['l-net'];
window.__xPick=e=>{ if(!netGrp.visible) return null; setNdc(e); const ms=hotGrp.children.filter(m=>m.userData.dyn==='net'); const h=ray.intersectObjects(ms,false)[0]; return h?{k:'netdev',id:h.object.userData.id}:null; };
{ const _layout=layout; layout=function(){ _layout(); netPlaceY(); }; }

