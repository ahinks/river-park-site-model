// ---------- AREA MAP (2D, state-plane metres centred on the house) ----------
(function(){
  const svg=document.getElementById('nmap'), NS='http://www.w3.org/2000/svg', MI=1609.344;
  const el=(t,a,parent)=>{ const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); (parent||svg).appendChild(e); return e; };
  const P=pts=>pts.map((p,i)=>(i?'L':'M')+p[0]+' '+(-p[1])).join(' ');
  const CATS=[['fish','Fishing','var(--accent)'],['hist','History','var(--c-hist)'],['park','Parks & trails','var(--c-park)'],['town','Town','var(--c-town)']];
  let on={fish:true,hist:true,park:true,town:true}; try{ Object.assign(on,JSON.parse(localStorage.getItem('rp-cats')||'{}')); }catch(e){}
  const gR=el('g',{}), gRd=el('g',{}), gW=el('g',{}), gC=el('g',{}), gL=el('g',{}), gS=el('g',{});
  [1,3,5,7].forEach(m=>{ el('circle',{cx:0,cy:0,r:m*MI,class:'m-ring','vector-effect':'non-scaling-stroke'},gR);
    const t=el('text',{x:m*MI*0.707+40,y:-m*MI*0.707,class:'m-ringt'},gR); t.textContent=m+' mi'; });
  // roads, minor first so major ones draw on top
  const roadLbls=[];
  NBR.roads.slice().sort((a,b)=>a.m-b.m).forEach(r=>el('path',{d:P(r.p),class:'m-road'+(r.m?' maj':''),'stroke-width':r.m?2.6:1.3,'vector-effect':'non-scaling-stroke'},gRd));
  // one label per named road, at the middle of its longest piece
  const best={}; NBR.roads.forEach(r=>{ let len=0; for(let i=1;i<r.p.length;i++) len+=Math.hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1]); if(!best[r.n]||len>best[r.n].len) best[r.n]={len,r}; });
  Object.values(best).sort((a,b)=>(b.r.m-a.r.m)||(b.len-a.len)).forEach(({r})=>{ const i=Math.floor((r.p.length-1)/2), a=r.p[i], b=r.p[i+1]||r.p[i-1]||a;
    let ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0])*180/Math.PI; if(ang>90) ang-=180; if(ang<-90) ang+=180;
    const x=(a[0]+b[0])/2, y=-(a[1]+b[1])/2, t=el('text',{x,y,class:'m-rlbl','text-anchor':'middle','dominant-baseline':'central'},gL); t.textContent=r.n; t.dataset.ang=ang; t.dataset.maj=r.m; roadLbls.push(t); });
  NBR.cas.forEach(c=>el('path',{d:P(c.r)+'Z',class:'m-ca','vector-effect':'non-scaling-stroke'},gC));
  NBR.streams.forEach(st=>{ const sc=st.n==='Scantic River'; el('path',{d:P(st.p),class:'m-str'+(sc?' scantic':''),'stroke-width':sc?4:2,'vector-effect':'non-scaling-stroke'},gW); });
  NBR.others.forEach(o=>el('circle',{cx:o.x,cy:-o.y,r:60,class:'m-other'},gW));
  const waterLbls=[];
  [['Scantic River',900,-120],['Mill River (South Branch)',-150,3050],['Mill River (North Branch)',300,7900],['Watchaug Brook',-1300,500]].forEach(([t,x,y])=>{ const e=el('text',{x,y:-y,class:'m-wlbl','text-anchor':'middle'},gL); e.textContent=t; waterLbls.push(e); });
  el('circle',{cx:0,cy:0,r:40,class:'m-home'},gS); const hl=el('text',{x:0,y:-70,class:'m-lbl','text-anchor':'middle'},gS); hl.textContent='Home';
  // points of interest
  const list=document.getElementById('spots'), cats=document.getElementById('cats'), spotEls=[], spotLbls=[], picks=[];
  cats.innerHTML=CATS.map(([k,l,c])=>`<button data-c="${k}" aria-pressed="${on[k]}"><i style="background:${c}"></i>${l}</button>`).join('');
  const short=n=>n.replace(' at the Scantic River Conservation Area',' (conservation area)').replace(' behind River Park Drive',' (behind River Park Dr)').replace(' Conservation Area',' CA').replace(', Wilbraham','');
  const distTxt=mi=>mi<0.2?Math.round(mi*5280/50)*50+' ft':mi.toFixed(1)+' mi';
  NBR.pois.forEach((p,i)=>{ const cls=p.c==='fish'&&!p.st?'no':p.c;
    const g=el('g',{'data-c':p.c},gS), c=el('circle',{cx:p.x,cy:-p.y,r:34,class:'m-spot '+cls},g), n=el('text',{x:p.x,y:-p.y,class:'m-num '+(cls==='fish'?'':'no'),'text-anchor':'middle','dominant-baseline':'central'},g); n.textContent=i+1;
    const t=el('text',{x:p.x+50,y:-p.y+5,class:'m-lbl'},g); t.textContent=short(p.n); spotLbls.push(t);
    const b=document.createElement('div'); b.className='spot'; b.tabIndex=0; b.setAttribute('role','button'); b.dataset.c=p.c;
    const q=p.a?encodeURIComponent(p.a+', '+(p.a.includes(',')?'MA':'Hampden, MA')):`${p.lat},${p.lon}`;
    b.innerHTML=`<span class="n ${cls}">${i+1}</span><b>${p.n}</b><span class="mi">${distTxt(p.mi)}</span>${p.a?`<span class="addr">${p.a}</span>`:''}<span class="d">${p.d}</span><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Open in Google Maps</a>`;
    list.appendChild(b); spotEls.push([b,c,p]); picks[i]=()=>pick();
    const pick=()=>{ spotEls.forEach(([bb,cc])=>{bb.classList.remove('on');cc.classList.remove('on');}); b.classList.add('on'); c.classList.add('on'); const r=Math.hypot(p.x,p.y); if(r>view.w/2*0.9) zoomTo(Math.max(2.6*MI,r*2.4)); else apply(); };
    b.addEventListener('click',e=>{ if(e.target.tagName!=='A') pick(); }); b.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(); } });
    c.addEventListener('click',()=>{ pick(); b.scrollIntoView({block:'nearest',behavior:'smooth'}); });
  });
  const gm=document.createElement('div'); gm.className='lic';
  const near=(w)=>`https://www.google.com/maps/search/${encodeURIComponent(w)}/@42.05536,-72.45256,13z`;
  gm.innerHTML='<b style="color:var(--fg)">Live Google Maps searches near home</b><div class="gm" style="margin-top:6px">'+
    [['Groceries','grocery store'],['Gas','gas station'],['Hardware','hardware store'],['Pharmacy','pharmacy'],['Coffee','coffee'],['Pizza','pizza'],['Restaurants','restaurants'],['Urgent care','urgent care'],['Vet','veterinarian'],['Bait & tackle','bait and tackle'],['Post office','post office'],['Transfer station','transfer station Hampden MA']]
      .map(([l,q])=>`<a href="${near(q)}" target="_blank" rel="noopener">${l}</a>`).join('')+'</div>'+
    '<p style="margin:10px 0 0">Anglers 15 and older need a Massachusetts freshwater license (2026: $40 for residents plus a $5 Wildlands stamp on your first license; free for ages 15–17 and 70+). Distances are straight-line. <a href="https://www.mass.gov/trout" target="_blank" rel="noopener">Trout stocking report</a></p>';
  list.appendChild(gm);
  function applyCats(){ cats.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(!!on[b.dataset.c])));
    gS.querySelectorAll('g[data-c]').forEach(g=>g.style.display=on[g.dataset.c]?'':'none'); list.querySelectorAll('.spot').forEach(s=>s.hidden=!on[s.dataset.c]);
    try{ localStorage.setItem('rp-cats',JSON.stringify(on)); }catch(e){} apply(); }
  cats.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; on[b.dataset.c]=!on[b.dataset.c]; applyCats(); });
  // view box: pan with drag, zoom with wheel or the buttons; labels keep a constant on-screen size
  let view={cx:250,cy:120,w:2.6*MI};

  // ---- background maps: bundled XYZ tiles (Web Mercator), drawn in this map's state-plane frame ----
  const BM=[{"k":"street","label":"Street map (today)","minz":10,"maxz":16,"credit":"MassGIS statewide basemap \u00b7 <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>","bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"region":true},{"k":"aerial","label":"Aerial photo, spring 2025","minz":10,"maxz":18,"credit":"Spring 2025 aerial imagery \u00b7 <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>. Connecticut and gaps from Sentinel-2 (1 April 2025). Sharp at every zoom out to 20 miles.","bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"region":true},{"k":"lidar","label":"Terrain, LiDAR (old walls & roads)","minz":10,"maxz":17,"credit":"Bare-earth LiDAR shaded relief \u00b7 <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>. Lines through the woods are often stone walls, cart roads and old foundations.","bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"region":true},{"k":"slope","label":"LiDAR slope (walls, old roads)","minz":10,"maxz":18,"bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"Slope from LiDAR (2013 to 2021) \u00b7 <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>. Darker means steeper. Stone walls, cart roads, dams and cellar holes show up as thin dark lines and small dark rings under the trees. Connecticut and gaps from Sentinel-2 (1 April 2025). Sharp at every zoom out to 20 miles.","region":true},{"k":"topo79","label":"USGS topo, 1979 revision","minz":12,"maxz":17,"credit":"USGS 1:24,000 Hampden quadrangle as scanned by <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a> (1958 map, photorevised 1979; purple marks the 1979 changes).","bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"region":true},{"k":"bw90","label":"Aerial photo, 1990s (B&W)","minz":10,"maxz":18,"credit":"1990s black-and-white orthophotos \u00b7 <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>.","bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2444_3040","2445_3036","2445_3037","2445_3038","2445_3039","2445_3040","2446_3036","2446_3037","2446_3038","2446_3039","2446_3040","2447_3036","2447_3037","2447_3038","2447_3039","2447_3040","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"region":true},{"k":"a1952","label":"Aerial photo, 1951\u201352","minz":11,"maxz":16,"bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"Aerial photos of July 1, 1952 and Sept 26, 1951, georeferenced by UMass \u00b7 <a href=\"https://credo.library.umass.edu/view/collection/mufs190\" target=\"_blank\" rel=\"noopener\">UMass Amherst SCUA, MacConnell Collection</a>. Ink marks are the original land-use survey notes."},{"k":"t1958","label":"USGS topo, 1958","minz":11,"maxz":16,"credit":"USGS 1:24,000 Hampden quadrangle, 1958 edition \u00b7 <a href=\"https://ngmdb.usgs.gov/topoview/\" target=\"_blank\" rel=\"noopener\">USGS topoView</a>. Lined up with the MassGIS scan to within a few metres.","bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"]},{"k":"t1944","label":"USGS topo, 1944","minz":11,"maxz":16,"credit":"USGS 1:31,680 Hampden quadrangle, 1944 \u00b7 <a href=\"https://ngmdb.usgs.gov/topoview/\" target=\"_blank\" rel=\"noopener\">USGS topoView</a>. Lined up with the later maps to within a few metres.","bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"]},{"k":"t1893","label":"USGS topo, 1893","minz":10,"maxz":15,"credit":"USGS 1:62,500 Palmer quadrangle, 1893, which covers all of Hampden \u00b7 <a href=\"https://ngmdb.usgs.gov/topoview/\" target=\"_blank\" rel=\"noopener\">USGS topoView</a>. Small-scale survey: roads and houses can be off by 50 m or more.","bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"]},{"k":"m1912","label":"Richards atlas, 1912 (drawn)","minz":10,"maxz":16,"bundles":["2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"Richards Map Co., <i>Richards Standard Atlas of Hampden County</i> (1912), plate 15 \u00b7 <a href=\"https://www.digitalcommonwealth.org/\" target=\"_blank\" rel=\"noopener\">Norman B. Leventhal Map &amp; Education Center, Boston Public Library</a> via Digital Commonwealth. Shows owners and acreage. Placed on 11 points; about 50 m (150 ft) of error on average."},{"k":"m1894","label":"Richards atlas, 1894 (drawn)","minz":10,"maxz":17,"bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"L.J. Richards &amp; Co., <i>New Topographical Atlas of the County of Hampden</i> (1894), Town of Hampden plate \u00b7 <a href=\"https://www.digitalcommonwealth.org/\" target=\"_blank\" rel=\"noopener\">Norman B. Leventhal Map &amp; Education Center, Boston Public Library</a> via Digital Commonwealth. Each page placed separately on town corners and road junctions; about 30 m (100 ft) off around Scantic and the house, up to about 130 m on the east page."},{"k":"m1870","label":"Beers atlas, 1870 (drawn)","minz":10,"maxz":16,"bundles":["2446_3038","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","b"],"credit":"F.W. Beers, <i>Atlas of Hampden Co.</i> (1870), South Wilbraham plate \u00b7 <a href=\"https://www.digitalcommonwealth.org/\" target=\"_blank\" rel=\"noopener\">Norman B. Leventhal Map &amp; Education Center, Boston Public Library</a> via Digital Commonwealth. Hand-placed on 7 road junctions; expect it to be off by about 50 m (150 ft)."},{"k":"m1857","label":"Walling county map, 1857 (drawn)","minz":10,"maxz":15,"bundles":["2446_3038","2446_3039","2447_3038","2447_3039","2447_3040","2448_3037","2448_3038","2448_3039","2448_3040","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"H.F. Walling, <i>Map of Hampden County</i> (1857), Wilbraham section \u00b7 <a href=\"https://www.digitalcommonwealth.org/\" target=\"_blank\" rel=\"noopener\">Norman B. Leventhal Map &amp; Education Center, Boston Public Library</a> via Digital Commonwealth. Hampden was still South Wilbraham then. Hand-placed on 5 points; expect about 50 m (150 ft) of error, more near the edges and the fold."},{"k":"fema","overlay":true,"label":"FEMA flood zones","minz":10,"maxz":18,"bundles":["2444_3036","2444_3037","2444_3038","2444_3039","2445_3036","2445_3037","2445_3038","2445_3039","2446_3036","2446_3037","2446_3038","2446_3039","2447_3036","2447_3037","2447_3038","2447_3039","2448_3036","2448_3037","2448_3038","2448_3039","2448_3040","2449_3036","2449_3037","2449_3038","2449_3039","2449_3040","b"],"credit":"FEMA National Flood Hazard Layer, Hampden County FIRM panel 25013C0440E, effective July 16, 2013 \u00b7 via <a href=\"https://www.mass.gov/orgs/massgis-bureau-of-geographic-information\" target=\"_blank\" rel=\"noopener\">MassGIS</a>. For insurance or permits use the official FEMA Flood Map Service Center.","region":true}];
  const LCC=(()=>{ const a=6378137, f=1/298.257222101, e=Math.sqrt(2*f-f*f), r=Math.PI/180, p1=41.716666666666667*r, p2=42.683333333333333*r, p0=41*r, l0=-71.5*r;
    const m=p=>Math.cos(p)/Math.sqrt(1-e*e*Math.sin(p)**2), t=p=>Math.tan(Math.PI/4-p/2)/((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2);
    const n=(Math.log(m(p1))-Math.log(m(p2)))/(Math.log(t(p1))-Math.log(t(p2))), F=m(p1)/(n*t(p1)**n), rho0=a*F*t(p0)**n;
    const fwd=(lat,lon)=>{ const rho=a*F*t(lat*r)**n, th=n*(lon*r-l0); return [200000+rho*Math.sin(th), 750000+rho0-rho*Math.cos(th)]; };
    const inv=(E,N)=>{ const x=E-200000, y=rho0-(N-750000), rho=Math.hypot(x,y), th=Math.atan2(x,y), tt=(rho/(a*F))**(1/n); let p=Math.PI/2-2*Math.atan(tt);
      for(let i=0;i<6;i++) p=Math.PI/2-2*Math.atan(tt*((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2)); return [p/r,(th/n+l0)/r]; };
    return {fwd,inv}; })();
  const O=LCC.fwd(NBR.house[0],NBR.house[1]);
  const t2ll=(x,y,z)=>{ const n=2**z; return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI, x/n*360-180]; };
  const ll2t=(lat,lon,z)=>{ const n=2**z; return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n]; };
  const t2s=(x,y,z)=>{ const [la,lo]=t2ll(x,y,z), [E,N]=LCC.fwd(la,lo); return [E-O[0],-(N-O[1])]; };   // svg coords (y down)
  const gB=document.createElementNS(NS,'g'); svg.insertBefore(gB,svg.firstChild);
  if(NBR.townclip){ const cp=document.createElementNS(NS,'clipPath'); cp.id='bm-clip'; const pp=document.createElementNS(NS,'path'); pp.setAttribute('d',P(NBR.townclip)+'Z'); cp.appendChild(pp); svg.insertBefore(cp,svg.firstChild); gB.setAttribute('clip-path','url(#bm-clip)'); }
  if(NBR.regionclip){ const cp=document.createElementNS(NS,'clipPath'); cp.id='bm-clip-r'; const pp=document.createElementNS(NS,'path'); pp.setAttribute('d',P(NBR.regionclip)+'Z'); cp.appendChild(pp); svg.insertBefore(cp,svg.firstChild); }
  const clipFor=L=>L&&L.region?'url(#bm-clip-r)':'url(#bm-clip)';
  const gT=document.createElementNS(NS,'g'); svg.insertBefore(gT,gB.nextSibling);
  if(NBR.town) el('path',{d:P(NBR.town)+'Z',class:'m-town','stroke-width':2,'vector-effect':'non-scaling-stroke'},gT);
  const gRR=document.createElementNS(NS,'g'); svg.insertBefore(gRR,gT.nextSibling);
  if(NBR.rr1870){ el('path',{d:P(NBR.rr1870),class:'m-rr','stroke-width':5,'vector-effect':'non-scaling-stroke'},gRR); el('path',{d:P(NBR.rr1870),class:'m-rr2','stroke-width':2,'vector-effect':'non-scaling-stroke'},gRR); }
  const bmSel=document.getElementById('bm-sel'), bmOp=document.getElementById('bm-op'), bmCred=document.getElementById('bm-cred'), bmLoad=document.getElementById('bm-load');
  const bmCmp=document.getElementById('bm-cmp'), bmFl=document.getElementById('bm-fl'), swDiv=document.getElementById('bm-swipe');
  const BGS=BM.filter(b=>!b.overlay), FL=BM.find(b=>b.k==='fema');
  bmSel.innerHTML='<option value="">Line map only</option>'+BGS.map(b=>`<option value="${b.k}">${b.label}</option>`).join('');
  bmCmp.innerHTML='<option value="">Off</option>'+BGS.map(b=>`<option value="${b.k}">${b.label}</option>`).join('');
  let bm='', cmp='', fl=false, bmo=100, frac=0.5;
  try{ bm=localStorage.getItem('rp-bm')||''; bmo=+(localStorage.getItem('rp-bmop')||100); cmp=localStorage.getItem('rp-bmcmp')||''; fl=localStorage.getItem('rp-bmfl')==='1'; }catch(e){}
  if(!BGS.some(b=>b.k===bm)) bm=''; if(!BGS.some(b=>b.k===cmp)) cmp='';
  bmSel.value=bm; bmCmp.value=cmp; bmFl.checked=fl; bmOp.value=bmo;
  // layer groups: background, compare (left of the swipe line), flood overlay
  const mkG=(after,clip)=>{ const g=document.createElementNS(NS,'g'); svg.insertBefore(g,after.nextSibling); if(clip&&NBR.townclip) g.setAttribute('clip-path','url(#bm-clip)'); return g; };
  const gCmpW=mkG(gB,true), gCmp=document.createElementNS(NS,'g'); gCmpW.appendChild(gCmp);
  const swc=document.createElementNS(NS,'clipPath'); swc.id='bm-swc'; const swr=document.createElementNS(NS,'rect'); swc.appendChild(swr); svg.insertBefore(swc,svg.firstChild); gCmp.setAttribute('clip-path','url(#bm-swc)');
  const gFld=mkG(gCmpW,true); gFld.setAttribute('opacity',0.5);
  const bundles=new Map();   // "layer/key" -> Promise<{tiles}|null>
  function bundle(L,key){ const id=L.k+'/'+key; if(!bundles.has(id)){ bundles.set(id, L.bundles.includes(key)?fetch('t/'+id+'.json').then(r=>r.ok?r.json():null).catch(()=>null):Promise.resolve(null)); } return bundles.get(id); }
  async function tileData(L,z,x,y){ for(;z>=L.minz;z--){ const key=z<=13?'b':(x>>(z-13))+'_'+(y>>(z-13)), b=await bundle(L,key), v=b&&b[z+'/'+x+'/'+y]; if(v) return {z,x,y,v}; x>>=1; y>>=1; } return null; }
  function tileEl(t){ const [x0,y0]=t2s(t.x,t.y,t.z), [x1,y1]=t2s(t.x+1,t.y,t.z), [x2,y2]=t2s(t.x,t.y+1,t.z);
    const im=document.createElementNS(NS,'image'); im.setAttribute('width',256); im.setAttribute('height',256); im.setAttribute('preserveAspectRatio','none');
    im.setAttribute('transform',`matrix(${(x1-x0)/256} ${(y1-y0)/256} ${(x2-x0)/256} ${(y2-y0)/256} ${x0} ${y0})`);
    im.setAttribute('href','data:image/webp;base64,'+t.v); im.dataset.z=t.z; return im; }
  function viewTiles(L){ const r=svg.getBoundingClientRect(); if(!r.width) return null; const h=view.w*r.height/r.width;
    const mpp=view.w/r.width/Math.min(1.5,devicePixelRatio||1), lat=NBR.house[0];
    let z=Math.ceil(Math.log2(156543.034*Math.cos(lat*Math.PI/180)/mpp)); z=Math.max(L.minz,Math.min(L.maxz,z));
    const cs=[[view.cx-view.w/2,view.cy-h/2],[view.cx+view.w/2,view.cy-h/2],[view.cx-view.w/2,view.cy+h/2],[view.cx+view.w/2,view.cy+h/2]].map(([x,y])=>LCC.inv(x+O[0],y+O[1]));
    const la=cs.map(c=>c[0]), lo=cs.map(c=>c[1]); const [tx0,ty0]=ll2t(Math.max(...la),Math.min(...lo),z), [tx1,ty1]=ll2t(Math.min(...la),Math.max(...lo),z);
    const X0=Math.floor(tx0), X1=Math.floor(tx1), Y0=Math.floor(ty0), Y1=Math.floor(ty1); if((X1-X0+1)*(Y1-Y0+1)>400) return null;
    const want=[]; for(let x=X0;x<=X1;x++) for(let y=Y0;y<=Y1;y++) want.push([z,x,y]); return want; }
  function TL(g){ const shown=new Map(); let seq=0, cur='';
    return { clear(){ g.replaceChildren(); shown.clear(); cur=''; },
      async draw(L){ const s=++seq; if(!L){ this.clear(); return; } if(cur!==L.k){ g.replaceChildren(); shown.clear(); cur=L.k; }
        const want=viewTiles(L); if(!want) return;
        const got=(await Promise.all(want.map(([z,x,y])=>tileData(L,z,x,y)))).filter(Boolean); if(s!==seq) return;
        const keep=new Set(); got.sort((a,b)=>a.z-b.z).forEach(t=>{ const k=L.k+'/'+t.z+'/'+t.x+'/'+t.y; if(keep.has(k)) return; keep.add(k); let e=shown.get(k); if(!e){ e=tileEl(t); shown.set(k,e); } g.appendChild(e); });
        for(const [k,e] of shown) if(!keep.has(k)){ e.remove(); shown.delete(k); } } }; }
  const TBg=TL(gB), TCm=TL(gCmp), TFl=TL(gFld);
  function swipePos(){ const r=svg.getBoundingClientRect(); if(!r.width) return; const h=view.w*r.height/r.width, x=view.cx-view.w/2+frac*view.w;
    swr.setAttribute('x',view.cx-view.w*6); swr.setAttribute('width',x-(view.cx-view.w*6)); swr.setAttribute('y',-view.cy-h*6); swr.setAttribute('height',h*12);
    swDiv.style.left=(frac*100)+'%'; }
  async function drawTiles(){ const L=BGS.find(b=>b.k===bm), C=BGS.find(b=>b.k===cmp);
    const any=!!(L||C||fl); svg.classList.toggle('has-bm',any); document.getElementById('bm-opw').hidden=!L; document.getElementById('bm-tl').hidden=!any; gT.style.display=any?'':'none';
    document.getElementById('bm-flleg').hidden=!fl; swDiv.hidden=!C;
    if(C){ swDiv.querySelector('.l').textContent=C.label.replace(/ \(drawn\)/,''); swDiv.querySelector('.r').textContent=L?L.label.replace(/ \(drawn\)/,''):'Line map'; swipePos(); }
    const cred=[L&&L.credit, C&&C.credit, fl&&FL&&FL.credit].filter(Boolean); bmCred.hidden=!cred.length; bmCred.innerHTML=cred.join('<br>');
    gB.setAttribute('opacity',bmOp.value/100); gB.setAttribute('clip-path',clipFor(L)); gCmpW.setAttribute('clip-path',clipFor(C)); gFld.setAttribute('clip-path',clipFor(FL));
    bmLoad.hidden=false;
    await Promise.all([TBg.draw(L), TCm.draw(C), TFl.draw(fl?FL:null)]);
    bmLoad.hidden=true; }
  let bmRaf=0; const bmDraw=()=>{ cancelAnimationFrame(bmRaf); bmRaf=requestAnimationFrame(()=>{ drawTiles(); }); };
  bmSel.addEventListener('change',()=>{ bm=bmSel.value; try{ localStorage.setItem('rp-bm',bm); }catch(e){} bmDraw(); });
  bmCmp.addEventListener('change',()=>{ cmp=bmCmp.value; frac=0.5; try{ localStorage.setItem('rp-bmcmp',cmp); }catch(e){} if(cmp&&!bm){ bm='aerial'; bmSel.value=bm; } bmDraw(); });
  bmFl.addEventListener('change',()=>{ fl=bmFl.checked; try{ localStorage.setItem('rp-bmfl',fl?'1':'0'); }catch(e){} bmDraw(); });
  bmOp.addEventListener('input',()=>{ gB.setAttribute('opacity',bmOp.value/100); try{ localStorage.setItem('rp-bmop',bmOp.value); }catch(e){} });
  // drag the swipe line (mouse, pen or touch); arrow keys move it when focused
  (()=>{ const h=swDiv.querySelector('.h'); let on=false;
    const mv=e=>{ if(!on) return; const r=svg.getBoundingClientRect(); frac=Math.min(0.98,Math.max(0.02,(e.clientX-r.left)/r.width)); swipePos(); e.preventDefault(); e.stopPropagation(); };
    h.addEventListener('pointerdown',e=>{ on=true; h.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    h.addEventListener('pointermove',mv); h.addEventListener('pointerup',e=>{ on=false; h.releasePointerCapture(e.pointerId); });
    h.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ frac=Math.min(0.98,Math.max(0.02,frac+(e.key==='ArrowLeft'?-0.04:0.04))); swipePos(); e.preventDefault(); } }); })();
  function apply(){ const r=svg.getBoundingClientRect(); if(!r.width) return; const asp=r.height/r.width, h=view.w*asp, k=view.w/r.width;
    svg.setAttribute('viewBox',`${view.cx-view.w/2} ${-view.cy-h/2} ${view.w} ${h}`);
    const fs=(t,px,sw)=>{ t.style.fontSize=(px*k)+'px'; t.style.strokeWidth=((sw||4)*k)+'px'; };
    spotLbls.forEach(t=>fs(t,13)); fs(hl,13); waterLbls.forEach(t=>fs(t,12)); svg.querySelectorAll('.m-ringt').forEach(t=>fs(t,12)); svg.querySelectorAll('.m-num').forEach(t=>fs(t,10));
    const showMinor=view.w<4.5*MI;
    roadLbls.forEach(t=>{ fs(t,11,3); t.setAttribute('transform',`rotate(${t.dataset.ang} ${t.getAttribute('x')} ${t.getAttribute('y')})`); t.dataset.want=(t.dataset.maj==='1'||showMinor)?'1':''; });
    svg.querySelectorAll('.m-spot').forEach(c=>c.setAttribute('r',9*k)); svg.querySelector('.m-home').setAttribute('r',9*k); hl.setAttribute('y',-16*k);
    spotEls.forEach(([,c,p],i)=>{ const t=spotLbls[i]; t.setAttribute('x',p.x+14*k); t.setAttribute('y',-p.y+4*k); });
    // collision pass: home, then nearer places, then water names, then road names
    const kept=[]; const tryPlace=(t,want)=>{ if(!want){ t.style.visibility='hidden'; return; } t.style.visibility='visible'; const b=t.getBoundingClientRect();
      if(kept.some(q=>b.left<q.right+3&&b.right>q.left-3&&b.top<q.bottom+2&&b.bottom>q.top-2)) t.style.visibility='hidden'; else kept.push(b); };
    tryPlace(hl,true); spotEls.forEach(([,,p],i)=>tryPlace(spotLbls[i],on[p.c])); waterLbls.forEach(t=>tryPlace(t,true)); roadLbls.forEach(t=>tryPlace(t,!!t.dataset.want));
    $('z-near').setAttribute('aria-pressed',String(view.w<4*MI)); $('z-mid').setAttribute('aria-pressed',String(view.w>=4*MI&&view.w<=9*MI)); $('z-all').setAttribute('aria-pressed',String(view.w>12*MI)); bmDraw(); }
  function zoomTo(w,cx,cy){ view.w=w; if(cx!=null){view.cx=cx;view.cy=cy;} apply(); }
  $('z-near').addEventListener('click',()=>zoomTo(2.6*MI,250,120));
  $('z-mid').addEventListener('click',()=>zoomTo(6.8*MI,1600,1200));
  $('z-all').addEventListener('click',()=>zoomTo(17*MI,-1200,5200));
  svg.addEventListener('wheel',e=>{ e.preventDefault(); const r=svg.getBoundingClientRect(), f=Math.exp(e.deltaY*0.0015), nw=Math.min(22*MI,Math.max(0.3*MI,view.w*f));
    const mx=(e.clientX-r.left)/r.width-0.5, my=(e.clientY-r.top)/r.height-0.5, h=view.w*r.height/r.width;
    view.cx+=mx*(view.w-nw); view.cy-=my*(h-nw*r.height/r.width); view.w=nw; apply(); },{passive:false});
  // two-finger pinch zoom around the midpoint (phones and trackpads that send pointer events)
  const ptrs=new Map(); let pinch=null;
  svg.addEventListener('pointerdown',e=>{ ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,w:view.w,cx:view.cx,cy:view.cy,mx:(a.x+b.x)/2,my:(a.y+b.y)/2}; pan=null; } },true);
  svg.addEventListener('pointermove',e=>{ if(!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&ptrs.size>=2){ const [a,b]=[...ptrs.values()], d=Math.hypot(a.x-b.x,a.y-b.y)||1, r=svg.getBoundingClientRect();
      const nw=Math.min(22*MI,Math.max(0.3*MI,pinch.w*pinch.d/d)), mx=(pinch.mx-r.left)/r.width-0.5, my=(pinch.my-r.top)/r.height-0.5;
      const h0=pinch.w*r.height/r.width, h1=nw*r.height/r.width, k=nw/r.width;
      view.cx=pinch.cx+mx*(pinch.w-nw)-((a.x+b.x)/2-pinch.mx)*k; view.cy=pinch.cy-my*(h0-h1)+((a.y+b.y)/2-pinch.my)*k; view.w=nw; pan=null; apply(); } },true);
  const drop=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; };
  svg.addEventListener('pointerup',drop,true); svg.addEventListener('pointercancel',drop,true);
  let pan=null; svg.addEventListener('pointerdown',e=>{ if(e.target.classList.contains('m-spot')) return; pan={x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy}; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove',e=>{ if(!pan||pinch) return; const r=svg.getBoundingClientRect(), k=view.w/r.width; view.cx=pan.cx-(e.clientX-pan.x)*k; view.cy=pan.cy+(e.clientY-pan.y)*k; apply(); });
  svg.addEventListener('pointerup',()=>pan=null); svg.addEventListener('pointercancel',()=>pan=null);
  const area=document.getElementById('area');
  window.__openArea=()=>{ area.hidden=false; requestAnimationFrame(applyCats); };
  window.__areaPick=i=>{ const p=NBR.pois[i]; if(!p) return; on[p.c]=true; area.hidden=false;
    requestAnimationFrame(()=>{ applyCats(); picks[i]&&picks[i](); const b=spotEls[i]&&spotEls[i][0]; if(b) b.scrollIntoView({block:'nearest'}); }); };
  $('open-area').addEventListener('click',window.__openArea);
  $('close-area').addEventListener('click',()=>{ area.hidden=true; });
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&!area.hidden) area.hidden=true; });
  addEventListener('resize',()=>{ if(!area.hidden) apply(); });
})();

