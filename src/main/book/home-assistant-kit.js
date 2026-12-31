// ---- Home Assistant kit: SVG floor plans, a picture-elements dashboard, areas, device list ----
const HAK={'Network rack':{icon:'mdi:server-network'},'Wi-Fi access point':{icon:'mdi:access-point'},'Outdoor access point':{icon:'mdi:access-point'},'Ethernet jack':{icon:'mdi:ethernet'},
  'Smart home hub':{icon:'mdi:home-assistant'},'Camera':{dom:'camera'},'Doorbell camera':{dom:'camera'},'Leak sensor':{dom:'binary_sensor'},'Temperature sensor':{dom:'sensor',sfx:'_temperature'},
  'Well pressure sensor':{dom:'sensor',sfx:'_pressure'},'Smoke & CO alarm':{dom:'binary_sensor',sfx:'_smoke'},'Door sensor':{dom:'binary_sensor'},'Other':{icon:'mdi:help-circle-outline'}};
const haSlug=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'device';
function haEntity(r){ const k=HAK[r.kind]||HAK.Other; if(!k.dom) return null; let s=haSlug(r.name||r.kind); if(k.sfx&&!s.endsWith(k.sfx)) s+=k.sfx; return k.dom+'.'+s; }
const AREA_REN={'1':{'Hall':'Downstairs hall','Bathroom':'Downstairs bathroom','Stairs':'Front entry'},'2':{'Hall':'Upstairs hall','Bathroom':'Upstairs bathroom','Stairs':'Upstairs hall'},'B':{}};
const OUT_AREAS=['Front yard','Back yard','North side yard','South side & driveway'];
function haArea(fl,u,v){ if(fl==='Outside'||!FLV[fl]){ if(v>24.34) return 'Front yard'; if(v<0) return 'Back yard'; if(u>38.04) return 'North side yard'; return 'South side & driveway'; }
  const lv=FLV[fl]; if(lv==='1'&&u<0) return 'Screened porch';
  const R=(ROOMS[lv]||[]).find(q=>u>=q[1]-0.3&&u<=q[2]+0.3&&v>=q[3]-0.3&&v<=q[4]+0.3), n=R?R[0]:fl; return (AREA_REN[lv]||{})[n]||n; }
function haAreas(){ const out={'Basement':[],'1st floor':[],'2nd floor':[],'Outside':OUT_AREAS.slice()};
  [['B','Basement'],['1','1st floor'],['2','2nd floor']].forEach(([lv,fl])=>{ (ROOMS[lv]||[]).forEach(q=>{ const n=(AREA_REN[lv]||{})[q[0]]||q[0]; if(!out[fl].includes(n)) out[fl].push(n); }); if(lv==='1') out[fl].push('Screened porch'); });
  return out; }
const PLANS=[{k:'basement',fl:'Basement',lv:'B',title:'Basement',icon:'mdi:home-floor-b'},{k:'first-floor',fl:'1st floor',lv:'1',title:'1st floor',icon:'mdi:home-floor-1'},
  {k:'second-floor',fl:'2nd floor',lv:'2',title:'2nd floor',icon:'mdi:home-floor-2'},{k:'yard',fl:'Outside',lv:null,title:'Yard',icon:'mdi:tree'}];
function planBox(P){ if(P.lv==='B') return [-3,-6,44.04,34.34]; if(P.lv==='1') return [-19,-7,62,35.5]; if(P.lv==='2') return [-3,-6,44,31.2];
  const us=Z.lot.map(p=>p[0]), vs=Z.lot.map(p=>p[1]).concat(Z.drive.map(p=>p[1])), x0=Math.min(...us)-8, y0=Math.min(...vs)-8; return [x0,y0,Math.max(...us)+8-x0,Math.max(...vs)+8-y0]; }
