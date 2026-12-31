// ---- home tab: what's due, and a way into every part of the home book ----
function renderHome(){ const D=BOOK.data, cw=BOOK.canWrite;
  const m=D.maint.slice().sort((a,b)=>BOOK.dueInfo(a).k-BOOK.dueInfo(b).k||(+a.every||99)-(+b.every||99)).slice(0,4);
  $('h-due').innerHTML=m.length?m.map(r=>{ const d=BOOK.dueInfo(r); return `<div class="relrow" role="button" tabindex="0" data-c="maint" data-id="${escH(r.id)}"><span class="t">${escH(r.task)}<small><span class="due-chip ${d.cls}">${escH(d.txt)}</span>${r.every?` · every ${escH(r.every)} mo`:''}</small></span>${cw?`<button class="done" data-done="${escH(r.id)}">Done</button>`:''}</div>`; }).join('')
    :`<p class="small" style="padding:0">${BOOK.live?(BOOK.ready?'No maintenance tasks yet.':'Loading…'):'Shows up in a signed-in view of this page.'}</p>`;
  $('h-book').innerHTML=BOOK.TABS.filter(([k])=>k!=='sos').map(([k,l,colls])=>{ const n=colls.reduce((a,c)=>a+(D[c]||[]).length,0); return `<button data-bt="${k}"><span>${escH(l)}</span><b>${n||''}</b></button>`; }).join(''); }
BOOK.onData(()=>{ if(curTab==='home') renderHome(); if(selKey) render(); });
// ---- maintenance, one tap from anywhere: tab bar button with a count, Home tab button, M key, search ----
function openMaint(){ BOOK.open('maint'); }
function maintBadge(){ const b=$('tb-maint'); if(!b) return; let o=0,s=0,u=0;
  (BOOK.data.maint||[]).forEach(r=>{ const d=BOOK.dueInfo(r); if(d.cls==='over') o++; else if(d.cls==='soon') s++; else if(d.txt==='Not logged yet') u++; });
  const n=o+s||u; b.hidden=!n; b.textContent=n>9?'9+':String(n); b.className='tb-n'+(o?'':s?' soon':' todo');
  const parts=[o&&o+' overdue',s&&s+' due within 30 days',!o&&!s&&u&&u+' not logged yet'].filter(Boolean);
  b.title='Maintenance'+(parts.length?': '+parts.join(', '):'')+' (M)'; }
BOOK.onData(c=>{ if(!c||c==='maint') maintBadge(); }); maintBadge(); setInterval(maintBadge,36e5); window.__maintBadge=maintBadge;
tabbar.addEventListener('click',e=>{ if(e.target.closest('button[data-maint]')) openMaint(); });
$('open-maint').addEventListener('click',openMaint);
addEventListener('keydown',e=>{ if((e.key==='m'||e.key==='M')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!document.body.classList.contains('walking')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&!document.activeElement.isContentEditable){ e.preventDefault(); openMaint(); } });

// ---- around tab: the closest places, each a tap from the map or directions ----
const CATN={fish:'Fishing',hist:'History',park:'Parks & trails',town:'Town'};
const distTxt=mi=>mi<0.2?Math.round(mi*5280/50)*50+' ft':mi.toFixed(1)+' mi';
function renderNear(){ const rows=NBR.pois.map((p,i)=>({p,i})).sort((a,b)=>a.p.mi-b.p.mi);
  $('near').innerHTML=rows.map(({p,i})=>`<div class="relrow" role="button" tabindex="0" data-poi="${i}"><i class="dot c-${escH(p.c)}"></i><span class="t">${escH(p.n)}<small>${escH(CATN[p.c]||'')} · ${distTxt(p.mi)}</small></span>`+
    `<a class="dir" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Directions</a></div>`).join(''); }

