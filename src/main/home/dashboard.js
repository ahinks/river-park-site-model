// ======================= Home tab: dashboard, smart home plan, Ask the house, house data =======================
const COST={'Network rack':[350,800,'Wall rack, PoE switch and a UPS (router separate)'],'Smart home hub':[100,250,'Home Assistant Green or a mini PC, plus a Zigbee/Thread radio'],
  'Wi-Fi access point':[130,250,'Ceiling PoE access point'],'Outdoor access point':[180,300,'Weather-rated PoE access point'],'Camera':[90,200,'PoE camera; storage extra'],'Doorbell camera':[100,200,'Wired or PoE doorbell'],
  'Ethernet jack':[30,60,'Cable, jack and plate, DIY'],'Leak sensor':[15,30,'Zigbee puck'],'Temperature sensor':[15,30,'Zigbee sensor'],'Well pressure sensor':[50,150,'Transducer plus a small board, DIY'],
  'Smoke & CO alarm':[50,120,'Interconnected alarm with hub reporting'],'Door sensor':[15,30,'Zigbee contact sensor'],'Other':[0,0,'']};
const PHASE=[['Foundation','Network, Wi-Fi and the hub everything else talks to',['Network rack','Smart home hub','Wi-Fi access point']],
  ['Protect the house','Water, freezing and fire: the expensive surprises in an old house with a well',['Leak sensor','Temperature sensor','Well pressure sensor','Smoke & CO alarm']],
  ['Security','Doorbell, cameras and door sensors',['Doorbell camera','Camera','Door sensor','Outdoor access point']],
  ['Wired extras','Ethernet where it matters',['Ethernet jack','Other']]];
const STAT=['Idea','Planned','Bought','Installed','Connected'], done=s=>s==='Installed'||s==='Connected';
const rows=()=>{ try{ return typeof netRows==='function'?netRows():[]; }catch(e){ return []; } };
const money=v=>'$'+Math.round(v).toLocaleString();
function dueList(){ const D=(typeof BOOK==='object'&&BOOK.data&&BOOK.data.maint)||[], now=new Date(), out=[];
  D.forEach(r=>{ const ev=+r.every; if(!ev) return; const last=r.last?new Date(r.last+'T12:00'):null; const due=last?new Date(last.getFullYear(),last.getMonth()+ev,last.getDate()):((window.RPNext&&window.RPNext(r))||now); out.push({r,due,days:Math.round((due-now)/864e5)}); });
  return out.sort((a,b)=>a.due-b.due); }
function sunToday(){ if(typeof sunPos!=='function') return null; const d=new Date(), base=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(); let rise=null,set=null;
  for(let m=180;m<=1320;m+=2){ const e=sunPos(base+m*60000).el; if(rise==null&&e>-0.833) rise=m; if(rise!=null&&e>-0.833) set=m; }
  return rise==null?null:{rise:new Date(base+rise*60000),set:new Date(base+set*60000)}; }
function homeHello(){ const h=$('hos-hi'); if(!h) return; h.textContent=document.body.classList.contains('visitor')?'About this house':`${greet()}${HELLO.name?', '+HELLO.name:''}`; const a=$('arr-hi'); if(a) a.textContent=h.textContent; }
function homeRender(){ const box=$('hos'); if(!box) return; homeHello();
  $('hos-date').textContent=new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
  const s=sunToday(); $('hos-sun').textContent=s?`${fmtT(s.rise)} – ${fmtT(s.set)}`:'—';
  const dl=dueList(), over=dl.filter(x=>x.days<0).length, soon=dl.filter(x=>x.days>=0&&x.days<=30).length;
  $('hos-due').textContent=dl.length?(over?`${over} overdue`:soon?`${soon} this month`:'All caught up'):'Not set up'; $('hos-due-s').textContent=dl.length?(dl[0]?`Next: ${dl[0].r.task||'task'}`:''):'Add tasks in the home book';
  const R=rows(), inst=R.filter(r=>done(r.status)).length; $('hos-sh').textContent=R.length?`${inst} of ${R.length}`:'—'; $('hos-sh-s').textContent=inst?'devices installed':'planned, none installed yet';
  planRender(); }
