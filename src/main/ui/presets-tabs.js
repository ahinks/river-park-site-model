// ---- layer presets ----
const PRESETS={
  clean:{note:'House, yard and the lot line.',on:{}},
  util:{note:'Well, septic, driveway and your map pins. Trees hidden.',on:{'l-well':1,'l-septic':1,'l-pins':1,'l-trees':0}},
  plan:{note:'Setbacks, buildable area and the wetland buffer.',on:{'l-labels':1,'l-env':1,'l-wet':1,'l-septic':1,'l-well':1}},
  survey:{note:'Lot numbers, sizes, 1 ft contours and the assessor plat. Trees hidden.',on:{'l-trees':0,'l-labels':1,'l-plat':1,'l-dims':1,'l-cont':1,'l-wet':1,'l-septic':1,'l-well':1}},
};
const BASE={'l-trees':0,'l-nbr':1,'l-cir':0,'l-roof':1,'l-f2':1,'l-f1':1,'l-base':0,'l-sat':1,'l-lines':1,'l-labels':0,'l-plat':0,'l-yard':1,'l-well':0,'l-drive':1,'l-septic':0,'l-env':0,'l-wet':0,'l-cont':0,'l-river':0,'l-roofp':0,'l-dims':0};
let preset='clean';
function setPresetView(p){ const P=PRESETS[p]; if(!P) return; preset=p; const want=Object.assign({},BASE,P.on);
  Object.entries(want).forEach(([id,v])=>{ const el=$(id); if(el&&el.checked!==!!v){ el.checked=!!v; el.dispatchEvent(new Event('change')); } });
  if(explode){ const x=$('explode'); x.value=0; x.dispatchEvent(new Event('input')); }
  $('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===p)));
  $('preset-note').textContent=P.note; syncGarageVis(); INSPECT.revalidate(); requestRender(); }
$('presets').addEventListener('click',e=>{ const b=e.target.closest('button[data-p]'); if(b) setPresetView(b.dataset.p); });
panel.addEventListener('change',e=>{ const t=e.target; if(e.isTrusted&&t.type==='checkbox'&&/^l-/.test(t.id)&&t.id!=='l-sun'&&t.id!=='l-pins'){ preset='custom';
  $('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false')); $('preset-note').textContent='Custom mix. Tap a preset to reset.'; INSPECT.revalidate(); } });
function syncGarageVis(){ garGrp.visible = curTab==='plan' && planTool==='garage'; const pt=curTab==='plan'?planTool:null; window.__solarVis&&window.__solarVis(pt==='solar'); window.__gardenVis&&window.__gardenVis(pt==='garden'); window.__xVis&&window.__xVis(pt); if(!garGrp.visible&&selKey==='garage') hide(); requestRender(); }

// ---- plan tools: garage, solar, garden, land data, one at a time ----
const PLAN_IDS=['build','garage','solar','garden','maps','trees','buried','network']; // extensions (x/*.js) push their own tool ids here
let planTool='garage'; try{ const v=localStorage.getItem('rp-ptool'); if(PLAN_IDS.includes(v)) planTool=v; }catch(e){}
function setPlanTool(t){ if(!PLAN_IDS.includes(t)) return; planTool=t;
  $('ptools').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.pt===t)));
  document.querySelectorAll('[data-ptp]').forEach(el=>el.hidden=el.dataset.ptp!==t);
  if(curTab==='plan'){ syncGarageVis(); $('pbody').scrollTop=0; const p=$('panel'); if(!PHONE.matches) p.scrollTop=0; }
  try{ localStorage.setItem('rp-ptool',t); }catch(e){} }
