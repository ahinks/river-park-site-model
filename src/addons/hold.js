/* ===== x/hold.js (Hold the House easter egg; source addons/hold-src.js) ===== */
;(function(){
/* 12/15/26 HOLD THE HOUSE: a hidden wave survival easter egg.
   Lore: something climbed up out of the old Lake Hitchcock clay under the yard. Board the windows, keep the lights on, last till dawn.
   Find it: knock three times on the front door while walking, search "hold the house" (or "zombies"), or open the link with #hold-the-house.
   Plays in first person walk mode at true scale on the real floor plan: 7 windows, the front door and the porch door can be boarded.
   Walkers rise out of the ground in the yard, path around the house on a half foot grid, tear boards off and climb in.
   Tap or click a walker to fire where you tap (Space fires at the crosshair). Hold F (or the Fix button) at an opening to board it up.
   Four stations sell upgrades for points: workbench (kitchen), lumber pile (front entry), first aid (living room), floodlights (porch).
   Uses RP.WK, RP.HS, RP.walkEnter/walkExit (bridge) and window.__wTapHook (walk tap hook in the main script).
   Everything here is original: names, enemies, tools, stations and sounds are made for this house. */
RPX.ready(RP=>{
const T=RP.THREE, $=id=>document.getElementById(id), LS=RPX.LS;
if(!RP.WK||!RP.walkEnter||!RP.HS) return;
const local=RP.local, cam=RP.camera, WK=RP.WK;
const COARSE=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const INF=1e9;

/* ---------- openings on the 1st floor (house frame feet: u along the house, v front to back, front wall at v 24.34) ---------- */
const BARS=[
 {n:'Kitchen window',     a:[7.354,0],     b:[11.005,0.529], nn:[0,-1], sill:3},
 {n:'Back hall window',   a:[18.413,0],    b:[21.64,0.529],  nn:[0,-1], sill:3},
 {n:'Back corner window', a:[28.677,0],    b:[32.487,0.529], nn:[0,-1], sill:3},
 {n:'North window',       a:[37.566,3.862],b:[38.095,7.037], nn:[1,0],  sill:3},
 {n:'North front window', a:[37.566,17.778],b:[38.095,20.952],nn:[1,0], sill:3},
 {n:'Dining window',      a:[0,16.032],    b:[0.529,19.259], nn:[-1,0], sill:3},
 {n:'Picture window',     a:[2.857,23.862],b:[12.011,24.392],nn:[0,1],  sill:3},
 {n:'Living room window', a:[25.503,23.862],b:[35.132,24.392],nn:[0,1], sill:3},
 {n:'Front door',         a:[17.302,23.862],b:[20.423,24.392],nn:[0,1], sill:0},
 {n:'Porch door',         a:[0,3.968],     b:[0.529,10.106], nn:[-1,0], sill:0}];
BARS.forEach(B=>{ B.alongU=B.nn[0]===0; B.face=B.alongU?(B.nn[1]<0?B.a[1]:B.b[1]):(B.nn[0]<0?B.a[0]:B.b[0]);
  B.cu=(B.a[0]+B.b[0])/2; B.cv=(B.a[1]+B.b[1])/2; if(B.alongU) B.cv=B.face; else B.cu=B.face;
  B.out=[B.cu+B.nn[0]*2.2,B.cv+B.nn[1]*2.2]; B.inn=[B.cu-B.nn[0]*2.4,B.cv-B.nn[1]*2.4]; B.w=B.alongU?B.b[0]-B.a[0]:B.b[1]-B.a[1]; });
const MAXB=6;

/* ---------- nav grid: half foot cells around the house and the yard ---------- */
const CS=0.5, U0=-50, V0=-90, NU=280, NV=330, NC=NU*NV;
const cell=(u,v)=>{ const i=Math.floor((u-U0)/CS), j=Math.floor((v-V0)/CS); return (i<0||j<0||i>=NU||j>=NV)?-1:j*NU+i; };
const cu_=c=>U0+((c%NU)+0.5)*CS, cv_=c=>V0+(Math.floor(c/NU)+0.5)*CS;
let WALL=null, BID=null, GROUND=null, OBH=null, TREEC=[];   // WALL: 1 house wall, 2 yard obstacle, 3 tree trunk; OBH: obstacle height
const onDeck=(u,v)=>u>-3&&u<9.8&&v>-12.2&&v<-0.1;
const inHouse=(u,v)=>(u>-0.1&&u<38.15&&v>-0.1&&v<24.45)||(u>-16.1&&u<0.3&&v>-2.95&&v<12.6)||(u>37.9&&u<40&&v>9.5&&v<15.1);
function pip(pt,poly){ let c=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const a=poly[i],b=poly[j]; if(((a[1]>pt[1])!==(b[1]>pt[1]))&&(pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
function markSeg(a,b,th){ const L=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(L/0.15);
  for(let k=0;k<=n;k++){ const u=a[0]+(b[0]-a[0])*k/n, v=a[1]+(b[1]-a[1])*k/n; for(let du=-th;du<=th;du+=0.2) for(let dv=-th;dv<=th;dv+=0.2){ const c=cell(u+du,v+dv); if(c>=0) WALL[c]=1; } } }
function markRect(u0,u1,v0,v1,h){ for(let u=u0;u<=u1;u+=0.25) for(let v=v0;v<=v1;v+=0.25){ const c=cell(u,v); if(c>=0&&!WALL[c]&&BID[c]<0){ WALL[c]=2; OBH[c]=h; } } }
function markDisc(cu,cv,rad,h,k){ for(let u=cu-rad;u<=cu+rad;u+=0.25) for(let v=cv-rad;v<=cv+rad;v+=0.25){ if((u-cu)**2+(v-cv)**2>rad*rad) continue; const c=cell(u,v); if(c>=0&&!WALL[c]&&BID[c]<0){ WALL[c]=k||2; OBH[c]=h; if(k===3) TREEC.push(c); } } }
function buildGrid(){ if(WALL) return; WALL=new Uint8Array(NC); BID=new Int8Array(NC).fill(-1); GROUND=new Float32Array(NC).fill(NaN); OBH=new Float32Array(NC);
  const H=RP.HS.fp1;
  H.walls.forEach(w=>{ const P=w.outer; let mnu=1e9,mxu=-1e9,mnv=1e9,mxv=-1e9; P.forEach(p=>{ mnu=Math.min(mnu,p[0]); mxu=Math.max(mxu,p[0]); mnv=Math.min(mnv,p[1]); mxv=Math.max(mxv,p[1]); });
    for(let u=mnu-0.3;u<=mxu+0.3;u+=CS) for(let v=mnv-0.3;v<=mxv+0.3;v+=CS){ const c=cell(u,v); if(c<0) continue; const pu=cu_(c), pv=cv_(c);
      if(pip([pu,pv],P)||pip([pu+0.2,pv],P)||pip([pu-0.2,pv],P)||pip([pu,pv+0.2],P)||pip([pu,pv-0.2],P)) WALL[c]=1; } });
  // porch knee walls, with the two screen doors open
  const P=RP.HS.porch, pu0=P.a[0], pv0=P.a[1], pv1=P.b[1];
  markSeg([pu0,pv0],[pu0,pv1],0.2); markSeg([pu0,pv1],[-15.3,pv1],0.2); markSeg([-11.7,pv1],[0,pv1],0.2); markSeg([pu0,pv0],[-4.6,pv0],0.2); markSeg([-0.55,pv0],[0,pv0],0.2);
  // openings: their cells belong to a barrier (passable only when every board is gone)
  BARS.forEach((B,k)=>{ const [a0,a1]=B.alongU?[B.a[0]+0.05,B.b[0]-0.05]:[B.a[1]+0.05,B.b[1]-0.05];
    for(let s=a0;s<=a1;s+=0.2) for(let d=-0.75;d<=0.75;d+=0.2){ const u=B.alongU?s:B.face+d, v=B.alongU?B.face+d:s, c=cell(u,v); if(c>=0){ WALL[c]=0; BID[c]=k; } } });
  // the yard: pool and its raised deck, the shed, the back deck's rails (positions from the main model)
  markDisc(46.9,-34.6,14.8,3.0); markRect(40.5,59.5,-24,-9.5,2.9); markRect(33.5,44.1,-82.7,-66.1,8.5);
  markRect(-3,9.8,-12.25,-11.85,4.2); markRect(9.45,9.85,-12.2,-0.1,4.2); markRect(-3.05,-2.65,-12.2,-2.86,4.2);
  // stations stand on furniture: blocked for walkers
  STN.forEach(s=>{ for(let du=-0.8;du<=0.8;du+=0.4) for(let dv=-0.8;dv<=0.8;dv+=0.4){ const c=cell(s.u+du,s.v+dv); if(c>=0&&BID[c]<0) WALL[c]=1; } });
}
const tmpV=new T.Vector3();
function groundY(u,v){ const c=cell(u,v); if(c<0) return 0; let g=GROUND[c]; if(g===g) return g;
  if(inHouse(cu_(c),cv_(c))) g=0; else if(onDeck(cu_(c),cv_(c))) g=1.2; else { local.updateMatrixWorld(); tmpV.set(cu_(c),0,cv_(c)); local.localToWorld(tmpV); const h=RP.TH(tmpV.x,tmpV.z); tmpV.y=h; local.worldToLocal(tmpV); g=Number.isFinite(tmpV.y)?tmpV.y:-1; }
  GROUND[c]=g; return g; }
const pass=c=>c>=0&&!WALL[c]&&(BID[c]<0||G.boards[BID[c]]===0);
const passStatic=c=>c>=0&&!WALL[c]&&BID[c]<0;
const Q=new Int32Array(NC);
function bfs(dist,src,ok){ dist.fill(INF); if(src<0) return; let h=0,t=0; dist[src]=0; Q[t++]=src;
  while(h<t){ const c=Q[h++], d=dist[c]+1, i=c%NU;
    if(i>0&&dist[c-1]>d&&ok(c-1)){ dist[c-1]=d; Q[t++]=c-1; } if(i<NU-1&&dist[c+1]>d&&ok(c+1)){ dist[c+1]=d; Q[t++]=c+1; }
    if(c>=NU&&dist[c-NU]>d&&ok(c-NU)){ dist[c-NU]=d; Q[t++]=c-NU; } if(c<NC-NU&&dist[c+NU]>d&&ok(c+NU)){ dist[c+NU]=d; Q[t++]=c+NU; } } }
let BF=null; const PF=new Float32Array(NC);
function markTrees(){ TREEC.forEach(c=>{ if(WALL[c]===3){ WALL[c]=0; OBH[c]=0; } }); TREEC=[]; if(!RP.treeGrp||!RP.treeGrp.visible) return; local.updateMatrixWorld();
  (RP.TREES||[]).forEach(t=>{ if(t.cut) return; tmpV.set(t.x,0,t.z); local.worldToLocal(tmpV); if(tmpV.x<U0||tmpV.x>U0+NU*CS||tmpV.z<V0||tmpV.z>V0+NV*CS) return;
    const rad=Math.max(0.35,Math.min(1.4,t.h/70))*1.25+(t.ev&&t.h<30?Math.min(2.5,t.r*0.5):0); markDisc(tmpV.x,tmpV.z,rad+0.3,t.h,3); }); }
function barrierFields(){ BF=BARS.map((B,k)=>{ const d=(BF&&BF[k])||new Float32Array(NC); bfs(d,nearFree(cell(B.out[0],B.out[1]),passStatic),passStatic); return d; }); }
function nearFree(c,ok){ if(c<0) return -1; if(ok(c)) return c; for(let r=1;r<8;r++) for(let dj=-r;dj<=r;dj++) for(let di=-r;di<=r;di++){ const n=c+dj*NU+di; if(n>=0&&n<NC&&ok(n)) return n; } return -1; }
// steer: the lowest neighbour (8 way) of a distance field
function steer(F,u,v){ const c=cell(u,v); if(c<0) return null; let best=F[c], bu=0, bv=0; const i=c%NU;
  for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++){ if(!di&&!dj) continue; if((i===0&&di<0)||(i===NU-1&&di>0)) continue; const n=c+dj*NU+di; if(n<0||n>=NC) continue;
    if(di&&dj&&(F[c+di]>=INF||F[c+dj*NU]>=INF)) continue; const f=F[n]+(di&&dj?0.41:0); if(f<best){ best=f; bu=cu_(n)-u; bv=cv_(n)-v; } }
  const l=Math.hypot(bu,bv); return l>1e-4?[bu/l,bv/l]:null; }

/* ---------- stations ---------- */
const STN=[
 {k:'bench',n:'Workbench',u:10.5,v:4.2,col:'#f2c14e'},
 {k:'lumber',n:'Lumber pile',u:22.4,v:21.9,col:'#d9a066'},
 {k:'aid',n:'First aid',u:31,v:15.5,col:'#ff7a7a'},
 {k:'flood',n:'Floodlights',u:-4.5,v:9.6,col:'#9fd8ff'}];
const TOOLS=[
 {n:'Framing nailer',dmg:34,rate:0.26,mag:14,rel:1.6,auto:false,pierce:1},
 {n:'Coil nailer',dmg:42,rate:0.16,mag:36,rel:1.9,auto:true,pierce:1,cost:750},
 {n:'Brad storm',dmg:58,rate:0.09,mag:60,rel:2.0,auto:true,pierce:1,cost:2000},
 {n:'Spike driver',dmg:140,rate:0.22,mag:24,rel:1.7,auto:true,pierce:3,cost:4500}];
function offer(s){ if(s.k==='bench'){ const t=TOOLS[G.tier+1]; return t?{t:`Upgrade to ${t.n}`,c:t.cost}:null; }
  if(s.k==='lumber'){ if(!G.fast) return {t:'Quick hands: board up twice as fast',c:500}; if(!G.oak) return {t:'Oak boards: each takes two pulls',c:1000}; return null; }
  if(s.k==='aid'){ if(!G.coat) return {t:'Barn coat: 160 health',c:1500}; return {t:'Patch up to full',c:150,re:1}; }
  if(s.k==='flood'){ return G.flood?null:{t:'Floodlights: walkers near the house slow down and take more damage',c:1250}; } }
function buy(s){ const o=offer(s); if(!o) return; if(G.pts<o.c){ snd('deny'); flash(`Need ${o.c-G.pts} more points`); return; } if(o.re&&G.hp>=G.maxhp){ flash('Already at full health'); return; }
  G.pts-=o.c; snd('buy'); hap('on');
  if(s.k==='bench'){ G.tier++; G.ammo=TOOLS[G.tier].mag; G.rel=0; flash(TOOLS[G.tier].n+' ready'); }
  if(s.k==='lumber'){ if(!G.fast) G.fast=true; else G.oak=true; flash('Done'); }
  if(s.k==='aid'){ if(!G.coat){ G.coat=true; G.maxhp=160; } G.hp=G.maxhp; flash('Patched up'); }
  if(s.k==='flood'){ G.flood=true; floodOn(true); flash('Floodlights on'); }
  hud(true); }

/* ---------- state ---------- */
const G={on:false,boards:new Array(BARS.length).fill(MAXB)};
function reset(){ Object.assign(G,{on:true,night:0,pts:500,kills:0,heads:0,fixed:0,hp:100,maxhp:100,hurtT:0,tier:0,ammo:TOOLS[0].mag,rel:0,cool:0,fast:false,oak:false,coat:false,flood:false,
  toSpawn:0,spawnT:0,alive:0,inter:4,down:false,coffee:0,away:0,fixT:0,pfT:0,fireHeld:false,started:performance.now(),earned:0});
  G.boards=new Array(BARS.length).fill(MAXB); G.pull=new Array(BARS.length).fill(0); }

/* ---------- 3D: groups, boards, walkers ---------- */
const root=new T.Group(); root.name='hold'; root.visible=false; local.add(root);
const boardMat=[0xb08d5a,0x9c7a4b,0xc29d68].map(c=>new T.MeshLambertMaterial({color:c}));
const oakMat=new T.MeshLambertMaterial({color:0x7a5532});
const boardM=[];   // boardM[k][i]
function buildBoards(){ if(boardM.length) return; BARS.forEach((B,k)=>{ const row=[], top=B.sill?6.4:6.2, bot=B.sill?B.sill+0.45:0.7;
  for(let i=0;i<MAXB;i++){ const w=B.w+0.9+Math.random()*0.4, g=B.alongU?new T.BoxGeometry(w,0.48,0.12):new T.BoxGeometry(0.12,0.48,w);
    const m=new T.Mesh(g,boardMat[i%3]); const y=bot+(top-bot)*(i+0.5)/MAXB, off=0.34+(i%2)*0.05;
    m.position.set(B.cu+B.nn[0]*off,y,B.cv+B.nn[1]*off); const r=(Math.random()-0.5)*0.32; if(B.alongU) m.rotation.z=r; else m.rotation.x=r;
    m.userData.home={p:m.position.clone(),r:m.rotation.clone()}; root.add(m); row.push(m); } boardM.push(row); }); }
function boardShow(k,i,on,anim){ const m=boardM[k][i], h=m.userData.home; m.userData.fly=null;
  if(on){ m.visible=true; m.position.copy(h.p); m.rotation.copy(h.r); m.material=G.oak?oakMat:boardMat[i%3]; m.scale.setScalar(anim?0.01:1); m.userData.pop=anim?performance.now():0; }
  else if(anim){ const B=BARS[k]; m.userData.fly={t0:performance.now(),vu:B.nn[0]*(5+Math.random()*4)+(Math.random()-0.5)*3,vv:B.nn[1]*(5+Math.random()*4)+(Math.random()-0.5)*3,vy:4+Math.random()*3,sp:(Math.random()-0.5)*14}; }
  else m.visible=false; }
function syncBoards(){ BARS.forEach((B,k)=>{ for(let i=0;i<MAXB;i++) boardShow(k,i,i<G.boards[k],false); }); glassSync(); }
// window glass of a fully opened barrier disappears (you can climb out too)
let GLASS=null;
function findGlass(){ if(GLASS) return; GLASS=BARS.map(()=>[]); local.updateMatrixWorld(true); const bx=new T.Box3(), c=new T.Vector3();
  RP.f1.traverse(o=>{ if(!o.isMesh||!o.material||o.material.color==null) return; const h=o.material.color.getHex(), near_=(a,b)=>Math.abs(a-b)<=3; if(!(near_(h>>16,0x4b)&&near_((h>>8)&255,0x63)&&near_(h&255,0x73))) return;
    bx.setFromObject(o); bx.getCenter(c); local.worldToLocal(c); BARS.forEach((B,k)=>{ if(B.sill&&c.x>B.a[0]-0.6&&c.x<B.b[0]+0.6&&c.z>B.a[1]-0.6&&c.z<B.b[1]+0.6) GLASS[k].push(o); }); }); }
function glassSync(){ if(!GLASS) return; GLASS.forEach((L,k)=>L.forEach(o=>o.visible=!G.on||G.boards[k]>0)); }

// walkers: a few shared boxes, two materials each so hits can flash
const GEO={torso:new T.BoxGeometry(1.25,1.9,0.72),head:new T.BoxGeometry(0.78,0.86,0.78),arm:new T.BoxGeometry(0.34,2.15,0.34),leg:new T.BoxGeometry(0.46,2.5,0.5),eye:new T.BoxGeometry(0.16,0.08,0.05),jaw:new T.BoxGeometry(0.6,0.18,0.5)};
[GEO.arm,GEO.leg].forEach(g=>g.translate(0,-1.05,0)); GEO.torso.translate(0,0.95,0); GEO.head.translate(0,0.43,0);
const eyeMat=new T.MeshBasicMaterial({color:0xffc34d});
const SKIN=[0x7f8b6c,0x8d8f74,0x6f7a63,0x94896f], CLOTH=[0x3d4636,0x4b3b2e,0x2f3a44,0x55463a,0x3b3b3b];
const Z=[];
function makeWalker(kind){ const s=kind==='brute'?1.45:kind==='runner'?0.95:0.92+Math.random()*0.16;
  const skin=new T.MeshLambertMaterial({color:SKIN[Math.random()*SKIN.length|0]}), cloth=new T.MeshLambertMaterial({color:kind==='brute'?0x5b4630:CLOTH[Math.random()*CLOTH.length|0]}),
    clay=new T.MeshLambertMaterial({color:0x8a7356});
  const g=new T.Group(), hips=new T.Group(); hips.position.y=2.5; g.add(hips);
  const torso=new T.Mesh(GEO.torso,cloth); hips.add(torso);
  const neck=new T.Group(); neck.position.set(0,1.9,0.05); torso.add(neck); const head=new T.Mesh(GEO.head,skin); neck.add(head);
  const jaw=new T.Mesh(GEO.jaw,skin); jaw.position.set(0,-0.02,0.16); neck.add(jaw);
  [-0.18,0.18].forEach(x=>{ const e=new T.Mesh(GEO.eye,eyeMat); e.position.set(x,0.5,0.4); neck.add(e); });
  const arms=[-0.8,0.8].map(x=>{ const a=new T.Group(); a.position.set(x,1.75,0); torso.add(a); a.add(new T.Mesh(GEO.arm,skin)); return a; });
  const legs=[-0.32,0.32].map(x=>{ const l=new T.Group(); l.position.set(x,0,0); hips.add(l); l.add(new T.Mesh(GEO.leg,clay)); return l; });
  g.scale.setScalar(s); root.add(g);
  return {g,hips,torso,neck,arms,legs,jaw,mats:[skin,cloth,clay],s,kind}; }
function spawnPoint(){ for(let n=0;n<60;n++){ const a=Math.random()*Math.PI*2, r=46+Math.random()*26, u=19+Math.cos(a)*r, v=12+Math.sin(a)*r*0.95;
    const c=cell(u,v); if(c<0||!passStatic(c)) continue; if(BF.every(F=>F[c]>=INF)) continue;
    const pu=G.pu, pv=G.pv; if(pu!=null&&Math.hypot(u-pu,v-pv)<24) continue; return [u,v]; } return [19,-40]; }
function spawn(){ const N=G.night; let kind='walker';
  if(N>=5&&G.bruteLeft>0&&Math.random()<0.18){ kind='brute'; G.bruteLeft--; } else if(N>=3&&Math.random()<Math.min(0.55,(N-2)*0.11)) kind='runner';
  const [u,v]=spawnPoint(), W=makeWalker(kind), c=cell(u,v);
  // aim for one of the three closest openings so they spread around the house
  const order=BARS.map((B,k)=>[BF[k][c],k]).filter(x=>x[0]<INF).sort((a,b)=>a[0]-b[0]); const pick=order[Math.min(order.length-1,Math.random()*3|0)];
  const hp=(kind==='brute'?4:1)*(70+N*34+Math.max(0,N-6)*30);
  Object.assign(W,{u,v,y:groundY(u,v)-5.8,hp,max:hp,bar:pick?pick[1]:0,state:'rise',t:0,ph:Math.random()*6,atk:0.6,dir:[0,1],yaw:Math.random()*6,flash:0,
    sp:kind==='runner'?6.2+Math.random()*1.8:kind==='brute'?1.9:2.4+Math.random()*1.0+Math.min(1.4,N*0.1),dmg:kind==='brute'?60:40,lean:kind==='runner'?0.45:0.2});
  W.sp*=Math.max(0.6,1-0.06*Z.length/10);
  Z.push(W); G.alive++; dust(u,groundY(u,v),v,14,0x6b5a45); if(Math.random()<0.5) groanAt(W); }
function removeWalker(W){ root.remove(W.g); W.mats.forEach(m=>m.dispose()); const i=Z.indexOf(W); if(i>=0) Z.splice(i,1); }

/* ---------- effects: dust, tracers, drops, floodlights ---------- */
const DN=240, dGeo=new T.BufferGeometry(), dPos=new Float32Array(DN*3), dCol=new Float32Array(DN*3), DV=[];
dGeo.setAttribute('position',new T.BufferAttribute(dPos,3)); dGeo.setAttribute('color',new T.BufferAttribute(dCol,3));
const dust3=new T.Points(dGeo,new T.PointsMaterial({size:0.28,vertexColors:true,transparent:true,opacity:0.85,depthWrite:false})); dust3.frustumCulled=false; root.add(dust3);
for(let i=0;i<DN;i++){ DV.push({life:0}); dPos[i*3+1]=-999; } let dI=0; const tc=new T.Color();
function dust(u,y,v,n,col){ tc.setHex(col); for(let k=0;k<n;k++){ const i=dI++%DN, p=DV[i]; p.life=0.7+Math.random()*0.5; p.u=u+(Math.random()-0.5)*1.2; p.y=y+Math.random()*1.2; p.v=v+(Math.random()-0.5)*1.2;
  p.vu=(Math.random()-0.5)*5; p.vy=1+Math.random()*4; p.vv=(Math.random()-0.5)*5; dCol[i*3]=tc.r; dCol[i*3+1]=tc.g; dCol[i*3+2]=tc.b; } dGeo.attributes.color.needsUpdate=true; }
function dustTick(dt){ for(let i=0;i<DN;i++){ const p=DV[i]; if(p.life<=0){ dPos[i*3+1]=-999; continue; } p.life-=dt; p.vy-=12*dt; p.u+=p.vu*dt; p.y+=p.vy*dt; p.v+=p.vv*dt; dPos[i*3]=p.u; dPos[i*3+1]=p.y; dPos[i*3+2]=p.v; } dGeo.attributes.position.needsUpdate=true; }
const trMat=new T.MeshBasicMaterial({color:0xfff1b0,transparent:true,opacity:0.9,depthWrite:false}), trGeo=new T.BoxGeometry(0.03,0.03,1); trGeo.translate(0,0,0.5);
const TR=[]; function tracer(a,b){ const m=new T.Mesh(trGeo,trMat.clone()); m.position.copy(a); m.lookAt(b); m.scale.z=a.distanceTo(b); m.userData.t=0.09; root.add(m); TR.push(m); }
const DROPS=[], dropGeo={coffee:new T.CylinderGeometry(0.32,0.28,0.6,14),tool:new T.BoxGeometry(1.0,0.5,0.45)},
  dropMat={coffee:new T.MeshBasicMaterial({color:0xffe1a8}),tool:new T.MeshBasicMaterial({color:0xff5a4a})};
function drop(u,v){ const k=Math.random()<0.55?'coffee':'tool', m=new T.Mesh(dropGeo[k],dropMat[k]); const y=groundY(u,v)+1.4; m.position.set(u,y,v); root.add(m);
  const halo=new T.Mesh(new T.RingGeometry(0.9,1.15,28),new T.MeshBasicMaterial({color:k==='coffee'?0xffd27a:0xff7a6a,transparent:true,opacity:0.7,side:T.DoubleSide,depthWrite:false})); halo.rotation.x=-Math.PI/2; halo.position.set(u,y-1.3,v); root.add(halo);
  DROPS.push({k,m,halo,u,v,t:20}); }
const FL=new T.Group(); FL.visible=false; root.add(FL);
function floodOn(on){ FL.visible=on; if(on&&!FL.children.length){ const lamp=new T.MeshBasicMaterial({color:0xfffbe8}), pool=new T.MeshBasicMaterial({color:0xfff3c8,transparent:true,opacity:0.16,depthWrite:false,blending:T.AdditiveBlending});
    [[-0.6,-0.6,-1,-1],[38.6,-0.6,1,-1],[38.6,24.9,1,1],[-0.6,24.9,-1,1],[-16.5,13,-1,1]].forEach(([u,v,su,sv])=>{ const l=new T.Mesh(new T.BoxGeometry(0.6,0.35,0.35),lamp); l.position.set(u,7.6,v); FL.add(l);
      const p=new T.Mesh(new T.CircleGeometry(16,36),pool); p.rotation.x=-Math.PI/2; p.position.set(u+su*9,groundY(u+su*9,v+sv*9)+0.25,v+sv*9); FL.add(p); }); } }
const lit=(u,v)=>G.flood&&!inHouse(u,v)&&u>-30&&u<56&&v>-20&&v<44;

/* ---------- station signs ---------- */
function sign(txt,col){ const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=512; c.height=128; x.font='700 54px system-ui,sans-serif';
  x.fillStyle='rgba(12,14,16,.78)'; const w=Math.min(500,x.measureText(txt).width+60); x.beginPath(); x.roundRect?x.roundRect((512-w)/2,14,w,100,26):x.rect((512-w)/2,14,w,100); x.fill();
  x.fillStyle=col; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,256,66); const t=new T.CanvasTexture(c); if(T.SRGBColorSpace) t.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map:t,depthWrite:false,transparent:true})); s.scale.set(4,1,1); return s; }
const SG=new T.Group(); root.add(SG);
function buildStations(){ if(SG.children.length) return; STN.forEach(s=>{ const col=new T.Color(s.col);
  const post=new T.Mesh(new T.CylinderGeometry(0.06,0.06,3.2,8),new T.MeshBasicMaterial({color:col})); post.position.set(s.u,1.6,s.v); SG.add(post);
  const ring=new T.Mesh(new T.RingGeometry(1.1,1.35,36),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.8,side:T.DoubleSide,depthWrite:false})); ring.rotation.x=-Math.PI/2; ring.position.set(s.u,0.06,s.v); SG.add(ring); s.ring=ring;
  const sp=sign(s.n,s.col); sp.scale.set(2.6,0.65,1); sp.position.set(s.u,6.5,s.v); SG.add(sp); }); }

