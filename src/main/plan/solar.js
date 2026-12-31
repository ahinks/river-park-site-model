// ---------- SOLAR PLANNER: sun path, sky model and ray-traced shade against the model ----------
const V3=THREE.Vector3, RAD=Math.PI/180, LATR=42.0554*RAD;
const solarGrp=new THREE.Group(); local.add(solarGrp); solarGrp.visible=false;
// Monthly average daily sunlight on flat ground, kWh/m²/day. Approximate long-term values for the Springfield-Hartford area.
const GHI=[1.95,2.80,3.85,4.75,5.45,5.85,5.90,5.20,4.20,2.95,1.90,1.55];
const DAYS=[31,28,31,30,31,30,31,31,30,31,30,31], NREP=[17,47,75,105,135,162,198,228,258,288,318,344];
const ALB=[0.35,0.35,0.25,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.2,0.3];   // ground reflectance, higher with snow
const MON=['J','F','M','A','M','J','J','A','S','O','N','D'];
scene.updateMatrixWorld(true);
const invLocal=new THREE.Matrix4().copy(local.matrixWorld).invert();
const toLocalDir=(x,y,z)=>new V3(x,y,z).transformDirection(invLocal);
const toWorldDir=v=>v.clone().transformDirection(local.matrixWorld);
const bearingOf=vl=>{ const w=toWorldDir(vl); return ((Math.atan2(w.x,-w.z)/RAD)%360+360)%360; };
// typical day of each month, every 15 minutes of solar time: sun direction (house frame) and the sunlight split into direct and diffuse
const STEPS=(()=>{ const out=[], dt=0.25;
  for(let m=0;m<12;m++){ const n=NREP[m], dec=23.45*Math.sin(2*Math.PI*(284+n)/365)*RAD;
    const ws=Math.acos(Math.max(-1,Math.min(1,-Math.tan(LATR)*Math.tan(dec)))), Gon=1.367*(1+0.033*Math.cos(2*Math.PI*n/365));
    const H0=24/Math.PI*Gon*(Math.cos(LATR)*Math.cos(dec)*Math.sin(ws)+ws*Math.sin(LATR)*Math.sin(dec));
    const H=GHI[m], KT=Math.min(0.8,H/H0), wsd=ws/RAD;
    const fd=wsd<81.4?1.391-3.560*KT+4.189*KT*KT-2.137*KT*KT*KT:1.311-3.022*KT+3.427*KT*KT-1.821*KT*KT*KT;   // Erbs daily diffuse fraction
    const Hd=H*Math.max(0.1,Math.min(1,fd));
    const a=0.409+0.5016*Math.sin(ws-60*RAD), b=0.6609-0.4767*Math.sin(ws-60*RAD), den=Math.sin(ws)-ws*Math.cos(ws);
    for(let w=-ws+dt*7.5*RAD; w<ws; w+=dt*15*RAD){ const cw=Math.cos(w); if(cw<=Math.cos(ws)) continue;
      const rt=Math.PI/24*(a+b*cw)*(cw-Math.cos(ws))/den, rd=Math.PI/24*(cw-Math.cos(ws))/den;   // Collares-Pereira and Rabl hourly split
      const U=Math.sin(LATR)*Math.sin(dec)+Math.cos(LATR)*Math.cos(dec)*cw; if(U<=0.015) continue;
      const I=rt*H*dt, Id=Math.min(I,rd*Hd*dt), Ib=Math.max(0,I-Id), I0=Gon*U*dt;
      const E=-Math.cos(dec)*Math.sin(w), N=Math.cos(LATR)*Math.sin(dec)-Math.sin(LATR)*Math.cos(dec)*cw;
      const d=toLocalDir(E,U,-N); out.push({m,U,I,Id,Ib,Ai:Math.min(1,Ib/I0),d:[d.x,d.z,d.y],dv:d}); } }
  return out; })();
const COARSE=STEPS.filter((s,i)=>i%4===0);

