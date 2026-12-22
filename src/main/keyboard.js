/* 11/17/26 navigation: number keys for sections, F for floors, ? for a key list; Maintenance shows as the current section while it is open */
(function(){
  const $=id=>document.getElementById(id), tb=$('tabbar'); if(!tb) return;
  const order=['explore','layers','around','plan','home'];
  const btn=i=>tb.querySelector('button[data-tab="'+order[i]+'"]');
  const typing=()=>{ const a=document.activeElement; return a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable); };
  // key list card
  const card=document.createElement('section'); card.className='keys'; card.hidden=true; card.setAttribute('aria-label','Keyboard shortcuts');
  card.innerHTML='<header><b>Keyboard</b><button type="button" aria-label="Close">&times;</button></header><dl>'+
    [['<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd><kbd>5</kbd>','Explore, Layers, Places, Plan, Home'],
     ['<kbd>F</kbd>','Next floor: whole, 2nd, 1st, basement'],['<kbd>/</kbd>','Search'],['<kbd>M</kbd>','Maintenance'],
     ['<kbd>+</kbd><kbd>&minus;</kbd>','Zoom'],['<kbd>0</kbd>','Back to the lot view'],['<kbd>T</kbd>','Flat 2D or tilted 3D'],['<kbd>G</kbd>','Whole town'],['<kbd>\\</kbd>','Hide or show the panel'],
     ['<kbd>Esc</kbd>','Close what is open'],['<kbd>?</kbd>','This list']].map(([k,d])=>'<dt>'+k+'</dt><dd>'+d+'</dd>').join('')+'</dl>';
  document.body.appendChild(card); card.querySelector('header button').onclick=()=>{card.hidden=true;};
  tb.querySelectorAll('button').forEach((b,i)=>{ if(i<5) b.title=(b.getAttribute('aria-label')||b.textContent.trim())+' ('+(i+1)+')'; });
  const floorsOrder=['all','2','1','B'];
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||typing()||document.body.classList.contains('walking')) return;
    if(/^[1-5]$/.test(e.key)){ const b=btn(+e.key-1); if(b){ e.preventDefault(); b.click(); } }
    else if(e.key==='f'||e.key==='F'){ const cur=document.querySelector('.floors button[aria-pressed="true"]'); const i=cur?floorsOrder.indexOf(cur.dataset.fl):-1;
      const nx=document.querySelector('.floors button[data-fl="'+floorsOrder[(i+1)%4]+'"]'); if(nx){ e.preventDefault(); nx.click(); } }
    else if(e.key==='?'){ e.preventDefault(); card.hidden=!card.hidden; }
    else if(e.key==='Escape'&&!card.hidden){ card.hidden=true; }
  });
  // Maintenance highlight while the maintenance view is open
  const mb=tb.querySelector('button[data-maint]'), hb=$('hbook');
  const clr=()=>{ tb.classList.remove('maint-on'); mb&&mb.classList.remove('on-maint'); };
  if(mb&&hb){ mb.addEventListener('click',()=>{ setTimeout(()=>{ if(!hb.hidden){ tb.classList.add('maint-on'); mb.classList.add('on-maint'); } },0); });
    tb.addEventListener('click',e=>{ if(!e.target.closest('button[data-maint]')) clr(); });
    new MutationObserver(()=>{ if(hb.hidden) clr(); }).observe(hb,{attributes:true,attributeFilter:['hidden']});
    hb.addEventListener('click',e=>{ const t=e.target.closest('.tabs button'); if(t&&!/maint/i.test(t.textContent)) clr(); }); }
})();