/* ---------- sound: everything synthesized ---------- */
let AC=null, MST=null; let mute=LS.get('rp-hold-sound','1')==='0';
function ac(){ if(AC) return AC; try{ AC=new (window.AudioContext||window.webkitAudioContext)(); MST=AC.createGain(); MST.gain.value=mute?0:0.7; MST.connect(AC.destination); }catch(e){ AC=null; } return AC; }
function noise(d){ const b=AC.createBuffer(1,Math.max(1,AC.sampleRate*d|0),AC.sampleRate), a=b.getChannelData(0); for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1; const s=AC.createBufferSource(); s.buffer=b; return s; }
function env(node,t,a,peak,d){ node.gain.setValueAtTime(0.0001,t); node.gain.exponentialRampToValueAtTime(peak,t+a); node.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
function out(pan,vol){ const g=AC.createGain(); g.gain.value=vol==null?1:vol; let n=g; if(pan!=null&&AC.createStereoPanner){ const p=AC.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); p.connect(MST); } else g.connect(MST); return n; }
function snd(k,pan,vol){ if(!ac()||mute) return; if(AC.state==='suspended') AC.resume(); const t=AC.currentTime+0.005, o=out(pan,vol);
  const tone=(type,f0,f1,a,d,pk,dest)=>{ const s=AC.createOscillator(), g=AC.createGain(); s.type=type; s.frequency.setValueAtTime(f0,t); if(f1) s.frequency.exponentialRampToValueAtTime(f1,t+a+d); env(g,t,a,pk,d); s.connect(g); g.connect(dest||o); s.start(t); s.stop(t+a+d+0.05); return s; };
  const burst=(d,fq,q,pk,type)=>{ const s=noise(d+0.05), f=AC.createBiquadFilter(), g=AC.createGain(); f.type=type||'bandpass'; f.frequency.value=fq; f.Q.value=q; env(g,t,0.003,pk,d); s.connect(f); f.connect(g); g.connect(o); s.start(t); };
  if(k==='nail'){ burst(0.07,2400,1.2,0.8); tone('square',180,60,0.002,0.06,0.25); burst(0.16,700,0.7,0.25,'lowpass'); }
  else if(k==='hit'){ burst(0.06,900,2,0.6); tone('sine',140,70,0.002,0.08,0.4); }
  else if(k==='head'){ burst(0.05,1800,3,0.7); tone('triangle',520,260,0.002,0.1,0.35); }
  else if(k==='kill'){ tone('sine',90,40,0.005,0.35,0.6); burst(0.3,300,0.8,0.4,'lowpass'); }
  else if(k==='rip'){ burst(0.22,1300,0.9,0.7); tone('sawtooth',220,90,0.004,0.18,0.18); }
  else if(k==='hammer'){ burst(0.05,1600,2.5,0.7); tone('sine',300,160,0.002,0.09,0.5); }
  else if(k==='knock'){ burst(0.08,380,3,1.0,'lowpass'); tone('sine',120,70,0.002,0.12,0.9); }
  else if(k==='hurt'){ tone('sawtooth',110,55,0.004,0.3,0.4); burst(0.25,200,0.6,0.5,'lowpass'); }
  else if(k==='reload'){ burst(0.04,3000,4,0.4); setTimeout(()=>snd('click'),260); }
  else if(k==='click'){ burst(0.03,4200,5,0.5); }
  else if(k==='buy'){ tone('triangle',660,0,0.005,0.12,0.4); setTimeout(()=>snd('ding'),90); }
  else if(k==='ding'){ tone('triangle',990,0,0.005,0.3,0.35); }
  else if(k==='deny'){ tone('square',160,150,0.005,0.16,0.15); }
  else if(k==='pick'){ tone('sine',520,1040,0.01,0.25,0.4); }
  else if(k==='night'){ [55,82.4,110,130.8].forEach((f,i)=>tone(i<2?'sawtooth':'triangle',f,f*0.985,0.4,2.6,i<2?0.12:0.08)); setTimeout(()=>{ if(AC) tone('sine',880,0,0.01,1.8,0.12); },700); }
  else if(k==='dawn'){ [261.6,329.6,392,523.3].forEach((f,i)=>setTimeout(()=>{ if(!AC) return; const t2=AC.currentTime; const s=AC.createOscillator(), g=AC.createGain(); s.type='triangle'; s.frequency.value=f; env(g,t2,0.02,0.18,1.2); s.connect(g); g.connect(o); s.start(t2); s.stop(t2+1.3); },i*130)); }
  else if(k==='groan'){ const s=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(), lfo=AC.createOscillator(), lg=AC.createGain(); const f0=58+Math.random()*50, d=0.8+Math.random()*0.8;
    s.type='sawtooth'; s.frequency.setValueAtTime(f0,t); s.frequency.linearRampToValueAtTime(f0*0.8,t+d); lfo.frequency.value=5+Math.random()*4; lg.gain.value=f0*0.06; lfo.connect(lg); lg.connect(s.frequency);
    f.type='bandpass'; f.Q.value=3; f.frequency.setValueAtTime(400,t); f.frequency.linearRampToValueAtTime(800+Math.random()*400,t+d*0.4); f.frequency.linearRampToValueAtTime(300,t+d);
    env(g,t,0.15,0.5,d); s.connect(f); f.connect(g); g.connect(o); s.start(t); lfo.start(t); s.stop(t+d+0.2); lfo.stop(t+d+0.2); } }