const PANELS={
  std:{name:'Standard mono, ~430 W',w:430,L:5.65,W:3.72,bif:0,temp:1,note:'TOPCon, about 21.5% efficient. Best price per watt.'},
  bif:{name:'Bifacial glass-glass, ~440 W',w:440,L:5.78,W:3.72,bif:1,temp:1,note:'The back side catches light off the grass and snow. Worth it on a ground mount; on a roof it acts like a standard panel.'},
  prem:{name:'Premium high-efficiency, ~445 W',w:445,L:5.65,W:3.72,bif:0,temp:1.01,note:'Back-contact or heterojunction, about 22.5 to 23%. Copes slightly better with heat and partial shade; costs more per watt.'},
};
let SOL={on:true,n:3,mount:'ground',panel:'std',tilt:40,u:null,v:null,small:false};
try{ const s=JSON.parse(localStorage.getItem('rp-solar')||'null'); if(s&&typeof s==='object') SOL=Object.assign(SOL,s); }catch(e){}
if(!PANELS[SOL.panel]) SOL.panel='std'; if(![3,6].includes(SOL.n)) SOL.n=3; if(!['ground','garage','house'].includes(SOL.mount)) SOL.mount='ground';
const saveSol=()=>{ try{ localStorage.setItem('rp-solar',JSON.stringify(SOL)); }catch(e){} };

// shade casters as boxes in house-frame feet [u0,u1,v0,v1,y0,y1]; the gambrel is stepped to follow its profile
function shadeBoxes(skip){ const B=[];
  if(skip!=='house') B.push([0,38.04,0,24.34,-1,8.3],[0,38.04,0,22.5,8.3,16.7],[0,38.04,0,17,16.7,19],[0,38.04,3,14,19,20.55],
    [PORCH_R[0],PORCH_R[1],PORCH_R[2],PORCH_R[3],-1,8.3],[PORCH_R[0],PORCH_R[1],0.5,9.1,8.3,12.5]);
  B.push([38.05,40.6,10,14.7,-1,24.2],[32.3,61.5,-40,-29.2,-1,3],[35,58.8,-45.6,-23.6,-1,3],[38.5,55.3,-48.2,-21,-1,3],[40.5,59.5,-21.5,-9.5,-1,5.85],[33.8,43.8,-82.4,-66.4,-1,8.9]);
  if(GAR&&skip!=='garage') B.push(...garGeom().boxes);
  return B; }
function rayHits(p,d,B){ for(let i=0;i<B.length;i++){ const b=B[i]; let t0=1e-3,t1=1e9,miss=false;
    for(let k=0;k<3;k++){ const o=p[k], dd=d[k], lo=b[k*2], hi=b[k*2+1];
      if(Math.abs(dd)<1e-9){ if(o<lo||o>hi){ miss=true; break; } }
      else { let ta=(lo-o)/dd, tb=(hi-o)/dd; if(ta>tb){ const t=ta; ta=tb; tb=t; } if(ta>t0) t0=ta; if(tb<t1) t1=tb; if(t0>t1){ miss=true; break; } } }
    if(!miss) return true; } return false; }

