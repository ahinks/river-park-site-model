// ---------- TAP TO INSPECT, SEARCH, TABS, BOTTOM SHEET, PRESETS ----------
const PHONE=matchMedia('(max-width:640px)');
const panel=$('panel'), sheetc=$('sheetc'), tabbar=$('tabbar'), card=$('insp'), qIn=$('q'), resEl=$('results');
const escH=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ftR=x=>Math.round(x)+' ft';
function ptRect(u,v,r){ return Math.hypot(Math.max(r[0]-u,0,u-r[1]), Math.max(r[2]-v,0,v-r[3])); }

// ---- invisible pick volumes over the things you can tap; each follows its layer toggle ----
const hotGrp=new THREE.Group(); local.add(hotGrp);
const hotMat=new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide});
function hotAdd(m,k,vis,id){ m.userData.hot=k; m.userData.id=id||null; m.userData.vis=vis; hotGrp.add(m); return m; }
function hotBox(k,r,y0,y1,vis,id){ const m=new THREE.Mesh(new THREE.BoxGeometry(r[1]-r[0],y1-y0,r[3]-r[2]),hotMat); m.position.set((r[0]+r[1])/2,(y0+y1)/2,(r[2]+r[3])/2); m.userData.r=r; return hotAdd(m,k,vis,id); }
function hotCyl(k,u,v,rad,y0,y1,vis){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,y1-y0,24),hotMat); m.position.set(u,(y0+y1)/2,v); m.userData.c=[u,v,rad]; return hotAdd(m,k,vis); }
function hotPoly(k,pts,y,vis){ const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))); const g=new THREE.ShapeGeometry(s); g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,hotMat); m.position.y=y; m.userData.poly=pts; return hotAdd(m,k,vis); }
const vHouse=()=>f1.visible||f2.visible||roof.visible, vF1=()=>f1.visible, vYard=()=>yard.visible, vSep=()=>septic.visible, vWell=()=>well.visible, vDrive=()=>drive.visible;
const TR=[SEP.tank.u0,SEP.tank.u1,SEP.tank.v0,SEP.tank.v1], FR=[SEP.field.u0,SEP.field.u1,SEP.field.v0,SEP.field.v1];
hotBox('house',HOUSE_R,GY,22,vHouse);
hotBox('porch',PORCH_R,GY,11,vF1);
hotBox('chimney',[38.05,40.6,10,14.7],GY,24.2,vF1);
hotBox('deck',[-3,9.8,-12.2,-0.1],GY,GY+5.2,vYard);
hotCyl('pool',46.9,-34.6,14.7,GY,GY+4.3,vYard); hotBox('pool',[40.5,59.5,-21.5,-9.5],GY,GY+7,vYard);
hotBox('shed',[33.8,43.8,-82.4,-66.4],GY,GY+10,vYard,'brown');
hotBox('tank',TR,GY-0.2,GY+2.2,vSep);
hotBox('dbox',[SEP.db.u-2,SEP.db.u+2,SEP.db.v-2,SEP.db.v+2],GY-0.2,GY+2.2,vSep);
hotBox('leach',FR,GY-0.2,GY+1.6,vSep);
hotCyl('well',SEP.well[0],SEP.well[1],3.2,GY,GY+3.5,vWell);
hotPoly('drive',Z.drive,GY+0.3,vDrive);
function hotHit(e){ setNdc(e); const ms=hotGrp.children.filter(m=>m.userData.vis()); const h=ray.intersectObjects(ms,false)[0]; return h?h.object:null; }