function planRender(){ const el=$('sh-plan'); if(!el) return; const R=rows(); let tot=[0,0], left=[0,0], next=null;
  const html=PHASE.map(([n,why,kinds],pi)=>{ const P=R.filter(r=>kinds.includes(r.kind)||(pi===3&&!PHASE.slice(0,3).some(x=>x[2].includes(r.kind)))); if(!P.length) return '';
    let lo=0,hi=0,dn=0; const li=P.map(r=>{ const c=COST[r.kind]||COST.Other; lo+=c[0]; hi+=c[1]; tot[0]+=c[0]; tot[1]+=c[1]; const d=done(r.status); if(d) dn++; else { left[0]+=c[0]; left[1]+=c[1]; if(!next) next={r,c,n}; }
        const st=STAT.includes(r.status)?r.status:'Idea';
        return `<li class="${d?'done':''}"><span class="sh-st st-${st.toLowerCase()}">${esc(st)}</span><span class="sh-n">${esc(r.name||r.kind)}<small>${esc(r.kind)}${r.floor?' · '+esc(r.floor):''}</small></span><span class="sh-c">${c[1]?money(c[0])+'–'+money(c[1]):''}</span></li>`; }).join('');
    return `<div class="sh-ph"><div class="sh-ph-h"><span class="sh-num">${pi+1}</span><div><b>${esc(n)}</b><small>${esc(why)}</small></div><span class="sh-pr">${dn}/${P.length}</span></div><ul>${li}</ul><div class="sh-sub">${money(lo)}–${money(hi)} for this phase</div></div>`; }).join('');
  $('sh-sum').innerHTML=R.length?`<div><b>${money(left[0])}–${money(left[1])}</b><span>to finish the plan, from about ${money(tot[0])}–${money(tot[1])} all in</span></div>`+(next?`<div><b>Next up: ${esc(next.r.name||next.r.kind)}</b><span>${esc(next.c[2])}. Phase ${PHASE.findIndex(p=>p[0]===next.n)+1}, ${esc(next.n.toLowerCase())}.</span></div>`:''):'<div><span>The gear list loads with the home book.</span></div>';
  el.innerHTML=html; }
// house data for the home's "brain": one JSON file that an assistant, a local AI or Home Assistant scripts can read
function manifest(){ const B=(typeof BOOK==='object'&&BOOK.data)||{}, pick=(k,f)=>(B[k]||[]).map(f);
  return {schema:'river-park-home/1',generated:new Date().toISOString(),home:{address:'28 River Park Drive, Hampden, MA 01036',lot:'Lot 4 (Land Court plan 17235-G), assessor parcel 59',built:1966,ground_elev_ft_navd88:REF},
    flood:{fema_zone:'X',panel:'25013C0440E',effective:'2013-07-16',bfe_1pct_ft_at_back_corner:228.6,house_ground_ft:REF,note:'Zone X; low back yard about 225-228 ft.'},
    history:[[1793,'Eldad Stebbins to Daniel Stebbins (Book 31 p.367)'],[1861,'Stebbins heirs to Gilbert Rockwood (209/57)'],[1867,'Gilbert Rockwood to James Twohig, 12+4 acres (247/177)'],[1869,'Rockwood family to James Twohig, 22 acres incl. this lot (267/134)'],[1887,'James Twohig dies; farm passes to Mary, then Nora Delehanty and John J. Twohig'],[1938,'Nora Delehanty to John P. Delehanty (1667/209); Land Court plan 17235-A'],[1941,'Edward N. Christianson'],[1963,'Subdivision plan 17235-G (River Park Drive)'],[1966,'W. L. Gralia Corp, then James and Eileen Plante; house built'],[2026,'Hinks']],
    systems:pick('systems',r=>({name:r.name,category:r.category,location:r.location,make:r.make,model:r.model,serial:r.serial,installed:r.installed,notes:r.notes})),
    maintenance:dueList().map(x=>({task:x.r.task,every_months:+x.r.every||null,last:x.r.last||null,next_due:x.due.toISOString().slice(0,10)})),
    shutoffs:pick('shutoffs',r=>({name:r.name,where:r.location,how:r.how})),rooms:pick('rooms',r=>({name:r.name,size:r.size,paint:r.paint,floor:r.floor})),
    breakers:pick('breakers',r=>({slot:r.slot,amps:r.amps,powers:r.label})),bills:pick('bills',r=>({utility:r.util,period_end:r.end,days:+r.days||null,used:r.use??null,unit:r.util==='Gas'?'therms':r.util==='Electric'?'kWh':null,cost_usd:r.cost??null})),contacts:pick('contacts',r=>({role:r.role,name:r.name,phone:r.phone,email:r.email})),
    devices:rows().map(r=>({id:r.id,name:r.name,kind:r.kind,floor:r.floor,status:r.status||'Idea',make:r.make||null,model:r.model||null,ip:r.ip||null,ha_entity_id:r.ha||null})),
    weather_now:LIVE.d?{as_of:LIVE.d.obs_time,station:LIVE.d.station,temp_f:LIVE.d.temp_f,conditions:LIVE.d.weather,wind_mph:LIVE.d.wind_mph,forecast:(LIVE.d.periods||[]).map(p=>p.name+': '+p.short+', '+p.label.toLowerCase()+' '+p.temp_f+'F'+(p.pop?' ('+p.pop+'% precip)':''))}:null,
    integrations:{home_assistant:{status:'not set up',plan:'Run Home Assistant, add its MCP Server integration as a claude.ai connector, then this page can show and control devices.'}}}; }
