// ---- search across the model, the home book, places, views and tools ----
const RI={
  lot:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
  place:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  view:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  tool:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
};
const lay=id=>()=>{ const el=$(id); if(el&&!el.checked){ el.checked=true; el.dispatchEvent(new Event('change',{bubbles:true})); } };
function searchItems(){
  const it=[], add=(kind,g,t,s,kw,act,peek)=>it.push({kind,g,t,s,kw,act,peek});
  [['house','House','Gambrel colonial · 1,715 sf','home building siding gambrel roof'],['porch','Screened porch',`16' x 15' 4"`,'porch screen'],['deck','Rear deck',`≈13' x 12'`,'deck back'],
   ['chimney','Chimney','Brick, north end','fireplace flue brick'],['pool','Pool',`≈27' round, above ground`,'swim swimming pool deck'],['shed:brown','Shed',`10' x 16'`,'shed sheds storage brown'],
   ['tank','Septic tank','1,500 gal, new design','septic tank title 5 sewer lids'],['dbox','D-box','Septic distribution box','septic distribution box d-box'],
   ['leach','Leach field',`9' x 33' Eljen bed`,'septic leach drain field eljen'],['well','Well','Private, front yard','water well pump cap'],['drive','Driveway','≈1,700 sf','driveway parking asphalt'],
   ['garage','Garage (planned)','Garage planner','garage addition planner 3-car two story'],['solar','Solar array (planned)','Solar planner','solar panels pv array energy sun'],['garden','Vegetable garden (planned)','Garden and soil','garden vegetable beds raised soil grow plant'],['lot','Lot 4 · Parcel 59','30,000 sf · R-4','lot parcel property line boundary setback zoning permit 1966']]
  .forEach(([k,t,s,kw])=>{ const [kk,id]=k.split(':'); add('lot','On the lot',t,s,kw,()=>{ if(kk==='garage'){ setTab('plan','garage'); if(GAR) show('garage',{fly:true}); return; } if(kk==='solar'){ window.__solarFocus(); return; } if(kk==='garden'){ window.__gardenFocus(); return; } show(kk,{id,fly:true}); },true); });
  [['site','Site view','Whole neighborhood'],['lot','Lot view','Lot from above'],['house','House view','Close on the house'],['street','Street view','From River Park Dr'],['base','Basement view','Floors off, basement on']]
    .forEach(([k,t,s])=>add('view','View',t,s,'camera view',()=>{ setTab('explore'); $('v-'+k).click(); },true));
  [['Measure distance','Pick two points','measure ruler tape distance',()=>{ setTab('explore'); hide(); reveal($('t-measure')); setMeasuring(true); },true],
   ['Drop a pin','Mark a spot in the yard','pin marker mark',()=>{ setTab('explore'); hide(); reveal($('t-pin')); setPinMode(true); },true],
   ['Sun & shade','Shadows for any date and time','sun shadow shade solar',()=>{ setTab('explore'); const el=$('l-sun'); if(!el.checked){ el.checked=true; el.dispatchEvent(new Event('change')); } reveal(el); },false],
   ['Emergency card','Shutoffs and contacts','emergency shutoff contacts sos',()=>BOOK.open('sos')],
   ['Home book','Systems, maintenance, receipts','home book records',()=>BOOK.open()],
   ['Property file','Deal, history, sources','property file deal history sources fishing',()=>{ $('pfile').hidden=false; $('area').hidden=true; $('hbook').hidden=true; }],
   ['Area map','Roads, river, parks, fishing','map around nearby area',()=>setTab('around')],
   ['Garage planner','Try a garage against the bylaw','garage planner zoning 3-car in-law apartment adu two story',()=>setTab('plan','garage')],
   ['Solar planner','Best spot, angle and output','solar panels pv sun angle tilt',()=>window.__solarFocus()],
   ['Garden & soil','Soil guide, planting calendar, best bed spot','garden soil hinckley sand ph lime compost planting calendar frost blueberries strawberries',()=>window.__gardenFocus()],
   ['Sun map','Hours of sun across the yard','sun map hours shade garden',()=>{ window.__gardenFocus(); const c=$('g-heat'); if(!c.checked){ c.checked=true; c.dispatchEvent(new Event('change')); } }],
   ['Zoning & setbacks','R-4 setbacks and buildable area','zoning setback buildable bylaw',()=>{ setTab('plan','garage'); lay('l-env')(); },true],
   ['Wetland buffer','MassDEP wetland and 100 ft buffer','wetland buffer conservation',()=>{ setTab('plan','maps'); lay('l-wet')(); },true],
   ['Ground contours','1 ft contours from USGS LiDAR','contour elevation slope grade lidar',()=>{ setTab('plan','maps'); lay('l-cont')(); },true],
   ['Trees','LiDAR trees around the lot','trees tree canopy woods shade lidar',()=>{ setTab('explore'); lay('l-trees')(); },true],
   ['Terrain','Real ground shape, exaggerate it','terrain ground hill slope elevation 3dep',()=>{ setTab('explore'); reveal($('terrx')); },true],
   ['Infrared photo','Spring 2025 color infrared','infrared cir evergreen ndvi',()=>{ setTab('explore'); lay('l-cir')(); },true],
   ['Assessor plat','Town plat overlay','plat assessor map',()=>{ setTab('explore'); lay('l-plat')(); },true],
   ['Clean view','Preset','preset clean',()=>{ setTab('explore'); setPresetView('clean'); },true],
   ['Utilities view','Preset','preset utilities septic well',()=>{ setTab('explore'); setPresetView('util'); },true],
   ['Zoning view','Preset','preset zoning planning setbacks',()=>{ setTab('explore'); setPresetView('plan'); },true],
   ['Survey view','Preset','preset survey',()=>{ setTab('explore'); setPresetView('survey'); },true]]
    .forEach(([t,s,kw,f,pk])=>add('tool','Tool',t,s,kw,f,pk));
  const S=BOOK.SCHEMA, D=BOOK.data;
  Object.keys(S).forEach(coll=>{ const sc=S[coll]; (D[coll]||[]).forEach(r=>{
    let t=r[sc.key]||('Untitled '+sc.one); if(coll==='breakers') t='Breaker '+(r.slot||'?')+(r.label?' · '+r.label:'');
    const s=sc.title+(r.location?' · '+r.location:r.category?' · '+r.category:r.phone?' · '+r.phone:'');
    const kw=sc.fields.map(([k])=>typeof r[k]==='string'||typeof r[k]==='number'?r[k]:'').join(' ');
    add('book','Home book',String(t),s,kw,()=>BOOK.focus(coll,r.id)); }); });
  NBR.pois.forEach((p,i)=>add('place','Around home',p.n,(CATN[p.c]||'')+' · '+distTxt(p.mi),p.d+' '+(p.a||''),()=>{ setTab('around'); window.__t3focus(i); }));
  window.__xSearch&&window.__xSearch(add);
  return it;
}
let hits=[], hiIdx=0;
function runSearch(){ const q=qIn.value.trim().toLowerCase(); $('q-x').hidden=!qIn.value;
  if(!q){ resEl.hidden=true; panel.classList.remove('searching'); return; }
  const toks=q.split(/\s+/).filter(Boolean), W={lot:9,book:7,view:4,tool:3,place:2};
  hits=searchItems().map(x=>{ const t=x.t.toLowerCase(), all=(x.t+' '+(x.s||'')+' '+(x.kw||'')).toLowerCase(); if(!toks.every(k=>all.includes(k))) return null;
    let sc=W[x.kind]; if(t.startsWith(q)) sc+=100; else if(t.includes(q)) sc+=55; toks.forEach(k=>{ if(t.includes(k)) sc+=12; if((' '+t).includes(' '+k)) sc+=6; }); return [sc,x]; })
    .filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,25).map(s=>s[1]);
  hiIdx=0; panel.classList.add('searching'); resEl.hidden=false;
  resEl.innerHTML=hits.length?hits.map((x,i)=>`<button class="res${i===0?' on':''}" data-r="${i}"><span class="ri">${RI[x.kind]}</span><span><b>${escH(x.t)}</b><small>${escH(x.g)} · ${escH(x.s||'')}</small></span></button>`).join('')
    :`<p class="res-none">Nothing matches “${escH(qIn.value.trim())}”.</p>`;
  $('pbody').scrollTop=0; }