// selection outline drawn on the ground, always on top
const selGrp=new THREE.Group(); local.add(selGrp);
function outline(k,id){
  disposeGrp(selGrp); fill.material.opacity=0.07;
  if(k==='lot'){ fill.material.opacity=0.18; requestRender(); return; }
  if(k==='garage'&&GAR){ const r=garRect(); drawOutline([[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]],[r[0],r[2]]]); return; }
  const seen=new Set();
  hotGrp.children.filter(m=>m.userData.hot===k&&(!id||m.userData.id===id)).forEach(m=>{
    let pts;
    if(m.userData.line){ if(seen.has(m.userData.id)) return; seen.add(m.userData.id); drawOutline(m.userData.line); return; }
    if(m.userData.c){ const [u,v,r]=m.userData.c; pts=[]; for(let i=0;i<=48;i++){ const a=i/48*Math.PI*2; pts.push([u+r*Math.cos(a),v+r*Math.sin(a)]); } }
    else if(m.userData.poly){ pts=m.userData.poly.concat([m.userData.poly[0]]); }
    else { const r=m.userData.r; pts=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]],[r[0],r[2]]]; }
    drawOutline(pts); });
}
function drawOutline(pts){ const w=Math.max(0.45,lineW()*0.42);
  [ribbon(pts,w*2.6,GY+0.62,0x111111,0.5), ribbon(pts,w,GY+0.7,0xffd400,1)].forEach(o=>{ o.material.depthTest=false; o.renderOrder=13; selGrp.add(o); }); requestRender(); }