// where the panels go, for each kind of mount
function quad(o,a,b){ return [o.clone(),o.clone().add(a),o.clone().add(a).add(b),o.clone().add(b)]; }
function arrayLayout(cfg){ cfg=cfg||SOL; const P=PANELS[cfg.panel], rows=cfg.n===6?2:1, cols=3, gap=0.08, up=new V3(0,1,0), out={panels:[],cfg};
  if(cfg.mount==='ground'){ if(cfg.u==null) return {err:'Tap "Find the best spot" to place the array.'};
    const tilt=cfg.tilt*RAD, f=toLocalDir(0,0,1); f.y=0; f.normalize(); const r=new V3().crossVectors(up,f).normalize();
    const S=rows*P.L+(rows-1)*gap, Wd=cols*P.W+(cols-1)*gap, depth=S*Math.cos(tilt), clr=3;
    const s=f.clone().multiplyScalar(-Math.cos(tilt)).addScaledVector(up,Math.sin(tilt)), nrm=f.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(up,Math.cos(tilt));
    const C=new V3(cfg.u,GY,cfg.v), bl=C.clone().addScaledVector(f,depth/2).addScaledVector(r,-Wd/2).add(new V3(0,clr,0));
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){ const o=bl.clone().addScaledVector(r,j*(P.W+gap)).addScaledVector(s,i*(P.L+gap)); out.panels.push({c:quad(o,r.clone().multiplyScalar(P.W),s.clone().multiplyScalar(P.L)),n:nrm,land:false}); }
    out.foot=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>{ const p=C.clone().addScaledVector(f,a*depth/2).addScaledVector(r,b*Wd/2); return [p.x,p.z]; });
    out.legs=[]; [0.06,0.5,0.94].forEach(t=>{ const lo=bl.clone().addScaledVector(r,t*Wd), hi=lo.clone().addScaledVector(s,S*0.92); out.legs.push(lo,hi); });
    Object.assign(out,{tilt:cfg.tilt,face:180,f,r,s,nrm,S,Wd,depth,top:clr+S*Math.sin(tilt),clr,center:C}); return out; }
  if(cfg.mount==='garage'){ if(!GAR) return {err:'Pick a garage above first. Its south roof is a strong spot for panels.'};
    const g=garGeom(); if(!g.ew) return {err:'Set the garage ridge to east-west so one roof face points south.',fix:'ridge'};
    const half=GAR.w/2, s=new V3(half,g.rise,0).normalize(), nrm=new V3(-g.rise,half,0).normalize(), along=new V3(0,0,1), Ls=Math.hypot(half,g.rise);
    const useV=GAR.d-6, useS=Ls-1.5-1.0; let land=false, cw=P.W, rh=P.L;
    if(!(cols*P.W+(cols-1)*gap<=useV&&rows*P.L+(rows-1)*gap<=useS)){ land=true; cw=P.L; rh=P.W; if(!(cols*cw+(cols-1)*gap<=useV&&rows*rh+(rows-1)*gap<=useS)) return {err:`${cfg.n} panels don't fit on this garage roof with fire-code edge clearances. Try a longer garage.`}; }
    const blockV=cols*cw+(cols-1)*gap, blockS=rows*rh+(rows-1)*gap, sStart=1.0+(useS-blockS)/2;
    const eave=new V3(g.u0,g.top,(g.v0+g.v1)/2-blockV/2), bl=eave.clone().addScaledVector(s,sStart).addScaledVector(nrm,0.35);
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){ const o=bl.clone().addScaledVector(along,j*(cw+gap)).addScaledVector(s,i*(rh+gap)); out.panels.push({c:quad(o,along.clone().multiplyScalar(cw),s.clone().multiplyScalar(rh)),n:nrm,land}); }
    Object.assign(out,{tilt:Math.atan(g.p)/RAD,face:bearingOf(new V3(-1,0,0)),nrm,roof:true,skip:'garage'}); return out; }
  // house: upper front slope of the gambrel, facing the street
  const run=G.bF-G.rV, rise=G.rY-G.bY, s=new V3(0,rise,-run).normalize(), nrm=new V3(0,run,rise).normalize(), along=new V3(1,0,0), Ls=Math.hypot(run,rise);
  const cw=P.L, rh=P.W, blockU=cols*cw+(cols-1)*gap, blockS=rows*rh+(rows-1)*gap;
  if(blockS>Ls-1.8) return {err:'Not enough room on this roof face.'};
  const bl=new V3(19-blockU/2,G.bY,G.bF).addScaledVector(s,0.3+(Ls-1.8-blockS)/2).addScaledVector(nrm,0.35);
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){ const o=bl.clone().addScaledVector(along,j*(cw+gap)).addScaledVector(s,i*(rh+gap)); out.panels.push({c:quad(o,along.clone().multiplyScalar(cw),s.clone().multiplyScalar(rh)),n:nrm,land:true}); }
  Object.assign(out,{tilt:Math.atan(rise/run)/RAD,face:bearingOf(new V3(0,0,1)),nrm,roof:true,skip:'house'}); return out;
}

