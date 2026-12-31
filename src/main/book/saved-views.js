// ---- saved views (home book collection "views") ----
const RECM={'None':'none','Shutoffs':'shutoffs','All placed':'all'};
const r2=n=>Math.round(n*100)/100;
function viewCapture(){ const lay={}; panel.querySelectorAll('input[type=checkbox][id^="l-"]').forEach(el=>{ if(el.id!=='l-sun') lay[el.id]=el.checked?1:0; });
  const p=camera.position, t=WALKING?camera.position.clone().add(new THREE.Vector3(0,0,-12).applyQuaternion(camera.quaternion)):controls.target.clone();
  return {v:1,cam:{pos:[r2(p.x),r2(p.y),r2(p.z)],tgt:[r2(t.x),r2(t.y),r2(t.z)]},lay,explode}; }
function viewApply(v){ if(!v) return; if(WALKING) walkExit(true); hide(); const c=v.cfg||{};
  Object.entries(c.lay||{}).forEach(([id,on])=>{ if(id!=='l-recs') setLayer(id,!!on); });
  if(c.explode!=null&&+c.explode!==explode){ const x=$('explode'); x.value=c.explode; x.dispatchEvent(new Event('input')); }
  recMode(RECM[v.recs]||'none');
  if(c.cam&&Array.isArray(c.cam.pos)&&Array.isArray(c.cam.tgt)){ VIEWS._sv={pos:c.cam.pos,tgt:c.cam.tgt}; go('_sv'); }
  presetOff(v.note||`Saved view: ${v.name||'untitled'}`); svActive=v.id; svUI(); }
window.__viewApply=id=>viewApply((BOOK.data.views||[]).find(v=>v.id===id));
function svUI(){ const el=$('svrow'); if(!el) return; const V=(BOOK.data.views||[]).slice().sort(BOOK.SCHEMA.views.sort);
  el.innerHTML=`<button class="sos" data-sv="emergency" aria-pressed="${svActive==='emergency'}">Emergency</button>`
    +V.map(v=>`<button data-sv="${escH(v.id)}" aria-pressed="${svActive===v.id}" title="${escH(v.note||v.name||'')}">${escH(v.name||'View')}</button>`).join('')
    +`<button class="add" data-sv="new">Save this view</button>`; }
$('svrow').addEventListener('click',e=>{ const b=e.target.closest('button[data-sv]'); if(!b) return; const k=b.dataset.sv;
  if(k==='new') svFormOpen(); else if(k==='emergency') emergApply(); else viewApply((BOOK.data.views||[]).find(v=>v.id===k)); });
function svFormOpen(){ $('svform').hidden=false; $('sv-msg').textContent=BOOK.canWrite?'Keeps the camera, layers and spots you see now, for everyone who can edit this page.':'Saving needs a signed-in view of this page with edit access.';
  $('sv-recs').value=REC.mode==='all'?'All placed':REC.mode==='shutoffs'?'Shutoffs':'None'; $('sv-name').value=''; $('sv-name').focus(); }
$('sv-cancel').addEventListener('click',()=>{ $('svform').hidden=true; });
$('sv-name').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); $('sv-save').click(); } else if(e.key==='Escape'){ e.stopPropagation(); $('svform').hidden=true; } });
$('sv-save').addEventListener('click',async()=>{ const name=$('sv-name').value.trim(), m=$('sv-msg');
  if(!name){ m.textContent='Give the view a name first.'; $('sv-name').focus(); return; }
  if(!BOOK.canWrite){ m.textContent='Saving needs a signed-in view of this page with edit access.'; return; }
  const btn=$('sv-save'); btn.disabled=true; m.textContent='Saving…';
  try{ const ref=await BOOK.add('views',{name,recs:$('sv-recs').value,cfg:viewCapture(),order:(BOOK.data.views||[]).length+1}); svActive=ref.id; $('svform').hidden=true; svUI(); }
  catch(err){ m.textContent=err&&err.code==='invalid_argument'?'You can view this page but not change it.':'Could not save the view. Try again.'; }
  btn.disabled=false; });
{ const _sp=setPresetView; setPresetView=function(p){ _sp(p); svActive=null; svUI(); if(INSPECT.key==='emerg') hide(); }; }
panel.addEventListener('change',e=>{ if(e.isTrusted&&e.target.type==='checkbox'&&/^l-/.test(e.target.id)&&svActive){ svActive=null; svUI(); } });
$('open-emerg').addEventListener('click',()=>{ setTab('explore'); emergApply(); });

