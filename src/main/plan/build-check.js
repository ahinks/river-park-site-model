// ======================= Can I build here? =======================
const KINDS=[
  ['shed','Small shed','Under 170 sf and under 12 ft tall'],['big','Big shed or garage','170 sf or more, or a garage'],['add','Addition','Onto the house'],
  ['pool','Pool','In-ground, or above-ground over 2 ft deep'],['play','Swing set','Play set or trampoline'],['garden','Garden bed','Raised or in-ground'],['fence','Fence','Up to 7 ft']];
const BH={kind:LS.get('rp-bh','shed'),on:false,grp:null,tex:null,spot:null,ok:false};
if(!KINDS.some(k=>k[0]===BH.kind)) BH.kind='shed';
function bhReady(){ if(BH.ok) return true; try{ BH.ok=typeof SEP==='object'&&typeof Z==='object'&&typeof GEO==='object'&&typeof L==='object'&&typeof DIST==='object'&&Array.isArray(OBST)&&Array.isArray(TR)&&Array.isArray(FR)&&typeof inPoly==='function'&&typeof ptRect==='function'&&typeof elevL==='function'&&typeof local==='object'&&typeof GY==='number'; }catch(e){ BH.ok=false; } return BH.ok; }
const DB=()=>[SEP.db.u-0.9,SEP.db.u+0.9,SEP.db.v-0.55,SEP.db.v+0.55];
function polyArea(P){ let a=0; for(let i=0,j=P.length-1;i<P.length;j=i++) a+=(P[j][0]+P[i][0])*(P[j][1]-P[i][1]); return Math.abs(a/2); }
// one rule engine for the map colors and the tap verdict. lvl: 0 fits, 1 permit or care, 2 no, 3 already built. why gets the reasons when given.
function bhCheck(k,u,v,why){ if(!inPoly(u,v,Z.lot)) return -1; const D=DIST[typeof curDist==='string'?curDist:'R-4']||DIST['R-4'];
  let lvl=0; const say=(l,t)=>{ if(l>lvl) lvl=l; if(why) why.push([l,t]); };
  const ob=OBST.find(([n,r])=>ptRect(u,v,r)<0.01); if(ob){ say(3,`That's ${ob[0]}.`); return lvl; }
  if(inPoly(u,v,Z.drive)){ say(3,"That's the driveway."); return lvl; }
  const dF=L.vF-v, dR=v-L.vR, dS=Math.min(u-L.uS,L.uN-u), dLot=Math.min(dF,dR,dS);
  const dT=ptRect(u,v,TR), dFd=ptRect(u,v,FR), dDb=ptRect(u,v,DB()), dW=Math.hypot(u-SEP.well[0],v-SEP.well[1]);
  const onSep=dT<0.01||dFd<0.01||dDb<0.01, sepWhat=dT<0.01?'the septic tank':dFd<0.01?'the leach field':'the distribution box';
  const wet=GEO.wetBuf.some(p=>inPoly(u,v,p));
  const zoneH=()=>{ if(dF<D.front) say(2,`${Math.round(dF)} ft from the front line; the house setback is ${D.front} ft (Table 7.2).`); else if(why) why.push([0,`Front ${Math.round(dF)} ft (need ${D.front}).`]);
    if(dS<D.side) say(2,`${Math.round(dS)} ft from the side line; the setback is ${D.side} ft.`); else if(why) why.push([0,`Side ${Math.round(dS)} ft (need ${D.side}).`]);
    if(dR<D.rear) say(2,`${Math.round(dR)} ft from the back line; the setback is ${D.rear} ft.`); else if(why) why.push([0,`Back ${Math.round(dR)} ft (need ${D.rear}).`]); };
  const sep=(tank,field,fieldWarn,label)=>{ if(onSep){ say(2,`On ${sepWhat}. Nothing gets built on the septic system.`); return; }
    if(dT<tank) say(2,`${Math.round(dT)} ft from the septic tank; ${label} needs ${tank} ft (Title 5, 310 CMR 15.211).`);
    if(dFd<field) say(2,`${Math.round(dFd)} ft from the leach field; ${label} needs ${field} ft (Title 5).`);
    else if(fieldWarn&&dFd<fieldWarn) say(1,`${Math.round(dFd)} ft from the leach field: fine on a slab or skids, but ${fieldWarn} ft if it has a cellar or frost wall (Title 5).`);
    if(why&&dT>=tank&&dFd>=(fieldWarn||field)) why.push([0,`Septic: tank ${Math.round(dT)} ft, field ${Math.round(dFd)} ft away.`]); };
  const sepOk=()=>{ if(why&&!onSep) why.push([0,`Septic: tank ${Math.round(dT)} ft, field ${Math.round(dFd)} ft away.`]); };
  if(k==='shed'){ if(dF<D.front) say(2,`${Math.round(dF)} ft from the front line; even small sheds keep the ${D.front} ft front setback (§7.3).`);
      if(Math.min(dS,dR)<5) say(2,`${Math.round(Math.min(dS,dR))} ft from the lot line; small sheds need 5 ft on the sides and back (§7.3.1).`); else if(why) why.push([0,`${Math.round(Math.min(dS,dR))} ft to the nearest side or back line (need 5).`]);
      sep(10,10,0,'a shed'); }
  else if(k==='big'){ zoneH(); sep(10,10,20,'a building'); }
  else if(k==='add'){ zoneH(); sep(10,20,0,'a house wall with a basement'); }
  else if(k==='pool'){ zoneH(); sep(10,20,0,'an in-ground pool'); }
  else if(k==='play'){ if(onSep||dT<5||dFd<5||dDb<5) say(2,onSep?`On ${sepWhat}. Stakes and anchors can break the pipes or the bed.`:'Within 5 ft of the septic system. Keep stakes and anchors clear of it (my rule of thumb).');
      const near=OBST.map(([n,r])=>[n,ptRect(u,v,r)]).filter(x=>x[1]<6).sort((a,b)=>a[1]-b[1])[0]; if(near) say(1,`${Math.round(near[1])} ft from ${near[0]}; leave 6 ft clear all around a swing set (CPSC home playground guidance).`);
      if(dLot<6) say(1,`${Math.round(dLot)} ft from the lot line; keep the 6 ft clear zone on your side.`);
      const s=slopeAt(u,v); if(s!=null&&s>0.08) say(1,`The ground slopes about ${Math.round(s*100)}% here; it needs leveling.`); else if(why&&s!=null) why.push([0,`Fairly flat here (about ${Math.round(s*100)}% slope).`]); if(lvl<2) sepOk(); }
  else if(k==='garden'){ if(onSep||dT<10||dFd<10||dDb<10) say(2,onSep?`On ${sepWhat}. No vegetable beds on the septic.`:'Within 10 ft of the septic system; keep food beds clear of it (planning rule, same as the Garden tool).');
      if(dW<50) say(1,`${Math.round(dW)} ft from the well; keep manure and fertilizer 50 ft away (planning rule).`);
      if(dLot<3) say(1,'Right on the lot line; leave 3 ft.'); if(lvl<2) sepOk(); if(why&&dW>=50) why.push([0,`${Math.round(dW)} ft from the well.`]); }
  else if(k==='fence'){ if(onSep) say(2,`On ${sepWhat}. No fence posts in the septic.`); else if(Math.min(dT,dFd,dDb)<3) say(1,'Within 3 ft of the septic system; dig post holes by hand and check the lids stay reachable.');
      if(dLot<2) say(1,'Right at the tax-map line. That line is not a survey, so get it staked before setting posts on it.'); }
  if(k!=='fence'&&k!=='garden'&&k!=='play'&&dW<10) say(1,`${Math.round(dW)} ft from the well; leave room for a pump truck to reach it.`);
  if(wet) say(1,'Inside the 100 ft wetland buffer: file with the Hampden Conservation Commission before any work.');
  return lvl; }
