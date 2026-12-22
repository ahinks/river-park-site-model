// ======================================================================================================
// TREE FALL REACH: every LiDAR tree taller than its distance to something you own
// ======================================================================================================
const riskGrp=new THREE.Group(); local.add(riskGrp); XDR.push(riskGrp); riskGrp.visible=false;
const riskShell=new THREE.Group(); site.add(riskShell); riskShell.visible=false;
const RISK={list:[],byId:{},grow:+xStore.get('rp-trgrow','5')||0,done:false,nbr:[]};
const RCOL={2:0xe5484d,1:0xf29b38,0:0xf2d64b};
const DRIVE_R=[-33.1,-13.8,-2,76.5];
function riskTargets(){ const T=[['the house',HOUSE_R,'bld'],['the screened porch',PORCH_R,'bld'],['the rear deck',[-3,9.8,-12.2,-0.1],'yard'],['the pool and pool deck',[32.3,61.5,-49.2,-9.5],'yard'],['the shed',[33.8,43.8,-82.4,-66.4],'yard'],['the driveway',DRIVE_R,'yard']];
  if(GAR) T.push(['the planned garage',garRect(),'plan']); return T; }
function riskCompute(){ RISK.list=[]; RISK.byId={}; RISK.nbr=[]; if(!(P2.ready&&TREES.length)) return false;
  const g=RISK.grow, tg=riskTargets();
  TREES.forEach(t=>{ if(t.cut) return; const [u,v]=toLocalUV(t.x,t.z), h=t.h+g, hits=[];
    tg.forEach(([n,r,c])=>{ const d=ptRect(u,v,r); if(d<=h) hits.push({n,d,c,r}); });
    const dh=ptRect(u,v,HOUSE_R), mine=inPoly(u,v,Z.lot), bld=hits.some(x=>x.c==='bld'), watch=!bld&&dh<=1.5*h;
    let nb=null; if(mine) NBRS.forEach((n,i)=>{ const th=P2M.blds[i][4], dx=t.x-n.cx, dz=t.z-n.cz, x=dx*Math.cos(th)+dz*Math.sin(th), z=-dx*Math.sin(th)+dz*Math.cos(th);
      const d=Math.hypot(Math.max(Math.abs(x)-n.L/2,0),Math.max(Math.abs(z)-n.W/2,0)); if(d<=h&&(!nb||d<nb.d)) nb={i,d}; });
    if(nb) RISK.nbr.push({t,nb});
    if(hits.length||watch){ hits.sort((a,b)=>(b.c==='bld')-(a.c==='bld')||a.d-b.d);
      const e={t,u,v,h,hits,watch,dh,mine,nb,sev:bld?2:hits.length?1:0}; RISK.list.push(e); RISK.byId[t.i]=e; } });
  RISK.list.sort((a,b)=>b.sev-a.sev||(Math.min(...(a.hits.length?a.hits:[{d:a.dh}]).map(x=>x.d))-Math.min(...(b.hits.length?b.hits:[{d:b.dh}]).map(x=>x.d))));
  RISK.done=true; return true; }
const shellGeo={dec:new THREE.IcosahedronGeometry(1,1),ev:new THREE.ConeGeometry(1,1,9)};
function riskDraw(){ disposeGrp(riskGrp); riskShell.children.slice().forEach(c=>{ riskShell.remove(c); c.material.dispose(); });
  if(!RISK.done) return;
  RISK.list.forEach(e=>{ const t=e.t, col=RCOL[e.sev];
    const m=new THREE.Mesh(t.ev?shellGeo.ev:shellGeo.dec,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:e.sev?0.42:0.28,depthWrite:false}));
    if(t.ev){ const ch=Math.max(6,t.h*0.78), r=Math.max(2.5,Math.min(t.r,t.h*0.32)); m.position.set(t.x,(t.base||0)+t.h-ch/2,t.z); m.scale.set(r*1.12,ch*1.04,r*1.12); }
    else { const ch=Math.max(6,t.h*0.62), r=Math.max(3,Math.min(t.r,t.h*0.45)); m.position.set(t.x,(t.base||0)+t.h-ch/2,t.z); m.scale.set(r*1.08,ch/2*1.06,r*1.08); }
    m.renderOrder=9; riskShell.add(m);
    if(!e.hits.length) return;
    const x=e.hits[0], q=onRect(e.u,e.v,x.r), P=[[e.u,e.v],q];
    riskGrp.add(ribbon(P,1.5,GY+0.5,0x111111,0.35)); riskGrp.add(ribbon(P,0.7,GY+0.56,col,0.95));
    const ring=[]; for(let i=0;i<=24;i++){ const a=i/24*Math.PI*2; ring.push([e.u+2.2*Math.cos(a),e.v+2.2*Math.sin(a)]); } riskGrp.add(ribbon(ring,0.6,GY+0.56,col,1));
    const s=sprite(`${Math.round(t.h)}' tree · ${Math.round(x.d)}' to ${x.n.replace(/^the /,'').replace('pool and pool deck','pool')}`,{h:3.6,size:44,weight:700,color:e.sev===2?'#ffc9c6':'#ffe0b8',pri:5});
    s.position.set((e.u+q[0])/2,5,(e.v+q[1])/2); s.userData.small=true; riskGrp.add(s); labelSprites.push(s); });
  riskVis(); requestRender(); }