const xe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const f2d=n=>(+n).toFixed(2);
function svgPlan(P){ const [x0,y0,W,H]=planBox(P), PX=1400, o=[], pts=a=>a.map(p=>f2d(p[0])+','+f2d(p[1])).join(' '), yard=!P.lv;
  const rect=(u0,u1,v0,v1,attr)=>`<rect x="${f2d(Math.min(u0,u1))}" y="${f2d(Math.min(v0,v1))}" width="${f2d(Math.abs(u1-u0))}" height="${f2d(Math.abs(v1-v0))}" ${attr}/>`;
  const txt=(t,u,v,sz,attr)=>`<text x="${f2d(u)}" y="${f2d(v)}" font-size="${sz}" ${attr||''}>${xe(t)}</text>`;
  const fs=yard?4.2:1.0, boxes=[], hit=b=>boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]);
  const tw=(t,sz)=>String(t).length*sz*0.5;
  function lab(t,u,v,sz,attr,gap){ const w=tw(t,sz), h=sz*1.1, g=gap||0.9; let best=null;
    search: for(const dy of [0,-1,1,-2,2,-3,3,-4,4]) for(const sd of (u<x0+W*0.7?[1,-1]:[-1,1])){ const bx=sd>0?u+g:u-g-w, by=v+dy*h-h*0.62, bb=[bx,by,bx+w,by+h];
      if(bx<x0+0.3||bx+w>x0+W-0.3||by<y0+0.3||by+h>y0+H-0.3) continue; if(!hit(bb)){ best={b:bb,sd}; break search; } if(!best) best={b:bb,sd}; }
    if(!best) return ''; boxes.push(best.b); return `<text x="${f2d(best.sd>0?best.b[0]:best.b[2])}" y="${f2d(best.b[1]+h*0.74)}" font-size="${sz}" text-anchor="${best.sd>0?'start':'end'}" ${attr}>${xe(t)}</text>`; }
  const ctr=(t,u,v,sz)=>{ const w=tw(t,sz), h=sz*1.1; boxes.push([u-w/2,v-h/2,u+w/2,v+h/2]); };
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2d(x0)} ${f2d(y0)} ${f2d(W)} ${f2d(H)}" width="${PX}" height="${Math.round(PX*H/W)}" font-family="Barlow Semi Condensed, Arial Narrow, Arial, sans-serif">`);
  o.push(`<rect x="${f2d(x0)}" y="${f2d(y0)}" width="${f2d(W)}" height="${f2d(H)}" fill="#f4f5f1"/>`);
  if(P.lv==='1'||P.lv==='2'){ const fp=P.lv==='1'?HS.fp1:HS.fp2;
    if(P.lv==='1') o.push(rect(PORCH_R[0],PORCH_R[1],PORCH_R[2],PORCH_R[3],'fill="#e9ede6" stroke="#5b6761" stroke-width="0.14" stroke-dasharray="0.6 0.4"'));
    o.push(`<polygon points="${pts(fp.footprint)}" fill="#ffffff"/>`);
    fp.walls.forEach(w=>o.push(`<polygon points="${pts(w.outer)}" fill="#2b322e"/>`));
    (fp.openings||[]).forEach(op=>o.push(rect(op.a[0],op.b[0],op.a[1],op.b[1],`fill="${op.kind==='window'?'#9cc7ea':op.kind==='door'?'#ffffff':'#2b322e'}"`))); }
  else if(P.lv==='B'){ o.push(rect(0,38.04,0,24.34,'fill="#2b322e"'),rect(0.7,37.34,0.7,23.64,'fill="#ffffff"'));
    o.push(rect(23.4,23.75,0.7,8.5,'fill="#2b322e"'),rect(23.4,23.75,11.6,23.64,'fill="#2b322e"'));
    for(let i=0;i<=12;i++){ const v=12.3+i*0.85; o.push(`<line x1="20.35" y1="${f2d(v)}" x2="23.4" y2="${f2d(v)}" stroke="#9aa39d" stroke-width="0.08"/>`); }
    o.push(rect(20.35,23.4,12.3,22.5,'fill="none" stroke="#5b6761" stroke-width="0.1"')); }
  else { o.push(`<polygon points="${pts(Z.drive)}" fill="#d6d0c3"/>`);
    o.push(`<polygon points="${pts(Z.lot)}" fill="none" stroke="#c99a00" stroke-width="0.6"/>`);
    o.push(rect(SEP.field.u0,SEP.field.u1,SEP.field.v0,SEP.field.v1,'fill="#e0ebcf" stroke="#6d8b2f" stroke-width="0.3" stroke-dasharray="1.2 0.8"'));
    o.push(rect(SEP.tank.u0,SEP.tank.u1,SEP.tank.v0,SEP.tank.v1,'fill="#d9c7a8" stroke="#6b5a3e" stroke-width="0.3"'),rect(SEP.db.u-1.2,SEP.db.u+1.2,SEP.db.v-1.2,SEP.db.v+1.2,'fill="#d9c7a8" stroke="#6b5a3e" stroke-width="0.3"'));
    o.push(rect(PORCH_R[0],PORCH_R[1],PORCH_R[2],PORCH_R[3],'fill="#ffffff" stroke="#2b322e" stroke-width="0.4"'),`<polygon points="${pts(HS.fp1.footprint)}" fill="#ffffff" stroke="#2b322e" stroke-width="0.5"/>`);
    o.push(rect(-3,9.8,-12.2,-0.1,'fill="#e6dccb" stroke="#8a6f5a" stroke-width="0.3"'),rect(40.5,59.5,-21.5,-9.5,'fill="#e6dccb" stroke="#8a6f5a" stroke-width="0.3"'));
    o.push(`<circle cx="46.9" cy="-34.6" r="14.5" fill="#cfe7f5" stroke="#4b95c9" stroke-width="0.4"/><circle cx="46.9" cy="-34.6" r="13" fill="#8fc8ea"/>`);
    o.push(rect(33.8,43.8,-82.4,-66.4,'fill="#e6dccb" stroke="#8a6f5a" stroke-width="0.4"'));
    o.push(`<circle cx="${SEP.well[0]}" cy="${SEP.well[1]}" r="2" fill="#1f78d1" stroke="#ffffff" stroke-width="0.4"/>`);
    burRows().forEach(r=>{ const P2=parsePts(r.pts); if(P2.length<2) return; o.push(`<polyline points="${pts(P2)}" fill="none" stroke="${hexCss(BKIND[r.kind]||BKIND.Other)}" stroke-width="0.6"${r.status==='Guess'?' stroke-dasharray="2 1.4"':''}/>`); });
    const placedKeys=new Set(recRows().map(x=>x.key));
    [['House',19,12.2],['Porch',-8,5],['Deck',3.4,-6],['Pool',46.9,-34.6,'systems/pool'],['Shed',38.8,-74.4],['Septic tank',24.8,-25.2,'shutoffs/septic'],['Leach field',46.6,-59.9,'systems/septic'],['Driveway',-23.5,50]]
      .forEach(([t,u,v,k])=>{ if(k&&placedKeys.has(k)) return; ctr(t,u,v,fs); o.push(txt(t,u,v+fs*0.35,fs,'text-anchor="middle" fill="#2b322e" font-weight="600"')); });
    if(!placedKeys.has('shutoffs/wellcap')&&!placedKeys.has('systems/wellpump')) o.push(lab('Well',SEP.well[0],SEP.well[1],fs,'fill="#1f78d1" font-weight="700"',3)); }
  if(P.lv) (ROOMS[P.lv]||[]).forEach(([n,u0,u1,v0,v1])=>{ if(n==='Stairs'&&P.lv!=='1') return; const nm=(AREA_REN[P.lv]||{})[n]||n, t=n==='Stairs'?'Stairs':nm.replace(/^(Downstairs|Upstairs) /,'').replace(/^./,c=>c.toUpperCase());
    let cu=(u0+u1)/2, cv=(v0+v1)/2; if(P.lv==='B'&&n==='Utility room') cv=v0+3.2; ctr(t,cu,cv,1.0); o.push(txt(t,cu,cv+0.35,1.0,'text-anchor="middle" fill="#7b8780" font-weight="600"')); });
  if(P.lv==='1') o.push(txt('Screened porch',(PORCH_R[0]+PORCH_R[1])/2,(PORCH_R[2]+PORCH_R[3])/2,1.0,'text-anchor="middle" fill="#7b8780" font-weight="600"'));
  if(P.lv==='B') o.push(txt('Stairs',21.9,17.6,0.9,'text-anchor="middle" fill="#7b8780" font-weight="600" transform="rotate(-90 21.9 17.6)"'));
  // home book spots on this floor: shutoffs in red, equipment in its category color
  const spots=recRows().filter(x=>(x.r.floor||'1st floor')===P.fl).sort((a,b)=>(b.c==='shutoffs')-(a.c==='shutoffs')), k=yard?4:1;
  spots.forEach(x=>{ const u=+x.r.u, v=+x.r.v, sh=x.c==='shutoffs', [col]=recLook(x.c,x.r), rr=(sh?0.62:0.45)*k; boxes.push([u-rr,v-rr,u+rr,v+rr]);
    o.push(sh?`<circle cx="${f2d(u)}" cy="${f2d(v)}" r="${f2d(rr)}" fill="${col}" stroke="#ffffff" stroke-width="${f2d(0.18*k)}"/>`:rect(u-rr,u+rr,v-rr,v+rr,`fill="${col}" stroke="#ffffff" stroke-width="${f2d(0.14*k)}"`)); });
  spots.forEach(x=>{ const sh=x.c==='shutoffs'; o.push(lab(BOOK.recTitle(x.c,x.r),+x.r.u,+x.r.v,(sh?0.82:0.7)*k,`fill="${sh?'#a3151a':'#3b4440'}" font-weight="${sh?700:600}" stroke="#ffffff" stroke-width="${f2d(0.2*k)}" paint-order="stroke"`,(sh?0.95:0.8)*k)); });
  // north arrow and title
  local.updateMatrixWorld(true); const nd=new THREE.Vector3(0,0,-1).transformDirection(new THREE.Matrix4().copy(local.matrixWorld).invert()), nl=Math.hypot(nd.x,nd.z)||1, nx=nd.x/nl, ny=nd.z/nl;
  const s=yard?9:1.9, ax=x0+W-s*1.5, ay=y0+s*(yard?1.6:1.5);
  o.push(`<g stroke="#2b322e" stroke-width="${f2d(s*0.07)}" fill="#2b322e"><line x1="${f2d(ax-nx*s*0.8)}" y1="${f2d(ay-ny*s*0.8)}" x2="${f2d(ax+nx*s*0.8)}" y2="${f2d(ay+ny*s*0.8)}"/><polygon points="${f2d(ax+nx*s)},${f2d(ay+ny*s)} ${f2d(ax+nx*s*0.45-ny*s*0.3)},${f2d(ay+ny*s*0.45+nx*s*0.3)} ${f2d(ax+nx*s*0.45+ny*s*0.3)},${f2d(ay+ny*s*0.45-nx*s*0.3)}"/></g>`);
  o.push(txt('N',ax-nx*s*1.35,ay-ny*s*1.35+s*0.2,s*0.55,'text-anchor="middle" fill="#2b322e" font-weight="700"'));
  o.push(txt(`28 River Park Drive · ${P.title}`,x0+(yard?4:0.8),y0+H-(yard?4:0.9),yard?4:1.3,'fill="#2b322e" font-weight="700"'));
  o.push('</svg>'); return o.join('\n'); }