function slopeAt(u,v){ const a=elevL(u-4,v), b=elevL(u+4,v), c=elevL(u,v-4), d=elevL(u,v+4); if([a,b,c,d].some(x=>x==null)) return null; return Math.hypot((b-a)/8,(d-c)/8); }
const BCOL=[[46,157,91],[224,160,0],[214,69,69],[120,126,122]];
function bhPaint(){ if(!bhReady()) return; const u0=Math.floor(L.uS)-1, u1=Math.ceil(L.uN)+1, v0=Math.floor(L.vR)-1, v1=Math.ceil(L.vF)+1, W=u1-u0, Hh=v1-v0;
  const cv=BH.cv||(BH.cv=document.createElement('canvas')); cv.width=W; cv.height=Hh; const cx=cv.getContext('2d'), im=cx.createImageData(W,Hh), d=im.data;
  for(let j=0;j<Hh;j++) for(let i=0;i<W;i++){ const l=bhCheck(BH.kind,u0+i+0.5,v0+j+0.5); if(l<0) continue; const c=BCOL[l], o=(j*W+i)*4; d[o]=c[0]; d[o+1]=c[1]; d[o+2]=c[2]; d[o+3]=l===3?70:l===0?95:120; }
  cx.putImageData(im,0,0);
  if(!BH.grp){ BH.grp=new THREE.Group(); BH.grp.visible=false; local.add(BH.grp); }
  if(!BH.mesh){ BH.tex=new THREE.CanvasTexture(cv); BH.tex.magFilter=THREE.NearestFilter; BH.tex.minFilter=THREE.LinearFilter; const g=new THREE.PlaneGeometry(W,Hh); g.rotateX(-Math.PI/2);
    BH.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:BH.tex,transparent:true,depthWrite:false,side:THREE.DoubleSide})); BH.mesh.position.set(u0+W/2,GY+0.36,v0+Hh/2); BH.mesh.renderOrder=5; BH.grp.add(BH.mesh); }
  else BH.tex.needsUpdate=true; if(typeof requestRender==='function') requestRender(); }
