const REC={mode:'none',one:null};
{ const m=xStore.get('rp-recs','none'); if(['none','all'].includes(m)) REC.mode=m; }
const recIn=new THREE.Group(); local.add(recIn);
const recOut=new THREE.Group(); local.add(recOut); XDR.push(recOut);
const SHUT_COL='#d7262b';
const RCAT={'Heating':['#e8742a','H'],'Water & well':['#1f78d1','W'],'Septic':['#6d8b2f','S'],'Electrical':['#c99700','E'],'Appliance':['#6f7a80','A'],'Structure & roof':['#8a6f5a','R'],'Outdoor':['#3f8a3a','O'],'Other':['#8b5cf6','•']};
const recLook=(c,r)=>c==='shutoffs'?[SHUT_COL,'valve']:(RCAT[r.category]||RCAT.Other);
const FLV={'Basement':'B','1st floor':'1','2nd floor':'2'};
const FBASE={'Basement':()=>BF,'1st floor':()=>0,'2nd floor':()=>9,'Outside':()=>GY};
const recBase=r=>(FBASE[r.floor]||FBASE['1st floor'])();
const recY=r=>recBase(r)+(r.floor==='Outside'?6:5);
const fmtD=d=>{ const t=new Date(d+'T12:00:00'); return isNaN(t)?String(d):t.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); };
const texCache={}, _rv3=new THREE.Vector3();
function iconDraw(x,col,glyph,cx,cy,R){ x.beginPath(); x.arc(cx,cy,R,0,Math.PI*2); x.fillStyle=col; x.fill(); x.lineWidth=Math.max(2,R*0.16); x.strokeStyle='#ffffff'; x.stroke();
  x.fillStyle='#ffffff'; x.strokeStyle='#ffffff';
  if(glyph==='valve'){ const w=R*1.0; x.lineWidth=R*0.2; x.lineCap='round';
    x.beginPath(); x.moveTo(cx-w/2,cy-R*0.34); x.lineTo(cx+w/2,cy-R*0.34); x.stroke();
    x.beginPath(); x.moveTo(cx,cy-R*0.34); x.lineTo(cx,cy+R*0.08); x.stroke();
    x.beginPath(); x.arc(cx,cy+R*0.3,R*0.25,0,Math.PI*2); x.fill(); }
  else { x.font=`700 ${Math.round(R*1.1)}px "Barlow Semi Condensed", Arial, sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.fillText(glyph,cx,cy+R*0.06); } }
function badgeTex(col,glyph){ const k=col+glyph; if(texCache[k]) return texCache[k]; const c=document.createElement('canvas'); c.width=c.height=96; const x=c.getContext('2d');
  x.beginPath(); x.arc(48,48,46,0,Math.PI*2); x.fillStyle='rgba(0,0,0,.5)'; x.fill(); iconDraw(x,col,glyph,48,48,38);
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return texCache[k]=t; }
function pillSprite(text,col,glyph){ const c=document.createElement('canvas'), x=c.getContext('2d'), font='700 40px "Barlow Semi Condensed", Arial, sans-serif'; x.font=font;
  const H=64, r=H/2, W=H+Math.ceil(x.measureText(text).width)+30; c.width=W; c.height=H;
  x.fillStyle='rgba(18,22,20,.86)'; x.beginPath(); x.moveTo(r,0); x.lineTo(W-r,0); x.arc(W-r,r,r,-Math.PI/2,Math.PI/2); x.lineTo(r,H); x.arc(r,r,r,Math.PI/2,Math.PI*1.5); x.closePath(); x.fill();
  iconDraw(x,col,glyph,r,r,r-8); x.font=font; x.fillStyle='#ffffff'; x.textAlign='left'; x.textBaseline='middle'; x.fillText(text,H+4,r+2);
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false})); s.scale.set(1.15*W/H,1.15,1); s.renderOrder=21; return s; }
function recRows(){ const D=BOOK.data, out=[]; BOOK.PLACEABLE.forEach(c=>(D[c]||[]).forEach(r=>{ if(BOOK.hasSpot(r)) out.push({c,r,key:c+'/'+r.id}); })); return out; }
const recWanted=x=>REC.mode==='all'||(REC.mode==='shutoffs'&&x.c==='shutoffs')||REC.one===x.key;
const recOf=key=>{ const i=String(key||'').indexOf('/'); if(i<0) return null; const c=key.slice(0,i), id=key.slice(i+1), r=(BOOK.data[c]||[]).find(x=>x.id===id); return r?{c,id,r}:null; };
function recBuild(){ disposeGrp(recIn); disposeGrp(recOut); dropHot('rec');
  const vis=()=>!WALKING;
  recRows().filter(recWanted).forEach(x=>{ const r=x.r, u=+r.u, v=+r.v, out=r.floor==='Outside', y0=recBase(r), y=recY(r), [col,gl]=recLook(x.c,r), name=BOOK.recTitle(x.c,r);
    const g=new THREE.Group(); g.position.set(u,0,v); g.userData.fl=r.floor; g.userData.key=x.key; (out?recOut:recIn).add(g);
    const cc=new THREE.Color(col);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,y-y0,6),new THREE.MeshBasicMaterial({color:cc})); stem.position.y=(y+y0)/2; g.add(stem);
    const dot=new THREE.Mesh(new THREE.CircleGeometry(0.6,20),new THREE.MeshBasicMaterial({color:cc,transparent:true,opacity:0.85,depthWrite:false,side:THREE.DoubleSide})); dot.rotation.x=-Math.PI/2; dot.position.y=y0+0.07; g.add(dot);
    const b=new THREE.Sprite(new THREE.SpriteMaterial({map:badgeTex(col,gl),transparent:true,depthTest:false,depthWrite:false})); b.position.y=y; b.renderOrder=19; b.userData.recBadge=true; b.userData.key=x.key; g.add(b);
    const s=sprite(name,{h:x.c==='shutoffs'?3.6:3,size:44,weight:700,color:x.c==='shutoffs'?'#ffd3d1':'#ffffff',pri:x.c==='shutoffs'?8:5}); s.position.y=y+2.2; s.material.depthTest=false; s.renderOrder=20; s.userData.small=true; g.add(s); labelSprites.push(s);
    const pl=pillSprite(name,col,gl); pl.position.y=y0+(out?6.2:5.4); pl.visible=WALKING; pl.userData.recPill=true; g.add(pl);
    const h=hotCyl('rec',u,v,1.7,y-2,y+2,vis); h.userData.id=x.key; h.userData.dyn='rec'; h.userData.y0=h.position.y; g.userData.hot=h; });
  recPlaceY(); recScale(); requestRender(); }
function recPlaceY(){ const dy=f2.position.y-9; recIn.children.forEach(g=>{ if(g.userData.fl!=='2nd floor') return; g.position.y=dy; const h=g.userData.hot; if(h){ h.position.y=h.userData.y0+dy; h.userData.py0=undefined; h.userData.drV=undefined; } }); }
function recScale(){ const d=WALKING?60:camera.position.distanceTo(controls.target), ls=Math.max(0.3,d/320), bs=Math.min(6.5,Math.max(1.7,3.2*ls));
  [recIn,recOut].forEach(G=>G.children.forEach(g=>{ let b=null;
    g.children.forEach(c=>{ if(c.userData.recBadge){ b=c; c.visible=!WALKING; c.scale.set(bs,bs,1); }
      else if(c.userData.recPill){ c.visible=WALKING; if(WALKING){ c.getWorldPosition(_rv3); const h=Math.max(0.28,Math.min(1.15,camera.position.distanceTo(_rv3)*0.045)), a=c.userData.asp||(c.userData.asp=c.scale.x/c.scale.y); c.scale.set(h*a,h,1); } } });
    if(b) g.children.forEach(c=>{ if(c.isSprite&&!c.userData.recBadge&&!c.userData.recPill) c.position.y=b.position.y+bs*0.5+c.scale.y*0.6; }); })); }
{ const _dc=declutter; declutter=function(d){ _dc(d); if(recIn.children.length||recOut.children.length) recScale(); }; }
{ const _lay=layout; layout=function(){ _lay(); recPlaceY(); }; }
function recMode(m,one){ REC.mode=m; REC.one=one||null; xStore.set('rp-recs',m==='all'?'all':'none'); const el=$('l-recs'); if(el) el.checked=m!=='none'; recBuild(); }
$('l-recs').checked=REC.mode!=='none';
$('l-recs').addEventListener('change',e=>{ REC.mode=e.target.checked?'all':'none'; REC.one=null; xStore.set('rp-recs',REC.mode); recBuild(); INSPECT.revalidate(); });
BASE['l-recs']=0; PRESETS.util.on['l-recs']=1; PRESETS.util.note='Well, septic, buried lines, driveway, your map pins and home book spots. Trees hidden.';
// tap a badge (or its pick volume) before anything else in the model
{ const _xp=window.__xPick; window.__xPick=e=>{ if(!WALKING&&(recIn.children.length||recOut.children.length)){ setNdc(e);
    const badges=[]; [recIn,recOut].forEach(G=>G.children.forEach(g=>g.children.forEach(c=>{ if(c.userData.recBadge&&c.visible) badges.push(c); })));
    let h=ray.intersectObjects(badges,false)[0]; if(h) return {k:'rec',id:h.object.userData.key};
    h=ray.intersectObjects(hotGrp.children.filter(m=>m.userData.dyn==='rec'),false)[0]; if(h) return {k:'rec',id:h.object.userData.id}; }
  return _xp?_xp(e):null; }; }

// ---- the card for a placed record ----
const relRow=(c,r,sub,extra)=>`<div class="relrow" role="button" tabindex="0" data-c="${c}" data-id="${escH(r.id)}"><span class="t">${escH(BOOK.recTitle(c,r))}${sub?`<small>${sub}</small>`:''}</span>${extra||''}</div>`;
const spotRow=(c,r,sub)=>`<div class="relrow" role="button" tabindex="0" data-rec="${c}/${escH(r.id)}"><span class="t">${escH(BOOK.recTitle(c,r))}<small>${escH(sub||'')}</small></span></div>`;
function recRelHTML(key){ const x=recOf(key); if(!x) return ''; const r=x.r, out=[], cw=BOOK.canWrite, D=BOOK.data;
  if(x.c==='shutoffs'&&Array.isArray(r.for)&&r.for.length){ const rows=r.for.map(id=>(D.systems||[]).find(s=>s.id===id)).filter(Boolean);
    if(rows.length) out.push(`<div><h4>Shuts off</h4><div class="rel">${rows.map(s=>BOOK.hasSpot(s)?spotRow('systems',s,s.floor):relRow('systems',s,escH(s.location||''))).join('')}</div></div>`); }
  if(x.c==='systems') BOOK.backRefs(r.id).forEach(g=>out.push(`<div><h4>${escH(g.t)}</h4><div class="rel">${g.rows.map(rr=>{
      if(g.c==='maint'){ const d=BOOK.dueInfo(rr); return relRow('maint',rr,`<span class="due-chip ${d.cls}">${escH(d.txt)}</span>`,cw?`<button class="done" data-done="${escH(rr.id)}">Done</button>`:''); }
      if(g.c==='shutoffs') return BOOK.hasSpot(rr)?spotRow('shutoffs',rr,rr.how||rr.location):relRow('shutoffs',rr,escH(rr.location||rr.how||''));
      if(g.c==='docs') return relRow('docs',rr,escH(rr.kind||''));
      return relRow(g.c,rr,''); }).join('')}</div></div>`));
  const L=BOOK.linksHTML(r.links); if(L) out.push(`<div><h4>Links</h4>${L.replace('class="rec-links"','class="ilinks"')}</div>`);
  const F=(r.files||[]).slice(0,6); if(F.length) out.push(`<div><h4>Photos &amp; files</h4><div class="ithumbs">${F.map(f=>{ const u='/_blob/'+encodeURIComponent(f.id), img=/^image\//.test(f.type||''); return `<a href="${u}" target="_blank" rel="noopener">${img?`<img src="${u}" alt="${escH(f.name)}" loading="lazy">`:''}<span>${escH(f.name||'file')}</span></a>`; }).join('')}</div></div>`);
  return out.join(''); }
INFO.rec={
  kick:key=>{ const x=recOf(key); if(!x) return 'Home book'; return x.c==='shutoffs'?'Shutoff or key spot':'Systems & appliances'+(x.r.category?' · '+x.r.category:''); },
  t:key=>{ const x=recOf(key); return x?BOOK.recTitle(x.c,x.r):'Not found'; },
  s:key=>{ const x=recOf(key); return x?[x.r.floor,x.r.location].filter(Boolean).join(' · '):'This record was moved or deleted.'; },
  f:key=>{ const x=recOf(key); if(!x) return []; const r=x.r, f=[];
    if(x.c==='systems'){ [['make','Make'],['model','Model'],['serial','Serial']].forEach(([k,l])=>{ if(r[k]) f.push([l,r[k]]); }); if(r.installed) f.push(['Installed',fmtD(r.installed)]); if(r.warranty) f.push(['Warranty until',fmtD(r.warranty)]); if(r.parts) f.push(['Filters & parts',r.parts]); }
    f.push(['How sure of the spot',r.ps||'Not set']); return f; },
  note:key=>{ const x=recOf(key); if(!x) return ''; return x.c==='shutoffs'?(x.r.how||''):(x.r.notes||''); },
  html:key=>recRelHTML(key),
  fly:key=>{ const x=recOf(key); if(!x||!BOOK.hasSpot(x.r)) return null; return [+x.r.u,+x.r.v,recBase(x.r)+2,x.r.floor==='Outside'?60:42]; },
  acts:key=>{ const a=[['Walk here',()=>{ const x=recOf(selId); if(x) walkToRec(x.r,x.c); }],['Open in home book',()=>{ const x=recOf(selId); if(x) BOOK.focus(x.c,x.id); }]];
    if(BOOK.canWrite) a.push(['Move',()=>{ const x=recOf(selId); if(!x) return; recPlace(x.r.floor||BOOK.guessFloor(x.r),p=>BOOK.update(x.c,x.id,p).then(()=>recShow(x.c,x.id)).catch(()=>alert('Could not save the spot.'))); }]);
    return a; }};
LAYER_OF.rec=[];
// stand a few feet from it, on its floor, looking at it
function walkToRec(r,c){ if(!BOOK.hasSpot(r)) return; const u=+r.u, v=+r.v;
  if(c){ const key=c+'/'+r.id; if(!recWanted({c,key})){ REC.one=key; recBuild(); } }
  if(r.floor==='Outside'||!FLV[r.floor]){ walkToLocal(u,v,40,3); return; }
  const lv=FLV[r.floor], R=(ROOMS[lv]||[]).find(q=>u>=q[1]-0.3&&u<=q[2]+0.3&&v>=q[3]-0.3&&v<=q[4]+0.3);
  const cu=R?(R[1]+R[2])/2:19, cv=R?(R[3]+R[4])/2:12.17; let du=cu-u, dv=cv-v, L=Math.hypot(du,dv); if(L<0.8){ du=1; dv=0; L=1; }
  // a clear spot 3.5 to 5.5 ft away, inside the room and away from other equipment
  const others=recRows().filter(x=>x.r.floor===r.floor&&x.r!==r).map(x=>[+x.r.u,+x.r.v]), a0=Math.atan2(dv,du), box=R||[0,0,0.7,37.3,0.7,23.6];
  let su=u+du/L*Math.min(4.5,L*0.7), sv=v+dv/L*Math.min(4.5,L*0.7), k=Math.hypot(su-u,sv-v);
  if(!WALKING) walkCollect(); local.updateMatrixWorld(true);
  const FB=lv==='B'?BF:lv==='2'?f2.position.y:0, objs=(WK.cands||[]).map(c=>c.o), rc=new THREE.Raycaster(); rc.layers.enableAll();
  const clear=(pu,pv)=>{ const a=toW(pu,FB+eyeH(),pv), b=toW(u,FB+3,v), d=b.clone().sub(a), Ld=d.length(); rc.set(a,d.normalize()); rc.near=0; rc.far=Math.max(0.1,Ld-2); if(rc.intersectObjects(objs,false).length) return false;
    for(const t of [0,Math.PI/2,Math.PI,-Math.PI/2]){ rc.set(toW(pu,FB+3,pv),toW(pu+Math.cos(t),FB+3,pv+Math.sin(t)).sub(toW(pu,FB+3,pv)).normalize()); rc.far=1.3; if(rc.intersectObjects(objs,false).length) return false; } return true; };
  search: for(const pass of [1,0]) for(const d of [5.5,4.5,3.5]) for(const da of [0,0.45,-0.45,0.9,-0.9,1.4,-1.4,2.1,-2.1,Math.PI]){ const a=a0+da, pu=u+Math.cos(a)*d, pv=v+Math.sin(a)*d;
    if(pu<box[1]+1||pu>box[2]-1||pv<box[3]+1||pv>box[4]-1) continue; if(others.some(([ou,ov])=>Math.hypot(ou-pu,ov-pv)<2.3)) continue; if(pass&&!clear(pu,pv)) continue; su=pu; sv=pv; k=d; break search; }
  const place=()=>{ needFloor(lv); wPlace(su,sv,u-su,v-sv,lv); WK.pitch=Math.max(-0.6,Math.atan2(3.4-eyeH(),k)); WK.dirty=true; requestRender(); };
  if(WALKING) blink(place); else { hide(); walkEnter(lv==='B'?'utility':lv==='2'?'hall2':'entry'); place(); } }
// tap a spot on the right floor; layers come back the way they were afterwards
function recPlace(floor,done,end){ if(!needWrite()){ if(end) end(false); return; } if(WALKING) walkExit(true);
  const fl=BOOK.FLOORS.includes(floor)?floor:'1st floor', lv=FLV[fl], saved={}; ['l-base','l-f1','l-f2','l-roof'].forEach(id=>saved[id]=$(id).checked);
  $('hbook').hidden=true; hide();
  if(lv){ wifiFloorLayers(lv); local.updateMatrixWorld(true); const t=local.localToWorld(new THREE.Vector3(19,lv==='B'?BF:lv==='2'?f2.position.y:0,12.17)), d=camera.position.clone().sub(controls.target);
    let fx=d.x, fz=d.z, fd=Math.hypot(fx,fz); if(fd<1){ fx=0.6; fz=0.8; fd=1; } VIEWS._rp={pos:[t.x+fx/fd*16,t.y+66,t.z+fz/fd*16],tgt:[t.x,t.y,t.z]}; go('_rp'); }
  else if(camera.position.distanceTo(controls.target)>500) go('lot');
  placeStart('point',{prompt:`Tap the spot on the ${fl==='Outside'?'ground':fl.toLowerCase()}`,color:0xd7262b,y:lv==='B'?BF:lv==='2'?f2.position.y:lv==='1'?0:null,
    done:p=>done({u:p[0],v:p[1],floor:fl}),end:ok=>{ if(lv) Object.entries(saved).forEach(([id,v])=>setLayer(id,v)); if(end) end(ok); }}); }
window.__recPlace=recPlace;
function recShow(c,id,tries){ const r=(BOOK.data[c]||[]).find(x=>x.id===id);
  if(!r||!BOOK.hasSpot(r)){ if((tries||0)<12){ setTimeout(()=>recShow(c,id,(tries||0)+1),200); return; } if(r) BOOK.focus(c,id); return; }
  const key=c+'/'+id; if(!recWanted({c,key})){ REC.one=key; recBuild(); }
  if(WALKING) walkExit(true); const lv=FLV[r.floor]; if(lv) wifiFloorLayers(lv);
  show('rec',{id:key,fly:true}); }
{ const _bs=window.__bookShow; window.__bookShow=(c,id)=>{ if(BOOK.PLACEABLE.includes(c)){ recShow(c,id); return; } if(_bs) _bs(c,id); }; }
document.addEventListener('click',e=>{
  const pl=e.target.closest('[data-placerec]'); if(pl){ const x=recOf(pl.dataset.placerec)||(()=>{ const [c,id]=pl.dataset.placerec.split('/'); const r=(BOOK.data[c]||[]).find(q=>q.id===id); return r?{c,id,r}:null; })(); if(!x) return;
    recPlace(x.r.floor||BOOK.guessFloor(x.r),p=>BOOK.update(x.c,x.id,p).then(()=>recShow(x.c,x.id)).catch(()=>alert('Could not save the spot.'))); return; }
  const w=e.target.closest('[data-walkrec]'); if(w){ const x=recOf(w.dataset.walkrec); if(x) walkToRec(x.r,x.c); return; }
  const rr=e.target.closest('.relrow[data-rec]'); if(rr){ const x=recOf(rr.dataset.rec); if(x) recShow(x.c,x.id); return; }
  const rb=e.target.closest('.relrow[data-recbook]'); if(rb){ const [c,id]=rb.dataset.recbook.split('/'); BOOK.focus(c,id); } });
{ const _rv=INSPECT.revalidate; INSPECT.revalidate=function(){ if(INSPECT.key==='emerg') return; _rv(); }; }
{ const _ol=outline; outline=function(k,id){ if(k==='rec'){ const x=recOf(id); if(!x||x.r.floor!=='Outside'){ disposeGrp(selGrp); fill.material.opacity=0.07; requestRender(); return; } } _ol(k,id); }; }