async function exportHouse(){ const m=$('hos-msg'), say=t=>{ m.textContent=t; }; const dl=await DLP; if(!dl){ say('Saving files works in the signed-in page on claude.ai or in the Claude app.'); return; }
  try{ await dl.save({filename:`river-park-house-${new Date().toISOString().slice(0,10)}.json`,data:JSON.stringify(manifest(),null,2)}); say('Saved.'); }catch(e){ say(e&&e.code==='declined'?'Not saved.':'Could not save the file.'); } }
// Ask the house: Claude answers from this page's own data, and can move the 3D view
const ASK={busy:false,ctl:null,hist:[]};
async function ask(q){ if(ASK.busy||!q.trim()) return; const out=$('ask-out'), say=(t,cls)=>{ out.hidden=false; out.className='ask-out'+(cls?' '+cls:''); out.textContent=t; };
  let S=null; try{ S=await claude.use('sample'); }catch(e){} if(!S){ say('Ask the house works in the signed-in page on claude.ai or in the Claude app.','err'); return; }
  ASK.busy=true; $('ask-go').disabled=true; say('Thinking…','wait'); ASK.ctl=new AbortController();
  const places=NBR.pois.map(p=>p.n);
  const tools=[{name:'fly_to_place',description:'Fly the 3D view to a named place pin, or "home" for the house.',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name']},
      execute:({name})=>{ if(/^home|house|lot$/i.test(name)){ if(typeof go==='function') go('lot'); return 'ok'; } const i=NBR.pois.findIndex(p=>p.n.toLowerCase().includes(String(name).toLowerCase())); if(i<0) throw new Error('no such place'); window.__t3focus(i); return NBR.pois[i].n; }},
    {name:'show_map_year',description:'Show the historic map closest to a year (1857 to 2025) under the 3D view.',inputSchema:{type:'object',properties:{year:{type:'number'}},required:['year']},
      execute:({year})=>{ let b=0; ERA.forEach((e,i)=>{ if(Math.abs(e.y-year)<Math.abs(ERA[b].y-year)) b=i; }); goEra(b); return ERA[b].y+' '+ERA[b].n; }},
    {name:'set_flood_level',description:'Show flood water at an elevation in feet NAVD88 (215 to 245), or 0 to hide it.',inputSchema:{type:'object',properties:{feet:{type:'number'}},required:['feet']},
      execute:({feet})=>{ if(!feet){ setWater(false); return 'hidden'; } setWater(true,feet); return 'showing '+feet; }}];
  const ctx=JSON.stringify(manifest()); const sys=`You are the assistant for one house, 28 River Park Drive in Hampden, MA, inside its owner's site model app. Answer from the HOUSE DATA below and plain general knowledge. Be brief and practical (2 to 6 sentences), plain language, no em dashes. If the data doesn't say, say so and suggest where to look or what to record. Never invent model numbers, dates or prices. For safety issues (gas, electrical, structural, well water) recommend a licensed pro. You can move the 3D view with the tools when it helps. Places you can fly to: ${places.slice(0,60).join('; ')}.\n\nHOUSE DATA:\n${ctx.slice(0,24000)}`;
  ASK.hist.push({role:'user',content:q}); const msgs=[{role:'user',content:sys+'\n\nQUESTION: '+ASK.hist[0].content},...ASK.hist.slice(1)];
  try{ const r=await S(msgs,{tools,signal:ASK.ctl.signal,cache:false,onText:({text})=>{ if(text) say(text); }}); say(r.text||'(No answer.)'); ASK.hist.push({role:'assistant',content:r.text||''}); while(ASK.hist.length>6) ASK.hist.splice(0,2); }
  catch(e){ say(e&&e.code==='not_granted'?'Ask the house needs your OK to use Claude. Try again and allow it.':e&&e.code==='rate_limited'?'Too many questions at once. Try again in a minute.':'Could not get an answer.','err'); ASK.hist.pop(); }
  ASK.busy=false; $('ask-go').disabled=false; }