const yq=s=>'"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"';
function haDevices(){ return netRows().filter(r=>Number.isFinite(+r.u)&&Number.isFinite(+r.v)).map(r=>{ const fl=r.floor||'1st floor'; return {r,fl,area:haArea(fl,+r.u,+r.v),ent:haEntity(r)}; }); }
function haYaml(devs){ const L=[`# 28 River Park dashboard, made from the site model on ${dayStamp()}.`,'# Entity ids are placeholders built from the device names. Change each one to your real entity id.',
  '# Copy the .svg floor plans to /config/www/28-river-park/ first.','title: 28 River Park','views:'];
  PLANS.forEach(P=>{ const box=planBox(P), ds=devs.filter(d=>d.fl===P.fl);
    L.push(`  - title: ${P.title}`,`    path: ${P.k}`,`    icon: ${P.icon}`,'    type: panel','    cards:','      - type: picture-elements',`        image: /local/28-river-park/${P.k}.svg`,ds.length?'        elements:':'        elements: []');
    ds.forEach(d=>{ const r=d.r, k=HAK[r.kind]||HAK.Other, left=((+r.u-box[0])/box[2]*100).toFixed(1)+'%', top=((+r.v-box[1])/box[3]*100).toFixed(1)+'%';
      if(d.ent) L.push('          - type: state-icon',`            entity: ${d.ent}`,`            title: ${yq(r.name||r.kind)}`);
      else L.push('          - type: icon',`            icon: ${k.icon}`,`            title: ${yq(r.name||r.kind)}`,'            tap_action:','              action: none');
      L.push('            style:',`              left: ${yq(left)}`,`              top: ${yq(top)}`); }); });
  return L.join('\n')+'\n'; }
