# Shares the household's live AccuWeather reading with every signed-in viewer.
# Why: assets (the old NWS file) are readable by editors only, so public viewers never saw live weather.
# Household visits write db doc wx/now (rule: read view, write interact); everyone else reads it.
import sys
p=sys.argv[1]; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1, a[:70]
    s=s.replace(a,b)
rep("""async function wxLoad(){ if(WX_OFF){ LIVE.d=null; liveApply(); return; } let A=null; try{ A=await claude.use('assets'); }catch(e){} if(!A) return;
  try{ const {assets}=await A.list(); const J=assets.filter(a=>a.contentType==='application/json').sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4);
    for(const a of J){ try{ const j=await (await fetch(a.url,{cache:'no-store'})).json(); if(j&&j.kind==='rp-weather'){ LIVE.d=j; break; } }catch(e){} } }catch(e){}
  liveApply(); wxAccu(); }""",
"""const wxNewer=j=>j&&j.kind==='rp-weather'&&Date.parse(j.at)>0&&(!LIVE.d||Date.parse(j.at)>Date.parse(LIVE.d.at));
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
  const o=JSON.parse(JSON.stringify(d)); o.src='AccuWeather (shared live reading)'; delete o.shared; try{ await db.doc('wx/now').set(o); }catch(e){} }""")
rep("""LIVE.d=d; ACCU.err=null; liveApply(); }""","""LIVE.d=d; ACCU.err=null; liveApply(); wxSharePut(d); }""")
# card: always say how fresh the reading is
rep("""<span class="wx-src">${esc(d.station||'NWS')} · ${esc(d.obs_time||'')}${age>3?' · <i>not updated for '+Math.round(age)+' hours</i>':''}</span>""",
"""<span class="wx-src">${esc(d.station||'NWS')} · ${age<1/30?'just now':age<1?'updated '+Math.round(age*60)+' min ago':age<=3?'updated '+Math.round(age)+' h ago':'<i>not updated for '+Math.round(age)+' hours</i>'}${d.shared?' · shared reading':''}</span>""")
s=s.replace("// Viewers without the connector (public link) keep the hourly NWS file above. Results cache 10 min per viewer.","// Viewers without the connector read the shared wx/now reading (see wxShared). Results cache 10 min per viewer.")
open(p,'w').write(s); print('patched')