function bhNotes(){ const lot=polyArea(Z.lot), bld=(HOUSE_R[1]-HOUSE_R[0])*(HOUSE_R[3]-HOUSE_R[2])+(typeof PORCH_R!=='undefined'?(PORCH_R[1]-PORCH_R[0])*(PORCH_R[3]-PORCH_R[2]):0)+(typeof SHED_SF==='number'?SHED_SF:160), cov=bld/lot*100;
  const room=Math.round(lot*0.25-bld);
  const N={shed:[`Your shed already counts toward the 200 sf limit for small sheds (§7.3.2): about 128 sf on the assessor card, 160 sf on the aerials. That leaves roughly 40 to 70 sf for another one. Bigger than that, it follows the house setbacks; pick "Big shed or garage".`,'No building permit up to 200 sf (780 CMR R105.2). Zoning still applies.'],
    big:['Same setbacks as the house (Table 7.2). Over 200 sf needs a building permit.',`Building coverage: about ${cov.toFixed(1)}% of the lot now, cap 25% (Table 7.2). Room for about ${room.toLocaleString()} sf more.`,'For a garage, the Garage tool sizes it and checks the drive.'],
    add:['Building permit, and the Board of Health signs off on additions to a house on septic.','Title 5 sizes the septic by bedrooms. The old system was designed for 3; a 4th bedroom likely needs a bigger system (check the 2026 plan).',`The house already sits about ${Math.max(0,Math.round(HOUSE_R[3]-(L.vF-(DIST[typeof curDist==='string'?curDist:'R-4']||DIST['R-4']).front)))} ft inside the front setback, so nothing grows toward the street without a variance.`],
    pool:['Pools follow the house setbacks (§7.43). Building permit and a barrier fence (780 CMR) for anything over 24 in deep.','Title 5: an in-ground pool keeps 20 ft from the leach field and 10 ft from the tank.'],
    play:['No setback in the bylaw and no building permit for a swing set (my reading; anything with a roof or a raised deck, ask the Building Dept.).','Leave 6 ft clear all around it, more in front of and behind swings.'],
    garden:['No permit. Keep food beds off the septic and fertilizer away from the well.','The Garden tool checks how many hours of sun a bed gets.'],
    fence:['No permit up to 7 ft (780 CMR R105.2). A pool barrier has its own rules.','The lot lines here come from the tax map, not a survey. Get the line staked before a fence goes near it; the Land Court plan (17235-G) has the real bearings.']};
  return (N[BH.kind]||[]).concat(['Call Dig Safe (811) at least 3 business days before you dig. They don\'t mark your private lines (well, septic, pool, shed power).']); }
function bhUI(){ const el=$('bh'); if(!el) return; el.querySelectorAll('[data-bk]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.bk===BH.kind)));
  $('bh-sub').textContent=(KINDS.find(k=>k[0]===BH.kind)||[])[2]||'';
  $('bh-notes').innerHTML=bhNotes().map(t=>`<li>${esc(t)}</li>`).join('');
  if(BH.spot) bhVerdict(BH.spot,true); }
function bhVerdict(p,quiet){ const [u,v]=p, why=[], l=bhCheck(BH.kind,u,v,why), V=$('bh-v'), C=$('bh-why'); BH.spot=p;
  const K=(KINDS.find(k=>k[0]===BH.kind)||[])[1]||''; V.hidden=false;
  if(l<0){ V.className='verdict none'; V.innerHTML=`<b>Outside your lot</b><span>Tap inside the lot lines.</span>`; C.innerHTML=''; }
  else { V.className='verdict '+['ok','warn','bad','none'][l]; V.innerHTML=`<b>${[`${K}: fits here`,`${K}: possible, with care`,`${K}: not here`,'Already built'][l]}</b><span>${l===0?'Nothing on the map rules it out. Permits below.':l===1?'Allowed, but read the notes.':l===2?'At least one rule rules it out.':''}</span>`;
    const elev=elevL(u,v); if(l<3&&elev!=null&&elev<228) why.push([1,`Ground here is about ${elev.toFixed(0)} ft, one of the lowest, wettest parts of the yard.`]);
    if(l<3&&typeof burRows==='function'&&typeof ptLine==='function'&&typeof parsePts==='function'){ try{ burRows().forEach(r=>{ const P=parsePts(r.pts); if(P.length){ const d=ptLine(u,v,P); if(d<4) why.push([1,`${d<1?'Over':Math.round(d)+' ft from'} ${r.name||r.kind} (${r.status==='Guess'?'a guess':'mapped'}). Dig carefully.`]); } }); }catch(e){} }
    why.sort((a,b)=>b[0]-a[0]); C.innerHTML=why.map(([lv,t])=>`<li><span class="chip ${['ok','warn','bad','info'][lv]}">${['OK','Care','No','Built'][lv]}</span><span class="ck">${esc(t)}</span></li>`).join(''); }
  if(BH.mark) { BH.grp.remove(BH.mark); BH.mark.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  if(typeof ribbon==='function'&&BH.grp){ const m=new THREE.Group(), c=[]; for(let i=0;i<=36;i++){ const a=i/36*Math.PI*2; c.push([u+3*Math.cos(a),v+3*Math.sin(a)]); }
    [ribbon(c,0.9,GY+0.7,0x111111,0.6),ribbon(c,0.45,GY+0.75,0xffffff,1),ribbon([[u-1.4,v],[u+1.4,v]],0.4,GY+0.75,0xffffff,1),ribbon([[u,v-1.4],[u,v+1.4]],0.4,GY+0.75,0xffffff,1)].forEach(o=>{ o.material.depthTest=false; o.renderOrder=14; m.add(o); }); BH.mark=m; BH.grp.add(m); }
  if(typeof requestRender==='function') requestRender(); if(!quiet&&typeof reveal==='function') reveal(V); }
function bhVis(on){ BH.on=on; if(on){ if(!BH.mesh) bhPaint(); ['l-septic','l-well','l-wet'].forEach(id=>{ const c=$(id); if(c&&!c.checked){ c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true})); } }); }
  if(BH.grp) BH.grp.visible=on; if(typeof requestRender==='function') requestRender(); }
