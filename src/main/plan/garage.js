// ---------- GARAGE PLANNER ----------
const garGrp=new THREE.Group(); local.add(garGrp);
const OPT={
  A:{name:'Detached 1-car',w:14,d:24,color:0x4f9be8},
  B:{name:'Attached 2-car',w:24,d:24,color:0xe8a33d},
  C:{name:'Detached 2-car',w:24,d:24,color:0xc464d8},
  D:{name:'Attached 3-car',w:24,d:34,color:0x3fb59a,side:true},
};
function presetPos(k){
  const f=Math.min(16.5,envFront);
  if(k==='A') return {u0:-42,v0:f-24};
  if(k==='B') return {u0:-40,v0:f-24};
  if(k==='D') return {u0:-40,v0:f-34};
  return {u0:-42,v0:-46};
}
// what's already on the ground, in house-frame feet: [u0,u1,v0,v1]
const HOUSE_R=[0,38.04,0,24.34], PORCH_R=[HS.porch.a[0],HS.porch.b[0],HS.porch.a[1],HS.porch.b[1]];
const OBST=[['the house',HOUSE_R],['the screened porch',PORCH_R],['the chimney',[38.04,40.6,10,14.7]],['the rear deck',[-3,9.8,-12.2,-0.1]],
  ['the pool and pool deck',[32.3,61.5,-49.2,-9.5]],['the shed',[33.8,43.8,-82.4,-66.4]]];
const SHED_SF=160;   // 10' x 16' shed, measured on the 2021-2025 aerials
let GAR=null;                       // {k,u0,v0,w,d,side}  side: doors on the street face (false) or the south face (true)
function rectGap(a,b){ const dx=Math.max(a[0]-b[1],b[0]-a[1],0), dz=Math.max(a[2]-b[3],b[2]-a[3],0);
  const over=a[0]<b[1]-0.01&&b[0]<a[1]-0.01&&a[2]<b[3]-0.01&&b[2]<a[3]-0.01; return over?-1:Math.hypot(dx,dz); }
function inPoly(u,v,poly){ let c=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,zi]=poly[i],[xj,zj]=poly[j];
  if(((zi>v)!==(zj>v))&&(u<(xj-xi)*(v-zi)/(zj-zi)+xi)) c=!c; } return c; }
function garRect(){ return [GAR.u0,GAR.u0+GAR.w,GAR.v0,GAR.v0+GAR.d]; }
// garage massing: wall height from the stories, roof from the pitch; ridge east-west puts one roof face toward the south
function garGeom(){ const u0=GAR.u0,u1=u0+GAR.w,v0=GAR.v0,v1=v0+GAR.d, wall=GAR.two?19:9, p=(GAR.pitch||8)/12, ew=(GAR.ridge||'ew')==='ew';
  const half=(ew?GAR.w:GAR.d)/2, rise=half*p, top=GY+wall, boxes=[[u0,u1,v0,v1,-1,top]];
  if(ew) boxes.push([u0+half*0.3,u1-half*0.3,v0,v1,top,top+rise*0.7],[u0+half*0.7,u1-half*0.7,v0,v1,top+rise*0.7,top+rise]);
  else boxes.push([u0,u1,v0+half*0.3,v1-half*0.3,top,top+rise*0.7],[u0,u1,v0+half*0.7,v1-half*0.7,top+rise*0.7,top+rise]);
  return {u0,u1,v0,v1,wall,top,rise,ridgeY:top+rise,ew,p,boxes}; }
const aduStep=new THREE.MeshLambertMaterial({color:0x8a8178}), aduDoor=new THREE.MeshLambertMaterial({color:0x5b3a32});
function disposeGrp(g){ g.children.slice().forEach(c=>{ g.remove(c); if(c.children&&c.children.length) disposeGrp(c);
  if(c.geometry) c.geometry.dispose(); if(c.material){ if(c.material.map) c.material.map.dispose(); c.material.dispose(); }
  const i=labelSprites.indexOf(c); if(i>=0) labelSprites.splice(i,1); const j=dimList.indexOf(c); if(j>=0) dimList.splice(j,1); }); }
