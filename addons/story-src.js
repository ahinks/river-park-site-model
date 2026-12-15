/* 12/11/26 Land story: eight animated chapter cards, each with its own 3D layer.
   Sources: deeds and owner chain (Hampden Registry, see Plan > Owners of your land), MassDEP well record 636687,
   1966 septic application and 1996 perc test, USGS GQ-678 (Lake Hitchcock levels), USGS OF 74-61 / GQ-1368 (bedrock),
   the 1857 to 1912 atlases, MassGIS LiDAR. Anything placed by inference is labeled as approximate on its card. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), T=RP.THREE, T3=window.__T3, esc=RPX.esc||(s=>String(s));
if(!T3||!T3.flyTo||!T3.ll2w||!T3.w2ll||typeof DATA!=='object') return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, REF=233.48;
const H=RP.local, L2W=(u,y,v)=>{ H.updateMatrixWorld(true); return H.localToWorld(new T.Vector3(u,y,v)); };
const gY=(x,z)=>{ try{ return RP.TH(x,z)||0; }catch(e){ return 0; } };
const kT=()=>{ try{ return T3.kT()||1; }catch(e){ return 1; } };
const lab=(t,o)=>{ const s=RP.sprite(t,Object.assign({h:7},o||{})); s.material.depthTest=false; s.material.fog=false; s.renderOrder=22; return s; };
const mat=(c,o,dt)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,depthTest:dt!==false,side:T.DoubleSide,fog:false});
const lmat=(c,o)=>new T.LineBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,fog:false});
const hw=L2W(19,0,12), HOUSE=[hw.x,hw.z];
// north and east unit vectors in world x,z
const [lat0,lon0]=T3.w2ll(hw.x,hw.z), n1=T3.ll2w(lat0+0.001,lon0), n0=T3.ll2w(lat0,lon0), e1=T3.ll2w(lat0,lon0+0.001);
const NL=Math.hypot(n1[0]-n0[0],n1[1]-n0[1]), N=[(n1[0]-n0[0])/NL,(n1[1]-n0[1])/NL], EL=Math.hypot(e1[0]-n0[0],e1[1]-n0[1]), E=[(e1[0]-n0[0])/EL,(e1[1]-n0[1])/EL];

// ---------- fades: every layer is a group whose materials remember their full opacity ----------
const groups={};
function grp(k){ const g=new T.Group(); g.visible=false; g.userData.k=k; RP.scene.add(g); groups[k]=g; return g; }
function fade(g,on,ms){ if(!g) return; ms=reduce?0:(ms||700); const ms0=[]; g.traverse(o=>{ const m=o.material; if(!m) return; (Array.isArray(m)?m:[m]).forEach(x=>{ if(x.userData.o==null) x.userData.o=x.opacity; ms0.push([x,x.opacity]); }); });
  if(on) g.visible=true; const t0=performance.now(); cancelAnimationFrame(g.userData.raf);
  const f=t=>{ const k=ms?Math.min(1,(t-t0)/ms):1, e=1-Math.pow(1-k,3); ms0.forEach(([x,a])=>{ x.opacity=a+((on?x.userData.o:0)-a)*e; }); RP.requestRender();
    if(k<1) g.userData.raf=requestAnimationFrame(f); else if(!on) g.visible=false; }; g.userData.raf=requestAnimationFrame(f); }
function grow(objs,ms,axis){ if(reduce) return; const t0=performance.now(); objs.forEach(o=>o.scale[axis||'y']=0.001);
  const f=t=>{ let busy=false; objs.forEach((o,i)=>{ const k=Math.max(0,Math.min(1,(t-t0-i*140)/(ms||700))); if(k<1) busy=true; const e=k>=1?1:1-(1+7*k)*Math.exp(-7*k); o.scale[axis||'y']=Math.max(0.001,e); }); RP.requestRender(); if(busy) requestAnimationFrame(f); }; requestAnimationFrame(f); }

// ---------- 1. farm ghost: the 1869 Twohig strip from the deed, fading to the 1966 lot ----------
const lot=DATA.site&&DATA.site.lot59;
function mkGhost(){ const g=grp('ghost'); if(!lot) return g;
  // lot side closest to north-south, the west one: per plan 17235-G it lies on the old Speight line, the strip's west line
  let best=null; for(let i=0;i<4;i++){ const a=lot[i], b=lot[(i+1)%4], dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), c=Math.abs((dx*N[0]+dz*N[1])/L), w=((a[0]+b[0])/2-HOUSE[0])*E[0]+((a[1]+b[1])/2-HOUSE[1])*E[1];
    if(c>0.8&&(!best||w<best.w)) best={a,b,w}; }
  if(!best) return g;
  const pa=(best.a[0]*N[0]+best.a[1]*N[1])>(best.b[0]*N[0]+best.b[1]*N[1])?best.a:best.b;   // lot's north-west corner
  const RD=540, LEN=98*16.5+12*0.66, WID=35*16.5+9*0.66;                                  // ft: road 540 ft north of the lot; 98 r 12 l by 35 r 9 l
  const P=(n,e)=>[pa[0]+N[0]*n+E[0]*e, pa[1]+N[1]*n+E[1]*e];
  const C=[P(RD,0),P(RD,WID),P(RD-LEN,WID),P(RD-LEN,0)];
  // furrows: an illustration of plowed field, not traced from a map
  const cv=document.createElement('canvas'); cv.width=64; cv.height=256; const x=cv.getContext('2d'); x.fillStyle='rgba(214,170,92,0.55)'; x.fillRect(0,0,64,256);
  for(let i=0;i<256;i+=16){ x.fillStyle='rgba(120,84,40,0.55)'; x.fillRect(0,i,64,5); }
  const tx=new T.CanvasTexture(cv); tx.wrapS=tx.wrapT=T.RepeatWrapping; tx.repeat.set(WID/60,LEN/60);
  const sh=new T.Shape(C.map(p=>new T.Vector2(p[0],-p[1]))), sg=new T.ShapeGeometry(sh); sg.rotateX(-Math.PI/2);
  const uv=sg.attributes.uv, ps=sg.attributes.position; for(let i=0;i<ps.count;i++){ const dx=ps.getX(i)-pa[0], dz=ps.getZ(i)-pa[1]; uv.setXY(i,(dx*E[0]+dz*E[1])/WID,(dx*N[0]+dz*N[1]-RD+LEN)/LEN); }
  const y=gY(pa[0],pa[1])+1.2, m=new T.Mesh(sg,new T.MeshBasicMaterial({map:tx,transparent:true,opacity:0.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})); m.position.y=y; m.renderOrder=6; g.add(m);
  const dp=[]; C.concat([C[0]]).forEach((p,i,A)=>{ if(!i) return; const q=A[i-1]; for(let k=0;k<60;k++){ const x=q[0]+(p[0]-q[0])*k/60, z=q[1]+(p[1]-q[1])*k/60; dp.push(new T.Vector3(x,gY(x,z)+2,z)); } }); dp.push(dp[0].clone());
  const ol=new T.Line(new T.BufferGeometry().setFromPoints(dp),lmat(0xb5792e,0.95)); ol.renderOrder=21; g.add(ol); g.userData.ol=ol; g.userData.fm=m;
  const c=P(RD-LEN/2,WID/2), s1=lab('Twohig farm, 1869 (approx.)',{h:60}); s1.position.set(c[0],y+30,c[1]); g.add(s1); g.userData.label=s1;
  const r=P(RD,WID/2), s2=lab('Road ≈540 ft north',{h:40}); s2.position.set(r[0],gY(r[0],r[1])+16,r[1]); g.add(s2);
  const e=P(RD-300,WID+200), s3=lab('1867 Twohig land east',{h:40}); s3.position.set(e[0],gY(e[0],e[1])+16,e[1]); g.add(s3);
  // the 1966 lot that replaces it
  const lg=new T.Group(); lg.userData.k='lot66'; g.add(lg);
  const ll=new T.Line(new T.BufferGeometry().setFromPoints(lot.concat([lot[0]]).map(p=>new T.Vector3(p[0],gY(p[0],p[1])+2.5,p[1]))),lmat(0xf2c400,0)); ll.renderOrder=22; lg.add(ll);
  const s4=lab('Lot 4, 1966',{h:48}); s4.material.opacity=0; const lc=lot.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]); s4.position.set(lc[0],gY(lc[0],lc[1])+24,lc[1]); lg.add(s4);
  g.userData.F={P,RD,LEN,WID,C};
  g.userData.at=[c[0],c[1],2600,0.55,null]; g.userData.swap=()=>{ ll.material.userData.o=1; s4.material.userData.o=1; m.material.userData.o=0.12; fade(g,true,1600); };
  return g; }

// ---------- 2. Lake Hitchcock: the old surface across the valley, and how far below the yard it sat ----------
const lakeFt=lat=>166+(202-166)*(lat-42.0)/0.125;                       // USGS GQ-678: 166 ft at 42.000 N, 202 ft at 42.125 N
function mkLake(){ const g=grp('lake'), k=kT(), S=90000, n=180, geo=new T.PlaneGeometry(S,S,n,n); geo.rotateX(-Math.PI/2); geo.translate(HOUSE[0]-25000,0,HOUSE[1]);   // reaches the valley floor, 5 miles west, where the lake actually was
  const p=geo.attributes.position, col=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), lat=T3.w2ll(x,z)[0], ly=(lakeFt(lat)-REF)*k; p.setY(i,ly); const d=ly-gY(x,z);
    col[i*4]=0.16; col[i*4+1]=0.42; col[i*4+2]=0.62; col[i*4+3]=d>0?Math.min(1,0.6+d/(60*k)):0; }
  geo.setAttribute('color',new T.BufferAttribute(col,4));
  const sheet=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false})); sheet.renderOrder=5; sheet.raycast=()=>{}; g.add(sheet);
  const here=lakeFt(lat0), gy=gY(HOUSE[0],HOUSE[1]), ly=(here-REF)*k, top=gy+400;
  const post=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(HOUSE[0],top,HOUSE[1]),new T.Vector3(HOUSE[0],ly,HOUSE[1])]),lmat(0x7cc7ff,1)); post.renderOrder=22; g.add(post);
  [[gy,'Your yard · 233 ft'],[ly,`Old lake ≈${Math.round(here)} ft`]].forEach(([y,t])=>{ const s=lab(t,{h:190}); s.position.set(HOUSE[0],y+140,HOUSE[1]); g.add(s);
    const tick=new T.Mesh(new T.CylinderGeometry(90,90,2,32),mat(0x7cc7ff,0.9,false)); tick.position.set(HOUSE[0],y,HOUSE[1]); tick.renderOrder=22; g.add(tick); });
  g.userData.at=[HOUSE[0]-1200*N[0],HOUSE[1]-1200*N[1],9000,1.12,null];
  const lvl=(from,to,ms)=>{ if(reduce){ sheet.position.y=to; RP.requestRender(); return; } const t0=performance.now(); const f=t=>{ const q=Math.min(1,(t-t0)/ms), e=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2; sheet.position.y=from+(to-from)*e; RP.requestRender(); if(q<1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  g.userData.rise=()=>lvl(-80*k,0,4200); g.userData.drain=()=>lvl(0,-80*k,3200);
  return g; }

// ---------- 3. timeline pins ----------
function pin(g,u,v,y0,h,c,text,lh){ const b=L2W(u,y0,v), st=new T.Group(); st.position.copy(b); g.add(st);
  const stem=new T.Mesh(new T.CylinderGeometry(0.35,0.35,h,8),mat(c,0.95)); stem.position.y=h/2; st.add(stem);
  const head=new T.Mesh(new T.SphereGeometry(1.6,18,12),mat(c,1)); head.position.y=h; st.add(head);
  const s=lab(text,{h:lh||5.2}); s.position.y=h+(lh||5.2); st.add(s); return st; }
function mkPins(){ const g=grp('pins'), S=RP.SEP||{}, GY=RP.GY, t=S.tank||{u0:22,u1:27.6,v0:-30.5,v1:-20}, w=S.well||[35.7,51.3];
  const P=[[19,-60,'#b5792e','1869 · Twohig farm',34],
    [(t.u0+t.u1)/2,(t.v0+t.v1)/2,'#2f8f5b','1966 · septic approved',22],
    [w[0],w[1],'#1f8fb4','1966 · well drilled',26],
    [19,12,'#7a5cc4','1966 · permit No. 53',40],
    [(t.u0+t.u1)/2+8,(t.v0+t.v1)/2-14,'#2f8f5b','2026 · new septic',30],
    [12,32,'#f2c400','2026 · yours',30]];
  const st=P.map(([u,v,c,tx,h])=>pin(g,u,v,GY,h,new T.Color(c).getHex(),tx));
  g.userData.st=st; g.userData.at=[hw.x,hw.z,300,0.95,null]; return g; }

// ---------- 5. Scantic mills and dams from the historic maps (pins already in the app's place list) ----------
function mkMills(){ const g=grp('mills'), k=kT(); const P=(typeof NBR==='object'&&NBR.pois||[]).filter(p=>p.c==='hist'&&p.lat&&/mill|dam/i.test(p.n));
  const st=P.map(p=>{ const [x,z]=T3.ll2w(p.lat,p.lon), y=gY(x,z), s=new T.Group(); s.position.set(x,y,z); g.add(s);
    const h=700, stem=new T.Mesh(new T.CylinderGeometry(18,18,h,8),mat(0x8a5a2b,0.95,false)); stem.renderOrder=21; stem.position.y=h/2; s.add(stem);
    const dam=new T.Mesh(new T.BoxGeometry(260,60,60),mat(0x6b5b4b,1,false)); dam.renderOrder=21; dam.position.y=h; s.add(dam);
    const nm=p.n.replace(/\s*\(.*?\)\s*/g,' ').trim(), L=lab(nm.length>26?nm.slice(0,24).replace(/\s+\S*$/,'')+'…':nm,{h:280}); L.position.y=h+260; s.add(L); s.traverse(o=>{ if(!o.material) return; o.onBeforeRender=(r,sc,cam)=>{ let d=1e9; try{ d=cam.position.distanceTo(RP.controls.target); }catch(e){} const k=Math.max(0,Math.min(1,(d-3000)/4000)); o.material._pre=o.material.opacity; o.material.opacity*=k*k*(3-2*k); }; o.onAfterRender=()=>{ if(o.material._pre!=null){ o.material.opacity=o.material._pre; o.material._pre=null; } }; }); return s; });
  g.userData.st=st; const [cx,cz]=T3.ll2w(42.056,-72.415); g.userData.at=[cx,cz,17000,0.82,null]; g.userData.n=P.length; return g; }

// ---------- 6. soil and bedrock core beside the house (true depth, seen through the ground) ----------
function mkCore(){ const g=grp('core'), b=L2W(-34,RP.GY,64), R=4.5, col=new T.Group(); col.position.copy(b); g.add(col);
  const L=[[0,1,0x5a4632,'Topsoil'],[1,57,0xc9a46a,'Sand and gravel'],[57,112,0x8e4a3a,'Bedrock at 57 ft']];
  L.forEach(([a,z,c,t],i)=>{ const m=new T.Mesh(new T.CylinderGeometry(R,R,z-a,28),mat(c,0.92,false)); m.position.y=-(a+z)/2; m.renderOrder=20+i; col.add(m);
    const s=lab(t,{h:4.6}); s.position.set(0,-(a+z)/2-(i===0?-3:0),0); s.userData.d=(a+z)/2; col.add(s); m.userData.d=a; m.userData.lab=s; });
  const wt=new T.Mesh(new T.CylinderGeometry(R*2.6,R*2.6,0.25,36),mat(0x3aa0ff,0.55,false)); wt.position.y=-8; wt.renderOrder=24; col.add(wt);
  const sw=lab('Water table ≈8 ft',{h:4.6}); sw.position.set(0,-12,0); sw.userData.d=8; col.add(sw);
  const wb=lab('Well bottom 109 ft',{h:4.6}); wb.position.set(0,-106,0); wb.userData.d=109; col.add(wb);
  const ring=new T.Mesh(new T.TorusGeometry(R+0.3,0.25,8,40),mat(0xffffff,0.9,false)); ring.rotation.x=Math.PI/2; ring.renderOrder=25; col.add(ring);
  g.userData.col=col; g.userData.at=[b.x,b.z,300,1.2,null,b.y-55]; return g; }

// ---------- 7. Native land ----------
function mkNative(){ const g=grp('native'), st=pin(g,19,-150,RP.GY,46,0xc0582f,'Nipmuc homeland',12);
  g.userData.st=[st]; g.userData.at=[hw.x,hw.z,520,0.9,null]; return g; }

