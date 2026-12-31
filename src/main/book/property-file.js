// ---------- PROPERTY FILE ----------
(function(){
  const pf=document.getElementById('pfile'), tabs=pf.querySelectorAll('.tabs button'), secs=pf.querySelectorAll('.pbody section');
  function show(t){ tabs.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t))); secs.forEach(s=>s.hidden=s.dataset.p!==t); try{localStorage.setItem('rp-tab',t);}catch(e){} }
  tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.t)));
  try{ const t=localStorage.getItem('rp-tab'); if(t) show(t); }catch(e){}
  $('open-file').addEventListener('click',()=>{ document.getElementById('area').hidden=true; pf.hidden=false; });
  $('close-file').addEventListener('click',()=>pf.hidden=true);
  $('open-area').addEventListener('click',()=>{ pf.hidden=true; });
  $('open-area2').addEventListener('click',()=>{ pf.hidden=true; window.__openArea(); });
  addEventListener('keydown',e=>{ if(e.key==='Escape') pf.hidden=true; });
  // countdown chips against today's date
  const today=new Date(); today.setHours(0,0,0,0);
  pf.querySelectorAll('#timeline li').forEach(li=>{ const d=new Date(li.dataset.d+'T00:00:00'), n=Math.round((d-today)/86400000), c=li.querySelector('.due');
    c.textContent = n<0?'Passed': n===0?'Today': n===1?'Tomorrow': `In ${n} days`; c.classList.add(n<0?'past':n<=7?'soon':'later'); });
  // fishing table from the map data
  document.getElementById('fishrows').innerHTML=NBR.spots.map(p=>`<tr><td>${p.n}</td><td class="n">${p.mi<0.2?Math.round(p.mi*5280/50)*50+' ft':p.mi.toFixed(1)+' mi'}</td><td>${p.st==='—'?'No':p.st.replace('Same stretch of stocked river','Yes, same river')}</td><td>${p.note} <a href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}" target="_blank" rel="noopener">Map</a></td></tr>`).join('');
})();

