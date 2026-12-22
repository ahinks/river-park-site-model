// ---------- GARDEN: growing-season sun map and the best spot for vegetable beds ----------
const gardenGrp=new THREE.Group(); local.add(gardenGrp); gardenGrp.visible=false;
const GSZ={s:{name:'2 beds',rows:1,cols:2},m:{name:'4 beds',rows:2,cols:2},l:{name:'6 beds',rows:2,cols:3}};
Object.values(GSZ).forEach(z=>{ z.W=2+z.rows*8+(z.rows-1)*3; z.D=2+z.cols*4+(z.cols-1)*3; });   // beds 4' x 8', long side north-south, 3' paths
let GARD={size:'m',u:null,v:null,heat:false};
try{ const g=JSON.parse(localStorage.getItem('rp-garden')||'null'); if(g&&typeof g==='object') GARD=Object.assign(GARD,g); }catch(e){} if(!GSZ[GARD.size]) GARD.size='m';
const saveGard=()=>{ try{ localStorage.setItem('rp-garden',JSON.stringify(GARD)); }catch(e){} };
// direct sun above 5°, May through September, with leaves on; light through tree crowns follows the solar model
const GROW=STEPS.filter(s=>s.m>=4&&s.m<=8&&s.U>0.087), GROWC=GROW.filter((s,i)=>i%2===0), GDAYS=153;
function sunHours(u,v,coarse,B){ const st=coarse?GROWC:GROW, wt=coarse?2:1, p=[u,v,GY+2.5], env=typeof ENV==='object'&&ENV.ok;
  let pw=null; if(env){ const w0=envW(p,0); pw=envW(p,G1(w0[0],w0[2])); }
  let h=0; for(let i=0;i<st.length;i++){ const s=st[i]; if(rayHits(p,s.d,B)) continue; h+=(env?envT(pw,s.w,s.on):1)*0.25*wt*DAYS[s.m]; } return h/GDAYS; }
const SUN_MAX=GROW.reduce((a,s)=>a+0.25*DAYS[s.m],0)/GDAYS;
const sunWord=h=>h>=8?'full sun':h>=6?'part sun':h>=4?'part shade':'shade';
function plotRect(){ const z=GSZ[GARD.size]; return [GARD.u-z.W/2,GARD.u+z.W/2,GARD.v-z.D/2,GARD.v+z.D/2]; }
function wellD(r){ return ptRect(SEP.well[0],SEP.well[1],r); }
function sepD(r){ return Math.min(rectGap(r,TR),rectGap(r,[SEP.db.u-1,SEP.db.u+1,SEP.db.v-0.6,SEP.db.v+0.6]),rectGap(r,FR)); }
// hard rules for where beds can go (planning assumptions, see the notes)
function gardenClash(r){ const out=[], grow=(a,c)=>[a[0]-c,a[1]+c,a[2]-c,a[3]+c], g3=grow(r,3);
  if(![[g3[0],g3[2]],[g3[1],g3[2]],[g3[1],g3[3]],[g3[0],g3[3]]].every(([u,v])=>inPoly(u,v,Z.lot))) out.push('too close to the lot line');
  OBST.filter(([n])=>!/pool/.test(n)).forEach(([n,b])=>{ if(rectGap(r,b)<3) out.push(n); });
  if(rectGap(r,[32.3,61.5,-49.2,-9.5])<5) out.push('the pool');
  if(GAR&&rectGap(r,garRect())<3) out.push('the planned garage');
  if(typeof SOL==='object'&&SOL.mount==='ground'&&lastLay&&lastLay.foot){ const us=lastLay.foot.map(p=>p[0]), vs=lastLay.foot.map(p=>p[1]); if(rectGap(r,[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)])<3) out.push('the solar array'); }
  let dr=false; for(let i=0;i<=4&&!dr;i++) for(let j=0;j<=4;j++){ if(inPoly(r[0]-2+(r[1]-r[0]+4)*i/4,r[2]-2+(r[3]-r[2]+4)*j/4,Z.drive)){ dr=true; break; } } if(dr) out.push('the driveway');
  if(sepD(r)<10) out.push('the septic system');
  if(wellD(r)<50) out.push('the well');
  const pts=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]],[(r[0]+r[1])/2,(r[2]+r[3])/2]];
  if(GEO.wetBuf.some(poly=>pts.some(([u,v])=>inPoly(u,v,poly)))) out.push('the wetland buffer');
  return out; }