const camL=new T.Vector3(), fwdL=new T.Vector3();
function groanAt(W){ const dx=W.u-G.pu, dv=W.v-G.pv, d=Math.hypot(dx,dv); if(d>95) return; const yaw=WK.yaw, rx=Math.cos(yaw)*dx-Math.sin(yaw)*dv; snd('groan',rx/Math.max(8,d),Math.max(0.08,1-d/95)); }
const hap=n=>{ try{ window.RPHaptic&&window.RPHaptic(n); }catch(e){} };

/* ---------- HUD ---------- */
const css=document.createElement('style'); css.textContent=`
body.hth-on .wk-bar,body.hth-on .wk-hint,body.hth-on .wk-tip,body.hth-on .today,body.hth-on .compass,body.hth-on #tech-hud,body.hth-on #mapctl,body.hth-on .mapctl{display:none!important}
#hth{position:fixed;inset:0;z-index:40;pointer-events:none;font:600 14px/1.2 var(--f-ui,system-ui);color:#f4ecd8;text-shadow:0 1px 3px rgba(0,0,0,.7)}
#hth[hidden]{display:none}
#hth .n{position:absolute;left:calc(18px + env(safe-area-inset-left,0px));top:calc(16px + env(safe-area-inset-top,0px));display:flex;align-items:baseline;gap:8px}
#hth .n small{font-size:12px;letter-spacing:.22em;opacity:.8}#hth .n b{font:700 46px/1 Georgia,'Times New Roman',serif;color:#e6533c;transition:transform .4s}
#hth .n i{display:block;font:500 12px var(--f-ui,system-ui);font-style:normal;opacity:.75;margin-top:4px}
#hth .p{position:absolute;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(22px + env(safe-area-inset-bottom,0px));text-align:right}
#hth .p b{display:block;font:700 30px/1 Georgia,serif;color:#ffd98a}#hth .p small{opacity:.7;font-size:11px;letter-spacing:.16em}
#hth .a{position:absolute;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));text-align:right;font-size:13px}#hth .a b{font-size:22px}
#hth .hp{position:absolute;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(22px + env(safe-area-inset-bottom,0px));width:150px;height:8px;border-radius:4px;background:rgba(0,0,0,.45);overflow:hidden}
#hth .hp i{display:block;height:100%;background:linear-gradient(90deg,#c43d2b,#e9a23b);transition:width .2s}
#hth .bf{position:absolute;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(38px + env(safe-area-inset-bottom,0px));font-size:12px;opacity:.85}
#hth .msg{position:absolute;left:50%;top:62%;transform:translateX(-50%);padding:8px 14px;border-radius:12px;background:rgba(10,10,10,.55);font-size:15px;max-width:calc(100vw - 40px);width:max-content;box-sizing:border-box;text-align:center;opacity:0;transition:opacity .2s}
#hth .msg.on{opacity:1}#hth .msg kbd{font:700 12px ui-monospace,monospace;padding:1px 6px;border-radius:5px;background:#f4ecd8;color:#111;text-shadow:none}
#hth .xh{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;opacity:.7}
#hth .xh:before,#hth .xh:after{content:'';position:absolute;background:#fff;box-shadow:0 0 2px #000}#hth .xh:before{left:10px;top:0;width:2px;height:22px}#hth .xh:after{top:10px;left:0;height:2px;width:22px}
#hth .xh.hit{transform:rotate(45deg) scale(1.2);opacity:1}#hth .xh.hit:before,#hth .xh.hit:after{background:#ffcf5a}#hth .xh.head:before,#hth .xh.head:after{background:#ff5a3c}
#hth .hurt{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(170,20,10,.75));opacity:0;transition:opacity .25s}
#hth .ban{position:absolute;left:0;right:0;top:30%;padding:0 20px;text-align:center;opacity:0;transition:opacity .6s}#hth .ban.on{opacity:1}
#hth .ban b{display:block;font:700 clamp(40px,8vw,76px)/1 Georgia,serif;color:#e6533c;letter-spacing:.04em}#hth .ban span{display:block;margin-top:10px;font-size:15px;opacity:.9}
#hth .pop{position:absolute;font:700 15px Georgia,serif;color:#ffd98a;animation:hthpop .8s ease-out forwards}@keyframes hthpop{to{transform:translateY(-34px);opacity:0}}
#hth .left{position:absolute;left:calc(18px + env(safe-area-inset-left,0px));top:calc(80px + env(safe-area-inset-top,0px));font-size:12px;opacity:.8}
#hth .btns{position:absolute;right:calc(18px + env(safe-area-inset-right,0px));top:calc(16px + env(safe-area-inset-top,0px));display:flex;gap:8px;pointer-events:auto}
#hth button{pointer-events:auto;min-width:44px;min-height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.25);background:rgba(10,10,10,.5);color:#f4ecd8;font:700 13px var(--f-ui,system-ui);padding:0 14px;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#hth button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
#hth .tb{position:absolute;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(150px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}
#hth .tb button{min-width:72px;min-height:56px;border-radius:28px;font-size:14px}#hth .tb button[hidden]{display:none}
#hth .fx.on{background:#ffd98a;color:#111}
#hth-card{position:fixed;inset:0;z-index:45;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,rgba(30,10,6,.55),rgba(0,0,0,.85));color:#f4ecd8;font:15px/1.45 var(--f-ui,system-ui);animation:hthIn .6s ease both}
@keyframes hthIn{from{opacity:0}}#hth-card[hidden]{display:none}
#hth-card .c{width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;padding:26px 24px 20px;border-radius:20px;background:rgba(18,16,14,.86);border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.6)}
#hth-card h2{margin:0;font:700 40px/1 Georgia,serif;color:#e6533c;letter-spacing:.02em}#hth-card .k{margin:6px 0 14px;font-size:12px;letter-spacing:.2em;opacity:.7;text-transform:uppercase}
#hth-card p{margin:0 0 10px}#hth-card ul{margin:6px 0 14px;padding-left:18px}#hth-card li{margin:3px 0}#hth-card kbd{font:700 11px ui-monospace,monospace;padding:1px 5px;border-radius:4px;background:#f4ecd8;color:#111}
#hth-card .st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}#hth-card .st div{padding:10px;border-radius:12px;background:rgba(255,255,255,.06);text-align:center}#hth-card .st b{display:block;font:700 24px Georgia,serif;color:#ffd98a}#hth-card .st span{font-size:11px;opacity:.7}
#hth-card nav{display:flex;gap:10px;margin-top:16px}#hth-card nav button{flex:1;min-height:46px;border-radius:23px;border:1px solid rgba(255,255,255,.2);background:transparent;color:inherit;font:700 15px var(--f-ui,system-ui);cursor:pointer}
#hth-card nav button.go{background:#e6533c;border-color:#e6533c;color:#fff}#hth-card nav button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
#hth-card .best{font-size:13px;opacity:.75}#hth-card .lb{margin-top:6px}#hth-card .lbh{font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.7;margin:8px 0 4px}
#hth-card .lb ol{margin:0;padding:0;list-style:none}#hth-card .lb li{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;padding:2px 0}#hth-card .lb li b{color:#ffd98a;font-weight:600}
@media (max-width:640px){#hth .n b{font-size:38px}#hth .p b{font-size:24px}#hth .hp{width:110px}}
#hth.touch .hp{bottom:auto;top:calc(104px + env(safe-area-inset-top,0px))}#hth.touch .bf{bottom:auto;top:calc(116px + env(safe-area-inset-top,0px))}
#hth .mk{position:absolute;left:0;top:0;width:0;height:0;display:none}#hth .mk.on{display:block}
#hth .mk .r{position:absolute;left:-19px;top:-19px;width:34px;height:34px;border-radius:50%;border:2px solid #ffb347;box-shadow:0 0 12px rgba(255,120,40,.6);animation:hthpulse 1s ease-in-out infinite}
#hth .mk .t{position:absolute;left:-60px;top:20px;width:120px;text-align:center;font-size:11.5px;line-height:1.15}
#hth .mk .t b{display:block;font:700 13px Georgia,serif;color:#ffd98a}
#hth .mk .a{position:absolute;left:-13px;top:-13px;width:0;height:0;border-left:13px solid transparent;border-right:13px solid transparent;border-bottom:22px solid #ffb347;display:none;filter:drop-shadow(0 0 4px rgba(0,0,0,.6))}
#hth .mk.edge .r{display:none}#hth .mk.edge .a{display:block}
#hth .mk.open .r{border-color:#ff4a3a;box-shadow:0 0 16px rgba(255,40,20,.8)}#hth .mk.open .a{border-bottom-color:#ff4a3a}#hth .mk.open .t b{color:#ff8a7a}
@keyframes hthpulse{50%{transform:scale(1.25);opacity:.6}}
@media (prefers-reduced-motion:reduce){#hth-card,#hth .pop,#hth .mk .r{animation:none}}`;
document.head.appendChild(css);
const hudEl=document.createElement('div'); hudEl.id='hth'; hudEl.hidden=true; if(COARSE) hudEl.classList.add('touch'); hudEl.innerHTML=`<div class="hurt"></div><div class="n"><div><small>NIGHT</small><i id="hth-moon"></i></div><b id="hth-n">1</b></div>
<div class="left" id="hth-left"></div><div class="xh" id="hth-xh"></div><div class="ban" id="hth-ban"><b></b><span></span></div><div class="msg" id="hth-msg"></div>
<div class="a" id="hth-a"></div><div class="p"><b id="hth-p">500</b><small>POINTS</small></div><div class="bf" id="hth-bf"></div><div class="hp"><i id="hth-hp"></i></div>
<div class="btns"><button type="button" id="hth-snd" aria-label="Sound">${mute?'Sound off':'Sound on'}</button><button type="button" id="hth-quit">Quit</button></div>
<div class="tb"><button type="button" class="fx" id="hth-fix" hidden>Fix</button><button type="button" id="hth-use" hidden>Buy</button><button type="button" id="hth-rel">Reload</button></div>`;
document.body.appendChild(hudEl);
const card=document.createElement('div'); card.id='hth-card'; card.hidden=true; card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true'); card.setAttribute('aria-labelledby','hth-t'); document.body.appendChild(card);
const MK=BARS.map(B=>{ const e=document.createElement('div'); e.className='mk'; e.innerHTML='<i class="r"></i><i class="a"></i><div class="t"><b></b><span></span></div>'; hudEl.appendChild(e); return {e,b:e.querySelector('b'),s:e.querySelector('span'),a:e.querySelector('.a'),k:''}; });
const mkP=new T.Vector3();
// where they're getting in: a ring over each opening under attack, or an arrow at the screen edge pointing to it
function markers(){ const cv=RP.renderer.domElement.getBoundingClientRect(), W=cv.width, H=cv.height; local.updateMatrixWorld();
  BARS.forEach((B,k)=>{ const m=MK[k]; const at=Z.filter(W2=>W2.state==='tear'&&W2.bar===k).length, open=G.boards[k]===0&&Z.some(W2=>W2.state!=='dead'&&Math.hypot(W2.u-B.cu,W2.v-B.cv)<9);
    const on=G.on&&!G.down&&(at>0||open); if(!on){ if(m.e.classList.contains('on')) m.e.classList.remove('on'); return; }
    mkP.set(B.cu,B.sill+1.8,B.cv); local.localToWorld(mkP); const camD=mkP.clone().applyMatrix4(cam.matrixWorldInverse); mkP.project(cam);
    const behind=camD.z>0, inView=!behind&&Math.abs(mkP.x)<0.88&&Math.abs(mkP.y)<0.82;
    let x,y; const key=(open?'o':'')+(inView?'v':'e');
    if(inView){ x=cv.left+(mkP.x+1)/2*W; y=cv.top+(1-mkP.y)/2*H; }
    else { let dx=mkP.x, dy=mkP.y; if(behind){ dx=-dx; dy=-dy; } if(Math.abs(dx)<1e-3&&Math.abs(dy)<1e-3) dy=-1; const a=Math.atan2(dy,dx), rx=0.86, ry=0.74;
      const k2=Math.min(rx/Math.max(1e-3,Math.abs(Math.cos(a))),ry/Math.max(1e-3,Math.abs(Math.sin(a)))); x=cv.left+(1+Math.cos(a)*k2)/2*W; y=cv.top+(1-Math.sin(a)*k2)/2*H;
      m.a.style.transform=`rotate(${(Math.PI/2-a)}rad)`; }
    m.e.style.transform=`translate(${x}px,${y}px)`;
    if(m.k!==key+at){ m.k=key+at; m.e.className='mk on'+(inView?'':' edge')+(open?' open':''); m.b.textContent=open?'Open':G.boards[k]+'/'+MAXB; m.s.textContent=inView?'':B.n; }
    else if(!open) m.b.textContent=G.boards[k]+'/'+MAXB; }); }
