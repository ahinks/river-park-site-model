// ======================= UI: Layers tab additions =======================
const lp=document.querySelector('section.tabp[data-tab="layers"]');
if(lp){ const box=document.createElement('div'); box.innerHTML=`
  <div class="sec hos-sec" id="tt-sec"><h2>Through time</h2>
    <input type="range" id="tt-range" min="0" max="${ERA.length-1}" step="1" value="${ERA.length-1}" aria-label="Map year">
    <div class="tt-ticks">${ERA.map(e=>`<span>${e.y===1995?'90s':String(e.y).slice(2)==='25'?'Now':"'"+String(e.y).slice(2)}</span>`).join('')}</div>
    <div class="tt-cap" id="tt-cap" aria-live="polite"></div>
    <button class="areabtn" id="tt-tour">Play the story of your land</button></div>
  <div class="sec hos-sec" id="fw-sec"><h2>Flood water</h2>
    <label class="layer"><input type="checkbox" id="fw-on"><span class="sw" style="background:#1e6f7a"></span><span class="n">Show water at a level</span><span class="d">your stretch of river</span></label>
    <input type="range" id="fw-lvl" min="215" max="245" step="0.1" value="${WATER.lvl}" aria-label="Water level in feet (NAVD88)">
    <div class="fw-pre" id="fw-pre"></div>
    <div class="verdict none fw-read" id="fw-read" aria-live="polite"></div>
    <p class="small">A flat "bathtub" level around the house, using the LiDAR ground. Real floods slope down the river and depend on flow, so treat it as a picture of the levels, not a forecast. FEMA's 1% (100-year) level at your back corner is 228.6 ft.</p></div>
  <div class="sec hos-sec"><h2>Display</h2>
    <div class="ds-lab">Season</div><div class="seg" role="radiogroup" aria-label="Season">${['spring','summer','fall','winter'].map(s=>`<label><input type="radio" name="ds-season" value="${s}"><span>${s[0].toUpperCase()+s.slice(1)}</span></label>`).join('')}</div>
    <div class="ds-lab">Graphics</div><div class="seg" role="radiogroup" aria-label="Graphics quality">${[['auto','Auto'],['high','High'],['balanced','Balanced'],['battery','Battery']].map(([v,l])=>`<label><input type="radio" name="ds-q" value="${v}"><span>${l}</span></label>`).join('')}</div>
    <label class="layer"><input type="checkbox" id="ds-live"><span class="sw" style="background:#4a86d4"></span><span class="n">Live sky</span><span class="d">real-time sun</span></label>
    <label class="layer"><input type="checkbox" id="ds-snd"><span class="sw" style="background:#5b7d38"></span><span class="n">Ambient sound</span><span class="d">river, birds, wind</span></label>
    <p class="small">The sky follows Sun &amp; shade: set a date and time there to see dawn, dusk or night. Hills come from USGS 1 m LiDAR for Massachusetts and Connecticut (on computers and the High setting; phones use a lighter grid).</p></div>`;
  const first=lp.querySelector('.sec'), kids=[...box.children]; if(first) first.after(...kids); else kids.forEach(k=>lp.appendChild(k)); }
const presets=()=>{ const P=[[WATER.minRiver?Math.round(WATER.minRiver*10)/10:null,'River at the LiDAR flight'],[225.3,'Lowest spot in the yard'],[228.6,'FEMA 100-year at your lot'],[233.5,'Ground at the house']].filter(p=>p[0]!=null);
  $('fw-pre').innerHTML=P.map(([v,l])=>`<button type="button" class="tool" data-l="${v}">${esc(l)} <i>${v.toFixed(1)}</i></button>`).join(''); };
if($('fw-on')){ presets(); $('fw-on').addEventListener('change',e=>setWater(e.target.checked));
  $('fw-lvl').addEventListener('input',e=>setWater(true,e.target.value));
  $('fw-pre').addEventListener('click',e=>{ const b=e.target.closest('button[data-l]'); if(b) setWater(true,b.dataset.l); });
  $('tt-range').addEventListener('input',e=>goEra(+e.target.value));
  document.querySelectorAll('input[name="ds-season"]').forEach(r=>{ r.checked=r.value===SEASON; r.addEventListener('change',()=>{ SEASON=r.value; LS.set('rp-season',SEASON); applySeason(); }); });
  document.querySelectorAll('input[name="ds-q"]').forEach(r=>{ r.checked=r.value===QMODE; r.addEventListener('change',()=>{ QMODE=r.value; LS.set('rp-q',QMODE); applyQuality(); }); });
  $('ds-snd').addEventListener('change',e=>setAudio(e.target.checked));
  $('ds-live').checked=LIVE.on; $('ds-live').addEventListener('change',e=>{ LIVE.on=e.target.checked; LS.set('rp-live',LIVE.on?'1':'0'); if(!LIVE.on){ sun.position.copy(DEFAULT_SUN); sun.visible=true; sun.intensity=0.75; hemi.intensity=0.75; } liveApply(); });
  $('tt-tour').addEventListener('click',()=>Tour.start()); }

