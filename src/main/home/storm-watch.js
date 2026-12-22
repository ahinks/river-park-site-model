// ======================= freeze & storm watch =======================
// Seasonal items are checked off once a winter and shared with everyone who can edit (db meta/ready), else kept in this browser.
const WINTER=[
  ['hose','Shut off the outside faucets','Close the valve inside for each outdoor faucet, open the faucet outside to drain it, and take the hose off.','General'],
  ['bulk','Close up the bulkhead','The inspection found gaps around the bulkhead door (2.8.1). Cold air through it lands on basement pipes.','Inspection'],
  ['cas','Shut the steel basement windows tight','Old steel casement windows leak cold air onto the pipes near them.','Inspection'],
  ['boil','Boiler serviced this season','No heat means frozen baseboard pipes. The inspection found no recent service and a pressure gauge full of water (5.1.1).','Inspection'],
  ['shut','Know the water and gas shutoffs','Main water shutoff in the basement after the well tank; gas at the meter. They are in the home book under Emergency.','House'],
  ['mark','Stake the septic lids and the well cap','So the plow and the pump truck can find them under snow. Don\'t plow, pile snow or park on the leach field.','House'],
  ['pwr','Power outage plan','No power means no water (the well pump) and no heat (the boiler controls). Before a big storm fill jugs and the tub; decide on a generator.','House'],
  ['gut','Clean the gutters','Overflowing gutters freeze into ice and dump water at the foundation. The inspection saw efflorescence on the foundation (4.1.1).','Inspection']];
const TIPS={
  hard:['Open the sink cabinet doors on outside walls','Let a cold tap drip overnight if it gets near 10°F','Keep the heat at 55°F or more, even when you\'re away','Check the bulkhead is shut'],
  freeze:['Outside faucets off and drained','Bulkhead shut','Hoses off and stored'],
  snow:['Clear snow off the gas meter and away from any wall vents','Keep the bulkhead and the doors shoveled out','Don\'t pile plowed snow on the septic field or the well cap','Charge phones and fill water jugs in case the power goes'],
  rain:['Check the gutters and downspouts are running free','Look in the basement after the rain','The low back corner of the yard gets wet first'],
  wind:['Bring in or tie down the outdoor furniture','Note which trees lean toward the house (Plan > Trees)','Fill water jugs: no power means no well water']};
const READY={done:{},src:'local',season:''};
function seasonKey(d){ d=d||new Date(); const y=d.getFullYear(), m=d.getMonth(); return m>=7?`${y}-${String(y+1).slice(2)}`:`${y-1}-${String(y).slice(2)}`; }
function winterNow(d){ d=d||new Date(); const m=d.getMonth(), day=d.getDate(); return m===11||m<=1||(m===10&&day>=10)||(m===2&&day<=31); }
function readyLoad(){ READY.season=seasonKey(); try{ const o=JSON.parse(LS.get('rp-ready','{}')); READY.done=o.season===READY.season?o.done||{}:{}; }catch(e){}
  const B=BK(); const db=B&&B.rawDb; if(!db) return; try{ db.doc('meta/ready').onSnapshot(s=>{ const o=s&&s.exists?s.data():null; READY.src='db'; READY.done=o&&o.season===READY.season?o.done||{}:{}; watchRender(); }); }catch(e){} }
async function readyToggle(id,on){ if(on) READY.done[id]=Date.now(); else delete READY.done[id]; LS.set('rp-ready',JSON.stringify({season:READY.season,done:READY.done}));
  const B=BK(); if(B&&B.rawDb&&B.canWrite){ try{ await B.rawDb.doc('meta/ready').set({season:READY.season,done:READY.done,at:Date.now(),who:B.uid||null}); }catch(e){} } watchRender(); }