// energy: sunlight on each panel every 15 minutes, direct light only where rays to the sun clear the model
function evalArray(lay,coarse){ const cfg=lay.cfg, P=PANELS[cfg.panel], kw=P.w/1000, ground=cfg.mount==='ground', sys=0.80*(ground?1:0.98)*P.temp;
  const steps=coarse?COARSE:STEPS, wm=coarse?4:1, B=shadeBoxes(lay.skip), mon=new Array(12).fill(0), monI=new Array(12).fill(0); let tot=0, ideal=0, totM=0;
  const env=typeof ENV==='object'&&ENV.ok&&lay.skip!=='all', off=env?envOff(lay):0; let svfC=null;
  lay.panels.forEach(pn=>{ const n=pn.n, cb=n.y, nn=[n.x,n.z,n.y], c=pn.c;
    const pts=coarse?[[0.5,0.5]]:[[0.5,0.5],[0.2,0.2],[0.8,0.2],[0.8,0.8],[0.2,0.8]];
    const P3=pts.map(([a,b])=>{ const p=c[0].clone().lerp(c[1],a), q=c[3].clone().lerp(c[2],a), x=p.lerp(q,b); return [x.x,x.z,x.y]; });
    const W3=env?P3.map(p=>envW(p,off)):null;
    const svf=env?(coarse&&svfC?svfC:(svfC=skyView(P3[0],W3[0],nn,B,coarse))):[1,1];
    steps.forEach(st=>{ const ct=st.d[0]*nn[0]+st.d[1]*nn[1]+st.d[2]*nn[2]; let vis=0, visM=0;
      if(ct>0) P3.forEach((p,i)=>{ if(!rayHits(p,st.d,B)){ visM++; vis+=env?envT(W3[i],st.w,st.on):1; } }); vis/=P3.length; visM/=P3.length;
      const Rb=Math.max(0,ct)/st.U, beam=st.Ib*Rb+st.Id*st.Ai*Rb, sky=st.Id*(1-st.Ai)*(1+cb)/2, grd=st.I*ALB[st.m]*(1-cb)/2;   // Hay-Davies sky
      const bif=ground&&P.bif?([11,0,1].includes(st.m)?1.09:1.05):1, k=kw*sys*bif*DAYS[st.m]*wm, sv=env?svf[st.on?1:0]:1;
      const e=(beam*vis+sky*sv+grd)*k, eM=(beam*visM+sky+grd)*k, ei=(beam+sky+grd)*k; mon[st.m]+=e; monI[st.m]+=ei; tot+=e; totM+=eM; ideal+=ei; }); });
  let worst=0, wr=1; mon.forEach((v,i)=>{ const r=monI[i]>0?v/monI[i]:1; if(r<wr){ wr=r; worst=i; } });
  return {tot,ideal,mon,monI,loss:ideal>0?1-tot/ideal:0,lossM:ideal>0?1-totM/ideal:0,env,worst}; }
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const REF={}; function refPerPanel(pk){ if(REF[pk]) return REF[pk]; const t=35*RAD, n=toLocalDir(0,Math.cos(t),Math.sin(t));
  const o=new V3(0,500,0); REF[pk]=evalArray({cfg:{panel:pk,mount:'ground'},panels:[{c:[o,o,o,o],n}],skip:'all'}).ideal; return REF[pk]; }

// planning checks for a ground mount (assumptions, see the notes)
function groundChecks(lay){ const rows=[], D=DIST[curDist], sb=SOL.small?{front:D.front,rear:5,side:5}:{front:D.front,rear:D.rear,side:D.side};
  const us=lay.foot.map(p=>p[0]), vs=lay.foot.map(p=>p[1]), bb=[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)];
  const m={front:L.vF-bb[3],rear:bb[2]-L.vR,south:bb[0]-L.uS,north:L.uN-bb[1]}, need={front:sb.front,rear:sb.rear,south:sb.side,north:sb.side};
  const lacks=Object.keys(m).filter(k=>m[k]<need[k]-0.01), nm={front:'front',rear:'rear',south:'south side',north:'north side'};
  const tight=Object.keys(m).sort((a,b)=>(m[a]-need[a])-(m[b]-need[b]))[0];
  rows.push(lacks.length?{l:'bad',t:'Setbacks',v:lacks.map(k=>`${nm[k]} ${fmtFt(Math.max(0,m[k]))}, needs ${need[k]}'`).join(' · ')}:{l:'ok',t:'Setbacks',v:`Closest: ${nm[tight]}, ${fmtFt(m[tight])} (needs ${need[tight]}')${SOL.small?' under the 5 ft small-structure rule':''}`});
  const grow=(r,c)=>[r[0]-c,r[1]+c,r[2]-c,r[3]+c];
  const clash=OBST.filter(([n])=>!/pool/.test(n)).filter(([,r])=>rectGap(bb,grow(r,3))<0).map(([n])=>n);
  if(GAR&&rectGap(bb,grow(garRect(),3))<0) clash.push('the planned garage');
  const pool=rectGap(bb,[32.3,61.5,-49.2,-9.5]); if(pool<10) clash.push('the pool (keep 10 ft for wiring)');
  const dr=[]; for(let i=0;i<=4;i++) for(let j=0;j<=4;j++){ const u=bb[0]-2+(bb[1]-bb[0]+4)*i/4, v=bb[2]-2+(bb[3]-bb[2]+4)*j/4; if(inPoly(u,v,Z.drive)) dr.push(1); }
  if(dr.length) clash.push('the driveway');
  rows.push(clash.length?{l:'bad',t:'Clear of other things',v:'Too close to '+clash.join(', ')}:{l:'ok',t:'Clear of other things',v:'3 ft from structures, off the driveway, 10 ft from the pool'});
  const gt=rectGap(bb,TR), gd=rectGap(bb,[SEP.db.u-1,SEP.db.u+1,SEP.db.v-0.6,SEP.db.v+0.6]), gf=rectGap(bb,FR), sep=Math.min(gt,gd,gf);
  rows.push(sep<10?{l:'bad',t:'Septic clearance',v:sep<0?'Sits on the septic system':`${fmtFt(sep)} from the septic system (keeping 10')`}:{l:'ok',t:'Septic clearance',v:`${fmtFt(sep)} from the nearest septic part`});
  const wd=ptRect(SEP.well[0],SEP.well[1],bb); rows.push(wd<10?{l:'bad',t:'Well',v:`${fmtFt(wd)} from the well cap (keeping 10' for pump access)`}:{l:'ok',t:'Well',v:`${fmtFt(wd)} from the well cap`});
  const corners=lay.foot.concat([[(bb[0]+bb[1])/2,(bb[2]+bb[3])/2]]);
  if(GEO.wetBuf.some(poly=>corners.some(([u,v])=>inPoly(u,v,poly)))) rows.push({l:'bad',t:'Wetland buffer',v:'Inside the 100 ft buffer. Would need a Conservation Commission filing'});
  return {rows,level:rows.some(x=>x.l==='bad')?'bad':'ok',bb}; }