let lastHud='';
function hud(force){ if(!G.on) return; const t=TOOLS[G.tier], s=[G.night,G.pts,G.ammo,G.rel>0,Math.round(G.hp),G.maxhp,G.tier,Z.length+G.toSpawn,G.boards.join('')].join('|'); if(!force&&s===lastHud) return; lastHud=s;
  $('hth-n').textContent=G.night||'·'; $('hth-p').textContent=G.pts.toLocaleString();
  $('hth-a').innerHTML=G.rel>0?'<b>Reloading…</b>':`<b>${G.ammo}</b> / ${t.mag}<br><span style="opacity:.75">${t.n}${G.coffee>0?' · coffee':''}</span>`;
  $('hth-hp').style.width=Math.max(0,G.hp/G.maxhp*100)+'%';
  const open=G.boards.filter(b=>b===0).length, weak=G.boards.filter(b=>b>0&&b<MAXB).length; $('hth-bf').textContent=open?`${open} opening${open>1?'s':''} wide open`:weak?`${weak} opening${weak>1?'s':''} losing boards`:'All boarded up';
  $('hth-left').textContent=G.inter>0||!G.night?'':`${Z.length+G.toSpawn} walker${Z.length+G.toSpawn===1?'':'s'} left`; }
let msgT=0; function flash(t){ const m=$('hth-msg'); m.innerHTML=t; m.classList.add('on'); msgT=1.8; G.flashing=true; }
function prompt(t){ const m=$('hth-msg'); if(G.flashing) return; if(t){ if(m.innerHTML!==t) m.innerHTML=t; m.classList.add('on'); } else m.classList.remove('on'); }
function banner(a,b,dur){ const e=$('hth-ban'); e.querySelector('b').textContent=a; e.querySelector('span').textContent=b||''; e.classList.add('on'); clearTimeout(banner.t); banner.t=setTimeout(()=>e.classList.remove('on'),dur||2600); }
function pop(x,y,t){ const e=document.createElement('div'); e.className='pop'; e.textContent=t; e.style.left=x+'px'; e.style.top=y+'px'; hudEl.appendChild(e); setTimeout(()=>e.remove(),820); }
const MOON=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];

