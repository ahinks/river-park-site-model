/* 12/15/26 Room scans. Links every room to the Gaussian splat viewer (a separate private artifact, so the big scan
   files never count against this artifact's file cap). Entry points: a "3D scan" link in the walk bar that follows the
   room you're standing in, a Room scans card on Home, an action on the House card, and search ("kitchen scan"). */
(function(){
const VIEW='https://claude.ai/artifact/H4P7n9vx5r2DyZ7jvm3Rm7';
const FL=[['Basement','basement',[['Bar area','bar-area'],['Laundry','laundry'],['Family room','family-room'],['Utility and workshop','utility-room']]],
  ['1st floor','first-floor',[['Kitchen','kitchen'],['Dining area','dining-area'],['Living room','living-room'],['Front entry','front-entry'],['Hall','downstairs-hall'],['Bathroom','downstairs-bathroom'],['Screened porch','screened-porch']]],
  ['2nd floor','second-floor',[['Primary bedroom','primary-bedroom'],['Front bedroom','front-bedroom'],['Back bedroom','back-bedroom'],['Hall','upstairs-hall'],['Bathroom','upstairs-bathroom']]]];
// walk bar text is "<level> · <room>" using the main script's raw room names
const WALK={'1st floor':{Kitchen:'kitchen',Bathroom:'downstairs-bathroom',Hall:'downstairs-hall',Stairs:'front-entry','Front entry':'front-entry','Dining area':'dining-area','Living room':'living-room','':'first-floor'},
  '2nd floor':{Hall:'upstairs-hall',Stairs:'upstairs-hall',Bathroom:'upstairs-bathroom','Primary bedroom':'primary-bedroom','Back bedroom':'back-bedroom','Front bedroom':'front-bedroom','':'second-floor'},
  'Basement':{'Bar area':'bar-area',Laundry:'laundry','Family room':'family-room','Utility room':'utility-room','':'basement'},
  'Screened porch':{'':'screened-porch'}};
const url=k=>VIEW+'#'+k;
RPX.ready(RP=>{
const $=id=>document.getElementById(id);
const css=document.createElement('style'); css.textContent=`
.rs-card{margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px}
.rs-card h3{margin:0 0 2px;font-size:16px}.rs-card p{margin:0 0 8px;font-size:12.5px;opacity:.75}
.rs-fl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.rs-fl b{font-size:12px;opacity:.7;width:100%}
.rs-a{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--line);color:inherit;text-decoration:none;font:600 12.5px var(--f-ui,system-ui)}
.rs-a:hover{border-color:#f2c400}.rs-a:focus-visible{outline:2px solid #f2c400;outline-offset:2px}.rs-a.hl{background:#f2c400;color:#1a1600;border-color:#f2c400}
#wk-scan{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:18px;background:#f2c400;color:#1a1600;font:700 13px var(--f-ui,system-ui);text-decoration:none;white-space:nowrap}
#wk-scan[hidden]{display:none}`; document.head.appendChild(css);
// Home card
function card(){ const hos=$('hos'); if(!hos||$('rs-card')) return; const d=document.createElement('div'); d.className='rs-card'; d.id='rs-card';
  d.innerHTML='<h3>Inside the house: 3D scans</h3><p>Walk through each room as a Gaussian splat scan. Rooms without a scan open a two minute phone guide.</p>'+
    FL.map(([n,fk,rs])=>`<div class="rs-fl"><b>${n}</b><a class="rs-a" data-k="${fk}" href="${url(fk)}" target="_blank" rel="noopener">Whole floor</a>${rs.map(([t,k])=>`<a class="rs-a" data-k="${k}" href="${url(k)}" target="_blank" rel="noopener">${t}</a>`).join('')}</div>`).join('');
  const acts=hos.querySelector('.hos-acts'); (acts||hos.lastElementChild).after(d); }
card();
function show(k){ RP.setTab&&RP.setTab('home'); setTimeout(()=>{ card(); const c=$('rs-card'); if(!c) return; c.scrollIntoView({block:'center',behavior:'smooth'});
  c.querySelectorAll('.rs-a').forEach(a=>a.classList.toggle('hl',a.dataset.k===k)); },300); }
// walk bar link follows the room you're in
const lvl=$('wk-level');
if(lvl&&!$('wk-scan')){ const a=document.createElement('a'); a.id='wk-scan'; a.target='_blank'; a.rel='noopener'; a.hidden=true; a.textContent='3D scan';
  const where=lvl.closest('.wk-where'); (where||lvl).after(a);
  const sync=()=>{ const [lv,rm]=(lvl.textContent||'').split(' · '); const m=WALK[lv]; const k=m&&(m[rm||'']||m['']);
    a.hidden=!k; if(k){ a.href=url(k); a.title='Open the 3D scan of this room in a new tab'; a.setAttribute('aria-label','Open the 3D scan of '+(rm||lv)); } };
  new MutationObserver(sync).observe(lvl,{childList:true,characterData:true,subtree:true}); sync(); }
// House card action
try{ const h=RP.INFO&&RP.INFO.house; if(h){ h.acts=h.acts||[]; if(!h.acts.some(x=>x[0]==='Room scans (3D)')) h.acts.push(['Room scans (3D)',()=>show('')]); } }catch(e){}
// search
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a);
  a('tool','Home','Room scans (3D)','Gaussian splat scans of every room, with a phone capture guide','scan scans splat gaussian 3d interior inside rooms walkthrough tour polycam scaniverse',()=>show(''),true);
  FL.forEach(([n,fk,rs])=>rs.forEach(([t,k])=>a('tool','Scan',(n==='1st floor'||n==='2nd floor')&&/Hall|Bathroom/.test(t)?n+' '+t.toLowerCase():t,'3D scan · '+n,'scan splat 3d inside interior '+t.toLowerCase()+' '+n.toLowerCase(),()=>show(k),true))); }; }
const hash=()=>{ const h=decodeURIComponent((location.hash||'').slice(1)).toLowerCase(); if(h==='scans'||h==='room-scans') setTimeout(()=>show(''),1500); };
addEventListener('hashchange',hash); hash();
window.RPScans={url,show};
});
})();