// ---------- chapters ----------
const bg=k=>{ const b=document.querySelector(`#t3-bg button[data-k="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const OWN=[['1793','Stebbins family','Eldad Stebbins deeds the ground to Daniel Stebbins (Book 31, Page 367).','m1857'],
  ['1857','D. A. Stebbins','The Walling map names "D. A. Stebbins" at the Somers Road corner.','m1857'],
  ['1861','Gilbert Rockwood','David A. Stebbins\'s heirs sell to Gilbert Rockwood (209/57).','m1857'],
  ['1869','James Twohig','Rockwood\'s widow and children sell him the 22-acre strip your lot sits on, $600 (267/134). The 1870 map says "J. Towhig".','m1870'],
  ['1894','Mrs. Mary Twohig','James died in 1887 with no will. The 1894 atlas labels "Mrs. Twohig" just south of the road.','m1894'],
  ['1912','Nora Delehanty and John J. Twohig','Mary\'s children hold the farm after 1901. A "Jas. Carmody 7 A" label nearby is probably the parcel to the west.','m1912'],
  ['1938','John P. Delehanty','Nora, a widow, deeds the 61-acre farm to him (1667/209).','a1952'],
  ['1941','Edward N. Christianson','Land Court survey of 1938, then sold through Harold R. Bond to Christianson.','a1952'],
  ['1966','James J. and Eileen J. Plante','Builder W. L. Gralia gets Lot 4 in March; the Plantes buy the new house in October.','bw90'],
  ['2026','Hinks','The Plante children sell in November. Certificate 41737.','aerial']];

// ---------- helpers for the cinematic ----------
const cam=RP.camera, ctl=RP.controls;
function fly(at){ if(!at) return; const cp=cam.position, tg=ctl.target; let dx=cp.x-tg.x, dz=cp.z-tg.z; const dl=Math.hypot(dx,dz)||1; dx/=dl; dz/=dl;
  const sh=at[2]*0.26*Math.sin(at[3]); T3.flyTo(at[0]+dx*sh,at[1]+dz*sh,at[2],at[3],at[4]==null?undefined:at[4],at[5]); }
function tween(ms,fn,ease){ if(reduce){ fn(1); return; } const t0=performance.now(); const f=t=>{ const k=Math.min(1,(t-t0)/ms); fn(ease?ease(k):k); RP.requestRender(); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const easeIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2, easeOut=k=>1-Math.pow(1-k,3);
const bounce=k=>{ const n=7.5625, d=2.75; if(k<1/d) return n*k*k; if(k<2/d) return n*(k-=1.5/d)*k+.75; if(k<2.5/d) return n*(k-=2.25/d)*k+.9375; return n*(k-=2.625/d)*k+.984375; };
const shadow=()=>{ try{ window.__shadowDirty&&window.__shadowDirty(); }catch(e){} };
const snd=n=>{ try{ window.RPSound&&window.RPSound.play(n); }catch(e){} };
function hideAll(st){ (st||[]).forEach(o=>{ o.visible=false; }); }
function drop(o,ms){ if(o.userData.y0==null) o.userData.y0=o.position.y; const y0=o.userData.y0; o.visible=true; o.position.y=y0+120; snd('snap');
  tween(ms||1100,k=>{ o.position.y=y0+120*(1-bounce(k)); }); }
function pop(o,ms){ o.visible=true; o.scale.setScalar(0.001); tween(ms||900,k=>{ const e=k>=1?1:1-(1+7*k)*Math.exp(-7*k); o.scale.setScalar(Math.max(0.001,e)); }); }
// house rising out of the ground in 1966: first floor, then second floor, then the roof
const HP=()=>[RP.f1,RP.f2,RP.roof].filter(Boolean);
function houseFlat(){ HP().forEach(o=>{ if(o.userData.lsY==null) o.userData.lsY=o.position.y; o.position.y=o.userData.lsY-44; o.visible=false; }); shadow(); RP.requestRender(); }
function houseRise(){ snd('peel'); HP().forEach((o,i)=>setTimeout(()=>{ const y0=o.userData.lsY; if(y0==null) return; o.visible=true; const from=o.position.y;
  tween(1500,k=>{ const e=k>=1?1:1-(1+6.5*k)*Math.exp(-6.5*k)*(1-k); o.position.y=from+(y0-from)*e; shadow(); }); },i*900)); }
function houseReset(){ HP().forEach(o=>{ if(o.userData.lsY!=null){ o.position.y=o.userData.lsY; o.userData.lsY=null; } o.visible=true; }); shadow(); RP.requestRender(); }
// farm strip: the boundary draws itself in, the furrows plow across, then it dissolves into Lot 4
function farmDraw(g){ const ol=g.userData.ol, fm=g.userData.fm; if(!ol) return; const n=ol.geometry.attributes.position.count;
  ol.geometry.setDrawRange(0,2); tween(3600,k=>{ ol.geometry.setDrawRange(0,Math.max(2,Math.round(n*k))); },easeIO);
  if(fm){ fm.material.userData.o=0; fm.material.opacity=0; const tx=fm.material.map; setTimeout(()=>tween(4200,k=>{ fm.material.opacity=0.42*k; if(tx) tx.offset.y=-(1-k)*3; if(k>=1) fm.material.userData.o=0.42; },easeOut),1800); } }
// soil core: a drill bit goes down and the layers fill in behind it
function drill(g){ const col=g.userData.col; if(!col) return; const parts=[]; col.children.forEach(o=>{ if(o.isMesh&&o.userData.d!=null&&o.geometry.type==='CylinderGeometry') parts.push(o); });
  const labs=col.children.filter(o=>o.isSprite); labs.forEach(l=>{ l.visible=false; });
  let bit=g.userData.bit; if(!bit){ bit=new T.Mesh(new T.ConeGeometry(3.2,7,24),mat(0xb8c0c8,1,false)); bit.rotation.x=Math.PI; bit.renderOrder=26; col.add(bit); g.userData.bit=bit; }
  const L=parts.map(m=>{ const h=m.geometry.parameters.height; return {m,a:m.userData.d,h}; });
  let wt=col.children.find(o=>o.geometry&&o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop>8); if(wt) wt.visible=false;
  bit.visible=true; tween(9000,k=>{ const d=112*k; bit.position.y=-d-2;
    L.forEach(({m,a,h})=>{ const f=Math.max(0,Math.min(1,(d-a)/h)); m.visible=f>0; m.scale.y=Math.max(0.001,f); m.position.y=-(a+h*f/2); });
    labs.forEach(l=>{ if(!l.visible&&d>=(l.userData.d||0)){ l.visible=true; l.material.opacity=0; tween(600,q=>{ l.material.opacity=q; }); } });
    if(wt&&!wt.visible&&d>=8){ wt.visible=true; wt.scale.set(0.2,1,0.2); tween(1400,q=>{ const e=easeOut(q); wt.scale.set(0.2+0.8*e,1,0.2+0.8*e); }); }
    if(k>=1) bit.visible=false; },easeIO); }
// lot 4: its outline draws in when the strip dissolves
function lotSwap(g){ const lg=g.children.find(o=>o.userData.k==='lot66'), fm=g.userData.fm; if(!lg) return; snd('done');
  lg.children.forEach(o=>{ if(o.material){ o.material.userData.o=1; tween(1600,k=>{ o.material.opacity=k; }); } });
  if(fm) tween(2200,k=>{ fm.material.opacity=0.42*(1-k)+0.1*k; }); }
// glowing ring that pulses under a pin
function pulse(g,o,c){ const r=new T.Mesh(new T.RingGeometry(3,4.2,48),mat(c||0xffffff,0.9,false)); r.rotation.x=-Math.PI/2; r.position.copy(o.position); r.position.y+=0.5; r.renderOrder=23; g.add(r);
  let on=true; g.userData.stopPulse=()=>{ on=false; g.remove(r); }; const t0=performance.now();
  const f=t=>{ if(!on) return; const k=((t-t0)/2200)%1; r.scale.setScalar(1+k*5); r.material.opacity=0.9*(1-k); RP.requestRender(); requestAnimationFrame(f); }; requestAnimationFrame(f); }


// ---------- 12/14/26 cinematic camera: slow dolly, crane and tracking shots on the story clock ----------
const CAM={job:null,raf:0,last:0};
function camState(){ const t=ctl.target, p=cam.position, dx=p.x-t.x, dy=p.y-t.y, dz=p.z-t.z, d=Math.hypot(dx,dy,dz)||1;
  return {x:t.x,y:t.y,z:t.z,d,ph:Math.acos(Math.max(-1,Math.min(1,dy/d))),az:Math.atan2(dx,dz)}; }
function camPut(x,y,z,d,ph,az){ ctl.target.set(x,y,z); cam.position.set(x+d*Math.sin(ph)*Math.sin(az),y+d*Math.cos(ph),z+d*Math.sin(ph)*Math.cos(az)); ctl.update(); RP.requestRender(); }
// move: at=[x,z,dist,polar,azimuth or null,y or null]; spin adds that many radians of orbit over the move
function camMove(at,ms,spin){ if(reduce){ fly(at); return; } camJob({kind:'move',to:at,ms,spin:spin||0}); }
// track: keep a moving thing in frame; get() returns its world position
function camTrack(get,d,ph,ms,spin){ if(reduce) return; camJob({kind:'track',get,d,ph,ms,spin:spin||0}); }
function camJob(j){ j.s=camState(); j.el=0; CAM.job=j; CAM.last=performance.now(); if(!CAM.raf) CAM.raf=requestAnimationFrame(camTick); }
function camTick(t){ CAM.raf=0; const j=CAM.job; if(!j||P.hold||!P.el){ CAM.job=null; return; }
  const dt=Math.min(1000,t-CAM.last); CAM.last=t; if(P.run||P.manual) j.el+=dt; const k=Math.min(1,j.el/j.ms), e=0.5-0.5*Math.cos(Math.PI*k), s=j.s;
  if(j.kind==='move'){ const a=j.to, y1=a[5]==null?s.y:a[5]; let az1=a[4]==null?s.az:a[4]; while(az1-s.az>Math.PI) az1-=2*Math.PI; while(az1-s.az<-Math.PI) az1+=2*Math.PI;
    const d=Math.exp(Math.log(s.d)+(Math.log(a[2])-Math.log(s.d))*e);
    camPut(s.x+(a[0]-s.x)*e,s.y+(y1-s.y)*e,s.z+(a[1]-s.z)*e,d,s.ph+(a[3]-s.ph)*e,s.az+(az1-s.az)*e+j.spin*e); }
  else { const g=j.get(); if(!g) { CAM.job=null; return; } const c=camState(), f=1-Math.exp(-dt/350), q=Math.min(1,k*3.5), eq=easeOut(q);
    camPut(c.x+(g.x-c.x)*f,c.y+(g.y-c.y)*f,c.z+(g.z-c.z)*f,Math.exp(Math.log(s.d)+(Math.log(j.d)-Math.log(s.d))*eq),s.ph+(j.ph-s.ph)*eq,c.az+j.spin*dt/j.ms); }
  if(k<1) CAM.raf=requestAnimationFrame(camTick); else { CAM.job=null; CAM.endT=performance.now(); } }

// ---------- era looks: a color grade on the 3D view, plus vignette and film grain while the story plays ----------
const GRADE={ice:'saturate(.55) hue-rotate(-14deg) brightness(1.06) contrast(1.07)',native:'saturate(.82) sepia(.2) contrast(1.04)',old:'sepia(.58) saturate(.78) contrast(1.07) brightness(.97)',
  bw:'grayscale(.92) contrast(1.2) brightness(.97)',k66:'saturate(1.32) sepia(.24) contrast(1.07) hue-rotate(-6deg)',warm:'saturate(1.12) sepia(.12) contrast(1.03)',now:''};
function grade(k){ const c=RP.renderer&&RP.renderer.domElement; if(!c) return; c.style.transition=reduce?'none':'filter 1.8s ease'; c.style.filter=GRADE[k]||''; }
const FX={el:null};
function fxOn(on){ if(on&&!FX.el){ const d=document.createElement('div'); d.className='ls-fx'; d.setAttribute('aria-hidden','true');
    const lite=matchMedia('(pointer: coarse)').matches||reduce;
    let grain=''; if(!lite){ const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d'), im=x.createImageData(128,128); for(let i=0;i<im.data.length;i+=4){ const v=Math.random()*255; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255; } x.putImageData(im,0,0); grain=cv.toDataURL(); }
    d.innerHTML=`<i class="vg"></i>${grain?`<i class="gr" style="background-image:url(${grain})"></i>`:''}`; document.body.appendChild(d); FX.el=d; requestAnimationFrame(()=>d.classList.add('on')); }
  else if(!on&&FX.el){ const d=FX.el; FX.el=null; d.classList.remove('on'); setTimeout(()=>d.remove(),900); } }
const css2=document.createElement('style'); css2.textContent=`
.ls-fx{position:fixed;inset:0;z-index:43;pointer-events:none;opacity:0;transition:opacity 1.2s ease}.ls-fx.on{opacity:1}
.ls-fx .vg{position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 45%,transparent 55%,rgba(0,0,0,.5) 100%)}
.ls-fx .gr{position:absolute;inset:-64px;opacity:.07;mix-blend-mode:overlay;animation:lsGr .9s steps(6) infinite}
@keyframes lsGr{0%{transform:translate(0,0)}20%{transform:translate(-22px,14px)}40%{transform:translate(18px,-30px)}60%{transform:translate(-36px,-8px)}80%{transform:translate(28px,24px)}100%{transform:translate(0,0)}}
.ls-tag{font:600 11px var(--f-num,ui-monospace,monospace);color:var(--muted,#666);letter-spacing:.03em;margin-left:6px}
@media (prefers-reduced-motion:reduce){.ls-fx .gr{animation:none}}`; document.head.appendChild(css2);

// ---------- reenactment models (illustrations: shapes, sizes and places are approximate) ----------
const lam=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c,transparent:true,opacity:1},o||{}));
const box=(w,h,d,m,x,y,z)=>{ const o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x||0,y||0,z||0); return o; };
const tag=(t,h)=>lab(t,{h:h||6});
const at3=(x,z,dy)=>new T.Vector3(x,gY(x,z)+(dy||0),z);
// a gable roof as a stretched four sided cone turned square to its walls
function gable(w,d,h,m){ const r=new T.Mesh(new T.ConeGeometry(Math.SQRT1_2*Math.max(w,d),h,4),m); r.rotation.y=Math.PI/4; r.scale.set(w/Math.max(w,d),1,d/Math.max(w,d)); return r; }
function building(w,d,h,wall,roof){ const g=new T.Group(); g.add(box(w,h,d,lam(wall),0,h/2,0)); const r=gable(w*1.08,d*1.1,h*0.6,lam(roof)); r.position.y=h+h*0.3; g.add(r); return g; }
// 1. ice sheet that melts back to the north
function mkIce(){ const g=grp('ice'), W=42000, slab=box(W,900,W,lam(0xeaf3fa,{opacity:0.9}));
  slab.rotation.y=Math.atan2(N[0],N[1]); const c=[HOUSE[0]+N[0]*(W/2-5000),HOUSE[1]+N[1]*(W/2-5000)]; slab.position.set(c[0],gY(HOUSE[0],HOUSE[1])+250,c[1]); g.add(slab);
  const s=tag('Ice sheet, about a mile thick (illustration)',260); s.position.set(c[0]-N[0]*(W/2-9000),1400,c[1]-N[1]*(W/2-9000)); g.add(s);
  g.userData.retreat=()=>{ const x0=slab.position.x, z0=slab.position.z; tween(10000,k=>{ slab.position.x=x0+N[0]*26000*k; slab.position.z=z0+N[1]*26000*k; slab.material.opacity=0.9*(1-k*k); s.material.opacity=1-k; },easeIO); };
  g.userData.reset=()=>{ slab.position.set(c[0],slab.position.y,c[1]); slab.material.opacity=0.9; s.material.opacity=1; }; return g; }
// 2. a canoe on the Scantic and a riverside camp
function riverPath(){ const S=(typeof NBR==='object'&&NBR.streams||[]).filter(s=>/Scantic/.test(s.n)); let best=null;
  S.forEach(s=>s.p.forEach(p=>{ const d=Math.hypot(p[0],p[1]); if(!best||d<best.d) best={d,s}; }));
  if(!best) return null; const m2ll=(e,n)=>[NBR.house[0]+n/111000,NBR.house[1]+e/(111000*Math.cos(NBR.house[0]*Math.PI/180))];
  const pts=best.s.p.filter(p=>Math.hypot(p[0],p[1])<900).map(p=>{ const [la,lo]=m2ll(p[0],p[1]); const w=T3.ll2w(la,lo); return [w[0],w[1]]; });
  if(pts.length<2) return null; const out=[]; for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i], n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/20)); for(let k=0;k<n;k++) out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]); }
  out.push(pts[pts.length-1]); return out; }
function mkCamp(){ const at3c=(x,z,dy)=>{ const v=at3(x,z,dy); v.y=Math.max(v.y,dy||0); return v; }; const g=grp('camp'), path=riverPath(); g.userData.path=path; if(!path) return g;
  const canoe=new T.Group(), hull=box(16,1.3,2.8,lam(0x6b4423)); hull.scale.set(1,1,1); canoe.add(hull);
  [-4,4].forEach(x=>{ const p=new T.Mesh(new T.CylinderGeometry(0.45,0.55,2.6,8),lam(0x7a4a30)); p.position.set(x,1.8,0); canoe.add(p); const h=new T.Mesh(new T.SphereGeometry(0.5,10,8),lam(0x3a2418)); h.position.set(x,3.4,0); canoe.add(h); });
  g.add(canoe); g.userData.canoe=canoe;
  // camp on the bank closest to the house
  let ci=0, cd=1e9; path.forEach((p,i)=>{ const d=Math.hypot(p[0]-HOUSE[0],p[1]-HOUSE[1]); if(d<cd){ cd=d; ci=i; } });
  const a=path[Math.max(0,ci-1)], b=path[Math.min(path.length-1,ci+1)], tx=b[0]-a[0], tz=b[1]-a[1], tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
  const side=((HOUSE[0]-path[ci][0])*nx+(HOUSE[1]-path[ci][1])*nz)>0?1:-1;
  [[30,0],[44,16],[40,-18]].forEach(([o,s2])=>{ const x=path[ci][0]+nx*o*side+tx/tl*s2, z=path[ci][1]+nz*o*side+tz/tl*s2;
    const w=new T.Mesh(new T.SphereGeometry(7,18,10,0,Math.PI*2,0,Math.PI/2),lam(0x8a6a48)); w.scale.y=0.85; w.position.copy(at3c(x,z)); g.add(w); });
  const fx=path[ci][0]+nx*38*side, fz=path[ci][1]+nz*38*side, fire=new T.Mesh(new T.SphereGeometry(1.1,10,8),mat(0xff8a3a,1)); fire.position.copy(at3c(fx,fz,0.6)); g.add(fire);
  const smoke=[]; for(let i=0;i<7;i++){ const s=new T.Mesh(new T.SphereGeometry(1.6,10,8),mat(0xcfcfcf,0.0)); s.position.copy(fire.position); g.add(s); smoke.push(s); }
  g.userData.smoke=()=>{ const t0=performance.now(); let on=true; g.userData.stopSmoke=()=>{ on=false; }; const f=t=>{ if(!on||!g.visible) return; smoke.forEach((s,i)=>{ const k=(((t-t0)/4200)+i/smoke.length)%1; s.position.set(fire.position.x+Math.sin(k*5+i)*2*k,fire.position.y+k*26,fire.position.z+k*6); s.scale.setScalar(1+k*2.4); s.material.opacity=0.45*(1-k); }); RP.requestRender(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const lb=tag('Reenactment: canoe and camp (illustration)',7); lb.position.copy(at3c(fx,fz,24)); g.add(lb);
  { const lo=ci>=8?ci-8:ci+8, raw=(lo<ci?path.slice(lo,ci+1):path.slice(ci,lo+1).reverse());
    const sm=raw.map((p,i)=>{ const a=raw[Math.max(0,i-2)], b=raw[Math.min(raw.length-1,i+2)]; return i===0||i===raw.length-1?p:[(a[0]+p[0]*2+b[0])/4,(a[1]+p[1]*2+b[1])/4]; });
    const L=[0]; for(let i=1;i<sm.length;i++) L.push(L[i-1]+Math.hypot(sm[i][0]-sm[i-1][0],sm[i][1]-sm[i-1][1])); const tot=L[L.length-1]||1;
    const at=d=>{ d=Math.max(0,Math.min(tot,d)); let i=1; while(i<L.length-1&&L[i]<d) i++; const r=(d-L[i-1])/((L[i]-L[i-1])||1), a=sm[i-1], b=sm[i]; return [a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]; };
    const place=(d,yaw)=>{ const p=at(d), q=at(d+14), t=performance.now()/1000; let want=Math.atan2(-(q[1]-p[1]),q[0]-p[0]); if(yaw==null) yaw=want; let dA=want-yaw; dA=Math.atan2(Math.sin(dA),Math.cos(dA)); yaw+=dA*0.06;
      canoe.position.copy(at3c(p[0],p[1],1+Math.sin(t*1.3)*0.12)); canoe.rotation.set(Math.sin(t*0.9)*0.025,yaw,Math.sin(t*1.3+1)*0.015,'YXZ');
      canoe.children.forEach((c,j)=>{ if(j&&c.geometry.type==='CylinderGeometry') c.rotation.x=Math.sin(t*2.2+j)*0.22; }); return yaw; };
    let yaw=null; place(0,null);
    g.userData.paddle=ms=>{ yaw=null; tween(ms,k=>{ const u=0.5*k+0.5*Math.sin(k*Math.PI/2); yaw=place(u*tot,yaw); }); }; }
  return g; }
// 3. a working mill with a turning water wheel at the Ravine mill site
function mkMill(){ const g=grp('mill'), poi=(typeof NBR==='object'&&NBR.pois||[]).find(p=>/Ravine/.test(p.n))||{lat:42.0598,lon:-72.4312};
  const [x,z]=T3.ll2w(poi.lat,poi.lon), b=building(44,26,22,0xb89a74,0x5b4a3e); b.position.copy(at3(x,z)); g.add(b);
  const wheel=new T.Group(); wheel.position.copy(at3(x+30,z,13)); wheel.rotation.y=Math.PI/2; g.add(wheel);
  const rim=new T.Mesh(new T.TorusGeometry(11,0.7,8,40),lam(0x4a3524)); wheel.add(rim); const rim2=rim.clone(); rim2.position.z=5; wheel.add(rim2);
  for(let i=0;i<12;i++){ const s=box(0.6,22,0.6,lam(0x5a4030)); s.rotation.z=i*Math.PI/12; wheel.add(s); const pd=box(1,3.6,5.4,lam(0x5a4030)); const a=i*Math.PI/6; pd.position.set(Math.cos(a)*11,Math.sin(a)*11,2.5); pd.rotation.z=a; wheel.add(pd); }
  const dam=box(140,9,7,lam(0x8d8a82)); dam.position.copy(at3(x+44,z+50,2)); g.add(dam);
  const pond=new T.Mesh(new T.PlaneGeometry(160,90),mat(0x3d7fa6,0.75)); pond.rotation.x=-Math.PI/2; pond.position.copy(at3(x+44,z+100,3)); g.add(pond);
  const lb=tag('Ravine Mill, 1858 to 1904 (reenactment)',9); lb.position.copy(at3(x,z,44)); g.add(lb);
  g.userData.spin=()=>{ let on=true; g.userData.stopSpin=()=>{ on=false; }; let l=performance.now(); const f=t=>{ if(!on||!g.visible) return; wheel.rotateZ?wheel.rotateZ(-(t-l)/1000*0.9):(wheel.rotation.z-=(t-l)/1000*0.9); l=t; RP.requestRender(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  g.userData.c=[x,z]; return g; }
// 4. the Twohig farmstead and a plow team working the strip
function mkFarm(){ const g=grp('farm'), F=(groups.ghost||mkGhost()).userData.F; if(!F) return g; const P2=F.P;
  const h=P2(F.RD-70,F.WID-70), house=building(30,20,18,0xe8e1cf,0x4f4b48); house.position.copy(at3(h[0],h[1])); house.rotation.y=Math.atan2(E[0],E[1]); g.add(house);
  const bn=P2(F.RD-150,F.WID-130), barn=building(40,60,26,0x8c3b2e,0x3f3a36); barn.position.copy(at3(bn[0],bn[1])); barn.rotation.y=house.rotation.y; g.add(barn);
  const l1=tag('Twohig farmhouse (place approximate)',10); l1.position.copy(at3(h[0],h[1],40)); g.add(l1);
  const team=new T.Group(), horse=new T.Group(), brown=lam(0x5e3b22); horse.add(box(7,3,2.4,brown,0,4.6,0));
  [[-2.6,-0.8],[-2.6,0.8],[2.6,-0.8],[2.6,0.8]].forEach(([a,b2])=>horse.add(box(0.6,3.4,0.6,brown,a,1.7,b2)));
  const neck=box(1.4,3.2,1.2,brown,4,6.4,0); neck.rotation.z=-0.5; horse.add(neck); horse.add(box(2.6,1.2,1.1,brown,5.4,7.6,0));
  team.add(horse); const man=new T.Mesh(new T.CylinderGeometry(0.6,0.7,5,8),lam(0x2f3a4a)); man.position.set(-10,2.5,0); team.add(man);
  const hd=new T.Mesh(new T.SphereGeometry(0.6,10,8),lam(0xd9b38c)); hd.position.set(-10,5.6,0); team.add(hd); team.add(box(5,0.3,0.3,lam(0x333333),-6,2,0));
  g.add(team); g.userData.team=team;
  // back and forth rows across the strip near your lot
  const rows=[]; for(let r=0;r<5;r++){ const n=F.RD-560-r*26, a=P2(n,40), b=P2(n,F.WID-40); rows.push(r%2?[b,a]:[a,b]); }
  g.userData.plow=ms=>{ tween(ms,k=>{ const f=k*rows.length, i=Math.min(rows.length-1,Math.floor(f)), r=f-i, [a,b]=rows[i], x=a[0]+(b[0]-a[0])*r, z=a[1]+(b[1]-a[1])*r;
      team.position.copy(at3(x,z)); team.rotation.y=Math.atan2(-(b[1]-a[1]),b[0]-a[0]); horse.position.y=Math.abs(Math.sin(k*160))*0.35; }); };
  return g; }
// 5. walking the bounds in 1938: a marker walks the strip's edge, drawing the line as it goes
function mkBounds(){ const g=grp('bounds'), F=(groups.ghost||mkGhost()).userData.F; if(!F) return g; const C=F.C.concat([F.C[0]]), pts=[];
  for(let i=1;i<C.length;i++){ const a=C[i-1], b=C[i]; for(let k=0;k<80;k++){ const x=a[0]+(b[0]-a[0])*k/80, z=a[1]+(b[1]-a[1])*k/80; pts.push(at3(x,z,2)); } }
  const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),lmat(0xffe08a,1)); line.renderOrder=22; g.add(line); g.userData.line=line;
  const dot=new T.Mesh(new T.SphereGeometry(6,16,12),mat(0xffe08a,1,false)); dot.renderOrder=23; g.add(dot); g.userData.dot=dot;
  const pile=new T.Group(); for(let i=0;i<7;i++){ const s=new T.Mesh(new T.SphereGeometry(1.4+Math.random(),8,6),lam(0x9a968c)); s.position.set(Math.cos(i)*2.2,0.8+(i>4?1.4:0),Math.sin(i*1.7)*2.2); pile.add(s); }
  pile.add(box(0.5,7,0.5,lam(0x7a5a3a),0,3.5,0)); pile.position.copy(at3(F.C[3][0],F.C[3][1])); g.add(pile);
  const pl=tag('"a stake in a pile of field stones" (corner unknown)',22); pl.position.copy(at3(F.C[3][0],F.C[3][1],40)); g.add(pl);
  g.userData.walk=ms=>{ const n=pts.length; line.geometry.setDrawRange(0,2); tween(ms,k=>{ const i=Math.min(n-1,Math.round(k*(n-1))); dot.position.copy(pts[i]); line.geometry.setDrawRange(0,Math.max(2,i+1)); },easeIO); };
  return g; }
// 6. 1966: a cellar hole, wall framing at 16 inch centers and gambrel rafters, before the house rises
function mkBuild(){ const g=new T.Group(); g.visible=false; RP.local.add(g); groups.build=g; const GY=RP.GY, U=38.04, V=24.34;
  const hole=box(U+4,0.4,V+4,lam(0x3b2f26),U/2,GY+0.25,V/2); g.add(hole); g.userData.hole=hole;
  const seg=[], P3=(u,y,v)=>new T.Vector3(u,y,v), add=(a,b)=>{ seg.push(a,b); };
  const per=[[0,0],[U,0],[U,V],[0,V],[0,0]]; for(let i=1;i<per.length;i++){ const [u0,v0]=per[i-1], [u1,v1]=per[i], L=Math.hypot(u1-u0,v1-v0), n=Math.round(L/1.333);
    for(let k=0;k<=n;k++){ const u=u0+(u1-u0)*k/n, v=v0+(v1-v0)*k/n; add(P3(u,GY+0.5,v),P3(u,GY+8.3,v)); } add(P3(u0,GY+0.5,v0),P3(u1,GY+0.5,v1)); add(P3(u0,GY+8.3,v0),P3(u1,GY+8.3,v1)); }
  const Gm=[[-0.7,8.3],[2.9,16.7],[12.15,20.55],[21.4,16.7],[25.0,8.3]]; for(let u=0;u<=U+0.01;u+=2){ for(let i=1;i<Gm.length;i++) add(P3(u,GY+Gm[i-1][1],Gm[i-1][0]),P3(u,GY+Gm[i][1],Gm[i][0])); }
  add(P3(0,GY+20.55,12.15),P3(U,GY+20.55,12.15));
  const fr=new T.LineSegments(new T.BufferGeometry().setFromPoints(seg),new T.LineBasicMaterial({color:0xd9b07a,transparent:true,opacity:1})); g.add(fr); g.userData.fr=fr;
  const lb=tag('Framing, 1966 (illustration)',4); lb.position.set(U/2,GY+26,V/2); g.add(lb);
  return g; }
// 7. a drilling rig over the soil core
function addRig(g){ if(g.userData.rig) return g.userData.rig; const col=g.userData.col, rig=new T.Group(), m=lam(0x9aa3ab), top=new T.Vector3(0,44,0);
  for(let i=0;i<3;i++){ const a=i*Math.PI*2/3, foot=new T.Vector3(Math.cos(a)*11,0,Math.sin(a)*11), len=foot.distanceTo(top), leg=new T.Mesh(new T.CylinderGeometry(0.4,0.5,len,8),m);
    leg.position.set(foot.x/2,22,foot.z/2); const dx=-foot.x, dy=44, dz=-foot.z, dl=Math.hypot(dx,dy,dz); if(leg.quaternion&&leg.quaternion.setFromUnitVectors) leg.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/dl,dy/dl,dz/dl)); rig.add(leg); }
  const cable=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,44,0),new T.Vector3(0,0,0)]),lmat(0x333333,1)); rig.add(cable); rig.userData.cable=cable;
  const l=tag('Well drilling rig, 1966 (illustration)',4.4); l.position.set(0,50,0); rig.add(l); col.add(rig); g.userData.rig=rig; return rig; }
// lights on at the end: the night button turns the windows on
function lightsOn(on){ const b=$('mc-night'); if(!b) return; const pressed=b.getAttribute('aria-pressed')==='true'; if(on&&!pressed){ b.click(); P.lit=true; } else if(!on&&P.lit&&pressed){ b.click(); P.lit=false; } }
const MK2={ice:mkIce,camp:mkCamp,mill:mkMill,farm:mkFarm,bounds:mkBounds};
// ---------- v4: period vehicles and atmosphere (all illustrations) ----------
const PHN=!!RP.PHONE||innerWidth<700;
function wheel(m,x,y,z,r){ const w=new T.Mesh(new T.CylinderGeometry(r,r,0.75,14),m); w.rotation.z=Math.PI/2; w.position.set(x,y,z); return w; }
function mkCar(){ const g=new T.Group(); g.visible=false; RP.local.add(g); groups.car=g; const GY=RP.GY, car=new T.Group(); g.add(car);
  const body=lam(0x5fb8b0), chrome=lam(0xd8dde0), tire=lam(0x1c1c1c), glass=lam(0x9fc3d6,{opacity:0.75}), white=lam(0xf1efe6);
  car.add(box(6.4,1.9,17.2,body,0,GY+2.1,0), box(5.6,1.6,8.2,white,0,GY+3.85,0.6), box(5.7,1.2,8.3,glass,0,GY+3.8,0.6), box(6.5,0.45,0.4,chrome,0,GY+1.5,8.6), box(6.5,0.45,0.4,chrome,0,GY+1.5,-8.6));
  [[-2.9,5.6],[2.9,5.6],[-2.9,-5.6],[2.9,-5.6]].forEach(([x,z])=>car.add(wheel(tire,x,GY+1.25,z,1.25)));
  const lb=tag('1966 sedan (illustration)',3); lb.position.set(0,GY+9,0); car.add(lb);
  g.userData.roll=()=>{ car.position.set(-23.5,0,95); car.rotation.y=0; tween(5200,k=>{ car.position.z=95-81*k; },easeOut); }; return g; }
function mkTruck(){ const g=new T.Group(); g.visible=false; RP.local.add(g); groups.truck=g; const GY=RP.GY, t=new T.Group(); g.add(t);
  const cab=lam(0xf0f0ee), boxm=lam(0xe8e6df), stripe=lam(0xf2c400), tire=lam(0x1c1c1c), glass=lam(0x2b3a44,{opacity:0.85});
  t.add(box(7.8,10,15,boxm,0,GY+6.6,-3), box(7.9,1.1,15.1,stripe,0,GY+5,-3), box(7.4,6.2,6,cab,0,GY+4.6,7.6), box(7.2,2.4,0.3,glass,0,GY+6.4,10.65));
  [[-3.4,7.6],[3.4,7.6],[-3.4,-6.5],[3.4,-6.5],[-3.4,-3.4],[3.4,-3.4]].forEach(([x,z])=>t.add(wheel(tire,x,GY+1.5,z,1.5)));
  const ramp=box(3.6,0.25,9,lam(0x9aa0a4),0,GY+1.3,-14.6); ramp.rotation.x=-0.17; t.add(ramp);
  const lb=tag('Moving day, 2026 (illustration)',3); lb.position.set(0,GY+15,-3); t.add(lb);
  t.position.set(-23.5,0,46); g.userData.back=()=>{ t.position.z=96; tween(6000,k=>{ t.position.z=96-50*k; },easeOut); }; return g; }
// snow that follows the camera target; sized in screen pixels so it reads at any zoom
function mkSnow(){ const g=grp('snow'), n=PHN?500:1400, a=new Float32Array(n*3); for(let i=0;i<n*3;i++) a[i]=Math.random()*2-1;
  const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(a,3));
  const m=new T.PointsMaterial({color:0xffffff,size:PHN?2.2:2.6,sizeAttenuation:false,transparent:true,opacity:0.85,depthWrite:false,fog:false}); m.userData.o=0.85;
  const pts=new T.Points(geo,m); pts.frustumCulled=false; g.add(pts);
  g.userData.tick=dt=>{ const tg=ctl.target, d=cam.position.distanceTo(tg), S=d*0.55; g.position.set(tg.x,tg.y+S*0.2,tg.z); g.scale.setScalar(S); const p=geo.attributes.position.array, t=performance.now()/1000;
    for(let i=0;i<n;i++){ let y=p[i*3+1]-dt*0.00022*(1+(i%5)*0.15); if(y<-1) y+=2; p[i*3+1]=y; p[i*3]+=Math.sin(t*0.7+i)*dt*0.00003; } geo.attributes.position.needsUpdate=true; }; return g; }
// fireflies around the yard at dusk: two blinking sets
function mkFlies(){ const g=new T.Group(); g.visible=false; RP.local.add(g); groups.flies=g; const GY=RP.GY, sets=[];
  for(let s=0;s<2;s++){ const n=PHN?26:44, a=new Float32Array(n*3); for(let i=0;i<n;i++){ a[i*3]=-45+Math.random()*130; a[i*3+1]=GY+1.5+Math.random()*9; a[i*3+2]=-60+Math.random()*130; }
    const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(a,3)); geo.userData.b=a.slice();
    const m=new T.PointsMaterial({color:0xffe27a,size:PHN?3.5:4.5,sizeAttenuation:false,transparent:true,opacity:0.9,depthWrite:false,blending:T.AdditiveBlending}); m.userData.o=0.9;
    const pts=new T.Points(geo,m); pts.frustumCulled=false; g.add(pts); sets.push(pts); }
  g.userData.tick=()=>{ const t=performance.now()/1000; sets.forEach((pts,s)=>{ const k=0.5+0.5*Math.sin(t*(1.7+s*0.6)+s*2.1); if(g.userData.on) pts.material.opacity=0.15+0.85*k*k;
    const p=pts.geometry.attributes.position.array, b=pts.geometry.userData.b; for(let i=0;i<p.length;i+=3){ p[i]=b[i]+Math.sin(t*0.4+i)*2.2; p[i+1]=b[i+1]+Math.sin(t*0.9+i*1.3)*0.9; p[i+2]=b[i+2]+Math.cos(t*0.35+i)*2.2; } pts.geometry.attributes.position.needsUpdate=true; }); }; return g; }
Object.assign(MK2,{car:mkCar,truck:mkTruck,snow:mkSnow,flies:mkFlies});
// one frame loop for live props (snow, fireflies)
const LIVE={raf:0,last:0}; function liveOn(){ if(LIVE.raf||reduce) return; LIVE.last=performance.now(); const f=t=>{ const dt=Math.min(80,t-LIVE.last); LIVE.last=t; let any=false;
  ['snow','flies'].forEach(k=>{ const g=groups[k]; if(g&&g.visible&&P.props&&P.props.has(k)){ any=true; g.userData.on=true; g.userData.tick(dt); } }); if(any) RP.requestRender(); LIVE.raf=any?requestAnimationFrame(f):0; }; LIVE.raf=requestAnimationFrame(f); }

// ---------- v4: narrator and score ----------
const SND={on:RPX.LS.get('rp-ls-sound','0')==='1'};
const VO={ok:'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined',tok:0,voice:null,on:RPX.LS.get('rp-ls-voice','0')==='1'};
function pickVoice(){ if(!VO.ok) return null; const v=speechSynthesis.getVoices().filter(x=>/^en(-|_)?/i.test(x.lang)); if(!v.length) return null;
  const us=x=>/en[-_]us/i.test(x.lang)?1:0, pref=[/online \(natural\)/i,/natural|neural/i,/premium/i,/enhanced/i,/google us english/i,/google uk english (fe)?male/i,/ava|zoe|evan|nathan|samantha/i,/network/i,/aria|jenny|guy|daniel/i];
  for(const r of pref){ const h=v.filter(x=>r.test(x.name)).sort((a,b)=>us(b)-us(a)||(b.localService?0:1)-(a.localService?0:1))[0]; if(h) return h; } return v.find(us)||v[0]; }
if(VO.ok){ VO.voice=pickVoice(); speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',()=>{ VO.voice=pickVoice(); }); }
// speak lines from index j; onLine(j) as each starts, onEnd() after the last
function say(L,j,onLine,onEnd){ if(!VO.ok) return onEnd(); speechSynthesis.cancel(); const tok=++VO.tok;
  const next=q=>{ if(tok!==VO.tok) return; if(q>=L.length) return onEnd(); onLine(q); const u=new SpeechSynthesisUtterance(L[q].replace(/≈/g,'about ').replace(/(\d) ft\b/g,'$1 feet').replace(/\bNo\. /g,'number '));
    if(VO.voice) u.voice=VO.voice; u.lang=(VO.voice&&VO.voice.lang)||'en-US'; u.rate=0.92; u.pitch=1; u.onend=()=>setTimeout(()=>next(q+1),380); u.onerror=e=>{ if(tok===VO.tok&&e.error!=='interrupted'&&e.error!=='canceled') next(q+1); }; speechSynthesis.speak(u); MU.duck(true); };
  next(j); }
function hush(){ VO.tok++; if(VO.ok) speechSynthesis.cancel(); MU.duck(false); }
// 12/15/26 cinematic score: string-like pad, sub bass, timpani pulse, plucked arpeggio and bells through a hall reverb.
// Each era has its own chord, tempo and energy; every chapter opens on a low boom with a cymbal swell.
const ERA={ice:[38,45,52,57,64],native:[45,52,57,60,64],old:[50,57,62,66,69],bw:[40,47,55,59,62],k66:[48,55,59,64,67],now:[41,48,57,60,64],warm:[43,50,59,62,69]};
const TEMPO={ice:60,native:72,old:88,bw:66,k66:100,now:78,warm:84}, ENERGY={ice:.4,native:.6,old:.85,bw:.5,k66:.95,now:.65,warm:1};
const MU={ctx:null,m:null,bus:null,on:false,era:null,pad:null,tm:0,nt:0,st:0,lvl:0.5,
  init(){ if(this.ctx) return true; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false; try{
    const c=this.ctx=new AC(), m=this.m=c.createGain(); m.gain.value=0; const cp=c.createDynamicsCompressor(); cp.threshold.value=-18; cp.ratio.value=4; cp.attack.value=0.01; cp.release.value=0.3; m.connect(cp); cp.connect(c.destination);
    const bus=this.bus=c.createGain(); bus.connect(m);
    const len=c.sampleRate*3.2|0, ir=c.createBuffer(2,len,c.sampleRate); for(let ch=0;ch<2;ch++){ const d=ir.getChannelData(ch); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2); }
    const rv=c.createConvolver(); rv.buffer=ir; const wet=c.createGain(); wet.gain.value=0.55; bus.connect(rv); rv.connect(wet); wet.connect(m);
    const dl=c.createDelay(1.5), fb=c.createGain(), dw=c.createGain(); dl.delayTime.value=0.375; fb.gain.value=0.32; dw.gain.value=0.22; this.echo=c.createGain(); this.echo.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dw); dw.connect(bus);
    this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate); const nd=this.noise.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
    return true; }catch(e){ return false; } },
  ramp(v,s){ if(!this.ctx) return; const g=this.m.gain, t=this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(v,t+s); },
  start(){ if(!this.init()) return; this.ctx.resume&&this.ctx.resume(); this.on=true; this.ramp(this.lvl,2); clearInterval(this.tm); this.nt=this.ctx.currentTime+0.1; this.tm=setInterval(()=>this.tick(),80); },
  stop(){ this.on=false; clearInterval(this.tm); this.tm=0; if(!this.ctx) return; this.ramp(0,1.4); const t=this.ctx.currentTime; this.pad&&this.pad.forEach(o=>{ try{ o.stop(t+1.6); }catch(e){} }); this.pad=null; this.era=null; },
  duck(on){ if(this.on) this.ramp(on?this.lvl*0.55:this.lvl,0.5); },
  hz:n=>440*Math.pow(2,(n-69)/12),
  env(g,t,a,peak,d){ g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); },
  set(k){ if(!this.ctx||!this.on||this.era===k) return; this.era=k; this.st=0; const c=this.ctx, t=c.currentTime, ns=ERA[k]||ERA.now;
    if(this.pad){ this.pad.forEach(o=>{ o.g.gain.setValueAtTime(o.g.gain.value,t); o.g.gain.linearRampToValueAtTime(0,t+2.5); try{ o.stop(t+2.7); }catch(e){} }); }
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=0.7; lp.frequency.setValueAtTime(300,t); lp.frequency.linearRampToValueAtTime(700+900*(ENERGY[k]||.6),t+6); lp.connect(this.bus);
    const lfo=c.createOscillator(), lg=c.createGain(); lfo.frequency.value=0.07; lg.gain.value=260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t);
    const voices=[]; ns.slice(1,5).forEach((n,i)=>[-7,7].forEach(dt=>{ const o=c.createOscillator(), g=c.createGain(); o.type='sawtooth'; o.frequency.value=this.hz(n); o.detune.value=dt; g.gain.value=0; g.gain.linearRampToValueAtTime(0.026,t+3); o.connect(g); g.connect(lp); o.start(t); o.g=g; voices.push(o); }));
    const sub=c.createOscillator(), sg=c.createGain(); sub.type='sine'; sub.frequency.value=this.hz(ns[0]-12); sg.gain.value=0; sg.gain.linearRampToValueAtTime(0.16,t+3); sub.connect(sg); sg.connect(this.m); sub.start(t); sub.g=sg; voices.push(sub);
    lfo.g={gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){}}}; voices.push(lfo); this.pad=voices; this.hit(t+0.05); },
  hit(t){ const c=this.ctx; if(!c) return; t=t||c.currentTime;
    const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(70,t); o.frequency.exponentialRampToValueAtTime(32,t+1.4); this.env(g,t,0.01,0.55,1.8); o.connect(g); g.connect(this.m); g.connect(this.bus); o.start(t); o.stop(t+2);
    const n=c.createBufferSource(), hp=c.createBiquadFilter(), ng=c.createGain(); n.buffer=this.noise; hp.type='highpass'; hp.frequency.value=5000; ng.gain.setValueAtTime(0.0001,t); ng.gain.linearRampToValueAtTime(0.05,t+0.9); ng.gain.exponentialRampToValueAtTime(0.0001,t+3.2); n.connect(hp); hp.connect(ng); ng.connect(this.bus); n.start(t); n.stop(t+3.3); },
  drum(t,v){ const c=this.ctx, o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(110,t); o.frequency.exponentialRampToValueAtTime(48,t+0.35); this.env(g,t,0.005,v,0.5); o.connect(g); g.connect(this.m); g.connect(this.bus); o.start(t); o.stop(t+0.6); },
  pluck(t,n,v,d){ const c=this.ctx, o=c.createOscillator(), f=c.createBiquadFilter(), g=c.createGain(); o.type='triangle'; o.frequency.value=this.hz(n); f.type='lowpass'; f.frequency.setValueAtTime(3200,t); f.frequency.exponentialRampToValueAtTime(500,t+d); this.env(g,t,0.004,v,d); o.connect(f); f.connect(g); g.connect(this.bus); g.connect(this.echo); o.start(t); o.stop(t+d+0.1); },
  tick(){ if(!this.on||!this.era||!this.ctx) return; const c=this.ctx, ns=ERA[this.era], e=ENERGY[this.era]||.6, sp=60/(TEMPO[this.era]||76)/4;
    if(document.hidden){ this.nt=c.currentTime+0.1; return; }
    while(this.nt<c.currentTime+0.3){ const t=this.nt, s=this.st++, b=s%16, bar=Math.floor(s/16);
      if(bar>=1||e>.8){   // the first bar of a chapter is pad and boom only, then the pulse comes in
        if(b===0||(b===8&&e>.5)) this.drum(t,b===0?0.32:0.2); if(e>.85&&(b===6||b===14)) this.drum(t,0.12);
        const arp=[ns[1],ns[2],ns[3],ns[4],ns[3]+12,ns[4],ns[3],ns[2]].map(x=>x+12);
        if(e>=.55&&s%2===0) this.pluck(t,arp[(s/2)%8],0.07+0.04*e,0.5);
        else if(e>.9&&s%2) this.pluck(t,arp[((s-1)/2+4)%8],0.04,0.35);
        if(b===0&&bar%2===1) this.pluck(t,ns[4]+24,0.05,2.6); }
      this.nt+=sp; } } };
// dip to black between chapters, so map swaps happen out of sight
function dip(fn){ if(reduce||!P.el||P.i<0){ fn(); return; } let d=document.querySelector('.ls-dip'); if(!d){ d=document.createElement('div'); d.className='ls-dip'; d.setAttribute('aria-hidden','true'); document.body.appendChild(d); }
  if(P.dipping) return; P.dipping=true; d.classList.add('on'); setTimeout(()=>{ P.dipping=false; try{ fn(); } finally { setTimeout(()=>d.classList.remove('on'),120); } },380); }

function prop(k){ let g=groups[k]; if(!g){ try{ g=k==='build'?mkBuild():MK2[k](); }catch(e){ console.warn('reenact',k,e); return null; } } if(g){ fade(g,true,900); (P.props=P.props||new Set()).add(k); } return g; }
function propsOff(){ (P.props||new Set()).forEach(k=>{ const g=groups[k]; if(!g) return; ['stopSmoke','stopSpin'].forEach(f=>g.userData[f]&&g.userData[f]()); fade(g,false,700); }); P.props=new Set(); }

// ---------- chapters, in time order ----------
const ownLines=OWN.map(o=>`${o[0]}: ${o[1]}. ${o[2]}`);
const ownLines2=ownLines;
const gOld=()=>grade('old');
const CH=[
 {k:'lake',grade:'ice',y:'15,000 years ago',t:'A lake at the edge of the ice',map:'topo79',dur:23000,src:'Lake levels: USGS GQ-678 (166 ft at 42.000 N, 202 ft at 42.125 N). The level here is interpolated. Ice is an illustration.',
  lines:()=>{ const h=Math.round(lakeFt(lat0)); return ['As the last ice sheet melted back to the north, a ridge of debris at Rocky Hill dammed the Connecticut Valley.','Glacial Lake Hitchcock filled in behind it and lasted about 3,000 years.',`Here its surface stood about ${h} ft above sea level. Your yard is 233 ft, so the water stopped about ${233-h} ft below it.`,'Your lot was dry ground on the shore. Then the dam failed and the lake drained away.']; },
  beats:[[0,()=>{ const g=prop('ice'); if(g){ g.userData.reset(); g.userData.retreat(); } if(prop('snow')) liveOn(); }],[4800,g=>g.userData.rise&&g.userData.rise()],
   [2600,()=>camMove([HOUSE[0]-17000,HOUSE[1]-3000,24000,1.02,Math.PI/2],9000,0.1)],[16500,g=>{ g.userData.drain&&g.userData.drain(); snd('whoosh'); camMove([HOUSE[0],HOUSE[1],12000,0.95,null],5500,0.2); }]]},
 {k:'native',grade:'native',y:'Before 1674',t:'Minnechaug, the berry land',map:'aerial',dur:21000,src:'Hampden town history; the Story of your land tour. The canoe and camp are an illustration.',
  lines:['People reached this valley as the ice age ended, more than 12,000 years ago.','This was Nipmuc country, called Minnechaug, "berry land" or "berry hill."','The Scantic bottomlands behind your yard were likely spots for planting, trails and fishing camps.','In 1674 the land was sold to Springfield\'s Pynchon family.'],
  beats:[[300,g=>{ const o=g.userData.st&&g.userData.st[0]; if(o){ drop(o,1300); setTimeout(()=>pulse(g,o,0xff9a6a),900); } }],
   [700,()=>{ const c=prop('camp'); if(c&&c.userData.paddle){ c.userData.smoke(); c.userData.paddle(20000); } }],
   [2700,()=>{ const c=groups.camp; if(c&&c.userData.canoe) camTrack(()=>c.userData.canoe.position,220,1.0,17500,0.18); }]]},
 {k:'mills',grade:'old',y:'1741 to 1904',t:'The river goes to work',map:'m1870',dur:24000,src:'1870 Beers atlas, town history, 2017 open space plan. Positions read off hand drawn maps; approximate. The mill model is an illustration.',
  lines:()=>['Settlers built the first sawmill on the Scantic around 1741.','Grist mills, a fulling mill and dams followed. From 1845 woolen mills turned the east end into a factory village.',`${groups.mills&&groups.mills.userData.n||'Nine'} mill and dam sites from the old maps light up here, and the Ravine Mill turns its wheel again.`,'The Lacousic mill burned in 1892 and the Ravine Mill in 1904. With no railroad coming, they were never rebuilt.'],
  beats:[[0,g=>hideAll(g.userData.st)],[1800,g=>{ const st=(g.userData.st||[]).slice().sort((a,b)=>a.position.x-b.position.x); st.forEach((o,i)=>setTimeout(()=>pop(o,1000),i*500)); }],
   [8200,()=>{ const m=prop('mill'); if(m&&m.userData.c){ m.userData.spin(); bg('aerial'); const [x,z]=m.userData.c; camMove([x+20,z+20,300,1.1,null,gY(x,z)+10],6500,0.5); } }],
   [17500,()=>{ bg('m1870'); const [cx,cz]=T3.ll2w(42.056,-72.415); camMove([cx,cz,15000,0.85,null],5500,0.15); }]]},
 {k:'ghost',grade:'old',y:'1869',t:'The Twohig farm',map:'m1870',dur:24000,src:'Deed 267/134; plan 17235-G. Strip size from the deed; placement approximate. Buildings, plow team and furrows are illustrations.',
  lines:['In 1869 James Twohig, an Irish immigrant farmer, paid $600 for a 22-acre strip.','The deed measures it at 98 rods 12 links long and about 35 rods wide, running from the road toward Silas Chapin\'s land.','His family worked this ground for almost seventy years.','In 1966 a builder cut Lot 4 from the old farm.'],
  beats:[[0,g=>farmDraw(g)],[2400,()=>prop('farm')],[4800,g=>{ const f=groups.farm; if(g.userData.label) g.userData.label.visible=false; bg('aerial'); if(f&&f.userData.plow){ f.userData.plow(15000); camTrack(()=>f.userData.team.position,120,1.08,10500,0.5); } }],
   [15500,g=>{ if(g.userData.label) g.userData.label.visible=true; bg('m1870'); const at=g.userData.at; if(at) camMove([at[0],at[1],2400,0.55,null],5000,0.2); }],[17500,g=>lotSwap(g)]]},
 {k:null,grade:'bw',y:'1938',t:'Walking the bounds',map:'slope',dur:17000,src:'Deed 1667/209; MassGIS LiDAR. No walls tagged. The walking marker and stone pile are illustrations.',at:[hw.x,hw.z,1600,0.45,null],
  lines:['In 1938 the widow Nora Delehanty deeded the 61-acre farm to John P. Delehanty, signing with her mark.','The deed walks the bounds: the middle of the Scantic, barbed wire grown into a tree, "a stake in a pile of field stones."','This is the LiDAR slope map, where old walls show as thin bright lines.','I found none near the lot clear enough to tag, so none are marked.'],
  beats:[[500,()=>{ const b=prop('bounds'); if(b&&b.userData.walk) b.userData.walk(14500); }],[2600,()=>{ const b=groups.bounds; if(b&&b.userData.dot) camTrack(()=>b.userData.dot.position,850,0.52,13500,0.35); }]]},
 {k:'pins',grade:'k66',y:'1966',t:'A house rises',map:'aerial',dur:26000,src:'Septic application 1966; MassDEP well record 636687; building permit 53; Land Court certificate 41737. Framing is an illustration.',
  lines:['The farm became River Park Drive.','On March 2, 1966 the Board of Health approved the septic plan. On March 30 the well was drilled to 109 ft.','Permit No. 53 came on May 15. The cellar was dug, the walls were framed, and the house went up.','Sixty years later came a new septic system, and in November 2026 the house became yours.'],
  beats:[[0,g=>{ hideAll(g.userData.st); houseFlat(); const b=groups.build; if(b) b.visible=false; }],[900,g=>drop(g.userData.st[0])],[2800,()=>camMove([hw.x,hw.z,380,0.82,null],4000,0.3)],
   [4600,g=>drop(g.userData.st[1])],[7000,g=>drop(g.userData.st[2])],
   [8200,()=>{ const b=prop('build'); if(b){ b.userData.fr.geometry.setDrawRange(0,0); b.userData.hole.scale.y=0.001; tween(900,k=>{ b.userData.hole.scale.y=Math.max(0.001,k); }); } camMove([hw.x,hw.z,120,1.16,null],6000,0.7); }],
   [9200,()=>{ const b=groups.build, fr=b&&b.userData.fr; if(!fr) return; const n=fr.geometry.attributes.position.count; snd('snap'); tween(2600,k=>{ fr.geometry.setDrawRange(0,Math.round(n*k/2)*2); },easeIO); }],
   [12200,g=>{ drop(g.userData.st[3]); houseRise(); }],[15200,()=>{ const b=groups.build; if(b) fade(b,false,1500); const c=prop('car'); c&&c.userData.roll(); }],[15800,()=>camMove([hw.x,hw.z,300,0.95,null],6500,0.5)],
   [18200,g=>drop(g.userData.st[4])],[20400,g=>{ drop(g.userData.st[5]); pulse(g,g.userData.st[5],0xf2c400); snd('done'); }]]},
 {k:'core',grade:'now',y:'Below your feet',t:'What the house stands on',map:'aerial',dur:21000,src:'1966 septic application; 1996 perc test; MassDEP well 636687; USGS OF 74-61 and GQ-1368. The rig is an illustration.',
  lines:['Under the lawn is sand and gravel left by the glacier\'s meltwater. In 1966 water drained through it at about 1.5 minutes per inch.','The water table sits about 8 ft down.','The well driller hit rock at 57 ft and stopped at 109 ft.','The rock is most likely red Portland sandstone, though the house sits near an old fault line and it could be harder rock.'],
  beats:[[500,g=>{ const r=addRig(g); if(r) pop(r,1100); }],[1800,g=>drill(g)],[2700,g=>{ const at=g.userData.at; if(at) camMove([at[0],at[1],210,1.34,null,at[5]+10],9500,0.8); }],[13500,g=>{ const at=g.userData.at; if(at) camMove([at[0],at[1],330,1.2,null,at[5]],6500,0.4); }]]},
 {k:null,grade:'old',y:'1793',t:'Everyone who held this ground',own:1,map:'m1857',dur:OWN.length*2400+2500,src:'Hampden Registry deeds and Land Court certificates; atlases 1857 to 1912.',at:[hw.x,hw.z,1400,0.5,null],
  lines:ownLines2,beats:OWN.map((o,j)=>[j*2400,()=>{ ownStep(j); const y=+o[0]; grade(y<1930?'old':y<1960?'bw':y<2000?'k66':'now'); }]).concat([[2800,()=>camMove([hw.x,hw.z,900,0.6,null],OWN.length*2400-1000,1.2)]])}];
const MK={ghost:mkGhost,lake:mkLake,pins:mkPins,mills:mkMills,core:mkCore,native:mkNative};

// ---------- styles ----------
const css=document.createElement('style'); css.textContent=`
.ls{position:fixed;left:50%;bottom:max(16px,calc(env(safe-area-inset-bottom) + 10px));z-index:46;width:min(560px,calc(100vw - 20px));box-sizing:border-box;transform:translateX(-50%);color:var(--ink,#111);
  background:var(--glass,rgba(255,255,255,.88));border:1px solid var(--glass-line,rgba(0,0,0,.08));border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.25);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);overflow:hidden}
@media (min-width:900px){.ls{width:min(600px,calc(100vw - 40px))}}
.ls-cine #panel,.ls-cine .mapctl,.ls-cine #hint,.ls-cine #compass,.ls-cine #tech-hud,.ls-cine .tabbar,.ls-cine #today,.ls-cine #rp-coach,.ls-cine #insp{opacity:0!important;pointer-events:none!important;transition:opacity .8s ease}
.ls.run .ls-p .s:not(.on){display:none}.ls.run .ls-p .s.on{font-size:16.5px;line-height:1.5;animation:lsSub .45s ease both}@keyframes lsSub{from{opacity:.15;transform:translateY(5px)}}
@media (prefers-reduced-motion:reduce){.ls.run .ls-p .s.on{animation:none}}
.ls.in{animation:lsIn .55s cubic-bezier(.2,.9,.25,1.12) both}@keyframes lsIn{from{opacity:0;transform:translate(-50%,28px) scale(.97)}}
.ls-bar{display:flex;gap:3px;padding:10px 14px 0}.ls-bar i{flex:1;height:3px;border-radius:2px;background:rgba(127,127,127,.22);overflow:hidden}.ls-bar i b{display:block;height:100%;width:0;background:var(--accent,#f2c400)}
.ls-b{padding:10px 18px 6px;max-height:min(46vh,340px);overflow-y:auto;overflow-x:hidden}
.ls-b.sw{animation:lsSw .5s ease both}@keyframes lsSw{from{opacity:0;transform:translateX(16px)}}
.ls-y{font:600 12px var(--f-num,ui-monospace,monospace);color:var(--muted,#666);letter-spacing:.02em}
.ls-t{margin:2px 0 8px;font:650 19px var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.01em;overflow-wrap:anywhere}
.ls-p{margin:0;font-size:14.5px;line-height:1.55;overflow-wrap:anywhere}
.ls-p .s{opacity:.18;transition:opacity .9s ease,filter .9s ease;filter:blur(1.5px)}.ls-p .s.on{opacity:1;filter:none}.ls-p .s.past{opacity:.62;filter:none}
.ls-s{margin:8px 0 0;font-size:11.5px;color:var(--muted,#666);overflow-wrap:anywhere}
.ls-n{display:flex;align-items:center;gap:8px;padding:6px 12px 12px}.ls-n button{min-height:40px;min-width:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line,rgba(0,0,0,.12));background:var(--bg2,rgba(255,255,255,.6));color:inherit;font:600 13px var(--f-ui,system-ui);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.ls-n button:disabled{opacity:.4}.ls-n .pp{background:var(--accent,#f2c400);border-color:transparent;color:#111;min-width:92px}.ls-n .sp{flex:1}
.ls-n svg{width:16px;height:16px}
.ls-x{position:absolute;top:6px;right:6px;width:36px;height:36px;border-radius:9px;border:0;background:transparent;color:inherit;font-size:20px;cursor:pointer;z-index:2}
.ls-own{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:4px 0 0;font-size:13.5px}.ls-own dt{font:600 12px var(--f-num,ui-monospace,monospace);color:var(--muted,#666);padding-top:2px;transition:color .3s}
.ls-own dd{margin:0;opacity:.4;transition:opacity .4s;overflow-wrap:anywhere}.ls-own dd.on{opacity:1}.ls-own dt.on{color:var(--accent-ink,#9a7a00)}.ls-own small{display:block;color:var(--muted,#666);font-size:12px;max-height:0;overflow:hidden;transition:max-height .5s ease}.ls-own dd.on small{max-height:90px}
.ls-lb{position:fixed;left:0;right:0;height:7vh;z-index:44;pointer-events:none;background:#05080b;opacity:0;transition:opacity 1.2s ease}.ls-lb.t{top:0}.ls-lb.b{bottom:0}.ls-lb.on{opacity:.82}
@media (max-width:700px){.ls-lb{height:4vh}}
.ls-yr{position:fixed;z-index:45;left:50%;top:22vh;transform:translateX(-50%);pointer-events:none;text-align:center;color:#fff;text-shadow:0 2px 24px rgba(0,0,0,.55);width:calc(100vw - 24px)}
@media (min-width:900px){.ls-yr{width:calc(100vw - 40px)}}
.ls-yr b{display:block;font:700 clamp(34px,9vw,92px)/1 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.02em;overflow-wrap:anywhere}.ls-yr span{display:block;margin-top:8px;font:500 clamp(14px,3.6vw,20px) var(--f-ui,system-ui);opacity:.9}
.ls-yr.go{animation:lsYr 2.6s ease both}@keyframes lsYr{0%{opacity:0;transform:translate(-50%,14px) scale(.94);filter:blur(6px)}18%{opacity:1;transform:translate(-50%,0) scale(1);filter:none}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px) scale(1.03);filter:blur(4px)}}
.ls-intro{position:fixed;inset:0;z-index:47;display:grid;place-items:center;background:radial-gradient(120% 90% at 50% 45%,rgba(20,32,42,.94),rgba(6,10,14,.98));color:#eef2f5;text-align:center;padding:24px;box-sizing:border-box;transition:opacity 1.4s ease}
.ls-intro.out{opacity:0;pointer-events:none}
.ls-intro h2{margin:0;font:700 clamp(30px,7vw,64px)/1.05 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.02em;max-width:16ch}
.ls-intro p{margin:14px auto 0;font:400 clamp(14px,3.8vw,18px)/1.5 var(--f-ui,system-ui);color:#aebdc9;max-width:36ch}
.ls-intro .k{font:600 12px var(--f-num,ui-monospace,monospace);color:#f2c400;letter-spacing:.06em;margin-bottom:14px}
.ls-intro>div>*{animation:lsUp 1s ease both}.ls-intro>div>:nth-child(2){animation-delay:.35s}.ls-intro>div>:nth-child(3){animation-delay:.8s}.ls-intro>div>:nth-child(4){animation-delay:1.3s}
@keyframes lsUp{from{opacity:0;transform:translateY(14px)}}
.ls-intro button{margin-top:22px;min-height:44px;padding:0 20px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font:600 14px var(--f-ui,system-ui);cursor:pointer}
@media (max-width:700px){.tour,.ls,.pro-time,.pro-card,.arrive,.modebar,.placebar{max-width:calc(100vw - 20px)!important;box-sizing:border-box}.tour-b,.tour-b p,.tour-b b,.arrive b,.arrive span,.arrive small,.pro-card,.pro-time{overflow-wrap:anywhere}.arrive{width:calc(100vw - 32px)}.arrive small{letter-spacing:.08em}.ls-b{max-height:40vh}.ls-t{font-size:17.5px}.ls-p{font-size:14px}}
.ls-dip{position:fixed;inset:0;z-index:44;background:#020406;opacity:0;pointer-events:none;transition:opacity .38s ease-in}.ls-dip.on{opacity:1;transition:opacity .35s ease-out}
.ls-n .vo{margin-left:auto}.ls-n .snd{margin-left:6px}.ls-n .vo:only-of-type{margin-left:auto}.ls-n .snd[aria-pressed=false],.ls-n .vo[aria-pressed=false]{opacity:.7}
.ls-ib{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px}.ls-intro .ls-ib button{margin-top:0}.ls-intro .ls-ib .pri{background:#f2c400;border-color:#f2c400;color:#14181c}
.ls-intro .ls-ih{font-size:13px;color:#8597a6;margin-top:12px}
@media (prefers-reduced-motion:reduce){.ls-dip{transition:none}.ls.in,.ls-b.sw,.ls-yr.go,.ls-intro>div>*{animation:none}.ls-p .s,.ls-own *,.ls-lb,.ls-intro{transition:none}}`; document.head.appendChild(css);

// ---------- player ----------
const IC={snd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'};
const P={el:null,lb:null,yr:null,i:-1,t:0,last:0,run:false,auto:true,done:new Set(),raf:0,hold:false,driftOn:false};
let ownJ=-1;
function ownStep(j){ const b=P.el&&P.el.querySelector('.ls-b'); if(!b) return; ownJ=j; const dts=b.querySelectorAll('.ls-own dt'), dds=b.querySelectorAll('.ls-own dd');
  dts.forEach((d,q)=>d.classList.toggle('on',q===j)); dds.forEach((d,q)=>d.classList.toggle('on',q===j)); const y=b.querySelector('.ls-y'); if(y) count(y,OWN[j][0]); bg(OWN[j][3]);
  const dd=dds[j]; if(dd&&dd.scrollIntoView) dd.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'}); }
function count(node,to){ const m=/^(\d{4})$/.exec(to); if(reduce||!m){ node.textContent=to; return; } const a=+((/^(\d{4})/.exec(node.textContent)||[])[1]||to), b=+m[1], t0=performance.now(), id=(count.id=(count.id||0)+1);
  const f=t=>{ if(id!==count.id) return; const k=Math.min(1,(t-t0)/800), e=1-Math.pow(1-k,3); node.textContent=String(Math.round(a+(b-a)*e)); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function lines(c){ return typeof c.lines==='function'?c.lines():c.lines; }
function build(){ if(P.el) return; const el=document.createElement('section'); el.className='ls in'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Story of the land');
  el.innerHTML=`<div class="ls-bar">${CH.map(()=>'<i><b></b></i>').join('')}</div><button class="ls-x" aria-label="Close the story">×</button><div class="ls-b" aria-live="polite"></div>
   <div class="ls-n"><button class="pv" aria-label="Previous chapter">${IC.back}</button><button class="pp" aria-label="Pause">${IC.pause}<span>Pause</span></button><button class="nx" aria-label="Next chapter">${IC.next}</button><span class="sp"></span>${VO.ok?`<button class="vo" aria-pressed="${VO.on}" aria-label="Narrator voice">${VO.on?'Narrator on':'Narrator off'}</button>`:''}<button class="snd" aria-pressed="${SND.on}" aria-label="Music">${IC.snd}<span>${SND.on?'Music on':'Music off'}</span></button></div>`;
  document.body.appendChild(el); P.el=el;
  el.querySelector('.ls-x').onclick=close; el.querySelector('.pv').onclick=()=>show(P.i-1); el.querySelector('.nx').onclick=()=>P.i<CH.length-1?show(P.i+1):finale(); el.querySelector('.pp').onclick=()=>setPlay(!P.run); el.querySelector('.snd').onclick=()=>soundTo(!SND.on); const vb=el.querySelector('.vo'); if(vb) vb.onclick=()=>voiceTo(!VO.on);
  el.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); else if(e.key==='ArrowRight') el.querySelector('.nx').click(); else if(e.key==='ArrowLeft') show(P.i-1); else if(e.key===' '&&e.target.tagName!=='BUTTON'){ e.preventDefault(); setPlay(!P.run); } });
  ['t','b'].forEach(s=>{ const d=document.createElement('div'); d.className='ls-lb '+s; document.body.appendChild(d); }); P.lb=document.querySelectorAll('.ls-lb');
  const y=document.createElement('div'); y.className='ls-yr'; y.setAttribute('aria-hidden','true'); document.body.appendChild(y); P.yr=y;
  RP.stage.addEventListener('pointerdown',hold,{passive:true}); RP.stage.addEventListener('wheel',hold,{passive:true}); }
function hold(){ P.hold=true; }
function setPlay(on){ if(!on&&P.i>=0&&CH[P.i]&&CH[P.i].k==='pins'&&HP().some(o=>o.userData.lsY!=null&&!o.visible)) houseRise(); P.run=on; P.auto=on; P.manual=false; P.last=performance.now(); P.el&&P.el.classList.toggle('run',on); const b=P.el&&P.el.querySelector('.pp'); if(b){ b.innerHTML=(on?IC.pause:IC.play)+`<span>${on?'Pause':'Play'}</span>`; b.setAttribute('aria-label',on?'Pause':'Play'); }
  P.lb&&P.lb.forEach(l=>l.classList.toggle('on',on)); fxOn(on||!!(P.el&&P.i>=0&&P.manual));
  if(on&&SND.on&&P.i>=0){ MU.start(); MU.set(CH[P.i].grade||'now'); if(!(P.vo&&P.voDone)) narrate(CH[P.i],P.vo?(P.say||0):0,P.vo?0:900); } if(!on){ hush(); clearTimeout(P.voT); MU.stop(); }
  if(on){ P.hold=false; loop(); } }
function vlines(c){ return c.own?['Everyone who has held this ground, from the first recorded deed in 1793.','Farmers, a land company, builders and families. And now, you.']:lines(c); }
function narrate(c,j,wait){ if(!VO.on||!VO.ok){ hush(); clearTimeout(P.voT); P.vo=false; return; } hush(); clearTimeout(P.voT); P.vo=true; P.voDone=false; P.say=j; const ci=P.i; P.voT=setTimeout(()=>{ if(P.i!==ci||!P.run) return; say(vlines(c),j,q=>{ P.say=q; },()=>{ P.voDone=true; MU.duck(false); }); },wait==null?900:wait); }
function voiceTo(on){ VO.on=on; RPX.LS.set('rp-ls-voice',on?'1':'0'); const b=P.el&&P.el.querySelector('.vo'); if(b){ b.setAttribute('aria-pressed',on); b.textContent=on?'Narrator on':'Narrator off'; }
  if(on&&VO.ok){ try{ speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); }catch(e){} if(P.run&&P.i>=0) narrate(CH[P.i],P.say||0,200); } else { hush(); clearTimeout(P.voT); P.vo=false; } }
function soundTo(on){ SND.on=on; RPX.LS.set('rp-ls-sound',on?'1':'0'); const b=P.el&&P.el.querySelector('.snd'); if(b){ b.setAttribute('aria-pressed',on); b.querySelector('span').textContent=on?'Music on':'Music off'; }
  if(on&&P.run&&P.i>=0){ MU.start(); MU.set(CH[P.i].grade||'now'); narrate(CH[P.i],P.say||0,200); } else if(!on){ hush(); clearTimeout(P.voT); P.vo=false; MU.stop(); } }
function yearCard(c){ if(!P.yr) return; P.yr.innerHTML=`<b>${esc(c.y)}</b><span>${esc(c.t)}</span>`; P.yr.classList.remove('go'); void P.yr.offsetWidth; P.yr.classList.add('go'); }
function show(i){ if(i<0||i>=CH.length) return; if(P.el&&P.i>=0&&P.i!==i) dip(()=>show0(i)); else show0(i); }
function show0(i){ if(i<0||i>=CH.length) return; build(); const c=CH[i], prev=P.i>=0?CH[P.i]:null; hush(); clearTimeout(P.voT); P.vo=false; P.say=0;
  propsOff(); CAM.job=null;
  if(prev){ const pg=prev.k&&groups[prev.k]; if(pg){ pg.userData.stopPulse&&pg.userData.stopPulse(); fade(pg,false,700); } if(prev.k==='pins') houseReset(); }
  P.i=i; P.t=0; P.done=new Set(); P.last=performance.now(); P.hold=false; ownJ=-1;
  let g=null; if(c.k){ g=groups[c.k]; if(!g){ try{ g=MK[c.k](); }catch(e){ console.warn('land story',c.k,e); } } }
  P.g=g; if(g&&c.k==='ghost'){ g.traverse(o=>{ if(o.parent&&o.parent.userData.k==='lot66'&&o.material){ o.material.opacity=0; o.material.userData.o=0; } }); }
  if(g){ (g.userData.st||[]).forEach(o=>{ o.visible=true; if(o.userData.y0!=null) o.position.y=o.userData.y0; o.scale.setScalar(1); }); fade(g,true,1000); }
  const b=P.el.querySelector('.ls-b'); b.classList.remove('sw'); void b.offsetWidth; b.classList.add('sw'); b.scrollTop=0;
  const L=lines(c); b.innerHTML=`<div class="ls-y"></div><h3 class="ls-t">${esc(c.t)}</h3>`+(c.own?`<dl class="ls-own">${OWN.map(o=>`<dt>${o[0]}</dt><dd><b>${esc(o[1])}</b><small>${esc(o[2])}</small></dd>`).join('')}</dl>`:`<p class="ls-p">${L.map(t=>`<span class="s">${esc(t)}</span>`).join(' ')}</p>`)+`<p class="ls-s">${esc(c.src)}</p>`;
  if(c.own) b.querySelectorAll('.ls-own dd').forEach((d,q)=>{ d.style.cursor='pointer'; d.onclick=()=>{ setPlay(false); ownStep(q); }; });
  const yEl=b.querySelector('.ls-y'); yEl.textContent=prev?prev.y:c.y; count(yEl,c.y);
  P.el.querySelector('.pv').disabled=i===0;
  if(c.map) bg(c.map); fly(c.at||(g&&g.userData.at)); yearCard(c); snd('whoosh'); window.RPHaptic&&window.RPHaptic('chapter'); grade(c.grade||'now');
  if(!P.run){ P.manual=true; revealAll(); } else if(SND.on){ MU.set(c.grade||'now'); narrate(c,0); } paint(); loop(); }
function revealAll(){ const ss=P.el&&P.el.querySelectorAll('.ls-p .s'); ss&&ss.forEach(s=>{ s.classList.add('on'); s.classList.remove('past'); }); }
function paint(){ if(!P.el) return; const c=CH[P.i], k=Math.min(1,P.t/c.dur);
  P.el.querySelectorAll('.ls-bar b').forEach((b,j)=>{ b.style.width=(j<P.i?100:j>P.i?0:k*100)+'%'; });
  const ss=P.el.querySelectorAll('.ls-p .s'); if(ss.length&&P.run){ const n=ss.length, span=(c.dur-1800)/n, cur=Math.min(n-1,Math.floor(Math.max(0,P.t-600)/span));
    const cc=P.vo?Math.min(n-1,P.say||0):cur; ss.forEach((s,j)=>{ s.classList.toggle('on',j===cc); s.classList.toggle('past',j<cc); }); } }
function loop(){ cancelAnimationFrame(P.raf); const f=t=>{ if(!P.el) return; const dt=Math.min(1000,t-P.last); P.last=t; const c=CH[P.i];   // real time, so a slow frame rate never stretches the film
    if(P.run){ P.t+=dt;
      // slow orbit, after the flight lands, unless the person grabbed the view
      if(!CAM.job&&!reduce&&!P.hold&&P.t>2600){ const rq=Math.min(1,(t-(CAM.endT||0))/2500), a=(c.drift==null?0.025:c.drift)*dt/1000*rq*rq*(3-2*rq), tg=ctl.target, p=cam.position, x=p.x-tg.x, z=p.z-tg.z, ca=Math.cos(a), sa=Math.sin(a); p.x=tg.x+x*ca-z*sa; p.z=tg.z+x*sa+z*ca; ctl.update(); RP.requestRender(); }
    }
    // beats run on the story clock in both modes, so Next and Back still show each chapter's animation
    if(!P.run&&P.manual) P.t+=dt;
    (c.beats||[]).forEach((bt,j)=>{ if(!P.done.has(j)&&P.t>=bt[0]){ P.done.add(j); try{ bt[1](P.g||{userData:{}}); }catch(e){ console.warn('beat',e); } } });
    paint();
    if(P.run&&P.auto&&P.t>=c.dur&&(!P.vo||P.voDone||P.t>=c.dur+45000)){ if(P.i<CH.length-1) show(P.i+1); else { finale(); return; } }
    P.raf=requestAnimationFrame(f); }; P.raf=requestAnimationFrame(f); }
function finale(){ setPlay(false); cancelAnimationFrame(P.raf); propsOff(); CAM.job=null; grade('warm'); lightsOn(true);
  setTimeout(()=>{ if(!P.el) return; const t=prop('truck'); t&&t.userData.back(); },900); setTimeout(()=>{ if(P.el&&prop('flies')) liveOn(); },2200);
  if(SND.on){ MU.start(); MU.set('warm'); clearTimeout(P.voT); P.voT=setTimeout(()=>{ if(P.el&&SND.on&&VO.on) say(['Welcome home.','Two hundred and thirty three years of deeds, and now it is yours.'],0,()=>{},()=>{ MU.duck(false); setTimeout(()=>MU.stop(),14000); }); },1400); } setTimeout(()=>{ if(P.el) camMove([hw.x,hw.z,170,1.22,null],12000,1.1); },2700); const b=P.el&&P.el.querySelector('.ls-b'); if(!b) return; const pg=CH[P.i].k&&groups[CH[P.i].k]; if(pg) fade(pg,false,800); houseReset(); bg('aerial');
  b.classList.remove('sw'); void b.offsetWidth; b.classList.add('sw');
  b.innerHTML=`<div class="ls-y">2026</div><h3 class="ls-t">Welcome home</h3><p class="ls-p"><span class="s on">From a glacial lakeshore to Nipmuc berry land, from the Twohig farm to River Park Drive. 233 years of deeds, and now it's yours.</span></p><p class="ls-s">Replay any chapter with Back, or start over below.</p>`;
  P.el.querySelectorAll('.ls-bar b').forEach(x=>{ x.style.width='100%'; });
  const pp=P.el.querySelector('.pp'); pp.innerHTML=IC.play+'<span>Replay</span>'; pp.onclick=()=>{ pp.onclick=()=>setPlay(!P.run); intro(); };
  P.i=CH.length-1; fly([hw.x,hw.z,420,0.95,null]); window.RPHaptic&&window.RPHaptic('welcome'); P.yr&&(P.yr.innerHTML='<b>Welcome home</b>',P.yr.classList.remove('go'),void P.yr.offsetWidth,P.yr.classList.add('go')); snd('done'); }
function intro(){ build(); setPlay(false); lightsOn(false); houseReset(); const d=document.createElement('div'); d.className='ls-intro'; d.setAttribute('role','presentation');
  d.innerHTML=`<div><div class="k">28 RIVER PARK DRIVE · HAMPDEN</div><h2>The story of your land</h2><p>Fifteen thousand years in eight chapters, told on the ground where it happened.</p><div class="ls-ib"><button type="button" class="pri" data-s="1">Play with music</button><button type="button" data-s="0">Play silently</button></div><p class="ls-ih">A film score plays. The narrator voice is optional on the card.</p></div>`;
  document.body.appendChild(d); bg('topo79'); const [cx,cz]=T3.ll2w(42.058,-72.43); T3.flyTo(cx,cz,26000,0.9);
  let gone=false; const go=()=>{ if(gone) return; gone=true; d.classList.add('out'); setTimeout(()=>d.remove(),1500); P.el.querySelector('.pp').onclick=()=>setPlay(!P.run); show(0); setPlay(true); };
  d.querySelectorAll('button[data-s]').forEach(b=>b.onclick=()=>{ const on=b.dataset.s==='1'; if(on){ MU.init(); if(VO.ok){ try{ speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); }catch(e){} } } soundTo(on); go(); }); setTimeout(()=>d.querySelector('.pri')&&d.querySelector('.pri').focus(),50); setTimeout(go,reduce?9000:9000); }
function close(){ document.body.classList.remove('ls-cine'); cancelAnimationFrame(P.raf); hush(); clearTimeout(P.voT); P.vo=false; MU.stop(); cancelAnimationFrame(LIVE.raf); LIVE.raf=0; document.querySelectorAll('.ls-dip').forEach(n=>n.remove()); propsOff(); CAM.job=null; grade('now'); fxOn(false); lightsOn(false); P.run=false; Object.values(groups).forEach(g=>{ g.userData.stopPulse&&g.userData.stopPulse(); fade(g,false,500); }); houseReset();
  ['el','yr'].forEach(k=>{ if(P[k]){ P[k].remove(); P[k]=null; } }); P.lb&&P.lb.forEach(l=>l.remove()); P.lb=null; document.querySelectorAll('.ls-intro').forEach(n=>n.remove());
  RP.stage.removeEventListener('pointerdown',hold); RP.stage.removeEventListener('wheel',hold); P.i=-1; }
function open(i){ document.body.classList.add('ls-cine'); if(SND.on) MU.init(); if(i==null||i===0) intro(); else { build(); show(i); setPlay(false); } }

// ---------- entry points ----------
const add=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='Play the story of the land (2 min)'; b.addEventListener('click',()=>open(0)); a.after(b); };
add('tt-tour','ls-open'); add('hos-tour','ls-open2','areabtn');
window.RPLandStory={open,close}; window.RPScore=MU;
});

/* 12/15/26 Showcase film and Photo mode.
   Showcase: a one minute cinematic of the property with fact cards. Facts come from the main script's records:
   lot 30,000 sf (0.6887 ac), 150 x 200 ft; permit No. 53 on May 15, 1966; 1,715 sf living (924 + 791); MassDEP well 636687
   (109 ft, drilled March 30, 1966); yard at 233 ft; Lake Hitchcock shore (USGS GQ-678). It drives the existing
   X-ray and Night buttons and puts them back when it ends. Music uses the land story score when sound is on.
   Photo mode: hides the interface, offers four looks and an optional title strip, and saves a PNG at screen resolution. */
RPX.ready(RP=>{
const T=RP.THREE, T3=window.__T3, $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!T||!T3||!T3.flyTo||!RP.local||!RP.renderer) return;
const cam=RP.camera, ctl=RP.controls, H=RP.local; H.updateMatrixWorld(true); const hw=H.localToWorld(new T.Vector3(19,0,12));
const PH=()=>!!(RP.PHONE&&RP.PHONE.matches)||innerWidth<700;
const press=(id,on)=>{ const b=$(id); if(!b) return false; const p=b.getAttribute('aria-pressed')==='true'; if(p!==on){ b.click(); return true; } return false; };
const bg=k=>{ const b=document.querySelector(`#t3-bg button[data-k="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const fly=(d,pol,az)=>T3.flyTo(hw.x,hw.z,d,pol,az);
const css=document.createElement('style'); css.textContent=`
.sr-lb{position:fixed;left:0;right:0;height:9vh;z-index:46;background:#020406;pointer-events:none;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.7,.2,1)}.sr-lb.t{top:0;transform-origin:top}.sr-lb.b{bottom:0;transform-origin:bottom}.sr-on .sr-lb{transform:scaleY(1)}
.sr{position:fixed;inset:0;z-index:47;pointer-events:none;color:#fff;font-family:var(--f-ui,system-ui)}
.sr-card{position:absolute;left:max(28px,6vw);bottom:calc(9vh + 28px);max-width:min(560px,calc(100vw - 56px));text-shadow:0 2px 30px rgba(0,0,0,.6)}
.sr-card b{display:block;font:700 clamp(54px,11vw,120px)/.9 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.sr-card span{display:block;margin-top:12px;font:500 clamp(15px,3.6vw,21px)/1.35 var(--f-ui,system-ui);color:#e4ebf0;max-width:30ch}
.sr-card small{display:block;margin-top:8px;font:400 12px/1.4 var(--f-num,ui-monospace,monospace);color:#9fb0bd}
.sr-card>*{opacity:0;transform:translateY(18px);filter:blur(6px);transition:opacity .9s ease,transform 1.1s cubic-bezier(.2,.7,.2,1),filter .9s ease}.sr-card.in>*{opacity:1;transform:none;filter:none}.sr-card.in>:nth-child(2){transition-delay:.18s}.sr-card.in>:nth-child(3){transition-delay:.36s}
.sr-card.out>*{opacity:0;transform:translateY(-10px);transition-duration:.5s;transition-delay:0s}
.sr-title{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px}
.sr-title h2{margin:0;font:700 clamp(34px,8vw,82px)/1 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.03em}
.sr-title p{margin:12px 0 0;font:500 clamp(14px,3.6vw,19px)/1.4 var(--f-ui,system-ui);color:#cfd9e1}
.sr-title small{display:block;margin-top:10px;font:400 12px var(--f-num,ui-monospace,monospace);color:#9fb0bd;letter-spacing:.04em}
.sr-title>div>*{opacity:0;transform:translateY(14px);transition:opacity 1.2s ease,transform 1.4s cubic-bezier(.2,.7,.2,1)}.sr-title.in>div>*{opacity:1;transform:none}.sr-title.in>div>:nth-child(2){transition-delay:.35s}.sr-title.in>div>:nth-child(3){transition-delay:.7s}.sr-title.out{opacity:0;transition:opacity .8s ease}
.sr-ctl{position:absolute;right:max(16px,3vw);top:calc(9vh + 14px);display:flex;gap:8px;pointer-events:auto}
.sr-ctl button,.sr-end button{min-height:40px;padding:0 14px;border-radius:20px;border:1px solid rgba(255,255,255,.28);background:rgba(10,14,18,.45);color:#fff;font:600 13px var(--f-ui,system-ui);cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.sr-ctl button:focus-visible,.sr-end button:focus-visible,.ph-bar button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.sr-bar{position:absolute;left:0;bottom:9vh;height:2px;background:#f2c400;width:0}
.sr-end{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px;pointer-events:auto}.sr-end .pri{background:#f2c400;border-color:#f2c400;color:#14181c}
body.ph-on .ph-hide{visibility:hidden!important}
.ph-bar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:6px;padding:6px;border-radius:30px;background:rgba(12,16,20,.62);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);color:#fff;font:600 13px var(--f-ui,system-ui);max-width:calc(100vw - 20px);box-sizing:border-box;animation:phIn .45s cubic-bezier(.2,.7,.2,1) both}
@keyframes phIn{from{opacity:0;transform:translate(-50%,16px)}}
.ph-bar button{min-height:40px;padding:0 12px;border-radius:20px;border:0;background:transparent;color:#fff;font:inherit;cursor:pointer;white-space:nowrap}
.ph-bar button[aria-pressed=true]{background:rgba(255,255,255,.18)}
.ph-bar .ph-shut{width:54px;height:54px;min-height:0;padding:0;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 5px #11161a;margin:0 4px}
.ph-bar .ph-shut:active{transform:scale(.92)}
.ph-looks{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.ph-flash{position:fixed;inset:0;z-index:61;background:#fff;pointer-events:none;opacity:0}.ph-flash.go{animation:phF .5s ease-out}@keyframes phF{0%{opacity:.85}100%{opacity:0}}
.ph-thumb{position:fixed;z-index:62;right:16px;bottom:calc(90px + env(safe-area-inset-bottom,0px));width:120px;border-radius:10px;border:2px solid #fff;box-shadow:0 10px 40px rgba(0,0,0,.5);animation:phT 2.6s cubic-bezier(.2,.7,.2,1) forwards;pointer-events:none}
@keyframes phT{0%{transform:scale(2.2) translate(-30%,-30%);opacity:0}15%{opacity:1}25%{transform:none}85%{opacity:1}100%{opacity:0;transform:translateY(10px)}}
.ph-msg{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;color:#fff;font:500 13px var(--f-ui,system-ui);text-shadow:0 1px 10px rgba(0,0,0,.7);text-align:center;width:calc(100vw - 32px)}
@media (max-width:700px){.ph-bar{flex-wrap:wrap;justify-content:center;gap:4px 10px;border-radius:24px;width:calc(100vw - 20px)}.ph-looks{width:100%;justify-content:center}.ph-bar [data-f]{order:1}.ph-bar .ph-shut{order:2;width:56px;height:56px}.ph-bar [data-x]{order:3}.ph-bar button{padding:0 10px;font-size:12px}.ph-msg{bottom:calc(140px + env(safe-area-inset-bottom,0px))}.ph-thumb{bottom:calc(150px + env(safe-area-inset-bottom,0px));width:96px}.sr-ctl{top:calc(9vh + 8px)}}
@media (prefers-reduced-motion:reduce){.sr-lb,.sr-card>*,.sr-title>div>*{transition:none}.ph-bar,.ph-thumb,.ph-flash.go{animation:none}}`;
document.head.appendChild(css);

// ---------- showcase film ----------
const SHOTS=[
 {t:0,title:['28 River Park Drive','Hampden, Massachusetts','42.0554° N, 72.4524° W'],go:()=>{ bg('aerial'); fly(9000,0.8); }},
 {t:6500,card:['0.69 acre','Lot 4: 150 ft on River Park Drive, 200 ft deep','30,000 sf, from the deed and plan'],go:()=>fly(1300,0.62)},
 {t:14000,card:['1966','Permit No. 53, issued May 15, 1966','Hampden building permit'],go:()=>fly(330,0.98)},
 {t:21500,card:['1,715 sf','A gambrel colonial: 924 sf down, 791 sf up, 3 bedrooms','Measured plan. The assessor lists 1,786 sf.'],go:()=>fly(150,1.17),orbit:0.06},
 {t:29000,card:['109 ft','Private well, drilled March 30, 1966. Water stands 10 ft down.','MassDEP well 636687. Some line routes are estimates.'],go:()=>{ press('mc-xray',true)&&(S.x=true); fly(210,0.82); },orbit:0.05},
 {t:37000,card:['233 ft','Above sea level, on the old shore of Glacial Lake Hitchcock','USGS GQ-678; yard elevation from LiDAR'],go:()=>{ if(S.x){ press('mc-xray',false); S.x=false; } press('mc-night',true)&&(S.n=true); fly(190,1.1); },orbit:0.07},
 {t:45500,end:true,go:()=>fly(720,0.78)}];
const LEN=52000; const S={el:null,t:0,last:0,raf:0,i:-1,x:false,n:false,hold:false,lb:null};
function score(on){ const M=window.RPScore; if(!M) return; if(on&&RPX.LS.get('rp-ls-sound','0')==='1'){ M.start(); M.set('k66'); setTimeout(()=>S.el&&M.set('warm'),36000); } else M.stop(); }
function card(c){ const box=S.el.querySelector('.sr-card'); box.classList.add('out'); setTimeout(()=>{ if(!S.el) return; box.className='sr-card'; window.RPHaptic&&window.RPHaptic('card'); box.innerHTML=`<b>${esc(c[0])}</b><span>${esc(c[1])}</span><small>${esc(c[2])}</small>`; void box.offsetWidth; box.classList.add('in'); },reduce?0:450); }
function title(t,end){ const d=document.createElement('div'); d.className='sr-title'; d.innerHTML=`<div><h2>${esc(t[0])}</h2><p>${esc(t[1])}</p>${t[2]?`<small>${esc(t[2])}</small>`:''}${end?'<div class="sr-end"><button type="button" class="pri" data-a="story">Play the story of the land</button><button type="button" data-a="again">Watch again</button><button type="button" data-a="x">Done</button></div>':''}</div>`;
  S.el.appendChild(d); requestAnimationFrame(()=>d.classList.add('in')); window.RPHaptic&&window.RPHaptic(end?'welcome':'card'); if(end) d.addEventListener('click',e=>{ const a=e.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a; if(k==='again'){ stop(); start(); } else { stop(); if(k==='story'&&window.RPLandStory) window.RPLandStory.open(0); } });
  return d; }
function hold(){ S.hold=true; }
function start(){ if(S.el) return; if(window.RPLandStory) window.RPLandStory.close(); const el=document.createElement('div'); el.className='sr'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Showcase film');
  el.innerHTML='<div class="sr-card"></div><div class="sr-ctl"><button type="button" data-a="x">Close</button></div><div class="sr-bar"></div>'; document.body.appendChild(el); S.el=el;
  S.lb=['t','b'].map(k=>{ const d=document.createElement('div'); d.className='sr-lb '+k; document.body.appendChild(d); return d; }); requestAnimationFrame(()=>document.body.classList.add('sr-on'));
  el.querySelector('[data-a="x"]').onclick=stop; el.addEventListener('keydown',e=>{ if(e.key==='Escape') stop(); }); setTimeout(()=>el.querySelector('[data-a="x"]').focus(),60);
  RP.stage.addEventListener('pointerdown',hold,{passive:true}); RP.stage.addEventListener('wheel',hold,{passive:true});
  if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek');
  S.t=0; S.i=-1; S.hold=false; S.last=performance.now(); score(true); try{ window.dispatchEvent(new CustomEvent('rp:fly')); }catch(e){}
  const f=now=>{ if(!S.el) return; const dt=Math.min(100,now-S.last); S.last=now; S.t+=dt;
    while(S.i+1<SHOTS.length&&S.t>=SHOTS[S.i+1].t){ S.i++; const s=SHOTS[S.i]; S.hold=false; try{ s.go(); }catch(e){ console.warn('showcase',e); }
      const old=S.el.querySelector('.sr-title'); if(old){ old.classList.add('out'); setTimeout(()=>old.remove(),900); }
      if(s.title) title(s.title); else if(s.card) card(s.card); else if(s.end){ const b=S.el.querySelector('.sr-card'); b.classList.add('out'); title(['Welcome home','Built in 1966. Yours since November 2026.'],true); } }
    const s=SHOTS[Math.max(0,S.i)]; if(s.orbit&&!reduce&&!S.hold&&S.t-s.t>2400){ const a=s.orbit*dt/1000, tg=ctl.target, p=cam.position, x=p.x-tg.x, z=p.z-tg.z, ca=Math.cos(a), sa=Math.sin(a); p.x=tg.x+x*ca-z*sa; p.z=tg.z+x*sa+z*ca; ctl.update(); RP.requestRender(); }
    S.el.querySelector('.sr-bar').style.width=Math.min(100,S.t/LEN*100)+'%';
    S.raf=requestAnimationFrame(f); };
  S.raf=requestAnimationFrame(f); }
function stop(){ if(!S.el) return; cancelAnimationFrame(S.raf); score(false); if(S.x) press('mc-xray',false); if(S.n) press('mc-night',false); S.x=S.n=false;
  document.body.classList.remove('sr-on'); const el=S.el, lb=S.lb; S.el=null; S.lb=null; el.style.transition='opacity .5s'; el.style.opacity='0'; setTimeout(()=>{ el.remove(); lb&&lb.forEach(d=>d.remove()); },900);
  RP.stage.removeEventListener('pointerdown',hold); RP.stage.removeEventListener('wheel',hold); }
window.RPShowcase={start,stop};

// ---------- photo mode ----------
const LOOK={natural:['Natural',''],golden:['Golden','saturate(1.18) sepia(.16) contrast(1.06) brightness(1.04)'],crisp:['Crisp','contrast(1.14) saturate(1.12)'],mono:['Mono','grayscale(1) contrast(1.18) brightness(1.03)']};
const PM={on:false,look:'natural',frame:true,bar:null,keep:null};
function photoOn(){ if(PM.on) return; if(S.el) stop(); if(window.RPLandStory) window.RPLandStory.close(); PM.on=true;
  const cv=RP.renderer.domElement, keep=new Set(); for(let n=cv;n&&n!==document.body;n=n.parentElement) keep.add(n);
  PM.hid=[]; const walk=p=>{ [...p.children].forEach(c=>{ if(keep.has(c)){ if(c!==cv) walk(c); } else if(!/^(SCRIPT|STYLE|LINK)$/.test(c.tagName)){ c.classList.add('ph-hide'); PM.hid.push(c); } }); }; walk(document.body);
  document.body.classList.add('ph-on');
  const b=document.createElement('div'); b.className='ph-bar'; b.setAttribute('role','toolbar'); b.setAttribute('aria-label','Photo mode');
  b.innerHTML=`<div class="ph-looks" role="group" aria-label="Look">${Object.entries(LOOK).map(([k,v])=>`<button type="button" data-l="${k}" aria-pressed="${k===PM.look}">${v[0]}</button>`).join('')}</div><button type="button" class="ph-shut" aria-label="Take photo"></button><button type="button" data-f aria-pressed="${PM.frame}">Title</button><button type="button" data-x>Done</button>`;
  document.body.appendChild(b); PM.bar=b;
  b.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
    if(t.dataset.l){ PM.look=t.dataset.l; b.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===t)); cv.style.transition='filter .5s ease'; cv.style.filter=LOOK[PM.look][1]; }
    else if(t.hasAttribute('data-f')){ PM.frame=!PM.frame; t.setAttribute('aria-pressed',PM.frame); }
    else if(t.hasAttribute('data-x')) photoOff(); else if(t.classList.contains('ph-shut')) snap(); });
  PM.key=e=>{ if(e.key==='Escape') photoOff(); }; addEventListener('keydown',PM.key);
  cv.style.filter=LOOK[PM.look][1]; setTimeout(()=>b.querySelector('.ph-shut').focus(),50); RP.requestRender(); }
function photoOff(){ if(!PM.on) return; PM.on=false; (PM.hid||[]).forEach(c=>c.classList.remove('ph-hide')); PM.hid=null; document.body.classList.remove('ph-on'); PM.bar&&PM.bar.remove(); PM.bar=null;
  removeEventListener('keydown',PM.key); const cv=RP.renderer.domElement; cv.style.filter=''; document.querySelectorAll('.ph-msg').forEach(n=>n.remove()); RP.requestRender(); }
function msg(t){ document.querySelectorAll('.ph-msg').forEach(n=>n.remove()); const m=document.createElement('div'); m.className='ph-msg'; m.setAttribute('role','status'); m.textContent=t; document.body.appendChild(m); setTimeout(()=>m.remove(),5000); }
// grab the WebGL canvas right after the engine draws it (same frame), retrying if the buffer came back empty
function grab(tries){ return new Promise((ok,no)=>{ RP.requestRender(); requestAnimationFrame(()=>{ try{ const src=RP.renderer.domElement, w=src.width, h=src.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const px=x.getImageData(w>>1,h>>1,1,1).data, px2=x.getImageData(w>>2,h>>2,1,1).data; if(px[3]===0&&px2[3]===0&&tries>0) return grab(tries-1).then(ok,no); ok(c); }catch(e){ no(e); } }); }); }
async function snap(){ const fl=document.createElement('div'); fl.className='ph-flash'; document.body.appendChild(fl); void fl.offsetWidth; fl.classList.add('go'); setTimeout(()=>fl.remove(),600);
  try{ window.RPSound&&window.RPSound.play&&window.RPSound.play('snap'); }catch(e){} window.RPHaptic&&window.RPHaptic?window.RPHaptic&&window.RPHaptic('shutter'):(()=>{ try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){} })();
  let raw; try{ raw=await grab(3); }catch(e){ msg('Could not capture the view here.'); return; }
  const w=raw.width, h=raw.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), f=LOOK[PM.look][1];
  if(f&&'filter' in x){ x.filter=f; } x.drawImage(raw,0,0); x.filter='none';
  const g=x.createRadialGradient(w/2,h/2,Math.min(w,h)*0.35,w/2,h/2,Math.hypot(w,h)*0.62); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.38)'); x.fillStyle=g; x.fillRect(0,0,w,h);
  if(PM.frame){ const u=Math.max(1,Math.min(w,h)/900), pad=36*u, gr=x.createLinearGradient(0,h-170*u,0,h); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,0.55)'); x.fillStyle=gr; x.fillRect(0,h-170*u,w,170*u);
    const ff=getComputedStyle(document.body).fontFamily||'system-ui'; x.fillStyle='#fff'; x.textBaseline='alphabetic'; x.font=`700 ${Math.round(34*u)}px ${ff}`; x.fillText('28 River Park Drive',pad,h-pad-30*u);
    x.fillStyle='rgba(235,240,244,.85)'; x.font=`500 ${Math.round(17*u)}px ${ff}`; x.fillText('Hampden, Massachusetts   '+new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}),pad,h-pad);
    x.fillStyle='#f2c400'; x.fillRect(pad,h-pad-76*u,40*u,4*u); }
  const blob=await new Promise(r=>c.toBlob(r,'image/png')); if(!blob){ msg('Could not save the photo here.'); return; }
  const url=URL.createObjectURL(blob), im=new Image(); im.className='ph-thumb'; im.alt=''; im.src=url; document.body.appendChild(im); setTimeout(()=>{ im.remove(); URL.revokeObjectURL(url); },2800);
  let dl=null; try{ dl=await claude.use('downloads'); }catch(_){}
  if(!dl){ msg('Saving works in the signed-in page on claude.ai or in the Claude app.'); return; }
  try{ const d=new Date(), n=`28-river-park-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}.png`;
    const r=await dl.save({filename:n,data:blob}); msg(r&&r.status==='delivered'?'Photo sent.':'Photo saved.'); }catch(e){ msg(e&&e.code==='declined'?'Not saved.':'Could not save the photo here.'); } }
window.RPPhoto={on:photoOn,off:photoOff};

// ---------- entry points ----------
const mc=document.querySelector('.mapctl');
if(mc&&!$('mc-photo')){ const b=document.createElement('button'); b.id='mc-photo'; b.title='Photo mode'; b.setAttribute('aria-label','Photo mode');
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.3" r="3.6"/></svg>';
  b.onclick=photoOn; mc.appendChild(b); }
const addBtn=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='Watch the showcase film (1 min)'; b.onclick=start; a.after(b); };
addBtn('ls-open2','sr-open2','areabtn'); addBtn('ls-open','sr-open');
});

/* 12/15/26 Weather on the map and search arrivals.
   Live weather: the main script's NWS reader (hourly scheduled task uploads rp-weather JSON assets) is back on.
   This adds a weather button in the map controls with the current reading and a preview row (Clear, Cloudy,
   Rain, Snow, Fog, Storm) that only changes the look, never the reading. Storms add lightning flashes and,
   with sound on, distant thunder. Rain darkens and cools the view; fog adds haze.
   Search: Ctrl or Cmd + K opens search, more destinations (quick views, films, photo mode, weather previews),
   and a pulsing beacon marks where a search result lands. */
RPX.ready(RP=>{
const H=window.__hos, $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!H||!H.LIVE||!H.liveApply) return;
const L=H.LIVE, stage=RP.stage||document.body;
const css=document.createElement('style'); css.textContent=`
.wx-tint{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity 2.4s ease,background 2.4s ease}
.wx-bolt{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(120% 80% at 50% 0%,rgba(235,240,255,.95),rgba(200,210,255,.35) 60%,rgba(200,210,255,0))}
.wx-pop{position:fixed;right:calc(78px + env(safe-area-inset-right,0px));bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:40;width:min(320px,calc(100vw - 24px));box-sizing:border-box;padding:14px;border-radius:16px;background:var(--panel,rgba(250,250,250,.92));color:var(--fg,#111);border:1px solid var(--line,rgba(0,0,0,.12));box-shadow:0 18px 50px rgba(0,0,0,.28);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);transform-origin:90% 100%;animation:wxIn .32s cubic-bezier(.2,.7,.2,1) both;font:14px/1.4 var(--f-ui,system-ui)}
@keyframes wxIn{from{opacity:0;transform:translateY(8px) scale(.96)}}
.wx-pop .now{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center}
.wx-pop .now svg{width:40px;height:40px;grid-row:span 2}.wx-pop .tmp{font:700 30px/1 var(--f-num,var(--f-ui,system-ui));font-variant-numeric:tabular-nums}
.wx-pop .cnd{font-weight:600}.wx-pop .src{grid-column:1/-1;margin-top:8px;font-size:12px;opacity:.7}
.wx-pop h4{margin:14px 0 8px;font:600 13px var(--f-ui,system-ui);opacity:.8}
.wx-pop .pv{display:flex;flex-wrap:wrap;gap:6px}.wx-pop .pv button{min-height:36px;padding:0 12px;border-radius:18px;border:1px solid var(--line,rgba(0,0,0,.15));background:transparent;color:inherit;font:600 13px var(--f-ui,system-ui);cursor:pointer}
.wx-pop .pv button[aria-pressed=true]{background:var(--fg,#111);color:var(--panel,#fff);border-color:transparent}
.wx-pop button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
#mc-wx{position:relative}#mc-wx .t{position:absolute;right:2px;top:2px;font:700 9px var(--f-num,ui-monospace,monospace);opacity:.85}
.sb-beacon{position:fixed;z-index:30;width:0;height:0;pointer-events:none}.sb-beacon i{position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:3px solid #f2c400;box-shadow:0 0 18px rgba(242,196,0,.6);animation:sbP 1.6s ease-out 3 both}.sb-beacon i:nth-child(2){animation-delay:.5s}
.sb-beacon b{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:#f2c400;box-shadow:0 0 0 3px rgba(0,0,0,.35)}
@keyframes sbP{from{transform:scale(.2);opacity:1}to{transform:scale(1.7);opacity:0}}
@media (max-width:700px){.wx-pop{right:12px;bottom:calc(var(--sheet-b,120px) + 64px)}}
@media (prefers-reduced-motion:reduce){.wx-pop,.sb-beacon i{animation:none}.wx-tint{transition:none}}`;
document.head.appendChild(css);
if(getComputedStyle(stage).position==='static') stage.style.position='relative';
const tint=document.createElement('div'); tint.className='wx-tint'; tint.setAttribute('aria-hidden','true'); stage.appendChild(tint);
const bolt=document.createElement('div'); bolt.className='wx-bolt'; bolt.setAttribute('aria-hidden','true'); stage.appendChild(bolt);

// mood overlay from whatever the sky is showing (live or preview)
function mood(){ const on=L.on||L.pv; let bg='transparent', o=0;
  if(on&&L.storm){ bg='linear-gradient(180deg,rgba(18,24,34,.42),rgba(20,28,36,.22))'; o=1; }
  else if(on&&L.precip==='rain'){ bg='linear-gradient(180deg,rgba(40,52,66,.30),rgba(30,40,50,.14))'; o=1; }
  else if(on&&L.precip==='snow'){ bg='linear-gradient(180deg,rgba(225,232,240,.22),rgba(240,244,248,.10))'; o=1; }
  else if(on&&L.fog){ bg='linear-gradient(180deg,rgba(225,229,232,.42),rgba(230,233,236,.22) 60%,rgba(230,233,236,.10))'; o=1; }
  else if(on&&L.cloud>0.7){ bg='linear-gradient(180deg,rgba(90,98,106,.16),rgba(90,98,106,.06))'; o=1; }
  tint.style.background=bg; tint.style.opacity=o; storm(on&&L.storm); syncBtn(); }
// lightning: a double flash every 7 to 18 s, thunder a beat later when sound is on
let BT=0, AC=null;
function thunder(delay){ const S=window.RPSound; if(!S||!S.on||!S.on()) return; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); const c=AC, t=c.currentTime+delay, n=c.sampleRate*3, b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
  let last=0; for(let i=0;i<n;i++){ last=(last+0.02*(Math.random()*2-1))/1.02; d[i]=last*3.5; } const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=180; const g=c.createGain();
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.55,t+0.12); g.gain.exponentialRampToValueAtTime(0.001,t+2.9); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t+3); }catch(e){} }
function flash(){ if(reduce) return; const seq=[[0,.85],[70,0],[140,.6],[260,0]]; seq.forEach(([ms,o])=>setTimeout(()=>{ bolt.style.opacity=o; RP.requestRender&&RP.requestRender(); },ms)); window.RPHaptic&&window.RPHaptic('bolt'); const dl=0.8+Math.random()*1.6; thunder(dl); setTimeout(()=>window.RPHaptic&&window.RPHaptic('thunder'),dl*1000); }
function storm(on){ clearTimeout(BT); if(!on||reduce) return; const go=()=>{ if(!document.hidden) flash(); BT=setTimeout(go,7000+Math.random()*11000); }; BT=setTimeout(go,2500); }

// map button and popover
const PV=[['','Live'],['clear','Clear'],['overcast','Cloudy'],['rain','Rain'],['light snow','Snow'],['fog','Fog'],['thunderstorm','Storm']];
const mc=document.querySelector('.mapctl'); let btn=null;
function syncBtn(){ if(!btn) return; const d=L.cur, w=L.pv||(d&&d.weather)||'clear'; btn.innerHTML=(H.wxIcon?H.wxIcon(w,false):'')+(!L.pv&&d&&d.temp_f!=null?`<span class="t">${esc(Math.round(d.temp_f))}°</span>`:'');
  const s=svg=>svg; const q=btn.querySelector('svg'); if(q){ q.setAttribute('width','20'); q.setAttribute('height','20'); }
  btn.setAttribute('aria-label',L.pv?'Weather preview: '+(PV.find(p=>p[0]===L.pv)||['',''])[1]:'Weather'); }
if(mc&&!$('mc-wx')){ btn=document.createElement('button'); btn.id='mc-wx'; btn.title='Weather'; btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-haspopup','dialog');
  const ph=$('mc-photo'); ph?mc.insertBefore(btn,ph):mc.appendChild(btn); btn.onclick=()=>pop(); syncBtn(); }
let P=null;
function pop(){ if(P){ shut(); return; } P=document.createElement('div'); P.className='wx-pop'; P.setAttribute('role','dialog'); P.setAttribute('aria-label','Weather');
  const d=L.cur, age=d?(Date.now()-Date.parse(d.at))/3600e3:0;
  P.innerHTML=(d?`<div class="now">${H.wxIcon?H.wxIcon(d.weather,false):''}<div class="tmp">${d.temp_f!=null?esc(Math.round(d.temp_f))+'°F':'—'}</div><div class="cnd">${esc(d.weather||'')}${d.wind_mph?`, wind ${esc(d.wind_mph)} mph`:''}</div><div class="src">${esc(d.station||'National Weather Service')}, ${esc(d.obs_time||'')}${age>2?`. Last reading ${Math.round(age)} h ago.`:''}</div></div>`
    :`<div class="now"><div class="cnd">${L.on?'No current reading. The sky shows fair weather until a fresh National Weather Service reading arrives (they update hourly).':'Live weather is off (Layers > Display).'}</div></div>`)+
    `<h4>Preview the sky</h4><div class="pv" role="group" aria-label="Preview the sky">${PV.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${(L.pv||'')===k}">${t}</button>`).join('')}</div>`;
  document.body.appendChild(P); btn&&btn.setAttribute('aria-expanded','true');
  P.addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(!b) return; setPv(b.dataset.k); P.querySelectorAll('[data-k]').forEach(x=>x.setAttribute('aria-pressed',x===b)); });
  setTimeout(()=>{ const f=P&&P.querySelector('[aria-pressed=true]'); f&&f.focus(); document.addEventListener('pointerdown',out,true); },30); addEventListener('keydown',esck); }
function out(e){ if(P&&!P.contains(e.target)&&e.target!==btn&&!(btn&&btn.contains(e.target))) shut(); }
function esck(e){ if(e.key==='Escape'&&P){ shut(); btn&&btn.focus(); } }
function shut(){ if(!P) return; P.remove(); P=null; btn&&btn.setAttribute('aria-expanded','false'); document.removeEventListener('pointerdown',out,true); removeEventListener('keydown',esck); }
function setPv(k){ L.pv=k||null; H.liveApply(); mood(); }
// follow the main script's updates (it re-applies every reading)
const _la=H.liveApply; H.liveApply=function(){ const r=_la.apply(this,arguments); mood(); return r; };
setInterval(()=>{ syncBtn(); },60000); setTimeout(mood,1800); setTimeout(mood,6000);
window.RPWeather={preview:setPv,flash};

// ---------- search: shortcut, more places, arrival beacon ----------
const q=$('q');
addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')&&q){ e.preventDefault(); if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('full'); q.focus(); q.select(); } });
if(q&&!q.dataset.hint){ q.dataset.hint='1'; if(!(RP.PHONE&&RP.PHONE.matches)) q.setAttribute('aria-keyshortcuts','Control+K Meta+K /'); }
const pv=k=>{ const b=document.querySelector(`#pro-views [data-pv="${k}"]`); b&&b.click(); };
{ const _xs=window.__xSearch; window.__xSearch=add=>{ _xs&&_xs(add);
  [['Front yard','Quick view','front yard lawn street curb appeal','front'],['Back yard','Quick view','back yard backyard rear lawn pool','back'],['Septic view','Quick view, X-ray on','septic tank leach field x-ray buried','septic'],['Well view','Quick view, X-ray on','well water pump x-ray','well'],['Electric panel','Quick view, basement','panel breaker breakers electric electrical basement service','panel']]
    .forEach(([t,s,kw,k])=>add('view','View',t,s,kw,()=>pv(k),true));
  window.RPShowcase&&add('tool','Tool','Showcase film','One minute cinematic of the property','showcase film movie cinematic tour video flyover',()=>window.RPShowcase.start(),true);
  window.RPLandStory&&add('tool','Tool','Story of the land','Narrated film, 15,000 years in 8 chapters','story land history film lake hitchcock nipmuc mills farm twohig narrated',()=>window.RPLandStory.open(0),true);
  window.RPPhoto&&add('tool','Tool','Photo mode','Hide the interface and save a picture','photo picture screenshot camera snapshot wallpaper image',()=>window.RPPhoto.on(),true);
  add('tool','Tool','Weather','Live NWS reading and sky previews','weather forecast temperature rain snow storm fog cloudy live sky',()=>pop(),true);
  [['Rain','rain'],['Snow','light snow'],['Storm','thunderstorm'],['Fog','fog']].forEach(([t,k])=>add('tool','Weather preview',`Preview: ${t}`,'Changes the sky only','weather preview '+t.toLowerCase(),()=>setPv(k),true)); }; }
// a pulsing beacon where the camera lands after a search pick
const res=$('results'); let bT=0, bEl=null;
function beacon(){ clearTimeout(bT); bT=setTimeout(()=>{ let v; try{ v=RP.controls.target.clone().project(RP.camera); }catch(e){ return; } if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1) return;
  const r=RP.renderer.domElement.getBoundingClientRect(); bEl&&bEl.remove(); bEl=document.createElement('div'); bEl.className='sb-beacon'; bEl.setAttribute('aria-hidden','true'); bEl.innerHTML='<i></i><i></i><b></b>';
  bEl.style.left=(r.left+(v.x+1)/2*r.width)+'px'; bEl.style.top=(r.top+(1-v.y)/2*r.height)+'px'; document.body.appendChild(bEl); window.RPHaptic&&window.RPHaptic('land'); const e=bEl; setTimeout(()=>e.remove(),5200);
  const kill=()=>{ e.remove(); stage.removeEventListener('pointerdown',kill); }; stage.addEventListener('pointerdown',kill,{passive:true}); },1900); }
if(res&&q){ res.addEventListener('click',e=>{ if(e.target.closest('[data-r]')) beacon(); },true); q.addEventListener('keydown',e=>{ if(e.key==='Enter'&&q.value.trim()) beacon(); },true); }
});

/* 12/15/26 Haptics everywhere. One pattern list (window.RPHaptic(name)), a Display switch (LS rp-haptic, on by default),
   and taps wired to tabs, layer switches, map controls, the phone sheet, search, films, photo mode and weather.
   Phones only: Android Chrome vibrates; iPhone browsers have no vibration API, so nothing happens there. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), coarse=matchMedia('(pointer: coarse)').matches, can=!!navigator.vibrate&&coarse;
const PAT={tick:6,tap:10,toggle:[8],on:[6,30,12],off:[12],select:12,snap:8,land:[4,40,8],chapter:[10,70,10],card:10,
  welcome:[12,90,12,90,28],shutter:[18,30,8],bolt:[35,45,70],thunder:[90,40,140,60,60],error:[30,60,30],sheet:5};
let on=RPX.LS.get('rp-haptic','1')!=='0', last=0;
function H(n){ if(!on||!can||document.hidden) return; const now=performance.now(); if(now-last<35&&!/welcome|thunder|bolt|shutter/.test(n)) return; last=now;
  try{ navigator.vibrate(PAT[n]!=null?PAT[n]:n); }catch(e){} }
window.RPHaptic=H;
// Display switch, next to depth of field or glass menus
const anchor=$('ds-dof')||$('ds-glass');
if(anchor&&!$('ds-hap')&&can){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-hap"><span class="sw" style="background:radial-gradient(circle,#f2c400 25%,#9ab 100%)"></span><span class="n">Haptics</span><span class="d">small taps on your phone as you use the model</span>';
  anchor.closest('label').after(l); const c=$('ds-hap'); c.checked=on; c.addEventListener('change',()=>{ on=c.checked; RPX.LS.set('rp-haptic',on?'1':'0'); if(on) H('on'); }); }
if(!can) return;
// app-wide taps (capture, so they fire even when a handler stops the event)
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target; if(!t) return;
  if(t.closest('.floors button[data-fl],#mc-tilt,.views button')) return; // premium block already buzzes these
  const tab=t.closest('[role=tab]'); if(tab){ H('tick'); return; }
  const mc=t.closest('.mapctl button'); if(mc){ const p=mc.getAttribute('aria-pressed'); H(p==='false'?'on':p==='true'?'off':'tap'); return; }
  if(t.closest('#results [data-r]')){ H('select'); return; }
  if(t.closest('.pro-views button,[data-pv],.sr-end button,.ls-intro button,.ls-n button,.wx-pop [data-k],.ph-bar [data-l],.ph-bar [data-f],.ph-bar [data-x]')){ H('tap'); return; }
  if(t.closest('.areabtn,.res,.preset,#presets button')) H('tick'); },true);
document.addEventListener('change',e=>{ const t=e.target; if(t&&t.type==='checkbox'&&t.id!=='ds-hap') H(t.checked?'toggle':'tick'); else if(t&&(t.type==='radio')) H('tick'); },true);
document.addEventListener('input',e=>{ const t=e.target; if(t&&t.type==='range'){ const s=t.step&&t.step!=='any'?+t.step:0, v=+t.value; if(!s||Math.round(v/s)%Math.max(1,Math.round((+t.max-+t.min)/s/20))===0) H('tick'); } },true);
addEventListener('rp:fly',()=>setTimeout(()=>H('land'),1300));
addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')) H('tick'); });
// phone sheet: a tick when it settles on a new detent
const panel=$('panel'); if(panel&&window.MutationObserver){ let s=panel.dataset.sheet; new MutationObserver(()=>{ if(panel.dataset.sheet!==s){ s=panel.dataset.sheet; H('sheet'); } }).observe(panel,{attributes:true,attributeFilter:['data-sheet']}); }
});
