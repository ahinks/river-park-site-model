// ---------------- plan tool switching, home book hooks, search ----------------
let xLastPt=null;
window.__xVis=pt=>{ const was=xLastPt; xLastPt=pt;
  if(pt!==was){ if(pt==='trees'){ lay('l-trisk')(); riskRefresh(); } if(pt==='buried'){ lay('l-buried')(); burUI(); } if(pt==='network'){ lay('l-net')(); } }
  const nt=pt==='network'; if(nt!==NETTOOL){ NETTOOL=nt; if(nt){ netUI(); if(WIFI.floor!=='off') wifiFloorLayers(WIFI.floor); } wifiDraw(); camDraw(); }
  if(pt!=='buried') disposeGrp(burSpot); riskVis(); netVis(); };
window.__bookShow=(coll,id)=>{ if(coll==='buried') show('buried',{id,fly:true}); else if(coll==='net'){ setTab('plan','network'); show('netdev',{id,fly:true}); } };
BOOK.onData(c=>{ if(!c||c==='buried') burRefresh(); if(!c||c==='net') netRefresh(); });
window.__xSearch=add=>{
  [['Tree fall reach','Trees tall enough to hit the house','tree trees risk fall hazard storm arborist limb',()=>setTab('plan','trees')],
   ['Buried lines','Utilities under the yard, Dig Safe','buried underground utility utilities dig safe 811 electric gas water line cable fiber trench',()=>setTab('plan','buried')],
   ['Check a spot before digging','Distance to buried lines and septic','dig check fence post hole shovel digging',()=>{ setTab('plan','buried'); $('bu-check').click(); }],
   ['Network plan','Access points, cameras, sensors, cable runs','network wifi wi-fi access point ap camera cameras poe cable ethernet rack smart home sensor home assistant zigbee',()=>setTab('plan','network')],
   ['Wi-Fi map','Estimated signal by floor','wifi wi-fi signal coverage heat map dbm',()=>{ setTab('plan','network'); const r=document.querySelector('input[name="wfl"][value="1"]'); if(r&&!r.checked){ r.checked=true; r.dispatchEvent(new Event('change')); } }]]
  .forEach(([t,s,kw,f])=>add('tool','Tool',t,s,kw,f,true)); };
PRESETS.util.on['l-buried']=1; PRESETS.util.note='Well, septic, buried lines, driveway and your map pins. Trees hidden.';
PRESETS.plan.on['l-buried']=1; PRESETS.survey.on['l-buried']=1; BASE['l-buried']=0;
burRefresh(); netBuild();
window.__p2Ready.then(ok=>{ if(ok&&(xLastPt==='trees'||$('l-trisk').checked)) riskRefresh(); else riskUI(); });
window.__x={RISK,riskRefresh,burCheck,burRows,netRows,wifiStats,cableRuns,camSees,CAM_SPOTS,hubReach,apList,rssi,BANDS,netUI,wifiGrid};

$('l-sun').addEventListener('change',()=>updateSun()); $('stime').addEventListener('input',syncLeaves);

