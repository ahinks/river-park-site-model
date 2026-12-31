// ---- emergency view: basement opened up, every shutoff lit, in the order you'd reach for them ----
function emergRows(){ return (BOOK.data.shutoffs||[]).slice().sort(BOOK.SCHEMA.shutoffs.sort); }
function emergHTML(){ const rows=emergRows(), on=rows.filter(r=>BOOK.hasSpot(r)), off=rows.filter(r=>!BOOK.hasSpot(r)), cw=BOOK.canWrite;
  if(!rows.length) return `<p class="inote">${BOOK.live?(BOOK.ready?'No shutoffs in the home book yet.':'Loading…'):'Shutoffs show up here in a signed-in view of this page.'}</p>`;
  return (on.length?`<div><h4>On the map</h4><div class="rel">${on.map(r=>`<div class="relrow emrow" role="button" tabindex="0" data-rec="shutoffs/${escH(r.id)}"><span class="dot" style="background:${SHUT_COL}"></span><span class="t">${escH(r.name)}<small>${escH([r.floor,r.how||r.location].filter(Boolean).join(' · '))}</small></span><button class="dir" data-walkrec="shutoffs/${escH(r.id)}">Walk</button></div>`).join('')}</div></div>`:'')
    +(off.length?`<div><h4>Not on the map yet</h4><div class="rel">${off.map(r=>`<div class="relrow" role="button" tabindex="0" data-recbook="shutoffs/${escH(r.id)}"><span class="t">${escH(r.name)}<small>${escH(r.location||r.how||'Location not added yet')}</small></span>${cw?`<button class="done" data-placerec="shutoffs/${escH(r.id)}">Place</button>`:''}</div>`).join('')}</div></div>`:''); }
INFO.emerg={kick:'Saved view',t:'Emergency',s:'Shutoffs and key spots, in the order to reach for them',f:()=>[],
  note:()=>'Red badges show through walls and floors. Walk takes you there in first person.',html:()=>emergHTML(),
  acts:[['Contacts & how-tos',()=>BOOK.open('sos')],['Leave this view',()=>{ hide(); setPresetView('clean'); }]]};
let svActive=null;
function emergApply(){ if(WALKING) walkExit(true);
  const lay=Object.assign({},BASE,{'l-base':1,'l-f1':0,'l-f2':0,'l-roof':0,'l-well':1,'l-septic':1,'l-trees':0,'l-labels':0,'l-pins':1,'l-recs':0});
  Object.entries(lay).forEach(([id,on])=>setLayer(id,!!on));
  if(explode){ const x=$('explode'); x.value=0; x.dispatchEvent(new Event('input')); }
  recMode('shutoffs');
  local.updateMatrixWorld(true); const fz=PHONE.matches?2.1:1, t=local.localToWorld(new THREE.Vector3(17,-4,8)), p=local.localToWorld(new THREE.Vector3(17-11*fz,-4+132*fz,8+80*fz));
  VIEWS._sv={pos:[p.x,p.y,p.z],tgt:[t.x,t.y,t.z]}; go('_sv');
  presetOff('Emergency: shutoffs lit, basement open, trees hidden.'); svActive='emergency'; svUI(); show('emerg'); }
function presetOff(note){ preset='custom'; $('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false')); $('preset-note').textContent=note; }