$('ptools').addEventListener('click',e=>{ const b=e.target.closest('button[data-pt]'); if(b) setPlanTool(b.dataset.pt); });
function gDesc(){ const r=document.querySelector('input[name="gar"]:checked'), d=r&&r.closest('.opt').querySelector('.od'); $('g-desc').textContent=d?d.textContent:'No garage in the model.'; $('g-desc').hidden=false; }
document.querySelectorAll('input[name="gar"]').forEach(r=>r.addEventListener('change',gDesc));
// open any collapsed section that holds el, then bring it into view
function reveal(el){ if(!el) return; let d=el.closest('details'); while(d){ d.open=true; d=d.parentElement&&d.parentElement.closest('details'); } setTimeout(()=>el.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'}),60); }
// remember which explore sections are open
(function(){ let st={}; try{ st=JSON.parse(localStorage.getItem('rp-acc')||'{}')||{}; }catch(e){}
  document.querySelectorAll('details.acc[data-acc]').forEach(d=>{ if(st[d.dataset.acc]) d.open=true;
    d.addEventListener('toggle',()=>{ st[d.dataset.acc]=d.open; try{ localStorage.setItem('rp-acc',JSON.stringify(st)); }catch(e){} }); }); })();
function accStatus(){ const sun=$('l-sun').checked, sd=document.querySelector('input[name="sday"]:checked');
  $('accv-sun').textContent=sun?`${sd?sd.nextElementSibling.textContent:''} · ${$('stime-v').textContent}`:'off';
  const m=$('mlist').children.length; $('accv-measure').textContent=m?`${m} measured`:'';
  $('accv-terrain').textContent=$('l-trees').checked?'':'trees off'; }
['l-sun','stime','l-trees'].forEach(id=>{ $(id).addEventListener('change',accStatus); $(id).addEventListener('input',accStatus); });
document.querySelectorAll('input[name="sday"]').forEach(r=>r.addEventListener('change',accStatus));
new MutationObserver(accStatus).observe($('mlist'),{childList:true});

// ---- tabs ----
let curTab='explore', townTrip=false;   // townTrip: the Places tab zoomed out to the town, so leaving it comes home
// The Plan tab brings its own map layers. Remember what was on, and put it back when you leave, unless you picked a different map meanwhile.
let planBack=null;
const layState=()=>Object.keys(BASE).filter(id=>$(id)).map(id=>[id,$(id).checked]);
function planLeave(){ const b=planBack; planBack=null; if(!b||preset!=='plan') return;
  setPresetView(PRESETS[b.preset]?b.preset:'clean'); b.lay.forEach(([id,v])=>{ const el=$(id); if(el.checked!==v){ el.checked=v; el.dispatchEvent(new Event('change')); } }); }
function setTab(t,tool){
  if(tool) setPlanTool(tool);
  if(curTab==='plan'&&t!=='plan') planLeave();
  if(curTab==='around'&&townTrip&&/^(explore|plan|home)$/.test(t)){ townTrip=false; if(!WALKING&&camera.position.distanceTo(controls.target)>3000) go('lot'); }
  curTab=t; tabbar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
  document.querySelectorAll('.tabp').forEach(s=>s.hidden=s.dataset.tab!==t);
  clearSearch(); $('hbook').hidden=true; $('pfile').hidden=true;
  if(t==='around'){ renderNear(); } else $('area').hidden=true;
  if(t==='home') renderHome();
  if(t==='plan'&&(preset==='clean'||preset==='util')){ planBack={preset,lay:layState()}; setPresetView('plan'); }
  if(t==='plan'&&camera.position.distanceTo(controls.target)<160) go('lot');
  if(PHONE.matches) hide();
  syncGarageVis(); $('pbody').scrollTop=0;
  if(PHONE.matches&&sheet==='peek'&&t!=='around') setSheet('half');
}
tabbar.addEventListener('click',e=>{ const b=e.target.closest('button[data-tab]'); if(!b) return;
  if(PHONE.matches&&b.dataset.tab===curTab&&curTab!=='around'&&!document.body.classList.contains('ovl')){ setSheet(sheet==='peek'?'half':'peek'); return; }
  setTab(b.dataset.tab); });