/* ---------- player position in the house frame ---------- */
const pW=new T.Vector3();
function playerPos(){ local.updateMatrixWorld(); pW.copy(WK.pos); local.worldToLocal(pW); G.pu=pW.x; G.pv=pW.z; G.py=pW.y; }

/* ---------- shooting ---------- */
const rc=new T.Raycaster(), ndc=new T.Vector2(), oL=new T.Vector3(), dL=new T.Vector3(), inv=new T.Matrix4();
function rayLocal(cx,cy){ const r=RP.renderer.domElement.getBoundingClientRect(); ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1); rc.setFromCamera(ndc,cam);
  local.updateMatrixWorld(); inv.copy(local.matrixWorld).invert(); oL.copy(rc.ray.origin).applyMatrix4(inv); dL.copy(rc.ray.direction).transformDirection(inv).normalize(); }
function sphereT(cu,cy,cv,r){ const ox=oL.x-cu, oy=oL.y-cy, oz=oL.z-cv, b=ox*dL.x+oy*dL.y+oz*dL.z, c=ox*ox+oy*oy+oz*oz-r*r, h=b*b-c; if(h<0) return INF; const t=-b-Math.sqrt(h); return t>0?t:INF; }
function capT(cu,cv,y0,y1,r){ // ray against a vertical capsule, approximated by spheres along it
  let best=INF; for(let y=y0;y<=y1+1e-6;y+=r*0.9){ const t=sphereT(cu,y,cv,r); if(t<best) best=t; } return best; }