function plotSlope(r){ if(!(typeof P2==='object'&&P2.ready&&ENV.ok)) return null; const zs=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]].map(([u,v])=>{ const w=envW([u,v,0],0); return G1(w[0],w[2]); }); return Math.max(...zs)-Math.min(...zs); }
function plotSun(r,coarse){ const B=shadeBoxes(), pts=coarse?[[0.5,0.5]]:[[0.5,0.5],[0.15,0.15],[0.85,0.15],[0.85,0.85],[0.15,0.85]];
  const hs=pts.map(([a,b])=>sunHours(r[0]+(r[1]-r[0])*a,r[2]+(r[3]-r[2])*b,coarse,B)); return {avg:hs.reduce((x,y)=>x+y,0)/hs.length,min:Math.min(...hs)}; }
function gardenFind(){ const z=GSZ[GARD.size], B=shadeBoxes(), c=[];
  for(let u=L.uS+4+z.W/2;u<=L.uN-4-z.W/2;u+=6) for(let v=L.vR+4+z.D/2;v<=L.vF-4-z.D/2;v+=6){ const r=[u-z.W/2,u+z.W/2,v-z.D/2,v+z.D/2];
    if(gardenClash(r).length) continue; const s=plotSlope(r); if(s!=null&&s>2.5) continue; c.push({u,v,h:sunHours(u,v,true,B),d:ptRect(u,v,HOUSE_R)}); }
  if(!c.length) return null; const mx=Math.max(...c.map(x=>x.h)), best=c.filter(x=>x.h>=mx-0.35).sort((a,b)=>a.d-b.d)[0]; GARD.u=best.u; GARD.v=best.v; return {mx,n:c.length}; }

// sun map: hours of direct sun per day over the lot, as a draped overlay
let heatMesh=null, HEAT=null;
const heatCol=h=>{ const st=[[0,[60,40,120]],[4,[40,110,170]],[6,[90,180,110]],[8,[240,200,60]],[10,[245,140,40]]]; let a=st[0],b=st[st.length-1];
  for(let i=0;i<st.length-1;i++) if(h>=st[i][0]&&h<=st[i+1][0]){ a=st[i]; b=st[i+1]; break; } if(h>=st[st.length-1][0]) return b[1]; const t=b[0]>a[0]?(h-a[0])/(b[0]-a[0]):0; return a[1].map((x,i)=>Math.round(x+(b[1][i]-x)*t)); };
function buildHeat(){ const cell=5, us=Z.lot.map(p=>p[0]), vs=Z.lot.map(p=>p[1]), u0=Math.min(...us), u1=Math.max(...us), v0=Math.min(...vs), v1=Math.max(...vs);
  const cols=Math.ceil((u1-u0)/cell), rows=Math.ceil((v1-v0)/cell), B=shadeBoxes(), cv=document.createElement('canvas'); cv.width=cols; cv.height=rows; const x=cv.getContext('2d'), img=x.createImageData(cols,rows), H=[];
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){ const u=u0+(c+0.5)*cell, v=v0+(r+0.5)*cell, k=(r*cols+c)*4, inside=inPoly(u,v,Z.lot); let h=null;
    if(inside){ h=sunHours(u,v,true,B); const col=heatCol(h); img.data[k]=col[0]; img.data[k+1]=col[1]; img.data[k+2]=col[2]; img.data[k+3]=200; } H.push(h); }
  x.putImageData(img,0,0); HEAT={u0,v0,cell,cols,rows,H}; heatSig=shadeSig();
  if(heatMesh){ gardenGrp.remove(heatMesh); heatMesh.geometry.dispose(); heatMesh.material.map.dispose(); heatMesh.material.dispose(); }
  const t=new THREE.CanvasTexture(cv); t.minFilter=THREE.LinearFilter; t.magFilter=THREE.LinearFilter;   // canvas row 0 is the lowest v
  const g=new THREE.PlaneGeometry(cols*cell,rows*cell,1,1); g.rotateX(-Math.PI/2);
  heatMesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.78,depthWrite:false}));
  heatMesh.position.set(u0+cols*cell/2,GY+0.35,v0+rows*cell/2); heatMesh.renderOrder=6; heatMesh.visible=GARD.heat; gardenGrp.add(heatMesh); requestRender(); }

