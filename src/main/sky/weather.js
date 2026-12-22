// ======================= live weather: AccuWeather live via the viewer's connector; fallback NWS readings a scheduled task uploads as assets =======================
const LIVE={on:LS.get('rp-live','1')==='1',d:null,cloud:0,fog:false,precip:null,t:0};
function wxKind(w){ w=String(w||'').toLowerCase(); let cloud=0;
  if(/overcast/.test(w)) cloud=1; else if(/mostly cloudy|cloudy|considerable/.test(w)) cloud=0.8; else if(/partly|few clouds|scattered/.test(w)) cloud=0.4; else if(/fair|clear|sunny/.test(w)) cloud=0;
  const precip=/snow|flurr|sleet|ice pellet/.test(w)?'snow':/rain|shower|drizzle|thunder|storm/.test(w)?'rain':null; if(precip) cloud=Math.max(cloud,0.95);
  const fog=/fog|mist|haze|smoke/.test(w); if(fog) cloud=Math.max(cloud,0.85);
  const heavy=/heavy|thunder|storm/.test(w)?1.8:/light|drizzle|flurr|chance/.test(w)?0.5:1; return {cloud,precip,fog,heavy,storm:/thunder|storm/.test(w)}; }
function liveApply(){ const d=LIVE.on&&LIVE.d&&(Date.now()-Date.parse(LIVE.d.at)<6*3600e3)?LIVE.d:null; const k=LIVE.pv?wxKind(LIVE.pv):d?wxKind(d.weather):{cloud:0,precip:null,fog:false,heavy:1,storm:false};
  LIVE.cloud=k.cloud; LIVE.fog=k.fog; LIVE.precip=k.precip; LIVE.heavy=k.heavy; LIVE.storm=k.storm; LIVE.cur=d; skyEl=-99; skyUpdate(); requestRender(); wxRender(); if(typeof watchRender==='function') watchRender(); }
const WX_OFF=false; // 12/5/26 paused at Alex's request; 12/15/26 back on (Hinksy asked for a live weather sky)
const wxNewer=j=>j&&j.kind==='rp-weather'&&Date.parse(j.at)>0&&(!LIVE.d||Date.parse(j.at)>Date.parse(LIVE.d.at));
async function wxLoad(){ if(WX_OFF){ LIVE.d=null; liveApply(); return; } let A=null; try{ A=await claude.use('assets'); }catch(e){}
  if(A){ try{ const {assets}=await A.list(); const J=assets.filter(a=>a.contentType==='application/json').sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4);
    for(const a of J){ try{ const j=await (await fetch(a.url,{cache:'no-store'})).json(); if(j&&j.kind==='rp-weather'){ if(wxNewer(j)) LIVE.d=j; break; } }catch(e){} } }catch(e){} }
  await wxShared(); liveApply(); wxAccu(); }
// Shared reading: the last live AccuWeather pull by a household member, kept in db doc wx/now (readable by anyone signed in).
const WXS={db:null,tried:false,sub:false,last:0};
async function wxSharedDb(){ if(!WXS.tried){ WXS.tried=true; try{ WXS.db=await claude.use('db'); }catch(e){ WXS.db=null; } } return WXS.db; }
async function wxShared(){ const db=await wxSharedDb(); if(!db) return;
  try{ const s=await db.doc('wx/now').get(); const j=s&&s.exists?s.data():null; if(j){ WXS.last=Date.parse(j.at)||0; if(wxNewer(j)) LIVE.d=Object.assign({},j,{shared:true}); } }catch(e){}
  if(!WXS.sub){ WXS.sub=true; try{ db.doc('wx/now').onSnapshot(s=>{ const j=s&&s.exists?s.data():null; if(j){ WXS.last=Math.max(WXS.last,Date.parse(j.at)||0); if(wxNewer(j)){ LIVE.d=Object.assign({},j,{shared:true}); liveApply(); } } },()=>{}); }catch(e){} } }
async function wxSharePut(d){ const db=await wxSharedDb(); if(!db||Date.now()-WXS.last<15*60000) return; WXS.last=Date.now();
  const o=JSON.parse(JSON.stringify(d)); o.src='AccuWeather (shared live reading)'; delete o.shared; try{ await db.doc('wx/now').set(o); }catch(e){} }