// search the yard on a 4 ft grid; keep the spots within 1.5% of the best output, then take the one closest to the house (shortest trench)
function findBest(mode,thr){ const keep={u:SOL.u,v:SOL.v,mount:SOL.mount}; SOL.mount='ground'; const c=[];
  for(let u=L.uS+4;u<=L.uN-4;u+=4) for(let v=L.vR+4;v<=L.vF-4;v+=4){ SOL.u=u; SOL.v=v; const lay=arrayLayout(); if(lay.err) continue;
    if(groundChecks(lay).level!=='ok') continue; c.push({u,v,e:evalArray(lay,true).tot,d:Math.hypot(u-19,v-12.17),dh:ptRect(u,v,HOUSE_R)}); }
  if(!c.length){ Object.assign(SOL,keep); return null; }
  const mx=Math.max(...c.map(x=>x.e)), best=mode==='far'?c.filter(x=>x.e>=(thr||0.9)*mx).sort((a,b)=>b.dh-a.dh)[0]:c.filter(x=>x.e>=0.985*mx).sort((a,b)=>a.d-b.d)[0];
  SOL.u=best.u; SOL.v=best.v; return {n:c.length,mx,e:best.e,dh:best.dh}; }

// drawing
const cellTex=(()=>{ const cv=document.createElement('canvas'); cv.width=128; cv.height=192; const x=cv.getContext('2d');
  x.fillStyle='#16233d'; x.fillRect(0,0,128,192); x.strokeStyle='rgba(170,190,220,.35)'; x.lineWidth=1.2;
  for(let i=1;i<6;i++){ x.beginPath(); x.moveTo(i*128/6,0); x.lineTo(i*128/6,192); x.stroke(); } for(let j=1;j<10;j++){ x.beginPath(); x.moveTo(0,j*19.2); x.lineTo(128,j*19.2); x.stroke(); }
  x.strokeStyle='#c9ced4'; x.lineWidth=5; x.strokeRect(0,0,128,192); const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy(); return t; })();
const panelMat=new THREE.MeshPhongMaterial({map:cellTex,shininess:45,specular:0x2a3646,side:THREE.DoubleSide});
const legMat=new THREE.MeshLambertMaterial({color:0x9aa1a7});
let solarPick=null, lastRes=null, lastLay=null, lastChk=null;
function drawArray(lay,chk,res){ disposeGrp(solarGrp); solarPick=null; if(!lay||lay.err) { requestRender(); return; }
  lay.panels.forEach(pn=>{ const c=pn.c, g=new THREE.BufferGeometry(), uv=pn.land?[0,1, 0,0, 1,0, 1,1]:[0,0, 1,0, 1,1, 0,1];
    g.setAttribute('position',new THREE.Float32BufferAttribute(c.flatMap(p=>[p.x,p.y,p.z]),3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals();
    const m=new THREE.Mesh(g,panelMat); m.castShadow=true; m.userData.solar=true; solarGrp.add(m); });
  if(lay.legs){ for(let i=0;i<lay.legs.length;i+=2){ [lay.legs[i],lay.legs[i+1]].forEach(p=>{ const h=p.y-GY; const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,h,8),legMat); leg.position.set(p.x,GY+h/2,p.z); solarGrp.add(leg); }); }
    const col={ok:0x7ad151,bad:0xe5484d}[chk&&chk.level]||0xffffff, f=lay.foot.concat([lay.foot[0]]); solarGrp.add(ribbon(f,0.6,GY+0.5,col,1)); }
  const top=lay.panels.reduce((a,p)=>Math.max(a,...p.c.map(q=>q.y)),-9), cen=lay.panels.reduce((a,p)=>a.add(p.c[0]).add(p.c[2]),new V3()).multiplyScalar(1/(lay.panels.length*2));
  if(res){ const s=sprite(`${lay.cfg.n} × ${PANELS[lay.cfg.panel].w} W · ${Math.round(res.tot).toLocaleString()} kWh/yr`,{h:5.5,size:46,weight:700,color:'#cfe8ff',pri:10}); s.position.set(cen.x,top+5,cen.z); s.userData.small=true; solarGrp.add(s); labelSprites.push(s); }
  const bx=new THREE.Box3(); lay.panels.forEach(p=>p.c.forEach(q=>bx.expandByPoint(q))); if(lay.legs) bx.expandByPoint(new V3(cen.x,GY,cen.z)); bx.expandByScalar(0.6);
  const pick=new THREE.Mesh(new THREE.BoxGeometry(...bx.getSize(new V3()).toArray()),hotMat); bx.getCenter(pick.position); solarGrp.add(pick); solarPick=pick; requestRender(); }