function haAreasMd(devs){ const A=haAreas(), L=['# Floors and areas for Home Assistant','','In Home Assistant: Settings > Areas, labels & zones. Make the floors first, then the areas on each floor, then put each device in its area.','',
  '## Floors','','| Floor | Level | Icon |','|---|---|---|','| Basement | -1 | mdi:home-floor-b |','| 1st floor | 0 | mdi:home-floor-1 |','| 2nd floor | 1 | mdi:home-floor-2 |','','Outdoor areas don\'t need a floor.','','## Areas',''];
  Object.entries(A).forEach(([fl,list])=>{ L.push(`### ${fl}`,''); list.forEach(n=>L.push(`- ${n}`)); L.push(''); });
  L.push('Room names come from the listing floor plans. The hall, bathroom and stairs repeat on the 1st and 2nd floors, so they are split into downstairs and upstairs names here. Rename any of them to what you call them.','',
    '## Devices by area','','| Area | Device | Kind | Suggested entity id | Status |','|---|---|---|---|---|');
  devs.slice().sort((a,b)=>a.area.localeCompare(b.area)||String(a.r.name).localeCompare(String(b.r.name))).forEach(d=>L.push(`| ${d.area} | ${String(d.r.name||d.r.kind).replace(/\|/g,'/')} | ${d.r.kind||''} | ${d.ent?'`'+d.ent+'`':'none (icon only)'} | ${d.r.status||''} |`));
  return L.join('\n')+'\n'; }