// beds, path and label
const bedWood=new THREE.MeshLambertMaterial({color:0x9b7653}), bedSoil=new THREE.MeshLambertMaterial({color:0x3f2e22});
let gardenPick=null, gLast=null;
function drawGarden(){ gardenGrp.children.filter(o=>o!==heatMesh).forEach(o=>{ gardenGrp.remove(o); if(o.geometry) o.geometry.dispose();
    if(o.material&&![bedWood,bedSoil,hotMat].includes(o.material)){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } const i=labelSprites.indexOf(o); if(i>=0) labelSprites.splice(i,1); });
  gardenPick=null; if(GARD.u==null){ requestRender(); return; } const z=GSZ[GARD.size], r=plotRect();
  const path=flat([[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]],GY+0.22,0xcdb88f,0.95,5); gardenGrp.add(path);
  for(let i=0;i<z.rows;i++) for(let j=0;j<z.cols;j++){ const a=r[0]+1+i*11, b=r[2]+1+j*7, h=0.75, t=0.17;
    [[a,a+8,b,b+t],[a,a+8,b+4-t,b+4],[a,a+t,b,b+4],[a+8-t,a+8,b,b+4]].forEach(q=>{ const m=box(q[0],q[1],q[2],q[3],GY,GY+h,bedWood); m.castShadow=true; gardenGrp.add(m); });
    gardenGrp.add(box(a+t,a+8-t,b+t,b+4-t,GY,GY+h-0.12,bedSoil)); }
  const sun=gLast?gLast.sun.avg:null, s=sprite(`${z.name} · ${sun!=null?sun.toFixed(1)+' h sun':'garden'}`,{h:5,size:46,weight:700,color:'#e9f5d8',pri:10});
  s.position.set(GARD.u,GY+7,GARD.v); s.userData.small=true; gardenGrp.add(s); labelSprites.push(s);
  const pk=new THREE.Mesh(new THREE.BoxGeometry(z.W,2,z.D),hotMat); pk.position.set(GARD.u,GY+1,GARD.v); gardenGrp.add(pk); gardenPick=pk; requestRender(); }