// panel UI
const MAGDEC=14;   // degrees west, approximate for Hampden
function solarUI(lay,chk,res){
  const V=$('s-verdict'), C=$('s-checks'), P=PANELS[SOL.panel]; $('s-pnote').textContent=P.note;
  $('s-tiltrow').hidden=SOL.mount!=='ground'; $('s-smallrow').hidden=SOL.mount!=='ground'; $('s-best').hidden=SOL.mount!=='ground'; $('s-far').hidden=SOL.mount!=='ground'; $('s-farmin').closest('label').hidden=SOL.mount!=='ground';
  if(!lay||lay.err){ V.className='verdict none'; V.innerHTML=`<b>Not placed yet</b><span>${escH(lay?lay.err:'')}</span>${lay&&lay.fix==='ridge'?'<span><button class="tool" id="s-fixridge" style="margin-top:6px">Make the ridge east-west</button></span>':''}`; C.innerHTML=''; $('s-chart').innerHTML=''; $('s-compare').innerHTML=''; return; }
  const kwdc=SOL.n*P.w/1000, ref=refPerPanel(SOL.panel)*SOL.n, pct=res.tot/ref*100, lvl=chk&&chk.level==='bad'?'bad':pct>=90?'ok':'warn';
  V.className='verdict '+lvl;
  V.innerHTML=`<b>≈${Math.round(res.tot).toLocaleString()} kWh a year</b><span>${SOL.n} × ${P.w} W = ${kwdc.toFixed(2)} kW · ${Math.round(res.tot/kwdc).toLocaleString()} kWh per kW · ${pct.toFixed(0)}% of an unshaded 35° south-facing array${chk&&chk.level==='bad'?'. Fix the red checks below.':''}</span>`;
  const face=lay.face, mag=((face+MAGDEC)%360+360)%360, rows=[];
  rows.push({l:'info',t:'Aim and tilt',v:`${lay.tilt.toFixed(0)}° tilt, facing ${face.toFixed(0)}° true (${compassPt(face)}). On a phone compass set to magnetic, that reads about ${mag.toFixed(0)}°`});
  rows.push({l:res.lossM<0.05?'ok':res.lossM<0.15?'warn':'bad',t:'Shade from the house and yard',v:`${(res.lossM*100).toFixed(1)}% lost to the house, garage, sheds and pool deck`});
  if(res.env){ const lt=Math.max(0,res.loss-res.lossM); rows.push({l:lt<0.05?'ok':lt<0.15?'warn':'bad',t:'Shade from trees and neighbors',v:`${(lt*100).toFixed(1)}% more lost to trees, neighbors' houses and the lay of the land (2015 LiDAR). Worst in ${MONL[res.worst]}`}); }
  if(SOL.mount==='ground'){ rows.push({l:'info',t:'Rack',v:`${fmtFt(lay.Wd)} wide, ${fmtFt(lay.depth)} deep on the ground. Bottom edge 3' up for snow, top edge about ${fmtFt(lay.top)}`});
    const tr=Math.round(Math.hypot((chk.bb[0]+chk.bb[1])/2-19,(chk.bb[2]+chk.bb[3])/2-12.17)); rows.push({l:'info',t:'Trench to the house',v:`About ${tr} ft to the middle of the house (the panel is in the basement)`});
    chk.rows.forEach(r=>rows.push(r)); }
  else rows.push({l:'info',t:'Roof layout',v:`Flush mount 4 in off the roof, ${lay.panels[0].land?'landscape':'portrait'}, 18 in from the ridge and 3 ft from the ends for fire-code access`});
  C.innerHTML=rows.map(x=>`<li><span class="chip ${x.l}">${{ok:'OK',warn:'Check',bad:'Fails',info:'Info'}[x.l]}</span><span class="ck">${escH(x.t)}</span><span class="cv">${escH(x.v)}</span></li>`).join('');
  const mx=Math.max(...res.monI)||1;
  $('s-chart').innerHTML=`<svg viewBox="0 0 240 70" class="schart" role="img" aria-label="Monthly output">${res.mon.map((v,i)=>{ const hI=res.monI[i]/mx*52, h=v/mx*52, x=6+i*19.5;
    return `<rect x="${x}" y="${58-hI}" width="13" height="${hI}" class="bi"/><rect x="${x}" y="${58-h}" width="13" height="${h}" class="bv"/><text x="${x+6.5}" y="68" text-anchor="middle">${MON[i]}</text>`; }).join('')}</svg>`+
    `<p class="small">Monthly kWh. Pale bars are the same panels with no shade. Best month ${Math.round(Math.max(...res.mon))}, worst ${Math.round(Math.min(...res.mon))}.</p>`;
  // the three mounts side by side, same panels and count
  const rowsC=['ground','garage','house'].map(mt=>{ const cfg=Object.assign({},SOL,{mount:mt}); const ly=arrayLayout(cfg); if(ly.err) return `<tr><td>${{ground:'Ground',garage:'Garage roof',house:'House roof'}[mt]}</td><td colspan="2" class="na">${mt==='garage'?'needs an east-west garage ridge':'n/a'}</td></tr>`;
    const r=evalArray(ly); return `<tr${mt===SOL.mount?' class="on"':''}><td>${{ground:'Ground',garage:'Garage roof',house:'House roof'}[mt]}</td><td>${ly.tilt.toFixed(0)}° · ${compassPt(ly.face)}</td><td>${Math.round(r.tot).toLocaleString()} kWh</td></tr>`; }).join('');
  $('s-compare').innerHTML=`<table class="scmp"><thead><tr><th>Mount</th><th>Tilt · faces</th><th>Per year</th></tr></thead><tbody>${rowsC}</tbody></table>`;
}
function solarRefresh(){ const lay=arrayLayout(); let chk=null, res=null;
  if(!lay.err){ if(SOL.mount==='ground') chk=groundChecks(lay); res=evalArray(lay); }
  lastLay=lay; lastChk=chk; lastRes=res; drawArray(lay,chk,res); solarUI(lay,chk,res); saveSol(); if(INSPECT.key==='solar') INSPECT.refresh(); }
