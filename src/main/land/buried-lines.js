// ======================================================================================================
// BURIED LINES: APWA colors, guesses dashed, a dig check, and a list of what's still unknown
// ======================================================================================================
const BKIND={'Electric':0xe0352b,'Gas':0xf5c400,'Communications':0xf28c00,'Water':0x1f78d1,'Sewer & drain':0x2e9e44,'Irrigation':0x8e44ad,'Proposed':0xf2f2f2,'Other':0xe84393};
const BSTAT=['Guess','Dig Safe marks','Seen or measured','As-built'];
const BOWN=['Utility (Dig Safe marks it)','Mine (private, not marked)','Not sure'];
const BUR_SEED=[{id:'seed-wellline',name:'Water line from the well',kind:'Water',status:'Guess',owner:BOWN[1],depth:'Usually 4 to 6 ft, below frost (typical, not measured)',pts:'35.7,51.3 34.8,24.3',
  notes:'Leaves the house through the front wall at the utility (north) end, by the pressure tank: confirmed on site 12/8/26. Drawn straight out to the likely well spot; the route outside the wall is still a guess until the cap is found. Usually 4 to 6 ft down.'}];
const SEP_LINES=[
  {name:'Building sewer, house to tank',kind:'Sewer & drain',pts:[[SEP.sewerU,0],[SEP.sewerU,SEP.tank.v1]]},
  {name:'Septic tank (new, 1,500 gal)',kind:'Sewer & drain',rect:TR},
  {name:'Effluent line, tank to D-box',kind:'Sewer & drain',pts:[[SEP.sewerU,SEP.tank.v0],[SEP.db.u,SEP.db.v]]},
  {name:'D-box',kind:'Sewer & drain',rect:[SEP.db.u-0.9,SEP.db.u+0.9,SEP.db.v-0.55,SEP.db.v+0.55]},
  {name:'Header, D-box to the field',kind:'Sewer & drain',pts:[[SEP.db.u,SEP.db.v],[SEP.field.u0,SEP.db.v]]},
  {name:'Leach field (Eljen bed)',kind:'Sewer & drain',rect:FR},
  {name:'Well casing',kind:'Water',pts:[[SEP.well[0],SEP.well[1]]]}];
const BTODO=[
  {t:'Electric service',kind:'Electric',m:r=>r.kind==='Electric'&&!/pool|shed|light/i.test(r.name||''),tip:"Look at the meter. Wires from a pole mean overhead service and nothing buried. A pipe running down into the ground means it's underground. Dig Safe marks the utility's part."},
  {t:'Gas service',kind:'Gas',m:r=>r.kind==='Gas',tip:'Runs from the main under River Park Drive to the gas meter. Dig Safe marks it. Trace it from the street to the meter once you know where the meter is.'},
  {t:'Cable, phone or fiber',kind:'Communications',m:r=>r.kind==='Communications',tip:"Follow the line from the street pedestal to where it enters the house. These drops are often only inches deep. Marked if the provider belongs to Dig Safe."},
  {t:'Water line from the well',kind:'Water',m:r=>r.kind==='Water',tip:'Private, so Dig Safe will not mark it. Usually 4 to 6 ft down, from the well cap straight toward the pressure tank.'},
  {t:'Softener dry well',kind:'Sewer & drain',m:r=>/softener|dry ?well/i.test(r.name||''),tip:'The sellers are adding it before closing. Ask the installer to put it on the septic as-built, or photograph the trench with a tape in the shot.'},
  {t:'Pool pump power',kind:'Electric',m:r=>/pool/i.test(r.name||''),tip:"If the pump isn't on a cord to an outdoor outlet, a circuit probably runs under the yard from the house. Private and often shallow."}];
const BNOTE={'Electric':'Red is electric in the APWA color code. Hand dig within 18 in. of any mark.','Gas':'Yellow is gas. Dig Safe penalties for hitting gas lines run up to $200,000. Hand dig near the marks.',
  'Communications':'Orange is communications. Drops are often shallow.','Water':'Blue is drinking water. A private well line is never marked by Dig Safe.','Sewer & drain':'Green is sewer and drain. Keep vehicles and digging off the septic system.',
  'Irrigation':'Purple is irrigation or reclaimed water.','Proposed':'White marks planned digging. Dig Safe asks you to outline the dig area in white before calling.','Other':'Pink is used for survey marks and anything else.'};
