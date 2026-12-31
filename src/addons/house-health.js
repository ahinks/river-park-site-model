/* 12/15/26 House health (Home tab, under the dashboard): one card that says what the house needs from you.
   Rows: safety repairs still open (from Plan > Repairs), maintenance overdue or never logged (with a quick catch-up list),
   backup age, and key contacts with no phone. Each row has one action. Only shows for a signed-in household view
   (the home book is private), so public-link viewers never see it. Never-logged tasks use window.RPNext (calendar IIFE),
   the same first-due date the calendar file uses, so the dashboard, home book and calendar agree. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, B=()=>RP.BOOK;
const hos=$('hos'); if(!hos||$('hh')) return;
const KEY=['electric','gasco','plumber','electrician','heating','well','septicpump'];
const DAY=864e5, today0=()=>{ const d=new Date(); d.setHours(0,0,0,0); return d; };
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmt=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:d.getFullYear()!==new Date().getFullYear()?'numeric':undefined});
const st={open:false,msg:''};
function next(r){ const ev=+r.every; if(!ev) return null;
  if(r.last){ const d=new Date(r.last+'T12:00:00'); d.setMonth(d.getMonth()+ev); return d; }
  return window.RPNext?window.RPNext(r,today0()):null; }
function model(){ const D=B().data||{}, now=Date.now();
  const fx=(D.fixes||[]).filter(r=>!(r.status==='Done'||r.status==='Fixed at closing'));
  const safety=fx.filter(r=>String(r.pri)==='1');
  const M=(D.maint||[]).filter(r=>+r.every>0).map(r=>({r,d:next(r)}));
  const eod=today0().getTime()+DAY, over=M.filter(x=>x.d&&(x.r.last?x.d<now:x.d<eod)), never=M.filter(x=>!x.r.last).sort((a,b)=>(a.d||0)-(b.d||0));
  const soon=M.filter(x=>x.d&&x.d>=now&&x.d-now<=30*DAY).sort((a,b)=>a.d-b.d);
  const bk=B().meta&&B().meta.backup, bkAge=bk&&bk.at?Math.floor((now-bk.at)/DAY):null;
  const C=(D.contacts||[]), blank=KEY.map(k=>C.find(c=>c.id===k)).filter(c=>c&&!String(c.phone||'').trim());
  return {fx,safety,over,never,soon,bkAge,blank}; }
function row(k,lvl,title,sub,act,label){ return `<li class="hh-${lvl}"><i aria-hidden="true"></i><div><b>${esc(title)}</b><span>${esc(sub)}</span></div>${act?`<button type="button" class="hh-b" data-hh="${act}">${esc(label)}</button>`:''}</li>`; }
function render(){ const el=$('hh'); if(!el) return; const bk=B();
  if(!bk.live||!bk.ready){ el.hidden=true; return; } el.hidden=false;
  const m=model(), L=[];
  L.push(m.safety.length?row('s','bad',`${m.safety.length} safety repair${m.safety.length>1?'s':''} open`,m.safety.slice(0,2).map(r=>r.title).join(' · '),'fix','Show'):
    row('s','ok','No open safety repairs',`${m.fx.length} other repair${m.fx.length===1?'':'s'} on the list`,'fix','List'));
  const mt=m.over.length?['warn',`${m.over.length} maintenance task${m.over.length>1?'s':''} due now`,m.over.map(x=>x.r.task).slice(0,2).join(' · ')]:
    m.soon.length?['ok',`${m.soon.length} due in the next 30 days`,`Next: ${m.soon[0].r.task}, ${fmt(m.soon[0].d)}`]:['ok','Maintenance is caught up',''];
  L.push(row('m',mt[0],mt[1],mt[2]||(m.never.length?`${m.never.length} never logged; their first dates follow the season`:''),'cal',m.never.length?(st.open?'Close':'Catch up'):'Open'));
  const snapTxt=SNAP.at?` · auto snapshot ${fmt(new Date(SNAP.at))}`:'';
  L.push(m.bkAge==null?row('b','warn','Never backed up','A full backup saves every record, photo and PDF to a .zip you keep'+snapTxt,'bk','Back up'):
    m.bkAge>35?row('b','warn',`Last backup ${m.bkAge} days ago`,'Once a month keeps it safe if the page is ever lost'+snapTxt,'bk','Back up'):
    row('b','ok',`Backed up ${m.bkAge===0?'today':m.bkAge+' day'+(m.bkAge>1?'s':'')+' ago'}`,'Next one due in '+(35-m.bkAge)+' days'+snapTxt,'bk','Back up'));
  L.push(m.blank.length?row('c','warn',`${m.blank.length} key contact${m.blank.length>1?'s':''} without a phone`,m.blank.map(c=>c.role).slice(0,3).join(' · '),'ct','Fill in'):row('c','ok','Key contacts are filled in','','',''));
  const need=L.filter(x=>!x.includes('hh-ok')).length;
  let cu='';
  if(st.open&&m.never.length) cu=`<div class="hh-cu"><p class="small">Done any of these since you moved in? Log it and the next date moves to match. Otherwise leave it: it's scheduled for its season.</p><ul>${m.never.map(x=>`<li><div><b>${esc(x.r.task)}</b><span>${x.d?'First due '+esc(fmt(x.d)):''} · every ${+x.r.every} mo</span></div>${bk.canWrite?`<button type="button" class="hh-b" data-done="${esc(x.r.id)}">Done today</button><label class="hh-e">Earlier<input type="date" max="${iso(new Date())}" data-when="${esc(x.r.id)}" aria-label="Date you last did ${esc(x.r.task)}"></label>`:''}</li>`).join('')}</ul></div>`;
  el.innerHTML=`<div class="hh-hd"><h3>House health</h3><span class="hh-n ${need?'warn':'ok'}">${need?need+' need'+(need>1?'':'s')+' you':'All good'}</span></div><ul class="hh-l">${L.join('')}</ul>${cu}<p class="small" id="hh-msg" aria-live="polite">${esc(st.msg)}</p>`; }
async function log(id,when){ const r=(B().data.maint||[]).find(x=>x.id===id); if(!r) return;
  try{ await B().update('maint',id,{last:when,history:[when,...(r.history||[])].filter((v,i,a)=>a.indexOf(v)===i).sort().reverse().slice(0,40)}); st.msg=`Logged: ${r.task}.`; try{ window.RPHaptic&&window.RPHaptic('ok'); }catch(e){} }
  catch(e){ st.msg='Could not save. Are you signed in as an editor?'; } render(); }
// Monthly automatic snapshot: an editor's visit saves every home book record as a JSON file in the artifact's own storage
// (no photos; the full .zip backup still covers those and lives off the platform). Last one is noted in meta/autosnap.
const SNAP={at:null};
async function autosnap(){ const bk=B(); if(!bk.live||!bk.ready||!bk.canWrite||!bk.rawDb) return;
  try{ const ref=bk.rawDb.doc('meta/autosnap'); const g=await ref.get(); const prev=g&&g.exists?(typeof g.data==='function'?g.data():g.data):null; SNAP.at=prev&&prev.at||null;
    if(SNAP.at&&Date.now()-SNAP.at<30*DAY){ render(); return; }
    const A=await claude.use('assets'); if(!A) return;
    const cols={}; Object.keys(bk.SCHEMA).forEach(c=>cols[c]=(bk.data[c]||[]).map(r=>JSON.parse(JSON.stringify(r))));
    const n=Object.values(cols).reduce((a,x)=>a+x.length,0); if(n<20) return;   // never snapshot a half-loaded book
    const body=JSON.stringify({format:'river-park-home-book',version:1,kind:'auto-snapshot',exported:new Date().toISOString(),records:n,collections:cols});
    const f=new File([body],`home-book-snapshot-${iso(new Date())}.json`,{type:'application/json'});
    const r=await A.upload(f); SNAP.at=Date.now(); await ref.set({at:SNAP.at,asset:r.id,records:n,bytes:r.sizeBytes||body.length}); render(); }
  catch(e){ /* no snapshot this visit */ } }