const fresh=()=>LIVE.d&&Date.now()-Date.parse(LIVE.d.at)<6*3600e3?LIVE.d:null;
function watchEvents(){ const d=fresh(); if(!d) return null; const P=(d.periods||[]).slice(0,4), ev=[];
  const lows=P.filter(p=>/low/i.test(p.label||'')&&p.temp_f!=null), lo=lows.length?Math.min(...lows.map(p=>p.temp_f)):null, lp=lows.find(p=>p.temp_f===lo);
  const cur=d.temp_f!=null?d.temp_f:99;
  (d.alerts||[]).forEach(a=>{ if(a.end&&a.end<Date.now()) return; const n=(a.name+' '+a.cat).toLowerCase(); const k=/freeze|frost|cold|chill/.test(n)?(/hard|extreme|warning/.test(n)?'hard':'freeze'):/winter|snow|ice|blizzard|sleet/.test(n)?'snow':/flood|rain/.test(n)?'rain':'wind';
    ev.push({k,lvl:/warning/i.test(a.name)?'bad':'warn',t:`${a.name}${a.until?' until '+a.until:''}`}); });
  if((lo!=null&&lo<=20)||cur<=20) ev.push({k:'hard',lvl:'bad',t:lo!=null&&lo<=20?`Hard freeze, down to ${lo}° ${lp.name.toLowerCase()}`:`Hard freeze now, ${cur}°`});
  else if((lo!=null&&lo<=32)||cur<=32) ev.push({k:'freeze',lvl:'warn',t:lo!=null&&lo<=32?`Below freezing, ${lo}° ${lp.name.toLowerCase()}`:`Below freezing now, ${cur}°`});
  const sn=P.find(p=>/snow|sleet|freezing rain|ice/i.test(p.short||'')); if(sn) ev.push({k:'snow',lvl:'warn',t:`${sn.short} ${sn.name.toLowerCase()}`});
  const rn=P.find(p=>/rain|showers|thunder/i.test(p.short||'')&&!/chance/i.test(p.short||'')&&(p.pop||0)>=80); if(rn&&!sn) ev.push({k:'rain',lvl:'warn',t:`${rn.short} ${rn.name.toLowerCase()}`});
  if(!ev.some(e=>e.k==='wind')&&((d.gust_mph||0)>=40||P.some(p=>/windy|high wind/i.test(p.short||'')))) ev.push({k:'wind',lvl:'warn',t:`Windy${d.gust_mph?`, gusts to ${d.gust_mph} mph`:''}`});
  return ev; }
function watchRender(){ const el=$('hos-watch'); if(!el) return; const ev=watchEvents(), wint=winterNow();
  if(!wint&&!(ev&&ev.length)){ el.hidden=true; return; } el.hidden=false;
  const nDone=WINTER.filter(w=>READY.done[w[0]]).length;
  const evH=(ev||[]).map(e=>`<details class="wt-ev ${e.lvl}"><summary><span class="wt-dot"></span><b>${esc(e.t)}</b><span class="wt-more">What to do</span></summary><ul>${TIPS[e.k].map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${e.k==='rain'?'<button type="button" class="wt-btn" data-wt="flood">See the river at the 100-year level</button>':''}</details>`).join('');
  const note=ev===null?'<p class="wt-note">No current weather reading, so this can\'t warn you about a freeze yet. The winter checklist still works.</p>':ev.length?'':'<p class="wt-note">Nothing to watch in the next two days.</p>';
  const list=wint?`<details class="wt-list"><summary><b>Winter ready</b><span class="wt-prog"><i style="width:${Math.round(nDone/WINTER.length*100)}%"></i></span><span class="wt-n">${nDone} of ${WINTER.length}</span></summary>
    <ul>${WINTER.map(([id,t,why,src])=>`<li><label><input type="checkbox" data-rd="${id}"${READY.done[id]?' checked':''}><span><b>${esc(t)}</b><small>${esc(why)}${src==='General'?'':` <em>${esc(src==='Inspection'?'From your inspection':'Your house')}</em>`}</small></span></label></li>`).join('')}</ul>
    <p class="wt-foot">Resets each winter${READY.src==='db'?', shared with everyone who can edit this page':', saved in this browser'}.</p></details>`:'';
  el.innerHTML=`<div class="wt-h"><b>Freeze &amp; storm watch</b></div>${evH}${note}${list}`;
  }
function watchInit(){ const wx=$('hos-wx'); if(!wx||$('hos-watch')) return; const d=document.createElement('div'); d.className='watch'; d.id='hos-watch'; d.hidden=true; wx.after(d);
  d.addEventListener('change',e=>{ const c=e.target.closest('input[data-rd]'); if(c) readyToggle(c.dataset.rd,c.checked); });
  d.addEventListener('click',e=>{ const b=e.target.closest('[data-wt="flood"]'); if(!b) return; if(H.setWater) H.setWater(true,228.6); if(typeof setTab==='function') setTab('layers'); });
  readyLoad(); watchRender(); setInterval(watchRender,5*60000); }