let solarQueued=false; window.__solarRefresh=()=>{ if(solarQueued) return; solarQueued=true; requestAnimationFrame(()=>{ solarQueued=false; solarRefresh(); }); };
window.__solarVis=v=>{ solarGrp.visible=v; if(v&&SOL.mount==='ground'&&SOL.u==null){ findBest(); solarRefresh(); } requestRender(); };
window.__solarHit=e=>{ if(!solarGrp.visible||!solarPick) return false; setNdc(e); return ray.intersectObject(solarPick,false).length>0; };
window.__solarFocus=()=>{ setTab('plan','solar'); if(lastLay&&!lastLay.err){ const b=new THREE.Box3(); lastLay.panels.forEach(p=>p.c.forEach(q=>b.expandByPoint(q))); const c=b.getCenter(new V3()); flyLocal(c.x,c.z,2,SOL.mount==='ground'?70:90); } };
INFO.solar={kick:'Plan · not built',t:()=>`Solar, ${SOL.n} panels`,s:()=>({ground:'Ground mount',garage:'On the garage roof',house:'On the house roof'})[SOL.mount],
  f:()=>{ if(!lastRes||!lastLay||lastLay.err) return []; const P=PANELS[SOL.panel]; return [['Panels',`${SOL.n} × ${P.w} W`],['Per year',`≈${Math.round(lastRes.tot).toLocaleString()} kWh`],['Tilt · faces',`${lastLay.tilt.toFixed(0)}° · ${lastLay.face.toFixed(0)}° true`],['Shade, all sources',`${(lastRes.loss*100).toFixed(1)}%`]]; },
  note:()=>"Shade counts the house, yard, trees and neighbors' houses. Tree heights are from 2015, so check the south side on site.",
  fly:()=>{ if(!lastLay||lastLay.err) return null; const b=new THREE.Box3(); lastLay.panels.forEach(p=>p.c.forEach(q=>b.expandByPoint(q))); const c=b.getCenter(new V3()); return [c.x,c.z,2,70]; },
  acts:[['Open the solar planner',()=>{ hide(); window.__solarFocus(); }]]};