function choose(i){ const x=hits[i]; if(!x) return; clearSearch(); qIn.blur(); if(PHONE.matches&&x.peek) setSheet('peek'); x.act(); }
function clearSearch(){ if(!qIn.value&&resEl.hidden) return; qIn.value=''; $('q-x').hidden=true; resEl.hidden=true; panel.classList.remove('searching'); }
qIn.addEventListener('input',runSearch);
qIn.addEventListener('focus',()=>{ if(PHONE.matches) setSheet('full'); });
qIn.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ clearSearch(); qIn.blur(); return; }
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(!hits.length) return; hiIdx=(hiIdx+(e.key==='ArrowDown'?1:hits.length-1))%hits.length;
    resEl.querySelectorAll('.res').forEach((b,i)=>b.classList.toggle('on',i===hiIdx)); const b=resEl.querySelector('.res.on'); if(b) b.scrollIntoView({block:'nearest'}); return; }
  if(e.key==='Enter'){ e.preventDefault(); choose(hiIdx); } });
resEl.addEventListener('click',e=>{ const b=e.target.closest('[data-r]'); if(b) choose(+b.dataset.r); });
$('q-x').addEventListener('click',()=>{ clearSearch(); qIn.focus(); });
addEventListener('keydown',e=>{ if(e.key==='/'&&!PHONE.matches&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){ e.preventDefault(); qIn.focus(); } });