const box=document.createElement('div'); box.id='hh'; box.className='hh'; box.hidden=true; hos.after(box);
box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.done) return log(b.dataset.done,iso(new Date()));
  const a=b.dataset.hh;
  if(a==='fix'){ RP.setTab&&RP.setTab('plan','fix'); }
  else if(a==='cal'){ if(model().never.length){ st.open=!st.open; render(); } else B().open('maint'); }
  else if(a==='bk'){ st.msg='Making the backup…'; render(); window.__backup&&window.__backup('zip',$('hh-msg')); }
  else if(a==='ct'){ const c=model().blank[0]; if(c) B().focus('contacts',c.id); } });
box.addEventListener('change',e=>{ const i=e.target.closest('[data-when]'); if(i&&i.value) log(i.dataset.when,i.value); });
B().onData&&B().onData(()=>render());
setInterval(()=>{ if(!box.hidden) render(); },60000); setTimeout(render,1200);
{ let tries=0; const go=()=>{ const bk=B(); if(bk.live&&bk.ready) autosnap(); else if(++tries<20) setTimeout(go,3000); }; setTimeout(go,8000); }
const css=document.createElement('style'); css.textContent=`.hh{margin:12px 0 4px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.hh-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}.hh-hd h3{margin:0;font-size:15px}
.hh-n{font:600 12px var(--f-ui,system-ui);padding:3px 9px;border-radius:10px;background:rgba(63,174,106,.15);color:#2f8f55}.hh-n.warn{background:rgba(224,161,0,.16);color:#a87400}
.hh-l,.hh-cu ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}
.hh-l li,.hh-cu li{display:flex;align-items:center;gap:10px}.hh-l li>div,.hh-cu li>div{flex:1;min-width:0;display:grid}.hh-l b,.hh-cu b{font-size:13.5px}.hh-l span,.hh-cu span{font-size:12px;opacity:.72;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-l i{flex:none;width:9px;height:9px;border-radius:50%;background:#3fae6a}.hh-warn i{background:#e0a100}.hh-bad i{background:#d9442b}
.hh-b{flex:none;min-height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--line);background:transparent;color:inherit;font:600 12.5px var(--f-ui,system-ui);cursor:pointer}
.hh-b:focus-visible,.hh-e input:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.hh-cu{margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}.hh-e{flex:none;display:flex;align-items:center;gap:4px;font-size:12px;opacity:.85}.hh-e input{font:12px var(--f-ui,system-ui);max-width:128px;background:transparent;color:inherit;border:1px solid var(--line);border-radius:8px;padding:3px 4px}
@media (max-width:520px){.hh-cu li{flex-wrap:wrap}.hh-cu li>div{flex-basis:100%}}`; document.head.appendChild(css);
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Home','House health','What the house needs from you: safety repairs, maintenance, backup, contacts','health status overdue backup catch up maintenance repairs safety contacts needs',()=>{ RP.setTab&&RP.setTab('home'); setTimeout(()=>{ const h=$('hh'); h&&h.scrollIntoView({block:'start',behavior:'smooth'}); },300); },true); }; }
});