// Live AccuWeather through the viewer's own connector (mcp capability). Location key 2250807 = Wilbraham, MA, the nearest AccuWeather point (~5 mi).
// Viewers without the connector read the shared wx/now reading (see wxShared). Results cache 10 min per viewer.
const ACCU={S:'AccuWeather\u00ae',key:'2250807',busy:false,err:null};
const DEG={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5};
const nUm=v=>{ const m=String(v==null?'':v).match(/-?\d+(\.\d+)?/); return m?+m[0]:null; };
function accuMap(cur,day,mc){ const c=cur.currentConditions||{}, x=c.extended||{}, w=String(x.wind||'').split(' ');
  const loc=cur.location||{}, P=[], D=(day&&day.dailyForecast)||[], tz='America/New_York';
  const hr=+new Date().toLocaleString('en-US',{hour:'numeric',hour12:false,timeZone:tz});
  D.forEach((d,i)=>{ const wd=new Date(d.date).toLocaleDateString('en-US',{weekday:'long',timeZone:tz});
    if(!(i===0&&hr>=16)&&d.day) P.push({name:i===0?'Today':wd,label:'High',temp_f:d.day.temperature,short:d.day.phrase||d.day.iconPhrase,pop:d.day.precipValue||0});
    if(d.night) P.push({name:i===0?'Tonight':wd+' Night',label:'Low',temp_f:d.night.temperature,short:d.night.phrase||d.night.iconPhrase,pop:d.night.precipValue||0}); });
  const al=(cur.alerts||[]).filter(a=>a.isActive!==false).map(a=>({name:a.alertName||a.name,cat:a.category||'',until:[a.endDate,a.endTime].filter(Boolean).join(' '),end:a.endDateTimeEpoch||null,text:((a.affectedAreas||[])[0]||{}).text||''}));
  const m=mc&&mc.minuteCastForecast;
  return {kind:'rp-weather',v:2,src:'AccuWeather (live, your connector)',at:new Date().toISOString(),station:'AccuWeather · '+(loc.localizedName||'Wilbraham'),obs_time:loc.localTime||c.now||'',
    temp_f:c.temperatureValue!=null?c.temperatureValue:nUm(c.temperature),feel_f:c.realFeelValue!=null?c.realFeelValue:null,dew_f:nUm(x.dewPoint),rh:x.humidityValue!=null?x.humidityValue:nUm(x.humidity),
    wind_mph:x.windValue!=null?x.windValue:nUm(x.wind),wind_dir:DEG[w[0]]!=null?DEG[w[0]]:null,gust_mph:nUm(x.gusts)||null,weather:c.phrase||'',vis_mi:nUm(x.visibility),pres_inhg:nUm(x.pressure),
    periods:P.slice(0,6),alerts:al,soon:m&&(m.summary60||m.summary120)?String(m.summary60||m.summary120):null}; }
async function wxAccu(){ if(WX_OFF||ACCU.busy) return; let M=null; try{ M=await claude.use('mcp'); }catch(e){} if(!M) return; ACCU.busy=true;
  const q={queryParams:{locationKey:ACCU.key,unit:'imperial',lang:'en'}}, o={cache:{staleTime:10*60000,gcTime:60*60000}};
  try{ const cur=(await M.callTool(ACCU.S,'widgets-current-claude',q,o)).structuredContent; if(!cur||!cur.currentConditions) throw {code:'empty'};
    const day=await M.callTool(ACCU.S,'widgets-daily-claude',q,o).then(r=>r.structuredContent).catch(()=>null);
    const mc=await M.callTool(ACCU.S,'widgets-minutecast-claude',q,o).then(r=>r.structuredContent).catch(()=>null);
    const d=accuMap(cur,day,mc); if(!d.periods.length&&LIVE.d&&LIVE.d.periods) d.periods=LIVE.d.periods; LIVE.d=d; ACCU.err=null; liveApply(); wxSharePut(d); }
  catch(e){ ACCU.err=e&&e.code||'error'; } finally{ ACCU.busy=false; } }
const WXI={sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>',
  moon:'<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',cloud:'<path d="M7 18h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 18Z"/>',
  part:'<path d="M8 4.5v1.6M3.6 8.6h1.6M4.9 5.4l1.1 1.1M12.4 6.1l-1 1"/><path d="M8.2 11.2A3.6 3.6 0 0 1 12 8a3.7 3.7 0 0 1 2.8 1.3"/><path d="M8.5 19h9a3.3 3.3 0 0 0 .3-6.6 4.6 4.6 0 0 0-8.8 1.1A2.8 2.8 0 0 0 8.5 19Z"/>',
  rain:'<path d="M7 14.5h10.5a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 14.5Z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
  snow:'<path d="M7 14h10.5a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 14Z"/><path d="M8.5 17.5v.01M12 19v.01M15.5 17.5v.01M10 21v.01M14 21v.01"/>',
  fog:'<path d="M4 9h16M6 13h12M4 17h16"/>',storm:'<path d="M7 13.5h10.5a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 13.5Z"/><path d="m12.5 14-2 3.5h3l-2 3.5"/>'};