function blockedAt(t){ const u=oL.x+dL.x*t, y=oL.y+dL.y*t, v=oL.z+dL.z*t; const c=cell(u,v); if(c<0) return false;
  if(WALL[c]===1&&y<8.3&&y>-1.5) return true; if(WALL[c]>1&&y<groundY(u,v)+OBH[c]) return true; if(inHouse(u,v)&&(y>8.4||y<-0.6)) return true; if(!inHouse(u,v)&&y<groundY(u,v)-0.2) return true; return false; }
function occluded(tmax){ for(let t=0.6;t<tmax;t+=0.25) if(blockedAt(t)) return t; return 0; }
function fire(cx,cy){ if(!G.on||G.down) return; if(G.rel>0) return; if(G.cool>0) return;
  if(G.ammo<=0){ reload(); return; }
  const tool=TOOLS[G.tier]; G.ammo--; G.cool=tool.rate*(G.coffee>0?0.5:1); snd('nail'); hap('tick');
  rayLocal(cx,cy);
  let hits=[]; const k=COARSE?1.3:1.08;
  const scan=()=>{ hits=[]; Z.forEach(W=>{ if(W.state==='dead'||W.state==='rise'&&W.t<0.6) return; const s=W.s;
    const th=sphereT(W.u,W.y+4.95*s,W.v,0.52*s*k), tb=capT(W.u,W.v,W.y+0.9*s,W.y+4.3*s,0.78*s*k); const t=Math.min(th,tb); if(t<INF) hits.push({W,t,head:th<=tb+0.01}); }); };
  scan();
  if(!hits.length&&COARSE){ // touch: snap to the nearest walker on screen within 48 px of the tap
    const r=RP.renderer.domElement.getBoundingClientRect(); let best=null, bd=48; const p=new T.Vector3();
    Z.forEach(W=>{ if(W.state==='dead') return; p.set(W.u,W.y+3.2*W.s,W.v); local.localToWorld(p); p.project(cam); if(p.z>1) return; const x=r.left+(p.x+1)/2*r.width, y=r.top+(1-p.y)/2*r.height, d=Math.hypot(x-cx,y-cy); if(d<bd){ bd=d; best=[x,y]; } });
    if(best){ rayLocal(best[0],best[1]); scan(); } }
  hits.sort((a,b)=>a.t-b.t);
  const occ=occluded(hits.length?hits[hits.length-1].t:120); if(occ) hits=hits.filter(h=>h.t<occ);
  const gun=new T.Vector3(0.35,-0.45,-0.6).applyQuaternion(cam.quaternion).add(cam.position); local.worldToLocal(gun);
  const end=hits.length?hits[0].t:(occ||120); tracer(gun,new T.Vector3(oL.x+dL.x*end,oL.y+dL.y*end,oL.z+dL.z*end));
  hits.slice(0,tool.pierce).forEach((h,i)=>damage(h.W,tool.dmg*(h.head?2.6:1)*(lit(h.W.u,h.W.v)?1.25:1)*(i?0.8:1),h.head,cx,cy));
  if(!hits.length&&occ) dust(oL.x+dL.x*occ,oL.y+dL.y*occ,oL.z+dL.z*occ,4,0xcfc6b0);
  if(G.ammo<=0) setTimeout(reload,180); hud(); }
function damage(W,d,head,cx,cy){ if(W.state==='dead') return; W.hp-=d; W.flash=0.12; G.pts+=10; G.earned+=10; const xh=$('hth-xh'); xh.className='xh hit'+(head?' head':''); clearTimeout(damage.t); damage.t=setTimeout(()=>xh.className='xh',120);
  snd(head?'head':'hit'); dust(W.u,W.y+(head?4.9:3)*W.s,W.v,head?8:5,0x5e5a42);
  if(W.hp<=0){ W.state='dead'; W.t=0; G.alive--; G.kills++; const b=head?100:60; G.pts+=b; G.earned+=b; if(head) G.heads++; snd('kill'); hap('select'); if(cx!=null) pop(cx+12,cy-18,'+'+(b+10));
    if(Math.random()<0.055) drop(W.u,W.v); } else if(cx!=null) pop(cx+12,cy-18,'+10');
  hud(); }
function reload(){ if(G.rel>0||G.ammo===TOOLS[G.tier].mag) return; G.rel=TOOLS[G.tier].rel; snd('reload'); hud(true); }

/* ---------- main loop ---------- */
let raf=0, last=0;
function loop(t){ raf=requestAnimationFrame(loop); const dt=last?Math.min(0.05,(t-last)/1000):0.016; last=t; if(!G.on) return;
  if(!RP.WALKING){ end('left'); return; }
  playerPos(); step(dt); RP.requestRender(); }
function step(dt){
  // timers
  if(msgT>0){ msgT-=dt; if(msgT<=0){ G.flashing=false; $('hth-msg').classList.remove('on'); } }
  G.cool=Math.max(0,G.cool-dt); if(G.coffee>0) G.coffee-=dt;
  if(G.rel>0){ G.rel-=dt; if(G.rel<=0){ G.rel=0; G.ammo=TOOLS[G.tier].mag; hud(true); } }
  if(G.fireHeld&&TOOLS[G.tier].auto&&G.cool<=0){ const r=RP.renderer.domElement.getBoundingClientRect(); fire(r.left+r.width/2,r.top+r.height/2); }
  if(!G.down){ G.hurtT+=dt; if(G.hurtT>3.2&&G.hp<G.maxhp) G.hp=Math.min(G.maxhp,G.hp+45*dt); }
  hudEl.querySelector('.hurt').style.opacity=G.down?1:Math.max(0,Math.min(0.9,(1-G.hp/G.maxhp)*1.1));
  // stay on the main floor and the yard
  const onMain=!inHouse(G.pu,G.pv)||(G.py>-2.5&&G.py<4);
  if(!onMain&&!G.down){ G.away+=dt; if(G.away>0.4&&G.away-dt<=0.4) flash('The walkers want you on the main floor. Back down in a moment…'); if(G.away>4){ G.away=0; RP.walkEnter('entry'); } } else G.away=0;
  // waves
  if(!G.down){
    if(G.inter>0){ G.inter-=dt; if(G.inter<=0) startNight(); }
    else { if(G.toSpawn>0){ G.spawnT-=dt; const cap=COARSE?12:20; if(G.spawnT<=0&&Z.filter(W=>W.state!=='dead').length<cap){ spawn(); G.toSpawn--; G.spawnT=Math.max(0.45,2.0-G.night*0.12)*(0.6+Math.random()*0.8); } }
      else if(!Z.some(W=>W.state!=='dead')) nightDone(); } }
  // the flow field toward you
  G.pfT-=dt; if(G.pfT<=0){ G.pfT=0.2; const pc=nearFree(cell(G.pu,G.pv),pass); bfs(PF,onMain?pc:-1,pass); }
  // walkers
  const now=performance.now()/1000; let gq=0;
  for(let i=Z.length-1;i>=0;i--){ const W=Z[i]; W.t+=dt; walker(W,dt,now); if(W.gone){ removeWalker(W); continue; } }
  // separation
  for(let i=0;i<Z.length;i++) for(let j=i+1;j<Z.length;j++){ const a=Z[i], b=Z[j]; if(a.state==='dead'||b.state==='dead') continue; const du=b.u-a.u, dv=b.v-a.v, d=Math.hypot(du,dv), m=0.9*(a.s+b.s);
    if(d<m&&d>1e-3){ const p=(m-d)/2/d; tryMove(a,-du*p,-dv*p); tryMove(b,du*p,dv*p); } }
  if(Math.random()<dt*0.6&&Z.length){ const W=Z[Math.random()*Z.length|0]; if(W.state!=='dead') groanAt(W); }
  // boards flying and popping
  const tn=performance.now();
  boardM.forEach(row=>row.forEach(m=>{ const f=m.userData.fly; if(f){ const s=(tn-f.t0)/1000; if(s>0.9){ m.visible=false; m.userData.fly=null; return; } const h=m.userData.home;
      m.position.set(h.p.x+f.vu*s,h.p.y+f.vy*s-9*s*s,h.p.z+f.vv*s); m.rotation.y=h.r.y+f.sp*s; }
    if(m.userData.pop){ const k=Math.min(1,(tn-m.userData.pop)/180); m.scale.setScalar(k<1?0.01+k*1.1:1); if(k>=1) m.userData.pop=0; } }));
  dustTick(dt);
  for(let i=TR.length-1;i>=0;i--){ const m=TR[i]; m.userData.t-=dt; m.material.opacity=Math.max(0,m.userData.t/0.09); if(m.userData.t<=0){ root.remove(m); m.material.dispose(); TR.splice(i,1); } }
  // drops
  for(let i=DROPS.length-1;i>=0;i--){ const D=DROPS[i]; D.t-=dt; D.m.rotation.y+=dt*2; D.m.position.y+=Math.sin(now*3)*0.004; D.m.visible=D.t>5||Math.sin(now*14)>0;
    if(Math.hypot(D.u-G.pu,D.v-G.pv)<3.2&&!G.down){ snd('pick'); hap('on'); if(D.k==='coffee'){ G.coffee=20; flash('Fresh coffee: twice the fire rate for 20 s'); } else { BARS.forEach((B,k)=>{ if(G.boards[k]<MAXB){ G.boards[k]=MAXB; for(let j=0;j<MAXB;j++) boardShow(k,j,true,true); } }); glassSync(); G.pts+=200; G.earned+=200; flash('Toolbox: every opening boarded up, +200'); } D.t=0; }
    if(D.t<=0){ root.remove(D.m); root.remove(D.halo); D.halo.material.dispose(); DROPS.splice(i,1); } }
  SG.children.forEach(o=>{ if(o.geometry&&o.geometry.type==='RingGeometry') o.material.opacity=0.45+0.35*Math.sin(now*3); });
  // fixing and stations
  interact(dt); markers();
  hud(); }
function tryMove(W,du,dv){ const c=cell(W.u+du,W.v+dv); if(pass(c)){ W.u+=du; W.v+=dv; return true; }
  if(pass(cell(W.u+du,W.v))){ W.u+=du; return true; } if(pass(cell(W.u,W.v+dv))){ W.v+=dv; return true; } return false; }