function gardenUI(){ const V=$('g-verdict'), C=$('g-checks');
  $('g-heat').checked=!!GARD.heat; $('g-legend').hidden=!GARD.heat;
  if(GARD.u!=null&&!gLast){ V.className='verdict none'; V.innerHTML='<b>Checking the sun…</b><span>Working out sun hours for your saved beds.</span>'; C.innerHTML='';
    setTimeout(()=>whenEnv(()=>{ if(GARD.u!=null&&!gLast) gardenRefresh(); }),0); return; }   // saved beds from an earlier visit: sun not worked out yet
  if(GARD.u==null){ V.className='verdict none'; V.innerHTML='<b>No beds placed</b><span>Tap "Find the best spot".</span>'; C.innerHTML=''; return; }
  const r=plotRect(), z=GSZ[GARD.size], sun=gLast.sun, clash=gardenClash(r), sl=plotSlope(r), rows=[], env=typeof ENV==='object'&&ENV.ok;
  rows.push({l:sun.avg>=8?'ok':sun.avg>=6?'warn':'bad',t:'Sun, May to September',v:`${sun.avg.toFixed(1)} h of direct sun a day on average (${sunWord(sun.avg)}), shadiest corner ${sun.min.toFixed(1)} h, out of ${SUN_MAX.toFixed(1)} possible. ${env?'Counts trees, the house and the garage':'Trees not loaded, buildings only'}`});
  rows.push(clash.length?{l:'bad',t:'Clear of other things',v:'Too close to '+clash.join(', ')}:{l:'ok',t:'Clear of other things',v:`${fmtFt(sepD(r))} from the septic system, ${fmtFt(wellD(r))} from the well, out of the wetland buffer`});
  if(sl!=null) rows.push({l:sl<=1.5?'ok':'warn',t:'Ground slope',v:`Falls ${sl.toFixed(1)} ft across the plot (LiDAR)${sl>1.5?'. Level the beds or terrace them':''}`});
  rows.push({l:'info',t:'Layout',v:`${z.name}, 4' x 8' each, long sides north-south so neither side shades the other. Plot ${fmtFt(z.W)} x ${fmtFt(z.D)}, about ${Math.round(ptRect(GARD.u,GARD.v,HOUSE_R))} ft from the house`});
  const ok=!clash.length&&sun.avg>=6; V.className='verdict '+(clash.length?'bad':sun.avg>=8?'ok':'warn');
  V.innerHTML=`<b>${sun.avg.toFixed(1)} hours of sun a day</b><span>${sun.avg>=8?'Full sun: tomatoes, peppers, squash, beans and strawberries will do well here.':sun.avg>=6?'Part sun: good for greens, root crops and herbs. Fruiting crops will be slower.':'Too shady for most vegetables. Try another spot or the sun map.'}${clash.length?' Fix the red check below.':''}</span>`;
  C.innerHTML=rows.map(x=>`<li><span class="chip ${x.l}">${{ok:'OK',warn:'Check',bad:'Fails',info:'Info'}[x.l]}</span><span class="ck">${escH(x.t)}</span><span class="cv">${escH(x.v)}</span></li>`).join(''); }
function gardenRefresh(){ if(GARD.u!=null) gLast={sun:plotSun(plotRect(),false)}; drawGarden(); gardenUI(); saveGard(); if(INSPECT.key==='garden') INSPECT.refresh(); }
let gQueued=null, heatSig='';
const shadeSig=()=>JSON.stringify(GAR)+'|'+(typeof FTREE_CUT==='undefined'?'':FTREE_CUT);
function gardenDirty(){ clearTimeout(gQueued); gQueued=setTimeout(()=>{ if(gardenGrp.visible){ gardenRefresh(); if(GARD.heat&&shadeSig()!==heatSig) buildHeat(); } else HEAT=null; },350); }
const _sr=window.__solarRefresh; window.__solarRefresh=()=>{ _sr&&_sr(); gardenDirty(); };
function whenEnv(f){ if(typeof ENV==='object'&&ENV.ok) return f(); if(window.__p2Ready&&window.__p2Ready.then) window.__p2Ready.then(()=>f()); else f(); }
window.__gardenVis=v=>{ gardenGrp.visible=v; if(!v) return requestRender();
  whenEnv(()=>{ if(GARD.u==null) gardenFind(); gardenRefresh(); if(GARD.heat&&!HEAT) buildHeat(); }); };
window.__gardenHit=e=>{ if(!gardenGrp.visible||!gardenPick) return false; setNdc(e); return ray.intersectObject(gardenPick,false).length>0; };
window.__gardenFocus=()=>{ setTab('plan','garden'); if(GARD.u!=null) flyLocal(GARD.u,GARD.v,1,70); };
INFO.garden={kick:'Plan · vegetable garden',t:()=>`${GSZ[GARD.size].name}, raised`,s:()=>gLast?`${gLast.sun.avg.toFixed(1)} h of sun a day, May to September`:'',
  f:()=>{ if(GARD.u==null||!gLast) return []; const r=plotRect(); return [['Sun',`${gLast.sun.avg.toFixed(1)} h/day (${sunWord(gLast.sun.avg)})`],['Soil','Hinckley loamy sand, acidic, fast-draining'],['To the well',fmtFt(wellD(r))],['To the septic',fmtFt(sepD(r))],['To the house',fmtFt(ptRect(GARD.u,GARD.v,HOUSE_R))]]; },
  note:()=>'Sandy soil: drip line on a timer, 2 to 3 in of mulch, compost every year, and a soil test before any lime.',
  fly:()=>GARD.u==null?null:[GARD.u,GARD.v,1,70], acts:[['Open the garden planner',()=>{ hide(); window.__gardenFocus(); }]]};
