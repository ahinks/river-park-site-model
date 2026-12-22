// ---------- HOME BOOK: shared records in this page's database, files in its asset store ----------
const BOOK=(function(){
  // 12/4/26: default DIY how-to links for maintenance tasks; a task's own saved links replace these
  const HOWTO={"alarms":[{"l":"How-to: smoke alarm testing and batteries (USFA)","u":"https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/"}],"anode":[{"l":"How-to: replace an anode rod (This Old House)","u":"https://www.thisoldhouse.com/heating-cooling-2/how-to-replace-an-anode-rod-on-a-water-heater"}],"attic":[{"l":"How-to: DIY attic inspection checklist (Family Handyman)","u":"https://www.familyhandyman.com/article/diy-attic-inspection-checklist/"}],"boiler":[{"l":"DIY part: pressure, bleeding air, leak checks (Carrier: homeowner vs pro tasks)","u":"https://www.carrier.com/us/en/residential/hvac-resources/boiler-maintenance-troubleshooting/"},{"l":"DIY part: hot water heating checks and bleeding (This Old House)","u":"https://www.thisoldhouse.com/heating-cooling/how-to-diagnose-problems-with-a-hot-water-heating-system"},{"l":"Pro part: burner, combustion test, gas side need a licensed gas fitter in MA (state policy)","u":"https://www.mass.gov/policy-statement/venting-of-flue-gases"}],"brine":[{"l":"How-to: clean the softener brine tank (Lowe's)","u":"https://www.lowes.com/n/how-to/how-to-clean-water-softener-tank"}],"chimney":[{"l":"Pro job: what each inspection level covers (CSIA)","u":"https://www.csia.org/inspections.htm"}],"deck":[{"l":"How-to: 10-point deck safety checklist (NADRA)","u":"https://www.nadra.org/deck-safety"}],"driveway":[{"l":"How-to: sealcoat an asphalt driveway (This Old House)","u":"https://www.thisoldhouse.com/driveways/sealcoating-driveway"}],"dryervent":[{"l":"How-to: clean a dryer vent (Family Handyman)","u":"https://www.familyhandyman.com/article/how-to-clean-a-dryer-vent/"},{"l":"How-to: clean dryer exhaust (DOE / PNNL)","u":"https://basc.pnnl.gov/diy-guides/clean-dryer-exhaust"}],"extinguisher":[{"l":"How-to: inspect a fire extinguisher (Home Depot)","u":"https://www.homedepot.com/c/ah/how-to-inspect-fire-extinguishers/9ba683603be9fa5395fab901f2658f88"}],"gfci":[{"l":"How-to: test GFCI outlets (Family Handyman)","u":"https://www.familyhandyman.com/project/how-to-test-gfci-outlets/"},{"l":"How-to: use and test GFCIs (ESFI, PDF)","u":"https://www.esfi.org/wp-content/uploads/2026/01/How-to-Use-GFCIs.pdf"}],"gutters":[{"l":"How-to: clean gutters safely (This Old House)","u":"https://www.thisoldhouse.com/gutters/how-to-clean-gutters"}],"hood":[{"l":"How-to: replace a range hood charcoal filter (Family Handyman)","u":"https://www.familyhandyman.com/project/how-to-replace-a-range-hood-filter/"}],"poolclose":[{"l":"How-to: winterize an above ground pool (Swim University)","u":"https://www.swimuniversity.com/winterize-above-ground-pool/"}],"poolcover":[{"l":"How-to: clear snow and water off the cover (Swim University)","u":"https://www.swimuniversity.com/snow-pool-cover/"}],"poolelec":[{"l":"How-to: use and test GFCIs (ESFI, PDF)","u":"https://www.esfi.org/wp-content/uploads/2026/01/How-to-Use-GFCIs.pdf"}],"poolfilter":[{"l":"How-to: clean a sand or cartridge pool filter (Swim University)","u":"https://www.swimuniversity.com/clean-sand-filter/"}],"poolopen":[{"l":"How-to: open an above ground pool (Swim University)","u":"https://www.swimuniversity.com/open-above-ground-pool/"}],"poolsafety":[{"l":"How-to: pool barrier guidelines, incl. above ground ladders (CPSC, PDF)","u":"https://cpsc.gov/s3fs-public/SafetyBarrierGuidelinesPub362_0423.pdf"}],"poolwater":[{"l":"How-to: test pool water (Swim University)","u":"https://www.swimuniversity.com/test-pool-water/"}],"radon":[{"l":"How-to: test your home for radon (Mass DPH)","u":"https://www.mass.gov/info-details/testing-your-home-for-radon"}],"salt":[{"l":"How-to: check salt level and salt bridges (GE Appliances)","u":"https://products.geappliances.com/appliance/gea-support-search-content?contentId=21066"}],"sedfilter":[{"l":"How-to: change a whole house filter cartridge (Water Filter Guru)","u":"https://waterfilterguru.com/how-to-change-whole-house-water-filter/"}],"septicfilter":[{"l":"How-to: septic care incl. effluent filter cleaning (Ohio State)","u":"https://ohioline.osu.edu/factsheet/aex-740-0"}],"spigot":[{"l":"How-to: shut off and drain outdoor spigots (Bob Vila)","u":"https://www.bobvila.com/diy/winterize-exterior-water-fixtures/"}],"tank":[{"l":"How-to: check and set pressure tank air (R.C. Worst)","u":"https://rcworst.com/blogs/news/how-to-check-and-adjust-your-pressure-tank"},{"l":"Precharge rule: 2 psi below cut-in (Amtrol)","u":"https://www.amtrol.com/welltanksupport/"}],"welltest":[{"l":"What to test and how often (MassDEP)","u":"https://www.mass.gov/info-details/protect-your-family-a-guide-to-water-quality-testing-for-private-wells"},{"l":"Find a MassDEP certified lab","u":"https://www.mass.gov/how-to/find-a-certified-laboratory-for-water-testing"}],"wh":[{"l":"How-to: flush your water heater (Rheem)","u":"https://www.rheem.com/water-heating/articles/how-often-to-flush-your-water-heater-and-how-to-do-it/"}]};
  const howto=(c,r)=>c==='maint'&&r&&!(Array.isArray(r.links)&&r.links.length)?(HOWTO[r.id]||[]):(r&&r.links);
  const by=k=>(a,b)=>String(a[k]||'').localeCompare(String(b[k]||''),undefined,{numeric:true});
  const FLOORS=['Basement','1st floor','2nd floor','Outside'], PSTAT=['Guess','From the model or plan','Checked in person'], PLACEABLE=['shutoffs','systems'];
  const SPOT_F=[['spot','Spot on the map','place'],['floor','Map floor','pfloor',0,FLOORS],['ps','How sure','pstat',0,PSTAT],['u','u','hidden'],['v','v','hidden']];
  const SCHEMA={
    shutoffs:{title:'Shutoffs & key spots',one:'spot',key:'name',sort:(a,b)=>(a.order??99)-(b.order??99)||by('name')(a,b),
      intro:'Where to go when something goes wrong. Add a photo of each one once you find it.',
      fields:[['name','Name','text',1],['location','Where it is','area'],['how','How to shut it off','area'],['for','Shuts off','refs',0,'systems'],...SPOT_F,['links','Links','links'],['files','Photos','files']]},
    contacts:{title:'Contacts',one:'contact',key:'role',sort:(a,b)=>(a.order??99)-(b.order??99)||by('role')(a,b),
      fields:[['role','Role','text',1],['name','Company or person','text'],['phone','Phone','text'],['email','Email','text'],['notes','Notes','area']]},
    systems:{title:'Systems & appliances',one:'item',key:'name',sort:(a,b)=>by('category')(a,b)||by('name')(a,b),
      intro:'Model and serial numbers are usually on a sticker on the side or back. A photo of the sticker is enough.',
      fields:[['name','Name','text',1],['category','Category','select',0,['Heating','Water & well','Septic','Electrical','Appliance','Structure & roof','Outdoor','Other']],['location','Location','text'],['make','Make','text'],['model','Model','text'],['serial','Serial','text'],['installed','Installed','date'],['warranty','Warranty until','date'],['parts','Filters & parts','text'],['notes','Notes','area'],...SPOT_F,['links','Links','links'],['files','Photos & manuals','files']]},
    maint:{title:'Maintenance',one:'task',key:'task',
      intro:'Set how often each job repeats. "Done today" logs it and moves the next due date.',
      fields:[['task','Task','text',1],['sys','Equipment','refs',0,'systems'],['system','Group','text'],['every','Every (months)','number'],['last','Last done','date'],['notes','Notes','area'],['links','How-to links','links']]},
    projects:{title:'Projects & receipts',one:'project',key:'title',sort:(a,b)=>String(b.date||'').localeCompare(String(a.date||'')),
      intro:'Keep receipts for anything that improves the house. Capital improvements usually add to your cost basis when you sell.',
      fields:[['title','Project','text',1],['date','Date','date'],['cost','Cost ($)','number'],['who','Contractor or store','text'],['permit','Permit #','text'],['capital','Capital improvement (keep for taxes)','check'],['about','Equipment','refs',0,'systems'],['notes','Notes','area'],['links','Links','links'],['files','Receipts & photos','files']]},
    breakers:{title:'Breaker panel',one:'breaker',key:'slot',sort:by('slot'),
      intro:'The main panel is in the utility side of the basement. Flip one breaker at a time and note what goes dark.',
      fields:[['slot','Breaker #','text',1],['amps','Amps','text'],['label','What it powers','text'],['powers','Equipment','refs',0,'systems'],['notes','Notes','area']]},
    rooms:{title:'Rooms',one:'room',key:'name',sort:by('name'),
      intro:'Paint brand, color name and finish save a trip to the store when you touch up.',
      fields:[['name','Room','text',1],['size','Size','text'],['paint','Paint (brand, color, finish)','text'],['floor','Flooring','text'],['notes','Notes','area'],['links','Links','links'],['files','Photos','files']]},
    docs:{title:'Documents',one:'document',key:'title',sort:(a,b)=>by('kind')(a,b)||by('title')(a,b),
      intro:'Upload the PDF, or note where the paper copy lives.',
      fields:[['title','Document','text',1],['kind','Kind','select',0,['Deed & title','Closing','Inspection','Septic','Insurance','Warranty','Tax','Permit','Other']],['date','Date','date'],['about','Equipment','refs',0,'systems'],['notes','Notes','area'],['links','Links','links'],['files','Files','files']]},
    pins:{title:'Map pins',one:'pin',key:'label',sort:by('label'),
      intro:'Use "Drop a pin" in the side panel, then click the ground. Good for the well cap, septic lids, buried lines and anything you dig up.',
      fields:[['label','Label','text',1],['note','Note','area'],['u','u','hidden'],['v','v','hidden'],['links','Links','links'],['files','Photos','files']]},
    fishlog:{title:'Fishing log',one:'trip',key:'spot',sort:(a,b)=>String(b.date||'').localeCompare(String(a.date||'')),
      fields:[['date','Date','date'],['spot','Spot','text',1],['caught','Caught','text'],['notes','Notes','area'],['files','Photos','files']]},
    buried:{title:'Buried lines',one:'line',key:'name',sort:(a,b)=>by('kind')(a,b)||by('name')(a,b),
      intro:'Utilities and private lines under the yard. Use Plan > Buried > Trace a line to draw one; the path is saved with it. Dig Safe (811) marks only utility-owned lines.',
      fields:[['name','Name','text',1],['kind','Kind','select',0,['Electric','Gas','Communications','Water','Sewer & drain','Irrigation','Proposed','Other']],['status','How sure','select',0,['Guess','Dig Safe marks','Seen or measured','As-built']],['owner','Owner','select',0,['Utility (Dig Safe marks it)','Mine (private, not marked)','Not sure']],['depth','Depth','text'],['notes','Notes','area'],['pts','Path','hidden'],['files','Photos','files']]},
    net:{title:'Network & smart home',one:'device',key:'name',sort:(a,b)=>by('floor')(a,b)||by('kind')(a,b)||by('name')(a,b),
      intro:'Access points, cameras, sensors and the rack. Place new ones with Plan > Network > Add a device; Move and Turn are on each device card in the model.',
      fields:[['name','Name','text',1],['kind','Kind','select',0,['Network rack','Wi-Fi access point','Outdoor access point','Camera','Doorbell camera','Ethernet jack','Smart home hub','Leak sensor','Temperature sensor','Well pressure sensor','Smoke & CO alarm','Door sensor','Other']],['floor','Floor','select',0,['Basement','1st floor','2nd floor','Outside']],['status','Status','select',0,['Idea','Planned','Bought','Installed','Connected']],['fov','Camera view (degrees)','number'],['range','Camera range (ft)','number'],['make','Make','text'],['model','Model','text'],['ip','IP address','text'],['mac','MAC','text'],['port','Switch port','text'],['notes','Notes','area'],['u','u','hidden'],['v','v','hidden'],['yaw','yaw','hidden'],['files','Photos & manuals','files']]},
    views:{title:'Saved views',one:'view',key:'name',sort:(a,b)=>(a.order??99)-(b.order??99)||by('name')(a,b),
      intro:'Camera spots and layer mixes you come back to. Save the current view from Explore > Show > Save this view. Emergency is built in.',
      fields:[['name','Name','text',1],['note','Note','area'],['recs','Home book spots','select',0,['None','Shutoffs','All placed']],['cfg','cfg','hidden']]},
    todos:{title:'To do',one:'item',key:'text',sort:(a,b)=>(!!a.done-!!b.done)||String(a.due||'9').localeCompare(String(b.due||'9'))||(a.order??99)-(b.order??99),
      intro:'Shared with everyone who can edit this page.',
      fields:[['text','To do','text',1],['due','Due','date'],['note','Note','area'],['done','Done','check']]},
    fixes:{title:'Repairs',one:'repair',key:'title',sort:(a,b)=>(+a.pri||9)-(+b.pri||9)||String(a.item||'').localeCompare(String(b.item||''),undefined,{numeric:true}),
      intro:'The inspection list and anything else that needs fixing. Plan > Repairs shows each one on the model.',
      fields:[['title','Repair','text',1],['item','Inspection #','text'],['pri','Priority (1 safety, 2 soon, 3 when you can, 4 watch)','select',0,['1','2','3','4']],['status','Status','select',0,['Open','Planned','Done','Fixed at closing']],['area','Where','text'],['cost','Estimate or cost ($)','number'],['who','Who does it','text'],['notes','Notes','area'],['floor','Map floor','select',0,['Basement','1st floor','2nd floor','Attic','Roof','Outside']],['u','u','hidden'],['v','v','hidden'],['links','Links','links'],['files','Photos & receipts','files']]},
    bills:{title:'Utility bills',one:'bill',key:'util',sort:(a,b)=>String(b.end||'').localeCompare(String(a.end||''))||by('util')(a,b),
      intro:'One record per bill. Use the meter-read dates for the period; kWh for electric, therms for gas. The Home tab charts them against the weather.',
      fields:[['util','Utility','select',1,['Electric','Gas','Other']],['end','Period ends','date'],['days','Days in period','number'],['use','Used (kWh or therms)','number'],['cost','Total bill ($)','number'],['notes','Notes','area'],['files','Bill (PDF or photo)','files']]},
  };
  const TABS=[['sos','Emergency',['shutoffs','contacts']],['systems','Systems',['systems']],['maint','Maintenance',['maint']],['projects','Projects',['projects']],['fixes','Repairs',['fixes']],['bills','Bills',['bills']],
    ['breakers','Breakers',['breakers']],['rooms','Rooms',['rooms']],['docs','Documents',['docs']],['pins','Map pins',['pins']],['buried','Buried lines',['buried']],['net','Network',['net']],['fishlog','Fishing log',['fishlog']],['views','Saved views',['views']],['history','History',[]]];
  const data={}, mounts={}, unsub=[], subs=[]; Object.keys(SCHEMA).forEach(k=>data[k]=[]);
  let db=null, assets=null, canWrite=true, ready=false, edit=null, confirmDel=null, focusId=null, msg='', USER=null, uid=null;
  const AUD={list:[],byId:{},ready:false}, META={backup:null};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDate=d=>{ if(!d) return ''; const t=new Date(d+'T12:00:00'); return isNaN(t)?esc(d):t.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); };
  const todayISO=()=>{ const t=new Date(); return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); };
  function nextDue(r){ if(!r.every) return null; if(!r.last) return 'never'; const d=new Date(r.last+'T12:00:00'); d.setMonth(d.getMonth()+Number(r.every)); return d; }
  function dueInfo(r){ const n=nextDue(r); if(n===null) return {cls:'none',txt:'No schedule',k:9e15}; if(n==='never'){ const f=window.RPNext&&window.RPNext(r); if(f){ const fd=Math.round((f-new Date())/864e5); return {cls:fd<=0?'soon':fd<=30?'soon':'none',txt:fd<=0?'Due now (not logged yet)':`First due ${f.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`,k:f.getTime()}; } return {cls:'none',txt:'Not logged yet',k:8e15}; }
    const days=Math.round((n-new Date())/864e5); return {cls:days<0?'over':days<=30?'soon':'ok', txt:days<0?`Overdue ${-days} d`:days===0?'Due today':`Due ${n.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`, k:n.getTime()}; }
  SCHEMA.maint.sort=(a,b)=>dueInfo(a).k-dueInfo(b).k;

  // ---- links between records, map spots, web links ----
  const recTitle=(c,r)=>c==='bills'?`${r.util||'Bill'}${r.end?' · '+fmtDate(r.end):''}`:c==='breakers'?'Breaker '+(r.slot||'?')+(r.label?' · '+r.label:''):String(r[SCHEMA[c].key]||('Untitled '+SCHEMA[c].one));
  const refName=(c,id)=>{ const r=(data[c]||[]).find(x=>x.id===id); return r?recTitle(c,r):null; };
  const hasSpot=r=>!!r&&r.u!==''&&r.u!=null&&r.v!==''&&r.v!=null&&Number.isFinite(+r.u)&&Number.isFinite(+r.v);
  const tabOf=c=>{ const t=TABS.find(x=>x[2].includes(c)); return t?t[0]:undefined; };
  function guessFloor(r){ const l=String((r&&r.location)||'').toLowerCase();
    if(/basement|laundry/.test(l)) return 'Basement'; if(/upstairs|2nd floor|second floor|bedroom/.test(l)) return '2nd floor';
    if(/outside|yard|behind the house|in the well|driveway|chimney/.test(l)||(r&&(r.category==='Outdoor'||r.category==='Septic'))) return 'Outside'; return '1st floor'; }
  function parseLinks(txt){ return String(txt||'').split(/\n+/).map(line=>{ const m=line.match(/https?:\/\/\S+/i); if(!m) return null; const u=m[0].replace(/[),.;]+$/,''), l=line.replace(m[0],'').replace(/[|:–-]\s*$/,'').trim();
    let host=u; try{ host=new URL(u).hostname.replace(/^www\./,''); }catch(e){} return {l:l||host,u}; }).filter(Boolean); }
  const linksText=a=>(Array.isArray(a)?a:[]).map(x=>(x.l&&x.l!==x.u?x.l+' ':'')+x.u).join('\n');
  function linksHTML(a){ const L=(Array.isArray(a)?a:[]).filter(x=>x&&/^https?:\/\//i.test(x.u)); if(!L.length) return '';
    return '<div class="rec-links">'+L.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.l||x.u)}</a>`).join('')+'</div>'; }
  function refsHTML(coll,r){ const out=[]; SCHEMA[coll].fields.forEach(([k,l,t,,tc])=>{ if(t!=='refs'||!Array.isArray(r[k])||!r[k].length) return;
      const chips=r[k].map(id=>{ const n=refName(tc,id); return n?`<button type="button" class="refchip" data-act="ref" data-rc="${tc}" data-rid="${esc(id)}">${esc(n)}</button>`:''; }).join('');
      if(chips) out.push(`<div class="rec-refs"><span>${esc(l)}</span>${chips}</div>`); }); return out.join(''); }
  const REL_IN=[['maint','sys','Maintenance'],['shutoffs','for','Shutoffs'],['breakers','powers','Breakers'],['docs','about','Documents'],['projects','about','Projects']];
  function backRefs(id){ return REL_IN.map(([c,k,t])=>({c,t,rows:(data[c]||[]).filter(r=>Array.isArray(r[k])&&r[k].includes(id))})).filter(x=>x.rows.length); }
  function backHTML(id){ return backRefs(id).map(g=>`<div class="rec-refs"><span>${esc(g.t)}</span>${g.rows.map(r=>`<button type="button" class="refchip" data-act="ref" data-rc="${g.c}" data-rid="${esc(r.id)}">${esc(recTitle(g.c,r))}</button>`).join('')}</div>`).join(''); }
  const spotText=r=>hasSpot(r)?[r.floor||'Floor not set',r.ps].filter(Boolean).join(' · '):'Not on the map yet';

  // ---- every write goes through here, so the History tab can show it and undo it ----
  const clean=o=>o==null?null:JSON.parse(JSON.stringify(o));
  function find(coll,id){ const r=(data[coll]||[]).find(x=>x.id===id); if(!r) return null; const {id:_,...rest}=r; return clean(rest); }
  const pad2=n=>String(n).padStart(2,'0');
  const dayKey=t=>{ const d=new Date(t); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); };
  const hash36=s=>{ let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h.toString(36); };
  let aq=Promise.resolve();
  function audit(op,c,id,b,a,x){ if(!db||c==='audit'||c==='meta') return; const e=Object.assign({at:Date.now(),op,c,id,b:clean(b),a:clean(a)},x||{});
    aq=aq.then(()=>auditPut(e)).catch(()=>{}); return aq; }
  async function auditPut(e){ const day=dayKey(e.at), base='d'+day.replace(/-/g,'')+'-'+hash36(uid||'anon');
    if(JSON.stringify(e).length>150000){ e.b=e.b&&{note:'too large to keep'}; e.a=e.a&&{note:'too large to keep'}; e.big=1; }
    for(let k=0;k<40;k++){ const id=k?base+'-'+k:base; let cur=AUD.byId[id];
      if(!cur){ try{ const s=await db.collection('audit').doc(id).get(); cur=s.exists?s.data():null; }catch(err){ cur=null; } }
      const body={day,who:uid||null,e:((cur&&cur.e)||[]).concat([e])};
      if(cur&&JSON.stringify(body).length>200000) continue;
      await db.collection('audit').doc(id).set(body); AUD.byId[id]=body; if(!AUD.list.some(b=>b.id===id)) AUD.list.unshift({id,...body}); else AUD.list=AUD.list.map(b=>b.id===id?{id,...body}:b);
      if(histOpen()) renderHistory(); return; } }
  async function wAdd(coll,d,x){ const ref=await db.collection(coll).add(d); audit('add',coll,ref.id,null,d,x); return ref; }
  async function wSet(coll,id,d,x){ const before=find(coll,id); await db.collection(coll).doc(id).set(d); audit(before?'set':'add',coll,id,before,d,x); }
  async function wUpdate(coll,id,p,x){ const before=find(coll,id); await db.collection(coll).doc(id).update(p); audit('update',coll,id,before,before?Object.assign({},before,clean(p)):clean(p),x); }
  async function wDel(coll,id,x){ const before=find(coll,id); await db.collection(coll).doc(id).delete(); audit('delete',coll,id,before,null,x); }

  // ---- rendering ----
  function filesHTML(files){ if(!files||!files.length) return ''; return '<div class="rec-files">'+files.map(f=>{ const u='/_blob/'+encodeURIComponent(f.id), img=/^image\//.test(f.type||'');
    return `<a href="${u}" target="_blank" rel="noopener">${img?`<img src="${u}" alt="${esc(f.name)}" loading="lazy">`:''}<span>${esc(f.name||'file')}</span></a>`; }).join('')+'</div>'; }
  function cardHTML(coll,r){
    const S=SCHEMA[coll], title=r[S.key]||('Untitled '+S.one); let meta='', btns='';
    if(coll==='maint'){ const d=dueInfo(r); meta=`<span class="due-chip ${d.cls}">${d.txt}</span>`; if(canWrite) btns+=`<button class="go" data-act="done" data-id="${r.id}">Done today</button>`; }
    if(coll==='projects'&&r.cost) meta=`<span class="meta">$${Number(r.cost).toLocaleString()}</span>`+(r.capital?' <span class="chip ok">Capital</span>':'');
    if(coll==='systems'&&r.category) meta=`<span class="meta">${esc(r.category)}</span>`;
    if(coll==='docs'&&r.kind) meta=`<span class="meta">${esc(r.kind)}</span>`;
    if(coll==='fishlog'&&r.date) meta=`<span class="meta">${fmtDate(r.date)}</span>`;
    if(coll==='pins'&&r.u!=null){ meta=`<span class="meta">${Math.round(Math.hypot(r.u-19,r.v-12.17))} ft from the house</span>`; btns+=`<button data-act="show" data-id="${r.id}">Show in 3D</button>`; }
    if(coll==='todos'){ const due=r.due?`<span class="meta">${fmtDate(r.due)}</span>`:''; meta=due; }
    if(coll==='buried'){ const L=window.__burLen?window.__burLen(r):0; meta=`<span class="meta">${esc(r.kind||'')}${L?` · ${L} ft`:''}</span>`; if(r.pts) btns+=`<button data-act="show" data-id="${r.id}">Show in 3D</button>`; }
    if(coll==='net'){ meta=`<span class="meta">${esc([r.kind,r.floor,r.status].filter(Boolean).join(' · '))}</span>`; if(r.u!=null) btns+=`<button data-act="show" data-id="${r.id}">Show in 3D</button>`; }
    if(PLACEABLE.includes(coll)){ if(hasSpot(r)) btns+=`<button data-act="show" data-id="${r.id}">Show in 3D</button>`; else if(canWrite&&db) btns+=`<button data-act="placenow" data-id="${r.id}">Place on map</button>`; }
    if(coll==='views'){ meta=r.recs&&r.recs!=='None'?`<span class="meta">${esc(r.recs)}</span>`:''; btns+=`<button class="go" data-act="view" data-id="${r.id}">Show</button>`; }
    if(canWrite) btns+=`<button data-act="edit" data-id="${r.id}">Edit</button>`;
    const shown=S.fields.filter(([k,,t])=>k!==S.key&&!['hidden','files','check','refs','links','place','pfloor','pstat'].includes(t)&&r[k]!==undefined&&r[k]!==''&&r[k]!==null&&!(coll==='maint'&&k==='last'&&false));
    const dl=shown.length?'<dl class="rec-fields">'+shown.map(([k,l,t])=>`<dt>${esc(l)}</dt><dd>${t==='date'?fmtDate(r[k]):esc(r[k])}</dd>`).join('')+'</dl>':'';
    const chk=coll==='todos'?`<input type="checkbox" data-act="toggle" data-id="${r.id}" ${r.done?'checked':''} ${canWrite?'':'disabled'} aria-label="Done" style="width:16px;height:16px;accent-color:var(--fg);margin:0">`:'';
    const titleHTML=coll==='todos'&&r.done?`<b style="color:var(--muted);text-decoration:line-through">${esc(title)}</b>`:`<b>${esc(title)}</b>`;
    const blank=(coll==='shutoffs'&&!r.location)||(coll==='contacts'&&!r.phone&&!r.name);
    const spot=PLACEABLE.includes(coll)?`<div class="rec-refs"><span>On the map</span><em>${esc(spotText(r))}</em></div>`:'';
    const back=coll==='systems'?backHTML(r.id):'';
    return `<div class="rec-card${blank?' blank':''}${focusId===coll+'/'+r.id?' on':''}" id="rec-${coll}-${r.id}"><div class="rec-top">${chk}${titleHTML}${meta}<span class="sp"></span>${btns}</div>${dl}${refsHTML(coll,r)}${back}${spot}${linksHTML(howto(coll,r))}${filesHTML(r.files)}${edit&&edit.coll===coll&&edit.id===r.id?formHTML(coll):''}</div>`;
  }
  function formHTML(coll){
    const S=SCHEMA[coll], d=edit.draft;
    const f=S.fields.map(([k,l,t,req,opts])=>{
      if(t==='hidden') return '';
      const v=d[k]??'', id=`f-${coll}-${k}`;
      if(t==='area') return `<label class="wide" for="${id}">${esc(l)}<textarea id="${id}" data-k="${k}">${esc(v)}</textarea></label>`;
      if(t==='select'||t==='pfloor'||t==='pstat') return `<label for="${id}">${esc(l)}<select id="${id}" data-k="${k}"><option value=""></option>${opts.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
      if(t==='refs'){ const sel=Array.isArray(d[k])?d[k]:[], all=(data[opts]||[]).slice().sort(SCHEMA[opts].sort||by(SCHEMA[opts].key)), avail=all.filter(r=>!sel.includes(r.id));
        const groups={}; avail.forEach(r=>{ const g=r.category||''; (groups[g]=groups[g]||[]).push(r); });
        const op=Object.keys(groups).map(g=>(g?`<optgroup label="${esc(g)}">`:'')+groups[g].map(r=>`<option value="${esc(r.id)}">${esc(recTitle(opts,r))}</option>`).join('')+(g?'</optgroup>':'')).join('');
        const chips=sel.map(rid=>`<span class="refchip on">${esc(refName(opts,rid)||rid)}<button type="button" data-act="unref" data-rk="${k}" data-rid="${esc(rid)}" aria-label="Remove ${esc(refName(opts,rid)||rid)}">×</button></span>`).join('');
        return `<div class="refpick"><span class="flab">${esc(l)}</span><div class="refchips">${chips||'<span class="none">None linked</span>'}</div>${avail.length?`<select id="${id}" data-act="addref" data-rk="${k}" aria-label="Link ${esc(l.toLowerCase())}"><option value="">Link one…</option>${op}</select>`:''}</div>`; }
      if(t==='links'){ const raw=d['_raw_'+k]!=null?d['_raw_'+k]:linksText(edit&&edit.coll==='maint'&&k==='links'&&!(Array.isArray(d[k])&&d[k].length)?(HOWTO[edit.id]||[]):d[k]); return `<label class="wide" for="${id}">${esc(l)}<textarea id="${id}" data-lk="${k}" placeholder="One per line. A name before the address is optional: Manual https://…">${esc(raw)}</textarea></label>`; }
      if(t==='place'){ const on=hasSpot(d); return `<div class="placerow"><span class="flab">${esc(l)}</span><span class="pv">${on?esc((d.floor||'Floor not set')+', placed'):'Not on the map yet. Pick the floor below, then place it.'}</span><span class="pbtns"><button type="button" data-act="place">${on?'Move it':'Place on the map'}</button>${on?'<button type="button" data-act="unplace">Take it off the map</button>':''}</span></div>`; }
      if(t==='check') return `<label class="chk" for="${id}"><input type="checkbox" id="${id}" data-k="${k}" ${v?'checked':''}>${esc(l)}</label>`;
      if(t==='files') return `<div class="wide" style="grid-column:1/-1;display:flex;flex-direction:column;gap:6px"><span style="font-size:12px;color:var(--muted)">${esc(l)}</span>`+
        ((d.files||[]).length?'<div class="rec-files">'+d.files.map((x,i)=>`<a href="/_blob/${encodeURIComponent(x.id)}" target="_blank" rel="noopener"><span>${esc(x.name)}</span></a><button type="button" data-act="unfile" data-i="${i}" aria-label="Remove ${esc(x.name)}" style="border:0;background:none;color:var(--muted);cursor:pointer">×</button>`).join('')+'</div>':'')+
        (assets?`<input type="file" id="${id}" data-act="files" multiple accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,video/mp4,text/plain,text/csv">`:'<span class="msg" style="font-size:13px;color:var(--muted)">Only people who can edit this page can attach files.</span>')+'</div>';
      return `<label for="${id}">${esc(l)}${req?' *':''}<input id="${id}" data-k="${k}" type="${t==='number'?'number':t==='date'?'date':'text'}" value="${esc(v)}" ${t==='number'?'step="any"':''}></label>`;
    }).join('');
    const del=edit.id!=='new'?(confirmDel===edit.id?`<span class="msg">Delete this ${S.one} for everyone?</span><button type="button" class="del" data-act="del-yes">Delete</button><button type="button" data-act="del-no">Keep</button>`:`<button type="button" class="del" data-act="del">Delete</button>`):'';
    return `<form class="rec-form" data-coll="${coll}" novalidate>${f}<div class="acts"><button type="submit" class="save">Save</button><button type="button" data-act="cancel">Cancel</button><span class="msg" id="msg-${coll}">${esc(msg)}</span>${del}</div></form>`;
  }
  function renderColl(coll){
    const el=mounts[coll]; if(!el) return; const S=SCHEMA[coll], rows=data[coll].slice().sort(S.sort||by(S.key));
    let extra='';
    if(coll==='projects'){ const cap=rows.filter(r=>r.capital).reduce((a,r)=>a+(Number(r.cost)||0),0), all=rows.reduce((a,r)=>a+(Number(r.cost)||0),0);
      if(rows.length) extra=`<div class="sum">Capital improvements so far: <b>$${cap.toLocaleString()}</b> · all projects: <b>$${all.toLocaleString()}</b></div>`; }
    const add=canWrite&&db?`<button class="bk-add" data-act="add">Add ${S.one}</button>`:'';
    const empty=!rows.length&&!(edit&&edit.coll===coll&&edit.id==='new')?`<p class="bk-note">${db?(ready?`Nothing here yet.${canWrite?` Use "Add ${S.one}".`:''}`:'Loading…'):'Saving needs a signed-in view of this page in Claude.'}</p>`:'';
    el.innerHTML=`<div class="bk-head"><h3>${esc(S.title)}</h3><span class="cnt">${rows.length||''}</span><span class="sp"></span>${add}</div>${S.intro?`<p class="bk-intro">${esc(S.intro)}</p>`:''}${extra}`+
      `<div class="bk-list">${edit&&edit.coll===coll&&edit.id==='new'?`<div class="rec-card"><div class="rec-top"><b>New ${S.one}</b></div>${formHTML(coll)}</div>`:''}${rows.map(r=>cardHTML(coll,r)).join('')}${empty}</div>`;
    if(edit&&edit.coll===coll){ const f=el.querySelector('.rec-form input[data-k],.rec-form textarea[data-k]'); if(f&&edit.fresh){ f.focus(); edit.fresh=false; } }
  }
  function renderAll(){ Object.keys(SCHEMA).forEach(renderColl); }

  // ---- tabs and overlay ----
  const book=document.getElementById('hbook'), tabsEl=document.getElementById('bk-tabs'), body=document.getElementById('bk-body');
  tabsEl.innerHTML=TABS.map(([k,l])=>`<button role="tab" data-t="${k}" aria-selected="false">${esc(l)}</button>`).join('');
  body.innerHTML=TABS.map(([k,,colls])=>`<section data-p="${k}" hidden>${colls.map(c=>`<div data-mount="${c}" style="display:flex;flex-direction:column;gap:10px"></div>`).join('')}${k==='history'?'<div data-mount="__history" id="bk-history" style="display:flex;flex-direction:column;gap:10px"></div>':''}</section>`).join('');
  body.querySelectorAll('[data-mount]').forEach(m=>mounts[m.dataset.mount]=m);
  const tm=document.getElementById('todo-mount'); if(tm){ tm.style.cssText='display:flex;flex-direction:column;gap:10px'; mounts.todos=tm; }
  function showTab(t){ if(!TABS.some(x=>x[0]===t)) t='sos'; tabsEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t))); body.querySelectorAll('section').forEach(s=>s.hidden=s.dataset.p!==t); try{localStorage.setItem('rp-bktab',t);}catch(e){} if(t==='history') renderHistory(); }
  tabsEl.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) showTab(b.dataset.t); });
  let lastTab='sos'; try{ lastTab=localStorage.getItem('rp-bktab')||'sos'; }catch(e){} showTab(lastTab);
  function open(tab){ document.getElementById('area').hidden=true; document.getElementById('pfile').hidden=true; book.hidden=false; if(tab) showTab(tab); else if(histOpen()) renderHistory(); }
  document.getElementById('close-book').addEventListener('click',()=>book.hidden=true);
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&!book.hidden&&!edit) book.hidden=true; });

  // ---- events (delegated, shared by the book and the property-file to-do list) ----
  function collOf(el){ const m=el.closest('[data-mount]'); return m?m.dataset.mount:(el.closest('#todo-mount')?'todos':null); }
  function startEdit(coll,id,draft){ const r=id==='new'?(draft||{}):data[coll].find(x=>x.id===id); if(!r) return; const {id:_,...rest}=r; edit={coll,id,draft:JSON.parse(JSON.stringify(rest)),fresh:true}; confirmDel=null; msg=''; renderColl(coll); }
  function stopEdit(){ const c=edit&&edit.coll; edit=null; confirmDel=null; msg=''; if(c) renderColl(c); }
  async function onClick(e){
    const b=e.target.closest('[data-act]'); if(!b) return; const coll=collOf(b); if(!coll) return; const act=b.dataset.act, id=b.dataset.id;
    if(coll==='__history'){ histClick(b,act); return; }
    if(act==='add'){ startEdit(coll,'new',{}); }
    else if(act==='edit'){ startEdit(coll,id); }
    else if(act==='cancel'){ stopEdit(); }
    else if(act==='del'){ confirmDel=edit.id; renderColl(coll); }
    else if(act==='del-no'){ confirmDel=null; renderColl(coll); }
    else if(act==='del-yes'){ const rid=edit.id; try{ await wDel(coll,rid); stopEdit(); }catch(err){ msg='Could not delete: '+(err.message||err.code); renderColl(coll); } }
    else if(act==='unfile'){ edit.draft.files.splice(+b.dataset.i,1); renderColl(coll); }
    else if(act==='done'){ const r=data[coll].find(x=>x.id===id); if(!r) return; const t=todayISO(); try{ await wUpdate(coll,id,{last:t,history:[t,...(r.history||[])].slice(0,40)}); }catch(err){} }
    else if(act==='ref'){ focus(b.dataset.rc,b.dataset.rid); }
    else if(act==='unref'&&edit){ const k=b.dataset.rk; edit.draft[k]=(edit.draft[k]||[]).filter(x=>x!==b.dataset.rid); renderColl(coll); }
    else if(act==='unplace'&&edit){ delete edit.draft.u; delete edit.draft.v; renderColl(coll); }
    else if(act==='place'&&edit&&window.__recPlace){ const c=coll; window.__recPlace(edit.draft.floor||guessFloor(edit.draft),p=>{ if(edit&&edit.coll===c) Object.assign(edit.draft,p); },
        ()=>{ open(tabOf(c)); renderColl(c); requestAnimationFrame(()=>{ const el=mounts[c]&&mounts[c].querySelector('.rec-form'); if(el) el.scrollIntoView({block:'center'}); }); }); }
    else if(act==='placenow'&&window.__recPlace){ const r=data[coll].find(x=>x.id===id); if(!r) return;
      window.__recPlace(r.floor||guessFloor(r),async p=>{ try{ await wUpdate(coll,id,p); window.__bookShow&&window.__bookShow(coll,id); }catch(err){ alert('Could not save the spot.'); } },ok=>{ if(!ok) open(tabOf(coll)); }); }
    else if(act==='view'){ book.hidden=true; window.__viewApply&&window.__viewApply(id); }
    else if(act==='show'){ if(coll==='pins'){ const r=data.pins.find(x=>x.id===id); if(r){ book.hidden=true; window.__flyToLocal&&window.__flyToLocal(r.u,r.v); } } else if(window.__bookShow){ book.hidden=true; window.__bookShow(coll,id); } }
  }
  async function onChange(e){
    const t=e.target; const coll=collOf(t); if(!coll) return;
    if(t.dataset.act==='toggle'){ try{ await wUpdate('todos',t.dataset.id,{done:t.checked}); }catch(err){ t.checked=!t.checked; } return; }
    if(t.dataset.act==='addref'&&edit){ const k=t.dataset.rk, v=t.value; if(v){ const a=Array.isArray(edit.draft[k])?edit.draft[k].slice():[]; if(!a.includes(v)) a.push(v); edit.draft[k]=a; } renderColl(coll); return; }
    if(t.dataset.act==='files'&&edit){ const files=[...t.files]; if(!files.length) return; edit.draft.files=edit.draft.files||[]; msg='Uploading…'; renderColl(coll);
      for(const f of files){ const ext=(f.name.split('.').pop()||'').toLowerCase();
        const type={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',mp4:'video/mp4',txt:'text/plain',csv:'text/csv'}[ext]||f.type;
        if(/heic|heif/.test(ext)||/heic|heif/.test(f.type)){ msg='iPhone HEIC photos are not supported. Set the camera to "Most Compatible" or share the photo as JPEG.'; continue; }
        try{ const r=await assets.upload(f,{type}); edit.draft.files.push({id:r.id,name:f.name,type:r.contentType}); msg=''; }
        catch(err){ msg=({too_large:`${f.name} is over the 20 MB limit.`,unsupported_type:`${f.name} is not a supported file type.`,quota_or_state:'File storage is full.',rate_limited:'Too many uploads at once. Try again in a moment.'})[err&&err.code]||`Could not upload ${f.name}.`; } }
      renderColl(coll); return; }
    if(edit&&t.dataset.k){ edit.draft[t.dataset.k]=t.type==='checkbox'?t.checked:t.value; }
  }
  function onInput(e){ const t=e.target; if(edit&&t.dataset.lk){ edit.draft['_raw_'+t.dataset.lk]=t.value; edit.draft[t.dataset.lk]=parseLinks(t.value); return; } if(edit&&t.dataset.k&&t.type!=='checkbox') edit.draft[t.dataset.k]=t.value; }
  async function onSubmit(e){
    const f=e.target.closest('.rec-form'); if(!f) return; e.preventDefault(); const coll=f.dataset.coll, S=SCHEMA[coll], d={...edit.draft};
    Object.keys(d).forEach(k=>{ if(k.startsWith('_raw_')) delete d[k]; });
    S.fields.forEach(([k,,t])=>{ if(t==='number'&&d[k]!==undefined&&d[k]!=='') d[k]=Number(d[k]); if(d[k]===''||d[k]===undefined) delete d[k]; if((t==='refs'||t==='links')&&Array.isArray(d[k])&&!d[k].length) delete d[k]; });
    const req=S.fields.filter(x=>x[3]).map(x=>x[0]).filter(k=>!d[k]&&d[k]!==0);
    if(req.length){ msg='Fill in '+S.fields.find(x=>x[0]===req[0])[1].toLowerCase()+' first.'; renderColl(coll); return; }
    msg='Saving…'; const m=document.getElementById('msg-'+coll); if(m) m.textContent=msg;
    try{ if(edit.id==='new'){ d.t=Date.now(); const ref=await wAdd(coll,d); focusId=coll+'/'+ref.id; } else { await wSet(coll,edit.id,d); focusId=coll+'/'+edit.id; } stopEdit(); }
    catch(err){ msg=err&&err.code==='quota_exceeded'?'The home book is full. Delete some old entries first.':err&&err.code==='invalid_argument'?'You can view this home book but not change it.':'Could not save. Try again.'; renderColl(coll); }
  }
  [body,document.getElementById('pfile')].forEach(root=>{ root.addEventListener('click',onClick); root.addEventListener('change',onChange); root.addEventListener('input',onInput); root.addEventListener('submit',onSubmit); });

  // ---- connect to the shared store ----
  renderAll();
  (async()=>{
    try{ db=await claude.use('db'); }catch(e){ db=null; }
    if(!db){ document.getElementById('bk-who').textContent='Read only here'; renderAll(); return; }
    try{ const u=await claude.use('user'); const c=u?await u.can('data.write'):null; canWrite=c!==false; if(u){ USER=u; try{ uid=await u.id(); }catch(e){ uid=null; } } }catch(e){}
    try{ assets=await claude.use('assets'); }catch(e){ assets=null; }
    document.getElementById('bk-who').textContent=canWrite?'Saved for everyone who can edit this page':'View only';
    let pending=Object.keys(SCHEMA).length;
    Object.keys(SCHEMA).forEach(coll=>{
      unsub.push(db.collection(coll).onSnapshot(snap=>{
        data[coll]=snap.docs.map(d=>({id:d.id,...d.data()}));
        if(pending>0&&--pending===0) ready=true;
        if(coll==='pins'&&window.__drawPins) window.__drawPins(data.pins);
        subs.forEach(f=>{ try{ f(coll); }catch(err){} });
        if(!(edit&&edit.coll===coll)) renderColl(coll); else if(ready) {}
      },err=>{ if(err&&err.code==='invalid_argument'){ canWrite=false; } }));
    });
    unsub.push(db.collection('audit').orderBy('day','desc').limit(120).onSnapshot(snap=>{ AUD.list=snap.docs.map(d=>({id:d.id,...d.data()})); AUD.byId={}; AUD.list.forEach(b=>AUD.byId[b.id]=b); AUD.ready=true;
      if(histOpen()) renderHistory(); subs.forEach(f=>{ try{ f('audit'); }catch(err){} }); },()=>{ AUD.ready=true; }));
    unsub.push(db.doc('meta/backup').onSnapshot(s=>{ META.backup=s.exists?s.data():null; subs.forEach(f=>{ try{ f('meta'); }catch(err){} }); },()=>{}));
    setTimeout(()=>{ ready=true; renderAll(); subs.forEach(f=>{ try{ f(); }catch(err){} }); },4000);
  })();
  // ---- History tab: who changed what, and undo ----
  let histN=50, undoAsk=null, histMsg='', NAMES={}, namesBusy=false;
  function histOpen(){ const s=body.querySelector('section[data-p="history"]'); return !!s&&!s.hidden&&!book.hidden; }
  function histEntries(){ const out=[]; (AUD.list||[]).forEach(b=>(b.e||[]).forEach((e,i)=>out.push(Object.assign({},e,{who:b.who,bid:b.id,i})))); return out.sort((a,b)=>b.at-a.at); }
  const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
  const fmtDay=t=>{ const d=new Date(t), k=dayKey(t), now=Date.now(); if(k===dayKey(now)) return 'Today'; if(k===dayKey(now-864e5)) return 'Yesterday'; return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}); };
  const fmtTime=t=>new Date(t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  function fieldOf(c,k){ const S=SCHEMA[c]; return S&&S.fields.find(x=>x[0]===k); }
  function fmtVal(c,k,v){ if(v==null||v==='') return '—'; const f=fieldOf(c,k), t=f&&f[2];
    if(t==='refs'&&Array.isArray(v)) return v.map(x=>refName(f[4],x)||x).join(', ')||'—';
    if(t==='links'&&Array.isArray(v)) return v.map(x=>x.l||x.u).join(', ')||'—';
    if(t==='files'&&Array.isArray(v)) return v.map(x=>x.name).join(', ')||'—';
    if(t==='check'||typeof v==='boolean') return v?'Yes':'No';
    if(t==='date'){ const d=new Date(v+'T12:00:00'); return isNaN(d)?String(v):d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); }
    if(k==='history') return Array.isArray(v)?(v.length+' logged'):'—';
    if(typeof v==='object') return '(settings)';
    const s=String(v); return s.length>160?s.slice(0,160)+'…':s; }
  function diffRows(e){ const b=e.b||{}, a=e.a||{}, rows=[]; let spot=false;
    [...new Set([...Object.keys(b),...Object.keys(a)])].forEach(k=>{ if(k==='t'||stable(b[k])===stable(a[k])) return;
      if(k==='u'||k==='v'||k==='floor'&&PLACEABLE.includes(e.c)){ if(spot) return; spot=true; const sp=o=>hasSpot(o)?(o.floor||'Placed')+` (${(+o.u).toFixed(1)}, ${(+o.v).toFixed(1)})`:'—'; rows.push(['Map spot',sp(b),sp(a)]); return; }
      const f=fieldOf(e.c,k); const l=f?f[1]:({order:'Order',done:'Done',history:'Done log',cfg:'View settings',last:'Last done'})[k]; if(!l) return;
      rows.push([l,fmtVal(e.c,k,b[k]),fmtVal(e.c,k,a[k])]); });
    return rows; }
  function histName(w){ if(!w) return 'Someone'; if(w===uid) return 'You'; return (NAMES[w]&&NAMES[w].name)||'Someone'; }
  function fetchNames(ids){ if(!USER||!USER.profiles||namesBusy) return; const need=ids.filter(x=>x&&!(x in NAMES)); if(!need.length) return; namesBusy=true;
    USER.profiles(need).then(ps=>{ need.forEach(x=>NAMES[x]=ps&&ps[x]?ps[x]:{name:''}); namesBusy=false; if(histOpen()) renderHistory(); }).catch(()=>{ need.forEach(x=>NAMES[x]={name:''}); namesBusy=false; }); }
  function bkLine(){ const b=META.backup; if(!b||!b.at) return 'No full backup yet.'; const d=new Date(b.at); return `Last full backup ${d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}${b.who?' by '+histName(b.who):''}.`; }
  function renderHistory(){ const el=mounts.__history; if(!el) return; const all=histEntries(); fetchNames([...new Set(all.map(e=>e.who).concat(META.backup&&META.backup.who?[META.backup.who]:[]))]);
    const rows=all.slice(0,histN); let lastDay='', html='';
    rows.forEach(e=>{ const S=SCHEMA[e.c]; if(!S) return; const r=e.a||e.b||{}, title=recTitle(e.c,r), day=fmtDay(e.at), key=e.bid+':'+e.i;
      if(day!==lastDay){ html+=`<h4 class="hist-day">${esc(day)}</h4>`; lastDay=day; }
      const verb=e.undo?'Undid a change to':e.op==='add'?'Added':e.op==='delete'?'Deleted':'Changed';
      const d=diffRows(e), exists=!!(data[e.c]||[]).find(x=>x.id===e.id);
      const diff=d.length?`<details class="hist-diff"><summary>${d.length} field${d.length>1?'s':''}</summary><table><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>${d.map(([l,x,y])=>`<tr><td>${esc(l)}</td><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</tbody></table></details>`:'';
      let act='';
      if(canWrite&&db&&!e.big){ if(undoAsk===key){ const cur=find(e.c,e.id), later=stable(cur)!==stable(e.a||null);
          act=`<div class="hist-ask"><span>${e.op==='add'?`Delete ${esc(title)} again for everyone?`:`Put ${esc(title)} back the way it was before this change?`}${later?' It has changed since, and those later changes go too.':''}</span><button class="del" data-act="undo-yes" data-key="${esc(key)}">Undo</button><button data-act="undo-no">Keep</button></div>`; }
        else act=`<button class="hist-undo" data-act="undo" data-key="${esc(key)}">Undo</button>`; }
      html+=`<div class="hist-row"><div class="hist-top"><span class="hist-v">${esc(verb)}</span>${exists?`<button class="refchip" data-act="hgo" data-c="${e.c}" data-id="${esc(e.id)}">${esc(title)}</button>`:`<b>${esc(title)}</b>`}<span class="meta">${esc(S.title)}</span><span class="sp"></span><span class="meta">${esc(histName(e.who))} · ${esc(fmtTime(e.at))}</span>${act&&undoAsk!==key?act:''}</div>${undoAsk===key?act:''}${diff}</div>`; });
    const more=all.length>histN?`<button class="bk-add" data-act="hmore" style="align-self:flex-start">Show older changes</button>`:'';
    el.innerHTML=`<div class="bk-head"><h3>History</h3><span class="cnt">${all.length||''}</span></div><p class="bk-intro">Every change anyone makes in the home book, newest first. Undo puts that record back the way it was just before the change.</p>`+
      `<div class="bk-backup"><div><b>Backup</b><span id="bk-last2">${esc(bkLine())}</span></div><div class="btnrow"><button class="areabtn" data-act="bkzip">Full backup (.zip)</button><button class="areabtn" data-act="bkjson">Records only (.json)</button></div><p class="small" id="bk-msg2" aria-live="polite"></p></div>`+
      (histMsg?`<p class="bk-note">${esc(histMsg)}</p>`:'')+
      (db?(rows.length?`<div class="hist-list">${html}</div>${more}`:`<p class="bk-note">${AUD.ready?'No changes logged yet. Edits from now on show up here.':'Loading…'}</p>`):'<p class="bk-note">History needs a signed-in view of this page in Claude.</p>'); }
  async function histClick(b,act){
    if(act==='hmore'){ histN+=100; renderHistory(); return; }
    if(act==='hgo'){ focus(b.dataset.c,b.dataset.id); return; }
    if(act==='bkzip'||act==='bkjson'){ window.__backup&&window.__backup(act==='bkzip'?'zip':'json',document.getElementById('bk-msg2')); return; }
    if(act==='undo'){ undoAsk=b.dataset.key; histMsg=''; renderHistory(); return; }
    if(act==='undo-no'){ undoAsk=null; renderHistory(); return; }
    if(act==='undo-yes'){ const key=b.dataset.key, e=histEntries().find(x=>x.bid+':'+x.i===key); undoAsk=null; if(!e){ renderHistory(); return; }
      b.disabled=true; b.textContent='Undoing…';
      try{ const cur=find(e.c,e.id), x={undo:e.at};
        if(e.op==='add'){ if(cur) await wDel(e.c,e.id,x); }
        else if(e.b){ await wSet(e.c,e.id,e.b,x); }
        histMsg=`Undone: ${recTitle(e.c,e.a||e.b||{})} is back the way it was.`; }
      catch(err){ histMsg=err&&err.code==='invalid_argument'?'You can view this home book but not change it.':'Could not undo. Try again.'; }
      renderHistory(); } }
  function focus(coll,id){
    if(coll==='todos'){ const pf=document.getElementById('pfile'); document.getElementById('area').hidden=true; book.hidden=true; pf.hidden=false; const b=pf.querySelector('.tabs button[data-t="todo"]'); if(b) b.click(); return; }
    const t=TABS.find(x=>x[2].includes(coll)); focusId=coll+'/'+id; open(t?t[0]:undefined); renderColl(coll);
    requestAnimationFrame(()=>{ const el=document.getElementById('rec-'+coll+'-'+id); if(el) el.scrollIntoView({block:'center'}); }); }
  async function done(id){ const r=data.maint.find(x=>x.id===id); if(!r||!db) return false; const t=todayISO();
    try{ await wUpdate('maint',id,{last:t,history:[t,...(r.history||[])].slice(0,40)}); return true; }catch(err){ return false; } }
  async function add(coll,d){ if(!db) throw new Error('offline'); return wAdd(coll,{...d,t:Date.now()}); }
  async function update(coll,id,p){ if(!db) throw new Error('offline'); return wUpdate(coll,id,p); }
  async function addMany(coll,rows){ for(const r of rows) await add(coll,r); }
  return {open, startEdit, focus, done, dueInfo, SCHEMA, TABS, add, update, addMany, onData(f){ subs.push(f); }, get data(){ return data; }, get ready(){ return ready; }, get live(){ return !!db; }, get canWrite(){ return !!db&&canWrite; },
    FLOORS, PSTAT, PLACEABLE, hasSpot, recTitle, refName, backRefs, spotText, guessFloor, linksHTML, renderHistory, histName, bkLine, fetchNames,
    audit:histEntries, get meta(){ return META; }, get rawDb(){ return db; }, get uid(){ return uid; }, get user(){ return USER; }, get auditReady(){ return AUD.ready; },
    get pins(){ return data.pins; }, focusPin(id){ focusId='pins/'+id; open('pins'); renderColl('pins'); const el=document.getElementById('rec-pins-'+id); if(el) el.scrollIntoView({block:'center'}); }};
})();
document.getElementById('open-book').addEventListener('click',()=>BOOK.open());
document.getElementById('open-sos').addEventListener('click',()=>BOOK.open('sos'));