function walker(W,dt,now){ const s=W.s;
  if(W.flash>0){ W.flash-=dt; W.mats.forEach(m=>m.emissive&&m.emissive.setHex(W.flash>0?0x663322:0)); }
  if(W.state==='dead'){ const k=Math.min(1,W.t/0.45); W.g.rotation.x=-k*1.45; if(W.t>1.3){ W.y-=dt*2.4; } if(W.t>3.2) W.gone=true; W.g.position.set(W.u,W.y,W.v); return; }
  const gy=groundY(W.u,W.v);
  if(W.state==='rise'){ W.y=Math.min(gy,W.y+dt*4.2); if(Math.random()<dt*14) dust(W.u,gy,W.v,2,0x6b5a45); W.arms.forEach((a,i)=>a.rotation.x=-2.6+Math.sin(now*6+i)*0.3); W.g.position.set(W.u,W.y,W.v); W.g.rotation.y=W.yaw; if(W.y>=gy-0.01){ W.state='walk'; } return; }
  if(G.down){ animate(W,dt,now,0); W.g.position.set(W.u,W.y,W.v); return; }
  const dpu=G.pu-W.u, dpv=G.pv-W.v, dp=Math.hypot(dpu,dpv), c=cell(W.u,W.v); let dir=null, moving=true, sp=W.sp*(lit(W.u,W.v)?0.7:1);
  // a walker keeps to its own opening unless the way in through another one is about as short
  const reach=PF[c]<INF&&(inHouse(W.u,W.v)||G.boards[W.bar]===0||BF[W.bar][c]>=INF||PF[c]<=BF[W.bar][c]+36);
  if(reach&&dp<2.7*s+0.4&&Math.abs(G.py-W.y)<4.5){ moving=false; dir=[dpu/dp,dpv/dp]; W.atk-=dt; if(W.atk<=0){ W.atk=1.05; hitPlayer(W); } W.swing=0.35; }
  else if(reach){ W.state='walk'; dir=dp<3?[dpu/Math.max(dp,1e-3),dpv/Math.max(dp,1e-3)]:steer(PF,W.u,W.v); }
  else { const B=BARS[W.bar], du=B.out[0]-W.u, dv=B.out[1]-W.v, d=Math.hypot(du,dv);
    if(BF[W.bar][c]>=INF){ // lost: pick a reachable opening
      let bk=-1,bd=INF; BF.forEach((F,k)=>{ if(F[c]<bd){ bd=F[c]; bk=k; } }); if(bk>=0) W.bar=bk; }
    if(d<1.1||W.state==='tear'){ W.state='tear'; moving=false; dir=[-B.nn[0],-B.nn[1]]; W.u+=du*Math.min(1,dt*4); W.v+=dv*Math.min(1,dt*4);
      if(G.boards[W.bar]>0){ W.pullT=(W.pullT||0)+dt*(W.kind==='brute'?1.7:1); if(W.pullT>1.5){ W.pullT=0; tear(W.bar,W); } } else W.state='walk'; }
    else dir=d<2.5?[du/d,dv/d]:steer(BF[W.bar],W.u,W.v); }
  if(dir){ const ty=Math.atan2(dir[0],dir[1]); let dy=ty-W.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); W.yaw+=dy*Math.min(1,dt*(W.kind==='runner'?10:5)); }
  if(moving&&dir){ const sy=Math.sin(W.yaw), cy=Math.cos(W.yaw), k=Math.max(0.2,Math.cos(Math.atan2(dir[0],dir[1])-W.yaw)); tryMove(W,sy*sp*k*dt,cy*sp*k*dt); }
  // climbing through an opening: lift to the sill
  const cc=cell(W.u,W.v), bi=cc>=0?BID[cc]:-1, ty=bi>=0?BARS[bi].sill*0.95+Math.max(0,groundY(W.u,W.v)):groundY(W.u,W.v);
  W.y+=(ty-W.y)*Math.min(1,dt*(bi>=0?7:10));
  animate(W,dt,now,moving?sp:0); W.g.position.set(W.u,W.y,W.v); W.g.rotation.y=W.yaw; }
function animate(W,dt,now,sp){ W.ph+=dt*(1.2+sp*0.9); const p=W.ph, sw=W.swing>0?(W.swing-=dt,1):0;
  W.legs[0].rotation.x=Math.sin(p)*0.55*Math.min(1,sp/2+0.1); W.legs[1].rotation.x=-Math.sin(p)*0.55*Math.min(1,sp/2+0.1);
  W.hips.position.y=2.5+Math.abs(Math.cos(p))*0.12; W.torso.rotation.x=W.lean+Math.sin(p*0.5)*0.06; W.torso.rotation.z=Math.sin(p*0.5+1)*0.1;
  const tearing=W.state==='tear'; W.arms.forEach((a,i)=>{ a.rotation.x=tearing?-1.5-Math.abs(Math.sin(now*5+i*1.7))*0.9:sw?-1.9+Math.sin(now*14)*0.7:-1.35+Math.sin(p+i*Math.PI)*0.25; a.rotation.z=(i?-1:1)*0.08; });
  W.neck.rotation.z=Math.sin(p*0.37)*0.25; W.neck.rotation.x=0.15+Math.sin(p*0.21)*0.1; W.jaw.position.y=-0.02-Math.abs(Math.sin(now*3+W.ph))*0.08; }
function tear(k,W){ if(G.oak){ G.pull[k]^=1; if(G.pull[k]===1){ snd('rip',null,0.25); return; } }   // oak: the first pull only loosens it
  G.boards[k]--; boardShow(k,G.boards[k],false,true); const B=BARS[k], d=Math.hypot(B.cu-G.pu,B.cv-G.pv); snd('rip',null,Math.max(0.1,1-d/80)); if(d<25) hap('tap');
  if(G.boards[k]===0){ glassSync(); G.pfT=0; flash(`${B.n} is open`); } hud(); }
function hitPlayer(W){ if(G.down) return; G.hp-=W.dmg; G.hurtT=0; snd('hurt'); hap('error'); WK.yaw+=(Math.random()-0.5)*0.08; WK.dirty=true;
  if(G.hp<=0){ G.hp=0; down(); } hud(true); }

/* ---------- fixing boards and buying ---------- */
let fixHeld=false, near=null;
function interact(dt){ near=null; if(G.down){ prompt(''); return; }
  let bk=-1, bd=5.2; BARS.forEach((B,k)=>{ if(G.boards[k]>=MAXB) return; const d=Math.min(Math.hypot(B.inn[0]-G.pu,B.inn[1]-G.pv),Math.hypot(B.out[0]-G.pu,B.out[1]-G.pv),Math.hypot(B.cu-G.pu,B.cv-G.pv)); if(d<bd){ bd=d; bk=k; } });
  const fx=$('hth-fix'), us=$('hth-use');
  if(bk>=0){ near={bar:bk}; fx.hidden=false; us.hidden=true; prompt(COARSE?`Hold <b>Fix</b> to board up the ${BARS[bk].n.toLowerCase()}`:`Hold <kbd>F</kbd> to board up the ${BARS[bk].n.toLowerCase()}`);
    if(fixHeld){ const blocked=G.boards[bk]===0&&Z.some(W=>W.state!=='dead'&&BID[cell(W.u,W.v)]===bk);   // someone is climbing through
      G.fixT+=dt; const per=G.fast?0.38:0.75; if(blocked&&G.fixT>=per){ G.fixT=0; flash('Something is climbing through. Back off or shoot it.'); } else if(G.fixT>=per){ G.fixT=0; boardShow(bk,G.boards[bk],true,true); G.boards[bk]++; G.fixed++; G.pts+=10; G.earned+=10; snd('hammer'); hap('tap'); if(G.boards[bk]===1){ glassSync(); G.pfT=0; } hud(); } }
    else G.fixT=0.5; fx.classList.toggle('on',fixHeld); return; }
  fx.hidden=true; fixHeld&&(fixHeld=false);
  let sn=null; STN.forEach(s=>{ if(Math.hypot(s.u-G.pu,s.v-G.pv)<4.6&&Math.abs(G.py)<4) sn=s; });
  if(sn){ const o=offer(sn); near={stn:sn}; us.hidden=!o; prompt(o?`${COARSE?'<b>Buy</b>':'<kbd>F</kbd>'} ${o.t} · ${o.c.toLocaleString()} points`:`${sn.n}: nothing left to buy`); return; }
  us.hidden=true; prompt(''); }
function useKey(){ if(near&&near.stn) buy(near.stn); }

/* ---------- nights ---------- */
function startNight(){ G.night++; const N=G.night; G.toSpawn=Math.round(5+N*3.2+Math.pow(N,1.35)); G.bruteLeft=N>=5?Math.floor(N/4):0; G.spawnT=1.2;
  snd('night'); hap('chapter'); banner('Night '+N,N===1?'They came up out of the old lake clay. Hold the house.':MOON[N%8]+' · '+G.toSpawn+' walkers',3200); $('hth-moon').textContent=MOON[N%8];
  const n=$('hth-n'); n.style.transform='scale(1.4)'; setTimeout(()=>n.style.transform='',400); hud(true); }
function nightDone(){ const b=100*G.night; G.pts+=b; G.earned+=b; G.inter=11; snd('dawn'); banner('Night '+G.night+' held','+'+b+' points · next night in 10 s',4200); hud(true); }
function down(){ G.down=true; snd('kill'); hap('thunder'); const s0=WK.h; let k=0; const fall=setInterval(()=>{ k+=0.05; WK.pitch=Math.min(0.9,WK.pitch+0.03); WK.h=Math.max(1.6,s0-k*5); WK.dirty=true; if(k>=1) clearInterval(fall); },30);
  const best=Math.max(G.night,+LS.get('rp-hold-best','0')||0); LS.set('rp-hold-best',String(best));
  setTimeout(()=>{ clearInterval(fall); WK.h=s0; showCard('over'); saveRun(); },2200); }