// ---- what each thing is, and which home book entries belong to it ----
function wetFrom(pts){ return Math.min(...pts.map(([u,v])=>segDist(GEO.wetEdge,u,v))); }
const corners=r=>[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]];
const INFO={
  house:{kick:'Building',t:'House',s:'Gambrel colonial, built 1966',fly:[19,12.17,8,120],
    f:()=>[['Built','Permit No. 53, May 15, 1966'],['Footprint',`38' x 24' 4"`],['Living area','1,715 sf'],['By floor','924 / 791 sf'],['Bedrooms','3'],['Framing (1966)','2x8 joists 16" o.c. · 2x6 rafters · 2x4 studs'],['Foundation','8" poured concrete'],['Roof high point','28 ft (1966 permit)'],['To mapped wetland',ftR(wetFrom(corners(HOUSE_R)))]],
    rel:{shutoffs:['water','gas','panel','boiler'],maint:['alarms','gutters','boiler','radon'],systems:['roof','boiler','panel','waterheater']},
    acts:[['See the basement',()=>{ hide(); $('v-base').click(); }],['Floors apart',()=>{ const x=$('explode'); x.value=12; x.dispatchEvent(new Event('input')); }]]},
  porch:{kick:'Building',t:'Screened porch',s:'South end of the house',fly:[-10,5,4,75],f:()=>[['Size',`16' x 15' 4"`],['Area','≈245 sf']]},
  deck:{kick:'Yard',t:'Rear deck',s:'Off the back wall, beside the porch',fly:[5,-6,1,70],f:()=>[['Size',`≈13' x 12'`],['Source','2019 to 2023 aerials, septic plan']]},
  chimney:{kick:'Building',t:'Chimney',s:'Brick, outside the north end',fly:[39.3,12.3,10,80],f:()=>[['Serves','Boiler flue and fireplace']],
    rel:{systems:['chimney'],maint:['chimney']}},
  pool:{kick:'Yard',t:'Pool',s:'Above ground, with a raised deck',fly:[46.9,-34.6,2,90],f:()=>[['Pool',`≈27' round`],['Over the top ledge',`≈29'`],['Wall','≈4 ft'],['Deck',`≈19' wide, 4' high`],['To the north lot line','≈12 ft']],
    rel:{systems:['pool'],maint:['poolopen','poolclose']}},
  shed:{kick:'Yard',t:'Shed',s:'Back of the yard, behind the pool',
    fly:[38.8,-74.4,3,65],
    f:()=>[['Size',`≈10' x 16' (≈160 sf)`],['To the new leach field','≈2 ft'],['Accessory cap','462 sf total (§6.11)']]},
  tank:{kick:'Septic · new design',t:'Septic tank',s:'Plan dated 8/22/26',fly:[24.8,-25.2,0,75],
    f:()=>{ const d=ptRect(SEP.well[0],SEP.well[1],TR); return [['Size',`10' 6" x 5' 8"`],['Capacity','1,500 gal, 2 compartments'],['Sewer from house','≈20 ft'],['To the D-box','≈30 ft'],['To the well',ftR(d)+(d>=50?' ✓':' ✗')]]; },
    note:'Title 5 wants a tank at least 50 ft from a private well.',rel:{shutoffs:['septic'],systems:['septic'],maint:['septicpump'],docs:r=>r.kind==='Septic'}},
  dbox:{kick:'Septic · new design',t:'Distribution box',s:'Splits tank outflow between the two laterals',fly:[24.8,-61,0,65],f:()=>[['From the tank','≈30 ft'],['Feeds',"2 laterals, 4.5' apart"]],
    rel:{shutoffs:['septic'],systems:['septic'],maint:['septicpump']}},
  leach:{kick:'Septic · new design',t:'Leach field',s:'Eljen bed, plan dated 8/22/26',fly:[46.6,-59.9,0,100],
    f:()=>{ const d=ptRect(SEP.well[0],SEP.well[1],FR); return [['Size',`9' x 33' (297 sf)`],['Modules','16 Eljen B43, 2 rows of 8'],['To the house',ftR(rectGap(FR,HOUSE_R))],['To the well',ftR(d)+(d>=100?' ✓':' ✗')],['To mapped wetland',ftR(wetFrom(corners(FR)))]]; },
    note:'Title 5 wants a leach field at least 100 ft from a private well. Keep cars, sheds and pools off it.',rel:{shutoffs:['septic'],systems:['septic'],maint:['septicpump'],docs:r=>r.kind==='Septic'}},
  well:{kick:'Water',t:'Private well',s:'Front yard, about 27 ft out in front of the utility end (likely)',fly:[SEP.well[0],SEP.well[1],0,70],
    f:()=>{ const a=ptRect(SEP.well[0],SEP.well[1],TR), b=ptRect(SEP.well[0],SEP.well[1],FR); return [['Depth (likely)','109 ft, 6 in, rock at 57 ft'],['Water level, 1966','10 ft down'],['Drilled','Mar 30, 1966 · MassDEP 636687 (likely)'],['Find it',"Tapes: 27'1\" from the north front corner, 44'9\" from the porch-end front corner. Backup: the septic plan spot near the porch end"],['To the septic tank',ftR(a)+(a>=50?' ✓':' ✗')],['To the leach field',ftR(b)+(b>=100?' ✓':' ✗')],['Title 5 minimums','50 ft · 100 ft']]; },
    note:'Keep the cap clear. Never pile snow or mulch over it.',rel:{shutoffs:['wellcap','wellpump','water'],maint:['welltest','tank','salt'],systems:['wellpump','pressuretank','softener']}},
  drive:{kick:'Yard',t:'Driveway',s:'Traced from the 2021 to 2025 aerials',fly:[-23.5,30,0,120],f:()=>[['Width','≈19 ft'],['Length to the road','≈90 ft'],['Area','≈1,700 sf']]},
  garage:{kick:'Plan · not built',t:()=>GAR?OPT[GAR.k].name+' garage':'Garage',s:()=>{ const v=$('verdict'); return v?v.querySelector('b').textContent:''; },
    fly:()=>{ const r=GAR?garRect():[0,0,0,0]; return [(r[0]+r[1])/2,(r[2]+r[3])/2,4,100]; },
    f:()=>GAR?[['Size',`${fmtFt(GAR.w)} x ${fmtFt(GAR.d)} (${Math.round(GAR.w*GAR.d)} sf)`],['Stories',GAR.two?(GAR.adu?'2, in-law apartment above':'2 (room above)'):'1'],['Roof',`${GAR.pitch||8}/12, ridge ${(GAR.ridge||'ew')==='ew'?'east-west':'north-south'}`],['Ridge height',`≈${Math.round(garGeom().ridgeY-GY)} ft`]]:[],
    note:()=>{ const v=$('verdict'); return v?v.querySelector('span').textContent:''; },
    acts:[['Open the garage planner',()=>{ hide(); setTab('plan','garage'); }]]},
  lot:{kick:'Parcel',t:'Lot 4',s:'Map 11 · Parcel 59 · zoned R-4',
    f:()=>[['Area','30,000 sf (0.69 ac)'],['Frontage x depth',`150' x 200'`],['Setbacks',`F 60' · S 35' · R 40'`],['Ground',($('rec-ground').textContent||'').replace(' at the house','').replace('(NAVD88)','NAVD88')],['Soil','Hinckley loamy sand'],['1966 permit',`Front 40' · right (north) 30' · rear 138'`]],
    note:'Lot lines follow the MassGIS parcel map. Not a survey. The 1966 permit puts the house about 12 ft closer to the street than this map does.',
    acts:[['Zoning & garage',()=>{ hide(); setTab('plan','garage'); }],['Soil & garden',()=>{ hide(); window.__gardenFocus(); }]]},
};
const val=(x,id)=>typeof x==='function'?x(id):x;