function wxIcon(w,night){ w=String(w||'').toLowerCase(); const k=/thunder|storm/.test(w)?'storm':/snow|flurr|sleet/.test(w)?'snow':/rain|shower|drizzle/.test(w)?'rain':/fog|mist|haze/.test(w)?'fog':/overcast|mostly cloudy|^cloudy/.test(w)?'cloud':/partly|scattered|decreasing|increasing|mostly sunny|mostly clear/.test(w)?'part':night?'moon':'sun';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WXI[k]}</svg>`; }
const CARD=d=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(((+d||0)%360)/22.5)%16];
function wxRender(){ const el=$('hos-wx'); if(!el) return; const d=LIVE.d; if(!d){ el.hidden=true; return; } el.hidden=false;
  const age=(Date.now()-Date.parse(d.at))/3600e3, night=skyEl<0;
  el.innerHTML=`<div class="wx-now"><div class="wx-ic">${wxIcon(d.weather,night)}</div><div class="wx-t">${d.temp_f!=null?esc(Math.round(d.temp_f))+'°':'—'}</div>
    <b class="wx-c">${esc(d.weather||'')}</b><div class="wx-d"><span>${d.wind_mph?`Wind ${esc(CARD(d.wind_dir))} ${esc(d.wind_mph)} mph${d.gust_mph?`, gusts ${esc(d.gust_mph)}`:''}`:'Calm'}${d.rh!=null?` · ${esc(d.rh)}% humidity`:''}</span>
    ${d.soon?`<span>${esc(d.soon)}</span>`:''}${(d.alerts||[]).map(a=>`<span class="wx-al">${esc(a.name)}${a.until?' until '+esc(a.until):''}</span>`).join('')}<span class="wx-src">${esc(d.station||'NWS')} · ${age<1/30?'just now':age<1?'updated '+Math.round(age*60)+' min ago':age<=3?'updated '+Math.round(age)+' h ago':'<i>not updated for '+Math.round(age)+' hours</i>'}${d.shared?' · shared reading':''}</span></div></div>
    <div class="wx-fc">${(d.periods||[]).slice(0,6).map(p=>`<div class="wx-p" title="${esc(p.short||'')}"><small>${esc(String(p.name||'').replace(/ Night$/,' night').replace(/^This /,''))}</small>${wxIcon(p.short,/night|tonight/i.test(p.name))}<b>${p.temp_f!=null?esc(p.temp_f)+'°':''}</b>${p.pop?`<span>${esc(p.pop)}%</span>`:''}</div>`).join('')}</div>`; }
// rain and snow around the view
let PR=null; const PN=5000;
function precipTick(d){ const want=(LIVE.on||LIVE.pv)&&LIVE.precip&&!WALKING&&d<6000; if(!want){ if(PR) PR.visible=false; return; }
  if(!PR){ const g=new THREE.BufferGeometry(), a=new Float32Array(PN*3); for(let i=0;i<PN*3;i++) a[i]=Math.random(); g.setAttribute('position',new THREE.BufferAttribute(a,3));
    PR=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uC:{value:new THREE.Vector3()},uS:{value:400},uSnow:{value:0},uN:{value:1}},
      vertexShader:`uniform float uT,uS,uSnow,uN; uniform vec3 uC; varying float vA; void main(){ vec3 p=position; float sp=mix(1.6,0.22,uSnow);
        float y=fract(p.y-uT*sp*(0.8+0.4*p.x)); vec3 w=uC+vec3((p.x-0.5)*uS*2.0+sin(uT*1.3+p.z*20.0)*uSnow*6.0,(y-0.25)*uS*1.4,(p.z-0.5)*uS*2.0);
        vA=step(p.x*7.0-floor(p.x*7.0),uN)*smoothstep(0.0,0.08,y)*smoothstep(1.0,0.85,y); vec4 mv=modelViewMatrix*vec4(w,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=mix(9.0,5.0,uSnow)*clamp(380.0/-mv.z,0.6,3.0); }`,
      fragmentShader:`uniform float uSnow; varying float vA; void main(){ vec2 q=gl_PointCoord-0.5; float a=uSnow>0.5?1.0-smoothstep(0.22,0.5,length(q)):(1.0-smoothstep(0.03,0.09,abs(q.x+q.y*0.12)))*(1.0-smoothstep(0.32,0.5,abs(q.y)));
        if(a*vA<0.02) discard; gl_FragColor=vec4(uSnow>0.5?vec3(0.97):vec3(0.78,0.85,0.92),a*vA*(uSnow>0.5?0.92:0.7)); }`}));
    PR.frustumCulled=false; PR.renderOrder=8; scene.add(PR); }
  const u=PR.material.uniforms; u.uT.value=performance.now()/1000; u.uC.value.copy(controls.target); u.uS.value=clamp(d*0.55,60,1600); u.uSnow.value=LIVE.precip==='snow'?1:0; u.uN.value=clamp(0.45*LIVE.heavy,0.15,1); PR.visible=true; requestRender(); }