const burGrp=new THREE.Group(); local.add(burGrp); XDR.push(burGrp); burGrp.visible=false;
const burSpot=new THREE.Group(); local.add(burSpot); XDR.push(burSpot);
const burById={};
function burRows(){ const D=BOOK.data.buried||[]; return D.length||(BOOK.live&&BOOK.ready)?D:BUR_SEED; }
window.__burLen=r=>{ const P=parsePts(r.pts); return P.length>1?Math.round(lineLen(P)):0; };
function burBuild(){ disposeGrp(burGrp); dropHot('bur'); Object.keys(burById).forEach(k=>delete burById[k]);
  const vis=()=>burGrp.visible;
  burRows().forEach(r=>{ burById[r.id]=r; const P=parsePts(r.pts); if(P.length<2) return; const col=BKIND[r.kind]||BKIND.Other, guess=r.status==='Guess';
    burGrp.add(ribbon(P,2.2,GY+0.46,0x111111,0.45));
    (guess?dashes(P,3,2):[P]).forEach(d=>burGrp.add(ribbon(d,1.0,GY+0.52,col,1)));
    let best=0,mid=P[0]; for(let i=0;i<P.length-1;i++){ const L=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]); if(L>best){ best=L; mid=[(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2]; } }
    const s=sprite(`${r.name||r.kind}${guess?' (guess)':''}`,{h:3.6,size:44,weight:700,color:'#ffffff',pri:4}); s.position.set(mid[0],4,mid[1]); s.userData.small=true; burGrp.add(s); labelSprites.push(s);
    for(let i=0;i<P.length-1;i++) hotSeg('buried',P[i],P[i+1],3,GY-0.2,GY+1.4,vis,r.id,P,'bur'); });
  requestRender(); }
function burStatusOf(item){ const rows=burRows().filter(item.m); if(!rows.length) return {cls:'bad',txt:'Unknown'}; if(rows.some(r=>r.status!=='Guess')) return {cls:'ok',txt:'Mapped'}; return {cls:'warn',txt:'Guess'}; }
function burUI(){ const rows=burRows();
  $('bu-list').innerHTML=(rows.length?rows.map(r=>{ const L=window.__burLen(r); return `<div class="relrow" role="button" tabindex="0" data-bur="${escH(r.id)}"><span class="dot" style="background:${hexCss(BKIND[r.kind]||BKIND.Other)}"></span><span class="t">${escH(r.name||r.kind||'Line')}<small>${escH([r.kind,r.status,L?L+' ft':''].filter(Boolean).join(' · '))}</small></span></div>`; }).join(''):'<p class="small" style="padding:0">Nothing traced yet.</p>')
    +`<div class="relrow" role="button" tabindex="0" data-sep="1"><span class="dot" style="background:${hexCss(BKIND['Sewer & drain'])}"></span><span class="t">Septic system, from the 8/22/26 plan<small>Sewer, tank, D-box and leach field · in the Septic layer</small></span></div>`;
  $('bu-todo').innerHTML=BTODO.map((it,i)=>{ const s=burStatusOf(it); return `<div class="todo-row"><span class="chip ${s.cls}">${s.txt}</span><b>${escH(it.t)}</b>${s.cls==='ok'?'<span></span>':`<button class="dir" data-btrace="${i}">Trace</button>`}<p>${escH(it.tip)}</p></div>`; }).join('');
  $('bu-n').textContent=rows.length?`${rows.length} traced`:''; }
function burRefresh(){ burBuild(); burUI(); if(selKey==='buried') INSPECT.refresh(); }
function burTrace(preset,editId){ if(!needWrite()) return; lay('l-buried')(); const col=BKIND[(preset&&preset.kind)||'Proposed'];
  placeStart('line',{color:col,first:`Tap where the ${preset&&preset.name?preset.name.toLowerCase():'line'} starts`,done:pts=>{ const s=fmtPts(pts);
    if(editId&&BOOK.data.buried.some(r=>r.id===editId)){ BOOK.update('buried',editId,{pts:s}); return; }
    BOOK.open('buried'); BOOK.startEdit('buried','new',Object.assign({status:'Seen or measured',owner:BOWN[2]},preset||{},{pts:s})); }}); }