function relRows(rel){
  if(!rel) return '';
  const D=BOOK.data, cw=BOOK.canWrite, out=[];
  const get=(coll,spec)=>typeof spec==='function'?D[coll].filter(spec):spec.map(id=>D[coll].find(r=>r.id===id)).filter(Boolean);
  const sec=(title,coll,row)=>{ if(!rel[coll]) return; const rows=get(coll,rel[coll]); if(rows.length) out.push(`<div><h4>${title}</h4><div class="rel">${rows.map(row).join('')}</div></div>`); };
  sec('Shutoffs','shutoffs',r=>`<div class="relrow" role="button" tabindex="0" data-c="shutoffs" data-id="${escH(r.id)}"><span class="t">${escH(r.name)}<small>${escH(r.location||r.how||'Location not added yet')}</small></span></div>`);
  sec('Maintenance','maint',r=>{ const d=BOOK.dueInfo(r); return `<div class="relrow" role="button" tabindex="0" data-c="maint" data-id="${escH(r.id)}"><span class="t">${escH(r.task)}<small><span class="due-chip ${d.cls}">${escH(d.txt)}</span></small></span>${cw?`<button class="done" data-done="${escH(r.id)}">Done</button>`:''}</div>`; });
  sec('Records','systems',r=>`<div class="relrow" role="button" tabindex="0" data-c="systems" data-id="${escH(r.id)}"><span class="t">${escH(r.name)}<small>${escH([r.make,r.model].filter(Boolean).join(' ')||r.location||r.category||'')}</small></span></div>`);
  sec('Documents','docs',r=>`<div class="relrow" role="button" tabindex="0" data-c="docs" data-id="${escH(r.id)}"><span class="t">${escH(r.title)}<small>${escH(r.kind||'')}</small></span></div>`);
  if(!out.length&&!BOOK.live) out.push('<p class="inote">Home book entries for this show up here in a signed-in view.</p>');
  return out.join('');
}

let selKey=null, selId=null, cardActs=[];
const LAYER_OF={house:['l-f1','l-f2','l-roof'],porch:['l-f1'],chimney:['l-f1'],deck:['l-yard'],pool:['l-yard'],shed:['l-yard'],tank:['l-septic'],dbox:['l-septic'],leach:['l-septic'],well:['l-well'],drive:['l-drive']};
function show(k,opt){ opt=opt||{}; const I=INFO[k]; if(!I) return; selKey=k; selId=opt.id||null;
  if(opt.fly) (LAYER_OF[k]||[]).forEach(id=>lay(id)());
  if(opt.fly){ if(k==='lot') go('lot'); else { const f=val(I.fly,selId); if(f) flyLocal(...f); } }
  render(); outline(k,selId); card.hidden=false; card.scrollTop=0; const h=$('hint'); if(h) h.classList.add('gone');
  if(PHONE.matches&&sheet!=='peek') setSheet('peek'); else updateOffset(); }