const hp=document.querySelector('section.tabp[data-tab="home"]');
if(hp){ const d=document.createElement('div'); d.innerHTML=`
  <div class="hos" id="hos">
    <div class="hos-hd"><div><small id="hos-date"></small><h2 id="hos-hi">Welcome home</h2></div></div>
    <div class="wx" id="hos-wx" hidden aria-live="polite"></div>
    <div class="hos-grid">
      <div class="hos-c"><b id="hos-sun">—</b><span>Sunrise · sunset today</span></div>
      <div class="hos-c" data-own><b id="hos-due">—</b><span id="hos-due-s">Maintenance</span></div>
      <div class="hos-c" data-own><b id="hos-sh">—</b><span id="hos-sh-s">Smart home</span></div>
      <div class="hos-c"><b>Zone X</b><span>100-yr water 4.9 ft below the house</span></div>
    </div>
    <form class="ask" id="ask" autocomplete="off"><input id="ask-q" type="text" placeholder="Ask the house: when is the septic due? where's the water shutoff?" aria-label="Ask the house"><button type="submit" id="ask-go">Ask</button></form>
    <div class="ask-out" id="ask-out" hidden aria-live="polite"></div>
    <div class="hos-acts"><button type="button" class="areabtn" id="hos-tour">Story of your land</button><button type="button" class="areabtn" data-own id="hos-exp">Save house data (.json)</button></div>
    <p class="small" id="hos-msg" aria-live="polite"></p>
  </div>`;
  hp.insertBefore(d.firstElementChild,hp.firstChild);
  const plan=document.createElement('div'); plan.className='sec'; plan.dataset.own=''; plan.innerHTML=`<h2>Smart home plan</h2>
    <div class="sh-sum" id="sh-sum"></div><div id="sh-plan"></div>
    <p class="small">Prices are typical retail ranges (my estimates, late 2026), not quotes. Status comes from the gear list in Plan &gt; Network: set a device to Bought, Installed or Connected as you go.</p>
    ${window.RP_HOST?'<p class="small">Home Assistant connects through this server. See <a href="/setup">Setup</a>.</p>':`<details class="more"><summary>Connecting Home Assistant later</summary><ul class="rules">
      <li>Step 1: run Home Assistant on its own box or a VM, with a Zigbee/Thread radio. The hub in Phase 1 is that.</li>
      <li>Step 2: in Home Assistant, add the Model Context Protocol Server integration, and expose only the devices you want an assistant to see or control.</li>
      <li>Step 3: add it to claude.ai as a custom connector. Then ask Claude to wire it into this page: live states on the 3D model, and switches in Ask the house.</li>
      <li>One catch: a page that uses your connectors can't be shared publicly. This page is public today, so that step means sharing it only with your household.</li>
      <li>Until then, "Save house data" gives any assistant or local AI one file with the house, systems, maintenance and devices, and each device has a slot for its Home Assistant entity id.</li></ul></details>`}`;
  const due=$('h-due'); const sec=due&&due.closest('.sec'); if(sec) sec.after(plan); else hp.appendChild(plan);
  $('ask').addEventListener('submit',e=>{ e.preventDefault(); ask($('ask-q').value); });
  $('hos-tour').addEventListener('click',()=>{ if(typeof setTab==='function') setTab('explore'); Tour.start(); });
  $('hos-exp').addEventListener('click',exportHouse);
  (async()=>{ let S=null; try{ S=await claude.use('sample'); }catch(e){} if(!S){ $('ask').hidden=true; } })();
  const tb=document.getElementById('tabbar'); if(tb) tb.addEventListener('click',()=>setTimeout(homeRender,50));
  setInterval(()=>{ if(!hp.hidden) homeRender(); },60000); setTimeout(homeRender,2500); }