function bhInit(){ const pt=$('ptools'), g=document.querySelector('[data-ptp="garage"]'); if(!pt||!g||$('bh')) return;
  const b=document.createElement('button'); b.setAttribute('role','tab'); b.dataset.pt='build'; b.setAttribute('aria-selected','false'); b.textContent='Build here?'; pt.insertBefore(b,pt.firstChild);
  const s=document.createElement('div'); s.className='sec'; s.dataset.ptp='build'; s.id='bh'; s.hidden=true;
  s.innerHTML=`<h2>Can I build here?</h2>
    <div class="bh-k" role="radiogroup" aria-label="What you want to build">${KINDS.map(([k,n])=>`<button type="button" role="radio" data-bk="${k}" aria-checked="false">${esc(n)}</button>`).join('')}</div>
    <p class="small" id="bh-sub"></p>
    <div class="bh-leg"><span><i style="background:rgb(46 157 91)"></i>Fits</span><span><i style="background:rgb(224 160 0)"></i>Permit or care</span><span><i style="background:rgb(214 69 69)"></i>No</span><span><i style="background:rgb(120 126 122)"></i>Built</span></div>
    <button type="button" class="areabtn" id="bh-tap">Tap a spot to check it</button>
    <div class="verdict none" id="bh-v" hidden aria-live="polite"></div>
    <ul class="checks" id="bh-why"></ul>
    <h2 style="margin-top:6px">Before you build</h2><ul class="rules" id="bh-notes"></ul>
    <details class="more"><summary>What this checks, and what it can't</summary><ul class="rules">
      <li>Zoning: Hampden bylaw Table 7.2 (R-4: front 60 ft, sides 35, back 40), §7.3 small sheds, §7.43 pools.</li>
      <li>Septic: Title 5 (310 CMR 15.211) distances from the new tank and leach field as drawn from the 8/22/26 plan. The reserve area isn't on the model; ask the Board of Health before building behind the field.</li>
      <li>Wetlands: the MassDEP-mapped 100 ft buffer, which only touches the back north corner.</li>
      <li>Lot lines come from the tax map, not a survey, so treat anything within a few feet of a line as a guess.</li>
      <li>The rules for swing sets, gardens and well clearance are my planning rules, not law. Always check with the Hampden Building Department and Board of Health before you build.</li></ul></details>`;
  g.before(s);
  s.addEventListener('click',e=>{ const k=e.target.closest('[data-bk]'); if(k){ BH.kind=k.dataset.bk; LS.set('rp-bh',BH.kind); bhPaint(); bhUI(); } });
  $('bh-tap').addEventListener('click',()=>{ if(typeof placeStart==='function') placeStart('point',{prompt:'Tap where it would go',color:0xffffff,done:p=>bhVerdict(p)}); });
  const prev=window.__xVis; window.__xVis=p=>{ if(prev) prev(p); bhVis(p==='build'); };
  if(typeof curTab!=='undefined'&&curTab==='plan'&&typeof planTool!=='undefined'&&planTool==='build') bhVis(true);
  bhUI(); }