function riskVis(){ const on=$('l-trisk').checked&&xLastPt==='trees'; riskGrp.visible=on; riskShell.visible=on&&treeGrp.visible; requestRender(); }
function riskUI(){ const V=$('tr-verdict'), C=$('tr-checks'), L=$('tr-list');
  if(!RISK.done){ V.className='verdict none'; V.innerHTML=`<b>Trees</b><span>${P2.err?'The LiDAR trees did not load.':'Loading the LiDAR trees…'}</span>`; C.innerHTML=''; L.innerHTML=''; return; }
  const tg=riskTargets(), cnt=n=>RISK.list.filter(e=>e.hits.some(x=>x.n===n)).length, bld=RISK.list.filter(e=>e.sev===2), watch=RISK.list.filter(e=>e.watch);
  const g=RISK.grow?` with ${RISK.grow} ft of growth since 2015`:'';
  if(bld.length){ V.className='verdict bad'; V.innerHTML=`<b>${bld.length} tree${bld.length>1?'s':''} can reach the house or porch</b><span>Taller than their distance to it${g}. Worth an arborist's look.</span>`; }
  else if(RISK.list.some(e=>e.sev)){ V.className='verdict warn'; V.innerHTML=`<b>No tree can reach the house</b><span>${RISK.list.filter(e=>e.sev).length} can reach the yard: pool, deck, shed or driveway${g}.</span>`; }
  else { V.className='verdict ok'; V.innerHTML=`<b>Nothing in reach</b><span>No tree is taller than its distance to anything here${g}.</span>`; }
  C.innerHTML=tg.map(([n,,c])=>{ const k=cnt(n); return `<li><span class="chip ${k?(c==='bld'?'bad':'warn'):'ok'}">${k||'Clear'}</span><span class="ck">${escH(n.replace(/^the /,'').replace(/^./,x=>x.toUpperCase()))}</span></li>`; }).join('')
    +`<li><span class="chip ${watch.length?'warn':'ok'}">${watch.length||'None'}</span><span class="ck">Near the house: within 1.5× their height</span></li>`
    +`<li><span class="chip ${RISK.nbr.length?'warn':'ok'}">${RISK.nbr.length||'None'}</span><span class="ck">Your trees that can reach a neighbor's house</span></li>`;
  const rows=RISK.list.filter(e=>e.sev).slice(0,14);
  L.innerHTML=rows.length?rows.map(e=>{ const x=e.hits[0]; return `<div class="relrow" role="button" tabindex="0" data-tree="${e.t.i}"><span class="dot" style="background:${hexCss(RCOL[e.sev])}"></span><span class="t">${e.t.ev?'Evergreen':'Deciduous'}, ≈${Math.round(e.t.h)} ft<small>${Math.round(x.d)} ft from ${escH(x.n.replace(/^the /,''))}${e.hits.length>1?` (+${e.hits.length-1} more)`:''} · ${e.mine?'your lot':"neighbor's lot"}</small></span></div>`; }).join('')
    :'<p class="small" style="padding:0">No tree can reach anything on the list.</p>';
}
function riskRefresh(){ if(riskCompute()) riskDraw(); riskUI(); }
$('tr-list').addEventListener('click',e=>{ const r=e.target.closest('[data-tree]'); if(r) show('tree',{id:+r.dataset.tree,fly:true}); });
$('tr-list').addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.dataset.tree){ e.preventDefault(); e.target.click(); } });
$('tr-grow').value=String(RISK.grow);
$('tr-grow').addEventListener('change',e=>{ RISK.grow=+e.target.value; xStore.set('rp-trgrow',String(RISK.grow)); riskRefresh(); if(selKey==='tree') INSPECT.refresh(); });
$('l-trisk').addEventListener('change',()=>{ if(!RISK.done) riskRefresh(); riskVis(); });
$('l-trees').addEventListener('change',riskVis);
{ const _pt=placeTrees; placeTrees=function(){ _pt(); if(RISK.done) riskRefresh(); }; }
{ const _tf=INFO.tree.f, _tn=INFO.tree.note;
  INFO.tree.f=id=>{ const out=_tf(id), e=RISK.byId[id]; if(!RISK.done) return out;
    if(e&&e.hits.length){ e.hits.slice(0,3).forEach(x=>out.push(['Can reach',`${x.n.replace(/^the /,'')}, ${Math.round(x.d)} ft away`])); if(e.hits.length>3) out.push(['And',e.hits.slice(3).map(x=>x.n.replace(/^the /,'')).join(', ')]); }
    else if(e&&e.watch) out.push(['Near',`the house, ${Math.round(e.dh)} ft (inside 1.5× height)`]);
    else out.push(['Can reach','Nothing on the list']);
    const [u,v]=toLocalUV(TREES[id].x,TREES[id].z); out.push(['Stands on',inPoly(u,v,Z.lot)?'Your lot':"A neighbor's lot"]);
    const nb=RISK.nbr.find(x=>x.t.i===id); if(nb) out.push(["Could reach a neighbor's house",`${Math.round(nb.nb.d)} ft away`]);
    return out; };
  INFO.tree.note=()=>`${_tn} Reach uses the LiDAR height${RISK.grow?` plus ${RISK.grow} ft for growth`:''}: a tree can only hit what's closer than its height.`;
  INFO.tree.acts=[['Tree fall reach',()=>{ hide(); setTab('plan','trees'); }]]; }