function burCheck(p){ const [u,v]=p, out=[];
  burRows().forEach(r=>{ const P=parsePts(r.pts); if(P.length) out.push({n:r.name||r.kind,k:r.kind,d:ptLine(u,v,P),g:r.status==='Guess'}); });
  SEP_LINES.forEach(x=>out.push({n:x.name,k:x.kind,d:x.rect?ptRect(u,v,x.rect):ptLine(u,v,x.pts),g:false}));
  out.sort((a,b)=>a.d-b.d); const near=out.filter(x=>x.d<=10), unk=BTODO.filter(it=>burStatusOf(it).cls==='bad');
  const top=near[0], V=$('bu-spot'); V.hidden=false;
  const cls=!top?'ok':top.d<=3?'bad':'warn';
  V.className='verdict '+cls;
  V.innerHTML=`<b>${!top?'Nothing mapped within 10 ft':top.d<=3?`Right over: ${escH(top.n)}`:`${Math.round(top.d)} ft from: ${escH(top.n)}`}</b>`
    +`<span>${near.slice(0,4).map(x=>`${escH(x.n)}: ${x.d<1?'under 1':Math.round(x.d)} ft${x.g?' (guess)':''}`).join('<br>')}${near.length?'<br>':''}`
    +`${unk.length?`Still unknown here: ${escH(unk.map(x=>x.t.toLowerCase()).join(', '))}. `:''}Call Dig Safe (811) at least 72 business hours before you dig.</span>`;
  disposeGrp(burSpot); const X=[[[u-2,v-2],[u+2,v+2]],[[u-2,v+2],[u+2,v-2]]]; X.forEach(P=>{ const o=ribbon(P,0.7,GY+0.8,0xffffff,1); o.material.depthTest=false; o.renderOrder=14; burSpot.add(o); });
  const c=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2; c.push([u+10*Math.cos(a),v+10*Math.sin(a)]); } burSpot.add(ribbon(c,0.35,GY+0.6,0xffffff,0.7));
  requestRender(); reveal(V); }
$('bu-trace').addEventListener('click',()=>burTrace(null));
$('bu-check').addEventListener('click',()=>{ lay('l-buried')(); lay('l-septic')(); placeStart('point',{prompt:'Tap where you plan to dig',color:0xffffff,done:burCheck}); });
$('bu-todo').addEventListener('click',e=>{ const b=e.target.closest('[data-btrace]'); if(!b) return; const it=BTODO[+b.dataset.btrace]; burTrace({kind:it.kind,name:it.t,owner:/Electric service|Gas|Cable/.test(it.t)?BOWN[0]:BOWN[1]}); });
$('bu-list').addEventListener('click',e=>{ const r=e.target.closest('[data-bur]'); if(r){ show('buried',{id:r.dataset.bur,fly:true}); return; } if(e.target.closest('[data-sep]')) show('tank',{fly:true}); });
$('bu-list').addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches('.relrow')){ e.preventDefault(); e.target.click(); } });
$('l-buried').addEventListener('change',e=>{ burGrp.visible=e.target.checked; if(!e.target.checked) disposeGrp(burSpot); requestRender(); });
$('bu-legend').innerHTML=Object.entries(BKIND).map(([k,c])=>`<span><i style="background:${hexCss(c)}"></i>${escH(k)}</span>`).join('');
const burRec=id=>burById[id];
INFO.buried={kick:'Buried line',t:id=>{ const r=burRec(id); return r?(r.name||r.kind):'Buried line'; },s:id=>{ const r=burRec(id); return r?`${r.kind||'Unknown kind'} · ${r.status||'status not set'}`:''; },
  f:id=>{ const r=burRec(id); if(!r) return []; const P=parsePts(r.pts); const f=[['Kind',r.kind||'Not set'],['How sure',r.status||'Not set'],['Owner',r.owner||'Not set'],['Depth',r.depth||'Not known'],['Length',P.length>1?fmtFt(lineLen(P)):'—']];
    return f; },
  note:id=>{ const r=burRec(id); return r?(BNOTE[r.kind]||'')+(r.notes?' '+r.notes:''):''; },
  fly:id=>{ const r=burRec(id), P=r?parsePts(r.pts):[]; if(!P.length) return null; const c=P.reduce((a,p)=>[a[0]+p[0]/P.length,a[1]+p[1]/P.length],[0,0]); return [c[0],c[1],0,Math.max(70,lineLen(P)*1.4)]; },
  acts:[['Edit',()=>{ const r=burRec(selId); if(!r) return; if(String(r.id).startsWith('seed-')){ if(!needWrite()) return; const {id:_,...rest}=r; BOOK.open('buried'); BOOK.startEdit('buried','new',rest); } else BOOK.focus('buried',r.id); }],
        ['Retrace',()=>{ const r=burRec(selId); if(!r) return; if(String(r.id).startsWith('seed-')){ const {id:_,pts:__,...rest}=r; burTrace(rest); } else burTrace(null,r.id); }],
        ['Check a spot',()=>$('bu-check').click()]]};
LAYER_OF.buried=['l-buried'];