/* ---------- household high scores (the artifact's own db; only signed-in household members can read or write) ---------- */
let DB=null, ME=null, BOARD=[], dbTried=null;
function dbInit(){ if(dbTried) return dbTried; dbTried=(async()=>{ try{ if(!window.claude||!claude.use) return; DB=await claude.use('db');
    if(DB){ try{ const u=await claude.use('user'); const me=u&&await u.me(); ME=((me&&me.name)||'').split(' ')[0]||null; }catch(e){} } }catch(e){ DB=null; } })(); return dbTried; }
async function loadBoard(){ if(!DB) return; try{ const snap=await DB.collection('hold').orderBy('night','desc').limit(40).get();
  BOARD=snap.docs.map(d=>d.data()).filter(x=>x&&Number.isFinite(+x.night)).sort((a,b)=>b.night-a.night||(b.pts||0)-(a.pts||0)).slice(0,5); }catch(e){ console.warn('hold board',e); } }
async function saveRun(){ await dbInit(); if(!DB||G.night<1) return; const d={name:ME||'Someone',night:G.night,kills:G.kills,heads:G.heads,pts:G.earned,at:Date.now()};
  try{ await DB.collection('hold').add(d); }catch(e){ console.warn('hold save',e); } await loadBoard(); fillBoard(); }
function fillBoard(){ const el=card.querySelector('.lb'); if(!el) return; el.textContent='';
  if(!DB){ const p=document.createElement('p'); p.className='best'; p.textContent='Sign in to keep household high scores.'; el.appendChild(p); return; }
  if(!BOARD.length){ const p=document.createElement('p'); p.className='best'; p.textContent='No household scores yet. Be the first.'; el.appendChild(p); return; }
  const h=document.createElement('div'); h.className='lbh'; h.textContent='Household best nights'; el.appendChild(h); const ol=document.createElement('ol');
  BOARD.forEach((x,i)=>{ const li=document.createElement('li'), n=document.createElement('span'), v=document.createElement('b');
    n.textContent=(i+1)+'. '+String(x.name||'Someone').slice(0,24); v.textContent=`Night ${x.night|0} · ${(x.pts|0).toLocaleString()} pts`; li.append(n,v); ol.appendChild(li); }); el.appendChild(ol); }

/* ---------- start, card, end ---------- */
let saved=null;
function showCard(kind){ const best=+LS.get('rp-hold-best','0')||0;
  if(kind==='over') card.innerHTML=`<div class="c"><h2 id="hth-t">The house fell</h2><div class="k">on night ${G.night}</div>
    <div class="st"><div><b>${G.kills}</b><span>walkers</span></div><div><b>${G.heads}</b><span>headshots</span></div><div><b>${G.fixed}</b><span>boards nailed</span></div></div>
    <p class="best">${G.night>=best?'New best night on this device.':'Best here: night '+best+'.'} ${G.earned.toLocaleString()} points earned.</p><div class="lb"></div><nav><button type="button" data-a="leave">Leave</button><button type="button" class="go" data-a="again">Again</button></nav></div>`;
  else card.innerHTML=`<div class="c"><h2 id="hth-t">Hold the House</h2><div class="k">28 River Park · after dark</div>
    <p>Something climbed up out of the old Lake Hitchcock clay under the yard, and it wants in. Board up the windows, keep the lights on and last till dawn.</p>
    <ul>${COARSE?'<li>Stick to move, swipe to look</li><li><b>Tap</b> a walker to fire a nail at it</li><li>Hold <b>Fix</b> at an opening to nail boards back up</li><li>Walk up to a glowing station and tap <b>Buy</b></li>':
      '<li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move, <kbd>Shift</kbd> jog, drag to look</li><li><b>Click</b> a walker to fire, or <kbd>Space</kbd> at the crosshair (hold for the auto tools)</li><li>Hold <kbd>F</kbd> at an opening to nail boards up, <kbd>F</kbd> at a station to buy, <kbd>R</kbd> reload</li>'}
    <li>Stations: workbench (kitchen), lumber pile (front entry), first aid (living room), floodlights (porch)</li><li>Head shots pay more. Stay on the main floor.</li></ul>
    <p class="best">${best?'Your best on this device: night '+best+'.':'An easter egg. Nothing here touches your house records.'}</p><div class="lb"></div>
    <nav><button type="button" data-a="no">Not tonight</button><button type="button" class="go" data-a="start">Start</button></nav></div>`;
  card.hidden=false; fillBoard(); setTimeout(()=>{ const b=card.querySelector('.go'); b&&b.focus(); },60); }
card.addEventListener('click',e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; const a=b.dataset.a; card.hidden=true;
  if(a==='start') start(); else if(a==='again'){ teardown(false); start(); } else if(a==='leave') end('quit'); else if(a==='no'&&!G.on){} });
card.addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); card.hidden=true; if(G.on) end('quit'); } });
function open(){ if(G.on||!card.hidden) return; ac(); showCard('title'); dbInit().then(loadBoard).then(fillBoard); }
function start(){ ac(); reset(); buildGrid(); markTrees(); barrierFields(); buildBoards(); buildStations(); findGlass();
  saved=saved||{night:null,trees:null};
  const nb=$('mc-night'); if(nb&&nb.getAttribute('aria-pressed')!=='true'){ nb.click(); saved.night=true; }
  RP.walkEnter('entry');
  root.visible=true; syncBoards(); floodOn(false); G.flood=false;
  document.body.classList.add('hth-on'); hudEl.hidden=false; ['wk-up','wk-down'].forEach(id=>{ const b=$(id); if(b) b.dataset.hthHide='1'; });
  $('hth-xh').style.display=COARSE?'none':''; last=0; cancelAnimationFrame(raf); raf=requestAnimationFrame(loop);
  G.inter=3.5; banner('Hold the House','Board up. Here they come.',3000); hud(true); }
function teardown(full){ G.on=false; cancelAnimationFrame(raf); Z.slice().forEach(removeWalker); DROPS.slice().forEach(D=>{ root.remove(D.m); root.remove(D.halo); }); DROPS.length=0;
  TR.slice().forEach(m=>root.remove(m)); TR.length=0; MK.forEach(m=>{ m.e.classList.remove('on'); m.k=''; }); DV.forEach(p=>p.life=0); fixHeld=false; G.fireHeld=false; G.down=false;
  if(full){ root.visible=false; glassSync(); hudEl.hidden=true; document.body.classList.remove('hth-on');
    if(saved&&saved.night){ const nb=$('mc-night'); if(nb&&nb.getAttribute('aria-pressed')==='true') nb.click(); } saved=null; } RP.requestRender(); }
function end(why){ teardown(true); card.hidden=true; if(why==='quit'&&RP.WALKING) RP.walkExit(); }

/* ---------- input ---------- */
window.__wTapHook=e=>{ if(G.on){ if(!G.down) fire(e.clientX,e.clientY); return true; } return knock(e); };
let knocks=[];
function knock(e){ rayLocal(e.clientX,e.clientY); const B=BARS[8]; if(Math.abs(dL.z)<1e-4) return false; const t=(B.face-oL.z)/dL.z; if(t<0||t>45) return false;
  const u=oL.x+dL.x*t, y=oL.y+dL.y*t; if(u<B.a[0]-0.3||u>B.b[0]+0.3||y<-0.5||y>7.2) return false;
  const now=performance.now(); knocks=knocks.filter(k=>now-k<2600); knocks.push(now); ac(); snd('knock',0,0.8); hap('tap');
  if(knocks.length>=3){ knocks=[]; setTimeout(()=>{ [0,330,660].forEach(d=>setTimeout(()=>{ snd('knock',0,1); hap('select'); },d)); },1200); setTimeout(open,2600); }
  return true; }
addEventListener('keydown',e=>{ if(!G.on||e.ctrlKey||e.metaKey||e.altKey) return; if(!card.hidden) return; const tg=document.activeElement&&document.activeElement.tagName; if(/^(INPUT|TEXTAREA|SELECT)$/.test(tg)) return;
  if(e.code==='KeyF'){ e.preventDefault(); if(!e.repeat){ if(near&&near.stn) useKey(); else fixHeld=true; } }
  else if(e.code==='KeyR'){ e.preventDefault(); reload(); }
  else if(e.code==='Space'){ e.preventDefault(); if(!e.repeat){ G.fireHeld=true; const r=RP.renderer.domElement.getBoundingClientRect(); fire(r.left+r.width/2,r.top+r.height/2); } } },true);
addEventListener('keyup',e=>{ if(e.code==='KeyF') fixHeld=false; if(e.code==='Space') G.fireHeld=false; });
addEventListener('blur',()=>{ fixHeld=false; G.fireHeld=false; });
const fxb=$('hth-fix'); fxb.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); fixHeld=true; try{ fxb.setPointerCapture(e.pointerId); }catch(_){} });
['pointerup','pointercancel','lostpointercapture'].forEach(n=>fxb.addEventListener(n,()=>{ fixHeld=false; }));
$('hth-use').addEventListener('click',e=>{ e.stopPropagation(); useKey(); });
$('hth-rel').addEventListener('click',e=>{ e.stopPropagation(); reload(); });
$('hth-quit').addEventListener('click',()=>end('quit'));
$('hth-snd').addEventListener('click',e=>{ mute=!mute; LS.set('rp-hold-sound',mute?'0':'1'); if(MST) MST.gain.value=mute?0:0.7; e.currentTarget.textContent=mute?'Sound off':'Sound on'; });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&AC) AC.suspend&&AC.suspend(); else if(AC) AC.resume&&AC.resume(); });
// hide the stair buttons while playing
{ const st=document.createElement('style'); st.textContent='body.hth-on #wk-up,body.hth-on #wk-down,body.hth-on #wk-goto{display:none!important}'; document.head.appendChild(st); }

/* ---------- ways in ---------- */
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Secret','Hold the House','After dark something comes up out of the old lake clay','hold the house zombie zombies undead walkers horde survival waves night defend board windows easter egg game',()=>open(),true); }; }
const hash=()=>{ const h=decodeURIComponent((location.hash||'').slice(1)).toLowerCase(); if(h==='hold-the-house'||h==='zombies') setTimeout(open,3000); };
addEventListener('hashchange',hash); hash();
window.RPHold={open,start,end:()=>end('quit'),state:()=>G,_dbg:{Z,BARS,STN,cell,pass,PF,get BF(){ return BF; },get WALL(){ return WALL; },get BID(){ return BID; },spawn,fire,step,groundY}};
});
})();