const csvq=v=>{ const s=v==null?'':String(v); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
function haCsv(devs){ const H=['name','kind','status','floor','area','ha_entity','make','model','ip','mac','switch_port','u_ft','v_ft','notes'];
  return [H.join(',')].concat(devs.map(d=>{ const r=d.r; return [r.name,r.kind,r.status,d.fl,d.area,d.ent||'',r.make,r.model,r.ip,r.mac,r.port,(+r.u).toFixed(1),(+r.v).toFixed(1),r.notes].map(csvq).join(','); })).join('\n')+'\n'; }
function haReadme(n){ return [`# 28 River Park · Home Assistant kit`,'',`Made ${new Date().toLocaleString()} from the site model. Nothing here connects to Home Assistant by itself. It's a starting point you copy in.`,'',
  '## What\'s inside','','- `basement.svg`, `first-floor.svg`, `second-floor.svg`, `yard.svg`: floor plans drawn from the model, with the shutoffs and equipment placed in the home book marked on them.',
  `- \`dashboard.yaml\`: a dashboard with one view per floor plus the yard, and each of the ${n} devices from the Network plan placed on its floor plan.`,
  '- `areas.md`: the floors and areas to create, and which area each device goes in.','- `devices.csv`: the device list, with IP, MAC and switch port columns to fill in as gear goes in.',
  '- `inventory.json`: the same devices plus the placed home book spots, in house-frame feet, for other tools.','',
  '## Set it up','','1. Copy the four `.svg` files to `/config/www/28-river-park/` (File editor, Samba share or the Studio Code Server add-on). Home Assistant serves that folder at `/local/`. If `www` is new, restart Home Assistant once.',
  '2. Create the floors and areas from `areas.md`.','3. Settings > Dashboards > Add dashboard > New dashboard from scratch. Open it, choose Edit dashboard, then the three-dot menu > Raw configuration editor. Paste `dashboard.yaml` and save.',
  '4. Replace each placeholder entity id with the real one (Settings > Devices & services > Entities). Gear without an entity, like access points and the rack, shows as a plain icon.','',
  '## Notes','','- Icon positions are percentages of each floor plan, so they stay put at any screen size.',
  '- Files in `/config/www` are served without a login to anyone who can reach your Home Assistant address. The plans show the layout and where the shutoffs are; leave them out if that matters to you.',
  '- Re-download the kit after you move gear in the site model, then replace the files and the dashboard.',
  '- The SVGs may also work as location backgrounds in Home Information (github.com/cassandra/home-information). Untested.','',FRAME,''].join('\n'); }
let haBusy=false;
async function haKit(){ const m=$('ha-msg'), say=t=>{ m.textContent=t; }; if(haBusy) return; const dl=await DLP; if(!dl){ say('Downloads work in the signed-in page on claude.ai or in the Claude app.'); return; }
  haBusy=true; say('Drawing the floor plans…');
  try{ const enc=new TextEncoder(), devs=haDevices(), out=[];
    PLANS.forEach(P=>out.push({name:`28-river-park-home-assistant/${P.k}.svg`,data:enc.encode(svgPlan(P))}));
    const inv={format:'river-park-ha-inventory',version:1,exported:new Date().toISOString(),frame:FRAME,
      devices:devs.map(d=>({name:d.r.name,kind:d.r.kind,status:d.r.status||null,floor:d.fl,area:d.area,entity:d.ent,u:+d.r.u,v:+d.r.v,yaw:d.r.yaw!=null?+d.r.yaw:null,make:d.r.make||null,model:d.r.model||null,ip:d.r.ip||null,mac:d.r.mac||null,port:d.r.port||null})),
      spots:recRows().map(x=>({collection:x.c,id:x.r.id,name:BOOK.recTitle(x.c,x.r),floor:x.r.floor||null,how_sure:x.r.ps||null,u:+x.r.u,v:+x.r.v}))};
    out.push({name:'28-river-park-home-assistant/README.md',data:enc.encode(haReadme(devs.length))},{name:'28-river-park-home-assistant/dashboard.yaml',data:enc.encode(haYaml(devs))},
      {name:'28-river-park-home-assistant/areas.md',data:enc.encode(haAreasMd(devs))},{name:'28-river-park-home-assistant/devices.csv',data:enc.encode(haCsv(devs))},
      {name:'28-river-park-home-assistant/inventory.json',data:enc.encode(JSON.stringify(inv,null,1))});
    say('Saving…'); const r=await dl.save({filename:`28-river-park-home-assistant-${dayStamp()}.zip`,data:zipBlob(out)});
    say(`${r&&r.status==='delivered'?'Sent':'Saved'}: 4 floor plans and ${devs.length} devices${devs.some(d=>String(d.r.id).startsWith('seed-'))?' (the suggested layout; save it in the Network plan to edit it)':''}.`); }
  catch(err){ say(saveErr(err)); }
  finally{ haBusy=false; } }
$('ha-kit').addEventListener('click',haKit);
window.__ha={svgPlan,haYaml,haAreasMd,haCsv,haDevices,PLANS,planBox,haArea};