// controls
document.querySelectorAll('input[name="sn"]').forEach(r=>{ r.checked=+r.value===SOL.n; r.addEventListener('change',()=>{ SOL.n=+r.value; solarRefresh(); }); });
document.querySelectorAll('input[name="sm"]').forEach(r=>{ r.checked=r.value===SOL.mount; r.addEventListener('change',()=>{ SOL.mount=r.value; if(SOL.mount==='ground'&&SOL.u==null) findBest(); solarRefresh(); }); });
$('s-panel').value=SOL.panel; $('s-panel').addEventListener('change',e=>{ SOL.panel=e.target.value; solarRefresh(); });
$('s-tilt').value=SOL.tilt; $('s-tilt-v').textContent=SOL.tilt+'°'; $('s-tilt').addEventListener('input',e=>{ SOL.tilt=+e.target.value; $('s-tilt-v').textContent=SOL.tilt+'°'; window.__solarRefresh(); });
$('s-small').checked=!!SOL.small; $('s-small').addEventListener('change',e=>{ SOL.small=e.target.checked; solarRefresh(); });
$('s-best').addEventListener('click',()=>{ const b=$('s-best'); b.textContent='Searching the yard…'; b.disabled=true;
  setTimeout(()=>{ const r=findBest(); solarRefresh(); b.disabled=false; b.textContent=r?'Find the best spot':'No spot passes every check'; if(r) window.__solarFocus(); },30); });
$('s-far').addEventListener('click',()=>{ const b=$('s-far'); b.textContent='Searching the yard…'; b.disabled=true;
  setTimeout(()=>{ const r=findBest('far',+$('s-farmin').value); solarRefresh(); b.disabled=false; b.textContent=r?'Farthest good spot':'No spot passes every check'; if(r) window.__solarFocus(); },30); });
$('solar-sec').addEventListener('click',e=>{ if(e.target.id==='s-fixridge'&&GAR){ GAR.ridge='ew'; syncGarUI(); buildGarage(); saveGar(); } });
// drag the ground array in the view
let sdrag=null;
stage.addEventListener('pointerdown',e=>{ if(e.button!==0||measuring||pinMode||drag||SOL.mount!=='ground'||!window.__solarHit(e)) return;
  const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone()); sdrag={id:e.pointerId,du:lp.x-SOL.u,dv:lp.z-SOL.v,x:e.clientX,y:e.clientY,moved:false};
  controls.enabled=false; e.stopPropagation(); e.preventDefault(); try{ stage.setPointerCapture(e.pointerId); }catch(_){} },true);
addEventListener('pointermove',e=>{ if(!sdrag||e.pointerId!==sdrag.id) return; const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone());
  const u=Math.round(lp.x-sdrag.du), v=Math.round(lp.z-sdrag.dv); if(u!==SOL.u||v!==SOL.v){ SOL.u=u; SOL.v=v; sdrag.moved=true; window.__solarRefresh(); } });
const sEnd=e=>{ if(!sdrag||e.pointerId!==sdrag.id) return; const tap=!sdrag.moved&&Math.hypot(e.clientX-sdrag.x,e.clientY-sdrag.y)<6; sdrag=null; controls.enabled=true; try{ stage.releasePointerCapture(e.pointerId); }catch(_){} if(tap) INSPECT.show('solar'); };
addEventListener('pointerup',sEnd); addEventListener('pointercancel',sEnd);
// test hook: run one configuration and report it
window.__solarRun=cfg=>{ Object.assign(SOL,cfg||{}); if(SOL.mount==='ground'&&(cfg&&cfg.find)) findBest(cfg.find==='far'?'far':undefined,cfg.thr); solarRefresh(); const l=lastLay, r=lastRes;
  return l&&!l.err?{u:SOL.u,v:SOL.v,kwh:r.tot,ideal:r.ideal,loss:r.loss,ref:refPerPanel(SOL.panel)*SOL.n,tilt:l.tilt,face:l.face,top:l.top,Wd:l.Wd,depth:l.depth,chk:lastChk&&lastChk.rows.map(x=>x.l+':'+x.t+':'+x.v),mon:r.mon}:{err:l&&l.err}; };
window.__solarDbg=()=>({ghi:STEPS.reduce((a,s)=>a+s.I*DAYS[s.m],0),dif:STEPS.reduce((a,s)=>a+s.Id*DAYS[s.m],0)});
solarRefresh();