// controls
$('g-size').value=GARD.size; $('g-size').addEventListener('change',e=>{ GARD.size=e.target.value; whenEnv(()=>{ gardenFind(); gardenRefresh(); }); });
$('g-best').addEventListener('click',()=>{ const b=$('g-best'); b.disabled=true; b.textContent='Checking the sun across the yard…';
  setTimeout(()=>whenEnv(()=>{ const r=gardenFind(); gardenRefresh(); b.disabled=false; b.textContent=r?'Find the best spot':'No spot passes every check'; if(r) window.__gardenFocus(); }),30); });
$('g-heat').addEventListener('change',e=>{ GARD.heat=e.target.checked; saveGard(); $('g-legend').hidden=!GARD.heat;
  if(GARD.heat){ $('g-legend').querySelector('.gl-note').textContent='Working out the sun map…'; setTimeout(()=>whenEnv(()=>{ buildHeat(); $('g-legend').querySelector('.gl-note').textContent='Hours of direct sun a day, May to September, with leaves on.'; }),30); }
  else if(heatMesh){ heatMesh.visible=false; requestRender(); } });
$('l-ftrees')&&$('l-ftrees').addEventListener('change',()=>{ HEAT=null; gardenDirty(); });
// drag the beds in the view
let gdrag=null;
stage.addEventListener('pointerdown',e=>{ if(e.button!==0||measuring||pinMode||drag||sdrag||!window.__gardenHit(e)) return; const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone());
  gdrag={id:e.pointerId,du:lp.x-GARD.u,dv:lp.z-GARD.v,x:e.clientX,y:e.clientY,moved:false}; controls.enabled=false; e.stopPropagation(); e.preventDefault(); try{ stage.setPointerCapture(e.pointerId); }catch(_){} },true);
addEventListener('pointermove',e=>{ if(!gdrag||e.pointerId!==gdrag.id) return; const p=groundHit(e); if(!p) return; const lp=local.worldToLocal(p.clone());
  const u=Math.round(lp.x-gdrag.du), v=Math.round(lp.z-gdrag.dv); if(u!==GARD.u||v!==GARD.v){ GARD.u=u; GARD.v=v; gdrag.moved=true; gLast={sun:plotSun(plotRect(),true)}; drawGarden(); } });
const gEnd=e=>{ if(!gdrag||e.pointerId!==gdrag.id) return; const tap=!gdrag.moved&&Math.hypot(e.clientX-gdrag.x,e.clientY-gdrag.y)<6, moved=gdrag.moved; gdrag=null; controls.enabled=true; try{ stage.releasePointerCapture(e.pointerId); }catch(_){}
  if(moved) gardenRefresh(); if(tap) INSPECT.show('garden'); };
addEventListener('pointerup',gEnd); addEventListener('pointercancel',gEnd);
window.__gardenRun=cfg=>{ Object.assign(GARD,cfg||{}); if(cfg&&cfg.find) gardenFind(); gardenRefresh(); const r=GARD.u==null?null:plotRect();
  return r?{u:GARD.u,v:GARD.v,sun:gLast.sun,clash:gardenClash(r),slope:plotSlope(r),well:wellD(r),sep:sepD(r),house:ptRect(GARD.u,GARD.v,HOUSE_R),max:SUN_MAX}:null; };
window.__gardenHeat=()=>{ buildHeat(); const H=HEAT.H.filter(x=>x!=null); return {n:H.length,min:Math.min(...H),max:Math.max(...H),full:H.filter(x=>x>=8).length,part:H.filter(x=>x>=6&&x<8).length}; };
gardenUI();

window.__p2=P2; window.__p2Ready=p2Load();