function render(){ if(!selKey) return; const I=INFO[selKey], id=selId;
  const facts=(val(I.f,id)||[]).map(([a,b])=>`<dt>${escH(a)}</dt><dd>${escH(b)}</dd>`).join('');
  const note=val(I.note,id);
  cardActs=(val(I.acts,id)||[]).slice();
  if(I.rel&&I.rel.systems&&Array.isArray(I.rel.systems)) cardActs.push(['Open in home book',()=>{ const r=I.rel.systems.map(x=>BOOK.data.systems.find(y=>y.id===x)).find(Boolean); if(r) BOOK.focus('systems',r.id); else BOOK.open('systems'); }]);
  if(selKey!=='lot'&&selKey!=='garage'&&selKey!=='emerg') cardActs.push(['Center here',()=>{ const f=val(I.fly,id); if(f) flyLocal(...f); }]);
  { const f=val(I.fly,id); if(Array.isArray(f)&&selKey!=='lot'&&selKey!=='netdev'&&selKey!=='rec') cardActs.push(['Walk here',()=>walkToLocal(f[0],f[1],f[3],f[2])]); }
  card.innerHTML=`<header><div><div class="kick">${escH(val(I.kick,id))}</div><h3>${escH(val(I.t,id))}</h3>${I.s?`<div class="isub">${escH(val(I.s,id))}</div>`:''}</div><button class="x" data-ix aria-label="Close details">&times;</button></header>`+
    `<div class="ib">${facts?`<dl class="facts">${facts}</dl>`:''}${note?`<p class="inote">${escH(note)}</p>`:''}${relRows(I.rel)}${I.html?val(I.html,id)||'':''}`+
    `${cardActs.length?`<div class="acts">${cardActs.map(([l],i)=>`<button data-ia="${i}">${escH(l)}</button>`).join('')}</div>`:''}</div>`;
}
function hide(){ if(card.hidden&&!selKey) return; selKey=null; selId=null; card.hidden=true; outline(null); updateOffset(); }
function flyLocal(u,v,y,dist){ local.updateMatrixWorld(true); const t=local.localToWorld(new THREE.Vector3(u,y,v));
  const dir=camera.position.clone().sub(controls.target); let fx=dir.x, fz=dir.z, fl=Math.hypot(fx,fz); if(fl<1){ fx=0.6; fz=0.8; fl=1; }
  const el=0.6, p=[t.x+fx/fl*dist*Math.cos(el), t.y+dist*Math.sin(el), t.z+fz/fl*dist*Math.cos(el)];
  VIEWS._fly={pos:p,tgt:[t.x,t.y,t.z]}; go('_fly'); }
card.addEventListener('click',e=>{ if(e.target.closest('[data-ix]')){ hide(); return; } const a=e.target.closest('[data-ia]'); if(a){ const f=cardActs[+a.dataset.ia]; if(f) f[1](); } });
const INSPECT={ show, hide, refresh(){ if(selKey){ render(); outline(selKey,selId); } }, get key(){ return selKey; },
  pick(e){ if(window.__gardenHit&&window.__gardenHit(e)){ show('garden'); return; } if(window.__solarHit&&window.__solarHit(e)){ show('solar'); return; } const xp=window.__xPick&&window.__xPick(e); if(xp){ show(xp.k,{id:xp.id}); return; } const m=hotHit(e); if(m){ show(m.userData.hot,{id:m.userData.id}); return; } const tq=window.__p2Pick&&window.__p2Pick(e); if(tq){ show(tq.k,{id:tq.id}); return; } const p=groundHit(e); if(p&&inPoly(p.x,p.z,S.lot59)) show('lot'); else hide(); },
  revalidate(){ if(!selKey||selKey==='lot'||selKey==='garage') return; if(selKey==='tree'||selKey==='nbr'){ if(!$(selKey==='tree'?'l-trees':'l-nbr').checked) hide(); return; } const any=hotGrp.children.some(m=>m.userData.hot===selKey&&m.userData.vis()); if(!any) hide(); } };
addEventListener('keydown',e=>{ if(e.key==='Escape'&&selKey&&!pinMode&&!measuring&&document.activeElement!==qIn) hide(); });

// rows that point into the home book, from the card, the home tab and search
document.addEventListener('click',e=>{
  const dn=e.target.closest('[data-done]'); if(dn){ e.stopPropagation(); dn.disabled=true; dn.textContent='Saving…'; BOOK.done(dn.dataset.done).then(ok=>{ if(!ok){ dn.disabled=false; dn.textContent='Try again'; } }); return; }
  if(e.target.closest('a')) return;
  const r=e.target.closest('.relrow[data-c]'); if(r){ BOOK.focus(r.dataset.c,r.dataset.id); return; }
  const pz=e.target.closest('.relrow[data-poi]'); if(pz){ if(e.target.closest('a')) return; setTab('around'); window.__t3focus(+pz.dataset.poi); return; }
  const bt=e.target.closest('[data-bt]'); if(bt) BOOK.open(bt.dataset.bt);
});
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.relrow[role=button]')){ e.preventDefault(); e.target.click(); } });

