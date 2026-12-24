/* ===== x/welcome.js ===== */
;(function(){
/* 12/22/26 First minute with the model.
   - Start here (top of Explore): the seven things worth trying first, as pictures. They were buried under Home, Layers and
     icon-only map buttons. The pictures are renders of this model, in one file (d/start.webp, 3 x 2 tiles of 240 x 150 plus the wide one on top).
   - Welcome card: people outside the household get a short hello after the opening flight instead of the Today card.
   - body.visitor: marks a view with no household records, so empty household cards ([data-own]) stay hidden.
   - Phones: the map buttons show the main six and a More button, so none are cut off by the panel. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), T3=window.__T3, phone=()=>!!(RP.PHONE&&RP.PHONE.matches);
const on=id=>{ const b=$(id); return !!b&&b.getAttribute('aria-pressed')==='true'; };
const press=(id,v)=>{ const b=$(id); if(b&&on(id)!==v) b.click(); };
const floor=k=>{ const b=document.querySelector(`.floors button[data-fl="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const splitOn=()=>{ const b=document.querySelector('.floors button[data-fl="split"]'); return !!b&&b.getAttribute('aria-pressed')==='true'; };
const TILES=[
  {k:'film',t:'Watch the film',s:'One minute, from the sky to lights on',run:()=>window.RPShowcase&&window.RPShowcase.start(),leave:1},
  {k:'walk',t:'Walk around',run:()=>RP.walkEnter(),leave:1},
  {k:'split',t:'Open it up',is:splitOn,run:v=>{ floor(v?'split':'all'); RP.go(v?'split':'hero'); }},
  {k:'xray',t:'See the pipes',is:()=>on('mc-xray'),run:v=>{ if(v) floor('all'); press('mc-xray',v); RP.go(v?'xray':'hero'); }},
  {k:'night',t:'Lights on',is:()=>on('mc-night'),run:v=>{ press('mc-night',v); if(v) RP.go('porchlight'); }},
  {k:'then',t:'Then and now',run:()=>window.RPThenNow&&window.RPThenNow.open(),leave:1},
  {k:'story',t:'Land story',run:()=>window.RPLandStory&&window.RPLandStory.open(0),leave:1}];
const ex=document.querySelector('section.tabp[data-tab="explore"]');
if(ex&&!$('start')){ const d=document.createElement('details'); d.className='acc start'; d.id='start'; d.open=true;
  d.innerHTML='<summary><h2>Start here</h2></summary><div class="st-g">'+TILES.map((t,i)=>`<button type="button" class="st-t st-${t.k}" data-k="${t.k}"${t.is?' aria-pressed="false"':''}><i style="--i:${i}"></i><span><b>${t.t}</b>${t.s?`<small>${t.s}</small>`:''}</span></button>`).join('')+'</div>';
  ex.prepend(d);
  const sync=()=>TILES.forEach(t=>{ if(t.is){ const b=d.querySelector(`[data-k="${t.k}"]`), v=String(!!t.is()); if(b.getAttribute('aria-pressed')!==v) b.setAttribute('aria-pressed',v); } });
  d.addEventListener('click',e=>{ const b=e.target.closest('.st-t'); if(!b) return; const t=TILES.find(x=>x.k===b.dataset.k); if(phone()&&window.__setSheet) window.__setSheet('peek');
    try{ t.run(t.is?!t.is():true); }catch(err){ console.warn('start',err); } setTimeout(sync,60); });
  document.addEventListener('click',()=>setTimeout(sync,80)); setTimeout(sync,1500); }

// ---- AR files: out of the main view row, into their own section
const ar=$('pro-ar'); if(ar&&ex&&!$('ar-acc')){ const a=document.createElement('details'); a.className='acc'; a.id='ar-acc'; a.innerHTML='<summary><h2>Take it outside in AR</h2></summary><div class="sec"></div>'; a.lastChild.appendChild(ar); ex.appendChild(a); }

// ---- expert tools: one closed drawer at the end of Explore and Layers, instead of a long list of sections
function drawer(tab,id,title,keep){ const s=document.querySelector(`section.tabp[data-tab="${tab}"]`); if(!s) return; let d=$(id);
  if(!d){ d=document.createElement('details'); d.className='acc moretools'; d.id=id; d.innerHTML=`<summary><h2>${title}</h2></summary><div class="mt-b"></div>`; }
  const b=d.lastElementChild; [...s.children].forEach(c=>{ if(c!==d&&c.matches('.sec,details.acc')&&!keep(c)) b.appendChild(c); });
  if(b.children.length&&!d.parentNode){ const tip=s.querySelector(':scope>.tip'); tip?tip.before(d):s.appendChild(d); } }
const drawers=()=>{ drawer('explore','more-tools','More tools',c=>c.id==='start'||c.id==='floors-sec'||!!c.querySelector('.views'));
  let k=0; drawer('layers','more-layers','More layers',c=>c.matches('.sec')&&k++<3); };
drawers(); [2500,7000].forEach(t=>setTimeout(drawers,t));   // some add-ons add their sections late

// ---- places: the closest ones, then the rest on request
const near=$('near'); if(near){ const N=8, b=document.createElement('button'); b.type='button'; b.className='areabtn near-all'; near.after(b);
  const say=()=>{ const all=near.classList.contains('all'); b.hidden=near.children.length<=N; b.textContent=all?'Show the closest 8':`Show all ${near.children.length} places`; };
  b.addEventListener('click',()=>{ near.classList.toggle('all'); say(); }); new MutationObserver(say).observe(near,{childList:true}); say(); }

// ---- who is looking: only someone who can write the records is household
const own=(async()=>{ try{ const u=await claude.use('user'); return !!u&&(await u.can('data.write'))===true; }catch(e){ return false; } })();
own.then(y=>{ document.body.classList.toggle('visitor',!y); });
window.RPVisitor=()=>document.body.classList.contains('visitor');
window.RPWelcome=()=>{ if($('hello')||RP.WALKING||document.querySelector('.sr-film,.ls-on')) return;
  const c=document.createElement('section'); c.id='hello'; c.className='today hello'; c.setAttribute('aria-label','Welcome');
  c.innerHTML='<header><b>Look around</b><button type="button" class="tx" aria-label="Close">×</button></header><p>A real house in Hampden, rebuilt in 3D<span class="more"> from its plans, aerial photos and laser-scanned ground</span>. Tap anything to see what it is.</p><nav><button type="button" data-t="film">Watch the film</button><button type="button" data-t="walk">Walk around</button></nav>';
  document.body.appendChild(c); let gone=false; const bye=()=>{ if(gone) return; gone=true; c.classList.add('out'); setTimeout(()=>c.remove(),500); };
  c.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; bye(); if(b.dataset.t==='film'&&window.RPShowcase) window.RPShowcase.start(); if(b.dataset.t==='walk') RP.walkEnter(); });
  let t=setTimeout(bye,20000); c.addEventListener('pointerenter',()=>clearTimeout(t)); c.addEventListener('focusin',()=>clearTimeout(t)); document.getElementById('panel').addEventListener('click',bye,{once:true}); RP.stage.addEventListener('pointerdown',bye,{once:true,passive:true}); };

// ---- phone map buttons: the main ones, then More
const mc=$('mapctl'); if(mc&&!$('mc-more')){ const b=document.createElement('button'); b.id='mc-more'; b.title='More map buttons'; b.setAttribute('aria-label','More map buttons'); b.setAttribute('aria-expanded','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>';
  b.addEventListener('click',()=>{ const v=mc.classList.toggle('all'); b.setAttribute('aria-expanded',String(v)); }); mc.appendChild(b); }
});

})();
