# Adds live AccuWeather (viewer's connector via the mcp capability) on top of the hourly NWS asset fallback.
import sys
p=sys.argv[1]; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1, a[:60]
    s=s.replace(a,b)
# 1) after asset load, try AccuWeather live
rep("""    for(const a of J){ try{ const j=await (await fetch(a.url,{cache:'no-store'})).json(); if(j&&j.kind==='rp-weather'){ LIVE.d=j; break; } }catch(e){} } }catch(e){}
  liveApply(); }""",
"""    for(const a of J){ try{ const j=await (await fetch(a.url,{cache:'no-store'})).json(); if(j&&j.kind==='rp-weather'){ LIVE.d=j; break; } }catch(e){} } }catch(e){}
  liveApply(); wxAccu(); }
// Live AccuWeather through the viewer's own connector (mcp capability). Location key 2250807 = Wilbraham, MA, the nearest AccuWeather point (~5 mi).
// Viewers without the connector (public link) keep the hourly NWS file above. Results cache 10 min per viewer.
const ACCU={S:'AccuWeather\\u00ae',key:'2250807',busy:false,err:null};
const DEG={N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5};
const nUm=v=>{ const m=String(v==null?'':v).match(/-?\\d+(\\.\\d+)?/); return m?+m[0]:null; };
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
    const d=accuMap(cur,day,mc); if(!d.periods.length&&LIVE.d&&LIVE.d.periods) d.periods=LIVE.d.periods; LIVE.d=d; ACCU.err=null; liveApply(); }
  catch(e){ ACCU.err=e&&e.code||'error'; } finally{ ACCU.busy=false; } }""")
# 2) card: alerts + next-hour line; source label
rep("""<span class="wx-src">${esc(d.station||'NWS')} · ${esc(d.obs_time||'')}""",
"""${d.soon?`<span>${esc(d.soon)}</span>`:''}${(d.alerts||[]).map(a=>`<span class="wx-al">${esc(a.name)}${a.until?' until '+esc(a.until):''}</span>`).join('')}<span class="wx-src">${esc(d.station||'NWS')} · ${esc(d.obs_time||'')}""")
rep(""".wx-d .wx-src{opacity:.55;font-size:11.5px}""",""".wx-d .wx-src{opacity:.55;font-size:11.5px}.wx-d .wx-al{opacity:1;font-weight:700;color:#e8590c}""")
# 3) freeze & storm watch: official alerts first
rep("""  const cur=d.temp_f!=null?d.temp_f:99;""","""  const cur=d.temp_f!=null?d.temp_f:99;
  (d.alerts||[]).forEach(a=>{ if(a.end&&a.end<Date.now()) return; const n=(a.name+' '+a.cat).toLowerCase(); const k=/freeze|frost|cold|chill/.test(n)?(/hard|extreme|warning/.test(n)?'hard':'freeze'):/winter|snow|ice|blizzard|sleet/.test(n)?'snow':/flood|rain/.test(n)?'rain':'wind';
    ev.push({k,lvl:/warning/i.test(a.name)?'bad':'warn',t:`${a.name}${a.until?' until '+a.until:''}`}); });""")
rep("""  if((d.gust_mph||0)>=40||""","""  if(!ev.some(e=>e.k==='wind')&&((d.gust_mph||0)>=40||""")
rep("""test(p.short||''))) ev.push({k:'wind'""","""test(p.short||'')))) ev.push({k:'wind'""")
# 4) refresh: when the page comes back after 10 min, ask AccuWeather again (cache absorbs repeats)
rep("""if(!document.hidden&&LIVE.d&&Date.now()-Date.parse(LIVE.d.at)>65*60000) wxLoad(); });""","""if(!document.hidden&&LIVE.d&&Date.now()-Date.parse(LIVE.d.at)>(LIVE.d.v===2?10:65)*60000) wxLoad(); });""")
s=s.replace("// ======================= live weather: NWS readings an hourly task uploads as assets; the newest one wins","// ======================= live weather: AccuWeather live via the viewer's connector; fallback NWS readings a scheduled task uploads as assets")
open(p,'w').write(s); print('patched')