let garCheck={level:'none'};
function buildGarage(){
  disposeGrp(garGrp);
  if(!GAR){ evalGarage(); window.__solarRefresh&&window.__solarRefresh(); return; }
  const o=OPT[GAR.k]||OPT.B, u0=GAR.u0, v0=GAR.v0, u1=u0+GAR.w, v1=v0+GAR.d;
  evalGarage();
  const gm=new THREE.MeshLambertMaterial({color:o.color,transparent:true,opacity:0.82});
  const gg=garGeom(), wall=gg.wall;
  const body=box(u0,u1,v0,v1,GY,GY+wall,gm); body.userData.garage=true; garGrp.add(body);
  if(GAR.two){ garGrp.add(box(u0-0.08,u1+0.08,v0-0.08,v1+0.08,GY+9.6,GY+10.1,trimMat));
    const wv=GAR.side?[u0-0.15,u0]:[v1,v1+0.15], span2=GAR.side?GAR.d:GAR.w, nw=span2>=30?3:2;
    for(let i=0;i<nw;i++){ const c=(i+1)*span2/(nw+1);
      if(GAR.side) garGrp.add(box(wv[0],wv[1],v0+c-1.6,v0+c+1.6,GY+12.5,GY+16.5,glassMat)); else garGrp.add(box(u0+c-1.6,u0+c+1.6,wv[0],wv[1],GY+12.5,GY+16.5,glassMat)); } }
  // in-law apartment: outside stair up to its own door, more windows upstairs
  if(GAR.two&&GAR.adu){ const fl=GY+10, n=15, tr=0.83;
    if(!GAR.side){ garGrp.add(box(u0-4,u0,v0+0.5,v0+4.5,fl-0.4,fl,aduStep)); garGrp.add(box(u0-4,u0-3.8,v0+0.5,v0+4.5,fl,fl+3,aduStep));
      for(let i=0;i<n;i++){ const b=v0+4.5+i*tr, t=fl-(i+1)*10/n; garGrp.add(box(u0-3.6,u0,b,b+tr,t-0.2,t,aduStep)); }
      garGrp.add(box(u0-0.12,u0+0.02,v0+1.2,v0+4,fl,fl+6.8,aduDoor));
      [0.33,0.67].forEach(k=>{ const c=u0+GAR.w*k; garGrp.add(box(c-1.6,c+1.6,v0-0.15,v0,GY+12.5,GY+16.5,glassMat)); }); }
    else { garGrp.add(box(u1-4.5,u1-0.5,v0-4,v0,fl-0.4,fl,aduStep)); garGrp.add(box(u1-4.5,u1-0.5,v0-4,v0-3.8,fl,fl+3,aduStep));
      for(let i=0;i<n;i++){ const a=u1-4.5-(i+1)*tr, t=fl-(i+1)*10/n; garGrp.add(box(a,a+tr,v0-3.6,v0,t-0.2,t,aduStep)); }
      garGrp.add(box(u1-4,u1-1.2,v0-0.02,v0+0.12,fl,fl+6.8,aduDoor));
      [0.33,0.67].forEach(k=>{ const c=u0+GAR.w*k; garGrp.add(box(c-1.6,c+1.6,v1,v1+0.15,GY+12.5,GY+16.5,glassMat)); }); } }
  // roof: ridge east-west (one face south, good for solar) or north-south
  if(!gg.ew) garGrp.add(prism([[v0-0.8,GY+wall],[(v0+v1)/2,gg.ridgeY],[v1+0.8,GY+wall]],u0-0.6,u1+0.6,roofMat.clone()));
  else { const sh=new THREE.Shape([[u0-0.8,GY+wall],[(u0+u1)/2,gg.ridgeY],[u1+0.8,GY+wall]].map(p=>new THREE.Vector2(p[0],p[1])));
    const g=new THREE.ExtrudeGeometry(sh,{depth:GAR.d+1.2,bevelEnabled:false}); g.translate(0,0,v0-0.6);
    const r=new THREE.Mesh(g,roofMat.clone()); r.castShadow=true; garGrp.add(r); }
  const span=GAR.side?GAR.d:GAR.w, n=span>=30?3:span>=20?2:1, dw=n===2?8:9, gap=(span-n*dw)/(n+1);
  for(let i=0;i<n;i++){ const a=gap+i*(dw+gap);
    if(!GAR.side) garGrp.add(box(u0+a,u0+a+dw,v1,v1+0.15,GY,GY+7,trimMat));
    else garGrp.add(box(u0-0.15,u0,v0+a,v0+a+dw,GY,GY+7,trimMat)); }
  // driveway spur back to the existing drive for the back-yard spot
  if(GAR.k==='C'&&!GAR.side&&v1<-4) garGrp.add(flat([[u0+2,v1],[u1-2,v1],[u1-4,-4],[u0+4,-4]],GY+0.2,0x3a3d3f,0.85,6));
  // side-entry apron: a turnaround off the drive in front of the south-facing doors
  if(GAR.side) garGrp.add(flat([[u0-26,v0+1],[u0,v0+1],[u0,v1+14],[u0-26,v1+14]],GY+0.2,0x3a3d3f,0.85,6));
  // footprint outline colored by the checks
  const col={ok:0x7ad151,warn:0xf2a93b,bad:0xe5484d}[garCheck.level]||0xffffff;
  garGrp.add(ribbon([[u0-0.6,v0-0.6],[u1+0.6,v0-0.6],[u1+0.6,v1+0.6],[u0-0.6,v1+0.6],[u0-0.6,v0-0.6]],0.9,GY+0.55,col,1));
  dimLine([u0,v1+2.2],[u1,v1+2.2],GY+0.7,garGrp); dimLine([u0-2.2,v0],[u0-2.2,v1],GY+0.7,garGrp);
  const s=sprite(GAR.k+' · '+fmtFt(GAR.w)+' x '+fmtFt(GAR.d)+(GAR.two&&GAR.adu?' + apartment':''),{h:7,size:46,weight:700,color:'#ffffff',pri:10}); s.position.set((u0+u1)/2,gg.ridgeY+5,(v0+v1)/2); s.userData.small=true; garGrp.add(s); labelSprites.push(s);
  window.__solarRefresh&&window.__solarRefresh();
  requestRender();
}
function evalGarage(){
  const V=$('verdict'), C=$('checks');
  if(!GAR){ garCheck={level:'none'}; V.className='verdict none'; V.innerHTML='<b>No garage</b><span>Pick a starting point above.</span>'; C.innerHTML=''; return; }
  const D=DIST[curDist], r=garRect(), area=GAR.w*GAR.d, rows=[];
  // setbacks
  const m={front:L.vF-r[3], rear:r[2]-L.vR, south:r[0]-L.uS, north:L.uN-r[1]};
  const need={front:D.front,rear:D.rear,south:D.side,north:D.side};
  const lacks=Object.keys(m).filter(k=>m[k]<need[k]-0.01);
  const tight=Object.keys(m).sort((a,b)=>(m[a]-need[a])-(m[b]-need[b]))[0];
  const nm={front:'front',rear:'rear',south:'south side',north:'north side'};
  rows.push(lacks.length?{l:'bad',t:`Setbacks (${curDist})`,v:lacks.map(k=>`${nm[k]} ${fmtFt(Math.max(0,m[k]))} from the line, needs ${need[k]}'`).join(' · ')}
                        :{l:'ok',t:`Setbacks (${curDist})`,v:`Closest: ${nm[tight]}, ${fmtFt(m[tight])} from the line (needs ${need[tight]}')`});
  // collisions and attachment
  const hits=OBST.filter(([,b])=>rectGap(r,b)<0).map(([n])=>n);
  const attached=!hits.length && (rectGap(r,HOUSE_R)<=1 || rectGap(r,PORCH_R)<=1);
  rows.push(hits.length?{l:'bad',t:'Clear of other structures',v:'Overlaps '+hits.join(', ')}:{l:'ok',t:'Clear of other structures',v:attached?'Joins the house, so it counts as attached':'Free-standing'});
  // accessory cap
  if(attached) rows.push({l:'ok',t:'Accessory building cap',v:'Attached, so the 462 sf cap does not apply'});
  else { const tot=area+SHED_SF; rows.push(tot<=462?{l:'ok',t:'Accessory building cap',v:`${Math.round(area)} + ${SHED_SF} shed = ${Math.round(tot)} of 462 sf`}
                                               :{l:'warn',t:'Accessory building cap',v:`${Math.round(area)} + ${SHED_SF} shed = ${Math.round(tot)} sf, over 462. Special permit, or remove the shed`}); }
  // coverage
  const cov=(926+245+SHED_SF+area)/30000*100;
  rows.push({l:cov<=25?'ok':'bad',t:'Building coverage',v:`${cov.toFixed(1)}% of the lot (limit 25%)`});
  // septic
  const Fd=SEP.field,T=SEP.tank, gf=rectGap(r,[Fd.u0,Fd.u1,Fd.v0,Fd.v1]), gt=rectGap(r,[T.u0,T.u1,T.v0,T.v1]);
  const sl=(gf<0||gt<0||gf<10||gt<10)?'bad':gf<20?'warn':'ok';
  rows.push({l:sl,t:'Septic clearance',v:`Leach field ${gf<0?'overlap':fmtFt(gf)} (needs 20', or 10' on a slab) · tank ${gt<0?'overlap':fmtFt(gt)} (needs 10')`});
  // wetland buffer
  const pts=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]],[(r[0]+r[1])/2,(r[2]+r[3])/2]];
  const wet=GEO.wetBuf.some(poly=>pts.some(([u,v])=>inPoly(u,v,poly)));
  const wd=Math.min(...pts.map(([u,v])=>segDist(GEO.wetEdge,u,v)));
  rows.push(wet?{l:'warn',t:'Wetland buffer',v:`Inside the MassDEP-mapped 100' buffer (${fmtFt(wd)} from the edge). Needs a Conservation Commission filing`}
               :{l:'ok',t:'Wetland buffer',v:`${fmtFt(wd)} from the MassDEP-mapped wetland edge (100' buffer)`});
  const rd=Math.min(...pts.map(([u,v])=>segDist(GEO.stream,u,v)));
  rows.push(rd<200?{l:'warn',t:'Riverfront area',v:`${fmtFt(rd)} from the perennial stream, inside the 200' riverfront area`}:{l:'ok',t:'Riverfront area',v:`${fmtFt(rd)} from the perennial stream (200' needed)`});
  const zs=pts.slice(0,4).map(([u,v])=>elevL(u,v)).filter(z=>z!=null);
  if(zs.length===4){ const hi=Math.max(...zs), lo=Math.min(...zs), hz=elevL(19,12.17);
    rows.push({l:'info',t:'Ground slope',v:`Falls ${(hi-lo).toFixed(1)} ft across the footprint. Ground averages ${(zs.reduce((a,b)=>a+b)/4-hz>=0?'+':'')}${(zs.reduce((a,b)=>a+b)/4-hz).toFixed(1)} ft vs. the house (LiDAR)`}); }
  { const g=garGeom(), ht=g.ridgeY-GY; rows.push({l:ht<=35?'ok':'bad',t:'Height',v:`Ridge about ${ht.toFixed(0)}' (${GAR.pitch||8}/12 roof${GAR.two?', 2 stories':''}). Limit 35' (§7.1)`});
    if(GAR.two&&!GAR.adu) rows.push({l:'info',t:'Room above',v:`About ${Math.round(GAR.w*GAR.d*0.85)} sf upstairs after the stair. Storage, a workshop or an office is simplest. A bedroom up there adds septic flow; for an apartment, tick In-law apartment above`}); }
  // in-law apartment: state ADU law, Title 5 nitrogen limit, entrance, fire separation (planning assumptions, see the rules)
  if(GAR.two&&GAR.adu){ const HOUSE_GFA=1715, LOT_SF=30000, gfa=Math.round(GAR.w*GAR.d), cap=Math.min(900,Math.round(HOUSE_GFA/2)), hb=GAR.housebr||3, ab=Math.max(1,GAR.adubr||0), beds=hb+ab, flow=beds*110, nmax=Math.floor(440*LOT_SF/40000);
    rows.push({l:gfa<=cap?'ok':'warn',t:'Apartment size',v:gfa<=cap?`About ${gfa} sf upstairs, under the by-right limit of ${cap} sf (900 sf or half the house, whichever is smaller)`:`About ${gfa} sf upstairs, over the ${cap} sf by-right limit, so it would need the town's approval. Shrink the footprint or finish only part of the floor`});
    rows.push({l:'ok',t:'Zoning',v:'Allowed by right under the 2024 state ADU law: no special permit, no owner-occupancy rule, one per lot. Normal setbacks still apply (checked above)'});
    rows.push({l:flow<=nmax?'ok':'warn',t:'Septic (Title 5)',v:flow<=nmax?`${hb} house + ${ab} apartment = ${beds} bedrooms, ${flow} gpd. Within the ${nmax} gpd nitrogen limit for a 30,000 sf lot with its own well`:`${hb} house + ${ab} apartment = ${beds} bedrooms, ${flow} gpd. A lot this size with its own well is capped at ${nmax} gpd (440 gpd per 40,000 sf), which is 3 bedrooms. Either keep the total at 3 (set House bedrooms to 2), or get Board of Health approval for nitrogen-reducing treatment plus a bigger leach field`});
    rows.push({l:'info',t:'Entrance and fire separation',v:'Outside stair to its own door, which meets the separate-entrance rule. Expect a fire-rated ceiling over the garage, and a rated separation from the house if attached. Your architect confirms'});
    rows.push({l:'info',t:'Well and parking',v:'One well for two households: get a flow test and size the pressure tank for both. The garage and driveway already cover the one extra space a town may require'}); }
  const level=rows.some(x=>x.l==='bad')?'bad':rows.some(x=>x.l==='warn')?'warn':'ok';
  garCheck={level,attached};
  const first=rows.find(x=>x.l===level);
  const head={ok:['Allowed by right',`${attached?'Attached':'Detached'} ${fmtFt(GAR.w)} x ${fmtFt(GAR.d)}, ${Math.round(area)} sf. Every check below passes.`],
              warn:['Possible with approvals',first.t+': '+first.v+'.'],
              bad:["Doesn't fit here",first.t+': '+first.v+'.']}[level];
  V.className='verdict '+level; V.innerHTML=`<b>${head[0]}</b><span>${head[1]}</span>`;
  const chip={ok:'OK',warn:'Permit',bad:'Fails',info:'Info'};
  C.innerHTML=rows.map(x=>`<li><span class="chip ${x.l}">${chip[x.l]}</span><span class="ck">${x.t}</span><span class="cv">${x.v}</span></li>`).join('');
}
function syncGarUI(){ const on=!!GAR; ['g-w','g-d','g-rot','g-two','g-pitch','g-ridge','g-adu'].forEach(id=>$(id).disabled=!on); ['g-adubr','g-housebr'].forEach(id=>$(id).disabled=!(on&&GAR.adu)); if(on){ $('g-adu').checked=!!GAR.adu; $('g-adubr').value=String(GAR.adubr||0); $('g-housebr').value=String(GAR.housebr||3); $('g-w').value=GAR.w; $('g-d').value=GAR.d; $('g-two').checked=!!GAR.two; $('g-pitch').value=String(GAR.pitch||8); $('g-ridge').value=GAR.ridge||'ew'; } }
function saveGar(){ try{ localStorage.setItem('rp-garage',JSON.stringify(GAR)); }catch(e){} }
function setPreset(k){ if(!OPT[k]){ GAR=null; } else { const p=presetPos(k); GAR={k,u0:p.u0,v0:p.v0,w:OPT[k].w,d:OPT[k].d,side:!!OPT[k].side,two:GAR?!!GAR.two:false,pitch:GAR?GAR.pitch||8:8,ridge:GAR?GAR.ridge||'ew':'ew',adu:GAR?!!GAR.adu:false,adubr:GAR?GAR.adubr||0:0,housebr:GAR?GAR.housebr||3:3}; } syncGarUI(); buildGarage(); saveGar(); }

