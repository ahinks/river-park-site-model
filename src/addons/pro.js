/* ===== x/pro.js ===== */
;(function(){
/* 12/11/26 Pro tools: area and height measuring, elevation profile, one-tap views, flyover,
   time slider through the old maps and photos, and an AR model export for phones. */
RPX.ready(RP=>{
const THREE=RP.THREE, $=id=>document.getElementById(id), esc=RPX.esc, L=RP.local;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const grp=new THREE.Group(); grp.renderOrder=13; L.add(grp);
const fmt=n=>Math.round(n).toLocaleString();
const ftin=RPX.ftin;
// ---------- elevation chart (written by a helper, reviewed) ----------
function profSVG(S, opt) {
  opt = opt || {};
  var W = opt.w || 320, H = opt.h || 140, L = 38, R = 8, T = 10, B = 22;
  var pw = W - L - R, ph = H - T - B, n = S.length, base = T + ph;
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var f = function (x) { return x.toFixed(1); };
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var TA = ' font-size="10" font-family="IBM Plex Mono, ui-monospace, monospace" fill="currentColor" fill-opacity=".7"';
  var vals = S.filter(function (p) { return p.h != null; }).map(function (p) { return p.h; });
  var dMin = vals.length ? Math.min.apply(null, vals) : 0;
  var dMax = vals.length ? Math.max.apply(null, vals) : 0;
  var mn = dMin, mx = dMax;
  if (mx - mn < 6) { var mid = (mn + mx) / 2; mn = mid - 3; mx = mid + 3; }
  var steps = [1, 2, 5, 10, 20, 50], step, yMin, yMax;
  for (var k = 0; k < steps.length; k++) {
    step = steps[k];
    yMin = Math.floor(mn / step) * step;
    yMax = Math.ceil(mx / step) * step;
    if ((yMax - yMin) / step + 1 <= 6) break;
  }
  var D = n > 1 && S[n - 1].d > 0 ? S[n - 1].d : 1;
  var xSteps = [10, 25, 50, 100, 250, 500], xStep = 500;
  for (k = 0; k < xSteps.length; k++) { if (D / xSteps[k] <= 6) { xStep = xSteps[k]; break; } }
  var X = function (d) { return L + d / D * pw; };
  var Y = function (v) { return base - (v - yMin) / (yMax - yMin) * ph; };
  var g = '', lab = '';
  for (var v = yMin; v <= yMax; v += step) {
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(v)) + '" y2="' + f(Y(v)) + '" stroke="currentColor" stroke-opacity=".15"/>';
    lab += '<text x="34" y="' + f(Y(v) + 3) + '" text-anchor="end"' + TA + '>' + v + "'</text>";
  }
  for (var d = xStep; d <= D; d += xStep) {
    g += '<line x1="' + f(X(d)) + '" x2="' + f(X(d)) + '" y1="' + T + '" y2="' + base + '" stroke="currentColor" stroke-opacity=".15"/>';
    lab += '<text x="' + f(X(d)) + '" y="' + (H - 8) + '" text-anchor="middle"' + TA + '>' + d + "'</text>";
  }
  var line = '', area = '', segs = [], cur = [];
  S.forEach(function (p) { if (p.h == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(p); });
  if (cur.length) segs.push(cur);
  segs.forEach(function (sg) {
    var pth = sg.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p.d)) + ' ' + f(Y(p.h)); }).join('');
    line += pth;
    area += pth + 'L' + f(X(sg[sg.length - 1].d)) + ' ' + f(base) + 'L' + f(X(sg[0].d)) + ' ' + f(base) + 'Z';
  });
  var body = '<path d="' + area + '" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="' + line + '" fill="none" stroke="currentColor" stroke-width="1.6"/>';
  var best = 0, bi = -1;
  for (var i = 0; i < n; i++) {
    if (S[i].h == null) continue;
    var t = S[i].d + 10, j = i;
    if (t > D) break;
    while (j + 1 < n && S[j + 1].d < t) j++;
    if (j + 1 >= n) break;
    var ok = true;
    for (var q = i; q <= j + 1; q++) if (S[q].h == null) ok = false;
    if (!ok) continue;
    var a = S[j], b = S[j + 1], ht = a.h + (b.h - a.h) * (t - a.d) / (b.d - a.d);
    var sl = Math.abs(ht - S[i].h) / 10 * 100;
    if (sl > best) { best = sl; bi = i; }
  }
  var dot = bi < 0 ? '' : '<circle cx="' + f(X(S[bi].d)) + '" cy="' + f(Y(S[bi].h)) + '" r="3" fill="#f2c400"/>';
  (opt.mark || []).forEach(function (m) {
    var x = f(X(Math.min(Math.max(m.d, 0), D)));
    g += '<line x1="' + x + '" x2="' + x + '" y1="' + base + '" y2="' + (base - 8) + '" stroke="currentColor"/>';
    lab += '<text x="' + x + '" y="' + (base - 10) + '" text-anchor="middle"' + TA + '>' + esc(m.label) + '</text>';
  });
  var rise = r1(vals.length ? vals[vals.length - 1] - vals[0] : 0);
  profSVG.last = { len: r1(D), min: r1(dMin), max: r1(dMax), rise: rise, maxSlopePct: r1(best) };
  var label = 'Elevation profile, ' + Math.round(D) + ' ft long, ' + Math.round(Math.abs(rise)) + ' ft drop';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(label) + '">' +
    g + body + dot + lab + '</svg>';
}

// ---------- styles ----------
const st=document.createElement('style'); st.textContent=`
.pro-list{list-style:none;margin:6px 0 0;padding:0 8px;display:flex;flex-direction:column;gap:2px}
.pro-list li{display:flex;align-items:center;gap:8px;font:13px var(--f-num);padding:3px 0;border-bottom:1px dashed var(--line)}
.pro-list li span{flex:1}.pro-list li button{background:none;border:0;color:var(--muted);font:600 16px var(--f-ui);cursor:pointer}
.pro-views{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pro-views button{flex:1 1 auto;min-height:36px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--fg);font:600 13px var(--f-ui);cursor:pointer}
.pro-views button:hover{border-color:var(--fg)}
.pro-card{position:fixed;z-index:9;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));width:min(440px,calc(100vw - 24px));
  padding:10px 12px 8px;border-radius:14px;background:var(--glass,var(--panel));border:1px solid var(--glass-line,var(--line));color:var(--fg);
  -webkit-backdrop-filter:blur(26px) saturate(1.8);backdrop-filter:blur(26px) saturate(1.8);box-shadow:0 10px 34px rgb(0 0 0 / .22);font:13px var(--f-ui)}
.pro-card header{display:flex;align-items:center;gap:8px;margin-bottom:4px}.pro-card header b{flex:1;font-weight:700}
.pro-card header button{border:0;background:none;color:var(--muted);font:600 18px var(--f-ui);cursor:pointer;min-width:32px;min-height:32px}
.pro-card .stats{display:flex;gap:14px;font:12px var(--f-num);color:var(--muted);margin-top:4px;flex-wrap:wrap}
@media (min-width:900px){.pro-time,.pro-card{left:calc(50% + 175px)!important;max-width:calc(100vw - 400px)}}
.pro-time{position:fixed;z-index:9;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));width:min(620px,calc(100vw - 24px));
  padding:8px 12px 10px;border-radius:14px;background:var(--glass,var(--panel));border:1px solid var(--glass-line,var(--line));color:var(--fg);
  -webkit-backdrop-filter:blur(26px) saturate(1.8);backdrop-filter:blur(26px) saturate(1.8);box-shadow:0 10px 34px rgb(0 0 0 / .22)}
.pro-time header{display:flex;align-items:center;gap:8px}.pro-time header b{font:700 22px var(--f-num);min-width:84px}
.pro-time header span{flex:1;font:12.5px var(--f-ui);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pro-time header button{border:1px solid var(--line);background:var(--panel);color:var(--fg);border-radius:8px;min-width:34px;min-height:32px;font:600 14px var(--f-ui);cursor:pointer}
.pro-time input{width:100%;margin:8px 0 2px;accent-color:var(--accent)}
.pro-time .ticks{display:flex;justify-content:space-between;font:10.5px var(--f-num);color:var(--muted)}
.pro-time .ticks button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:6px 2px;min-width:28px}.pro-time .ticks button.on{color:var(--fg);font-weight:700}
#mc-fly svg{width:20px;height:20px}
.pro-ar{display:flex;gap:6px;margin-top:8px}.pro-ar button{flex:1}
.pro-msg{min-height:1em}
#t-height[aria-pressed="true"]{background:var(--accent)!important;color:var(--accent-ink)!important;border-color:var(--accent)!important}`;
document.head.appendChild(st);

// ---------- helpers ----------
function tagLbl(g,txt,u,y,v,col){ if(!RP.sprite) return; const s=RP.sprite(txt,{h:5,size:48,weight:700,color:col||'#ffffff',pri:7}); s.position.set(u,y,v); s.material.depthTest=false; s.renderOrder=32; g.add(s); RP.labelSprites&&RP.labelSprites.push(s); }
function clearGrp(tag){ grp.children.filter(o=>!tag||o.userData.tag===tag).forEach(o=>{ grp.remove(o); o.traverse(c=>{ if(c.isSprite&&RP.labelSprites){ const i=RP.labelSprites.indexOf(c); if(i>=0) RP.labelSprites.splice(i,1); c.material.map&&c.material.map.dispose(); } }); o.traverse(c=>{ c.geometry&&c.geometry.dispose(); c.material&&c.material.dispose&&c.material.dispose(); }); }); RP.requestRender(); }
function drawLine(pts,color,tag,closed){ const P=closed?pts.concat([pts[0]]):pts; const g=new THREE.Group(); g.userData.tag=tag;
  [RP.ribbon(P,1.4,RP.GY+0.66,0x111111,0.5),RP.ribbon(P,0.6,RP.GY+0.72,color,1)].forEach(o=>{ o.material.depthTest=false; o.renderOrder=13; g.add(o); });
  pts.forEach(p=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,0.4,14),new THREE.MeshBasicMaterial({color,depthTest:false})); m.position.set(p[0],RP.GY+0.8,p[1]); m.renderOrder=14; g.add(m); });
  grp.add(g); RP.requestRender(); return g; }
const polyArea=P=>{ let a=0; for(let i=0;i<P.length;i++){ const [x1,z1]=P[i],[x2,z2]=P[(i+1)%P.length]; a+=x1*z2-x2*z1; } return Math.abs(a)/2; };
const pathLen=(P,closed)=>{ let s=0; for(let i=1;i<P.length;i++) s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); if(closed&&P.length>2) s+=Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1]); return s; };

// ---------- camera tween (shared by views and flyover) ----------
const C=RP.controls, cam=RP.camera; let tween=null, fly=null;
function stopAll(){ tween=null; if(fly){ fly=null; const b=$('mc-fly'); b&&b.setAttribute('aria-pressed','false'); } }
['pointerdown','wheel','keydown'].forEach(ev=>RP.stage.addEventListener(ev,()=>{ if(tween||fly) stopAll(); },{passive:true}));
let looping=false; function kick(){ if(!looping){ looping=true; requestAnimationFrame(loop); } }
function loop(){ if(!tween&&!fly){ looping=false; return; } const t=performance.now();
  if(tween){ const k=Math.min(1,(t-tween.t0)/tween.dur), e=k>=1?1:1-(1+7.2*k)*Math.exp(-7.2*k)*(1-k);
    cam.position.lerpVectors(tween.p0,tween.p1,e); cam.position.y+=Math.sin(Math.PI*e)*(tween.lift||0); C.target.lerpVectors(tween.c0,tween.c1,e); if(k>=1) tween=null; }
  if(fly){ const s=(t-fly.t0)/1000, a=fly.a0+s*(2*Math.PI/fly.T), w=Math.min(1,s/3), r=fly.r+Math.sin(s*0.21)*fly.r*0.25, h=fly.h+Math.sin(s*0.13+1)*fly.h*0.35;
    const want=new THREE.Vector3(fly.c.x+Math.cos(a)*r, fly.c.y+h, fly.c.z+Math.sin(a)*r);
    cam.position.lerp(want,0.02+0.08*w); C.target.lerp(fly.c,0.05); if(s>fly.T*1.02) stopAll(); }
  C.update(); RP.requestRender(); requestAnimationFrame(loop); }
const W=(u,y,v)=>{ L.updateMatrixWorld(true); return L.localToWorld(new THREE.Vector3(u,y,v)); };
function goLocal(pos,tgt){ stopAll(); const p1=W(...pos), c1=W(...tgt);
  if(reduce){ cam.position.copy(p1); C.target.copy(c1); C.update(); RP.requestRender(); return; }
  const dist=cam.position.distanceTo(p1)+C.target.distanceTo(c1); try{ window.dispatchEvent(new CustomEvent('rp:fly')); }catch(e){}
  tween={t0:performance.now(),dur:Math.min(1700,Math.max(700,560+Math.sqrt(dist)*40)),lift:Math.min(50,dist*0.07),p0:cam.position.clone(),p1,c0:C.target.clone(),c1}; kick(); }

// ---------- one-tap views ----------
const S=RP.SEP||{};
const PRE={
  front:{n:'Front yard',pos:[62,46,118],tgt:[19,2,42]},
  back:{n:'Back yard',pos:[-30,58,-95],tgt:[30,0,-38]},
  septic:{n:'Septic',xr:1,pos:[44,105,8],tgt:[40,-3,-44]},
  well:{n:'Well',xr:1,pos:[64,34,88],tgt:[(S.well||[35.7])[0],0,(S.well||[0,51.3])[1]]},
  panel:{n:'Panel',fl:'B',pos:[20,26,30],tgt:[37,-5,18.6]}};
const vrow=document.querySelector('.views[aria-label="Camera views"]');
if(vrow&&!$('pro-views')){ const d=document.createElement('div'); d.className='pro-views'; d.id='pro-views'; d.setAttribute('role','group'); d.setAttribute('aria-label','Quick views');
  d.innerHTML=Object.entries(PRE).map(([k,v])=>`<button data-pv="${k}">${v.n}</button>`).join(''); vrow.after(d);
  let pvT=0; d.addEventListener('click',e=>{ const b=e.target.closest('[data-pv]'); if(!b) return; const v=PRE[b.dataset.pv]; clearTimeout(pvT);
    const fb=document.querySelector(`.floors button[data-fl="${v.fl||'all'}"]`); if(fb&&fb.getAttribute('aria-pressed')!=='true') fb.click();
    const xb=$('mc-xray'); if(xb&&!!v.xr!==(xb.getAttribute('aria-pressed')==='true')&&(v.xr||b.dataset.pv!=='panel')) { if(v.xr) xb.click(); }
    pvT=setTimeout(()=>goLocal(v.pos,v.tgt),v.fl?250:0); if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek'); }); }

// ---------- flyover ----------
function startFly(){ if(fly){ stopAll(); return; } stopAll(); const c=W(19,6,12), off=cam.position.clone().sub(c);
  fly={t0:performance.now(),T:reduce?90:48,a0:Math.atan2(off.z,off.x),r:150,h:70,c}; $('mc-fly').setAttribute('aria-pressed','true'); kick(); }
const mc=document.querySelector('.mapctl');
if(mc&&!$('mc-fly')){ const b=document.createElement('button'); b.id='mc-fly'; b.title='Flyover'; b.setAttribute('aria-label','Flyover'); b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><ellipse cx="12" cy="13" rx="9" ry="4"/><path d="M12 4v6"/><path d="M9.5 6.5 12 4l2.5 2.5"/><circle cx="19.5" cy="11.6" r="1.4" fill="currentColor"/></svg>';
  const home=mc.lastElementChild; mc.insertBefore(b,home); b.addEventListener('click',e=>{ e.stopPropagation(); startFly(); }); }

// ---------- measure: area, height, profile ----------
const tools=$('t-measure')&&$('t-measure').parentElement;
let list=null, nA=0, nH=0;
function addItem(txt,tag){ if(!list) return; const li=document.createElement('li'); li.innerHTML=`<span>${esc(txt)}</span><button aria-label="Remove">×</button>`;
  li.querySelector('button').onclick=()=>{ li.remove(); clearGrp(tag); }; list.appendChild(li); }
if(tools&&!$('t-area')){ const row=document.createElement('div'); row.className='tools';
  row.innerHTML='<button class="tool" id="t-area">Area</button><button class="tool" id="t-height" aria-pressed="false">Height</button><button class="tool" id="t-prof">Elevation profile</button>';
  tools.after(row); list=document.createElement('ol'); list.className='pro-list'; list.setAttribute('aria-label','Areas, heights and profiles'); row.after(list);
  $('t-area').onclick=()=>RP.placeStart('line',{first:'Tap the first corner',more:'Tap each corner, then Finish',color:0x33c3ff,done:P=>{
    if(P.length<3) return; const tag='a'+(++nA), a=polyArea(P), g=drawLine(P,0x33c3ff,tag,true);
    const sh=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],-p[1]))), fm=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:0x33c3ff,transparent:true,opacity:0.18,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));
    fm.rotation.x=-Math.PI/2; fm.position.y=RP.GY+0.62; fm.renderOrder=12; g.add(fm);
    const cx=P.reduce((s,p)=>s+p[0],0)/P.length, cz=P.reduce((s,p)=>s+p[1],0)/P.length; tagLbl(g,`${fmt(a)} sq ft`,cx,RP.GY+4,cz,'#bfe9ff');
    addItem(`Area ${nA}: ${fmt(a)} sq ft · ${(a/43560).toFixed(3)} ac · edge ${ftin(pathLen(P,true))}`,tag); }});
  $('t-prof').onclick=()=>RP.placeStart('line',{first:'Tap where the profile starts',more:'Tap more points, then Finish',color:0xf2c400,done:P=>showProfile(P)});
  $('t-height').onclick=()=>setH(); }

// height: tap anything to read how high that point is above the ground under it
let hOn=false, hDown=null;
function setH(){ RP.placeStart('point',{prompt:'Tap the top of a roof, tree or fence',color:0xff5ab4,done:()=>heightFromRay()}); }
const cv=RP.stage, onMap=e=>e.target&&e.target.closest&&!e.target.closest('button,input,select,a,label,[role=dialog],.panel,.mapctl,.placebar');
function heightFromRay(){
  try{ const vis=o=>{ for(let x=o;x;x=x.parent) if(!x.visible) return false; return true; };
  const mine=o=>{ for(let x=o;x;x=x.parent) if(x===grp) return true; return false; };
  const hit=RP.ray.intersectObjects(RP.scene.children,true).find(h=>{ const o=h.object, m=o.material; return o.isMesh&&vis(o)&&!mine(o)&&m&&!Array.isArray(m)&&m.visible!==false&&!(m.transparent&&m.opacity<0.2)&&!(m.depthTest===false); });
  if(!hit){ addItem('Height: tap a roof, wall, tree or fence','hx'); return; } const p=hit.point;
  let g0=null; const gm=[RP.tNear,RP.tFar].filter(m=>m&&vis(m)); if(gm.length){ const dn=new THREE.Raycaster(new THREE.Vector3(p.x,p.y+0.01,p.z),new THREE.Vector3(0,-1,0)); const gh=dn.intersectObjects(gm,false)[0]; if(gh) g0=gh.point.y; }
  if(g0==null) g0=L.localToWorld(new THREE.Vector3(0,RP.GY,0)).y; const h=p.y-g0; if(h<0.3){ addItem('Height: that spot is at ground level','hx'); return; }
  const tag='h'+(++nH), lp=L.worldToLocal(p.clone()), lg=L.worldToLocal(new THREE.Vector3(p.x,g0,p.z));
  const geo=new THREE.BufferGeometry().setFromPoints([lg,lp]), ln=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xff5ab4,depthTest:false}));
  ln.renderOrder=14; const g=new THREE.Group(); g.userData.tag=tag; g.add(ln);
  const dot=new THREE.Mesh(new THREE.SphereGeometry(0.45,12,8),new THREE.MeshBasicMaterial({color:0xff5ab4,depthTest:false})); dot.position.copy(lp); dot.renderOrder=14; g.add(dot);
  tagLbl(g,ftin(h),lp.x,lp.y+2.2,lp.z,'#ffd0ea'); grp.add(g); RP.requestRender(); addItem(`Height ${nH}: ${ftin(h)} above the ground`,tag); }catch(err){ addItem('Height: '+String(err&&err.message||err).slice(0,80),'hx'); } }

// elevation profile card
let card=null;
function showProfile(P){ clearGrp('prof'); drawLine(P,0xf2c400,'prof');
  const S=[], segs=[]; let D=0; for(let i=1;i<P.length;i++) segs.push([P[i-1],P[i]]);
  segs.forEach(([a,b],i)=>{ const len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.ceil(len/2));
    for(let k=(i?1:0);k<=n;k++){ const t=k/n, u=a[0]+(b[0]-a[0])*t, v=a[1]+(b[1]-a[1])*t, h=RP.elevL(u,v); S.push({d:D+len*t,h:h==null?null:+h}); } D+=len; });
  if(!S.some(s=>s.h!=null)){ addItem('Profile: no LiDAR ground here','prof'); return; }
  const svg=profSVG(S,{w:420,h:150}), m=profSVG.last;
  if(!card){ card=document.createElement('div'); card.className='pro-card'; card.setAttribute('role','dialog'); card.setAttribute('aria-label','Elevation profile'); document.body.appendChild(card); }
  card.hidden=false;
  card.innerHTML=`<header><b>Elevation profile</b><button aria-label="Close">×</button></header>${svg}
    <div class="stats"><span>${ftin(m.len)} long</span><span>${m.rise>=0?'Rises':'Drops'} ${ftin(Math.abs(m.rise))}</span><span>Low ${m.min}' · high ${m.max}'</span><span>Steepest ${m.maxSlopePct}%</span></div>
    <p class="small" style="margin:4px 0 0;color:var(--muted)">Bare-earth LiDAR, feet above sea level (NAVD88). Yellow dot marks the steepest 10 ft.</p>`;
  const close=()=>{ card.hidden=true; clearGrp('prof'); const t=$('t-prof'); t&&t.focus(); }; const xb=card.querySelector('button'); xb.onclick=close; card.onkeydown=e=>{ if(e.key==='Escape') close(); }; xb.focus(); }

// ---------- time slider through the old maps and photos ----------
const ERAS=[['1857','m1857'],['1870','m1870'],['1893','t1893'],['1894','m1894'],['1912','m1912'],['1952','a1952'],['1979','topo79'],['1990s','bw90'],['2001','aerial','2001','Aerial 2001 · lot only, town map stays 2025'],['2025','aerial',null,'Aerial 2025']];
const avail=ERAS.filter(e=>document.querySelector(`#t3-bg button[data-k="${e[1]}"]`));
let tbar=null, tIdx=avail.length-1, tPlay=0;
function setEra(i){ tIdx=i; const [y,k,lot,nm]=avail[i]; const b=document.querySelector(`#t3-bg button[data-k="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click();
  clearTimeout(setEra.t); if(lot) setEra.t=setTimeout(()=>{ const g=document.querySelector(`#gyears button[data-y="${lot}"]`); g&&g.getAttribute('aria-pressed')!=='true'&&g.click(); },450);
  else if(k==='aerial') setEra.t=setTimeout(()=>{ const g=document.querySelector('#gyears button[data-y="2025"]'); g&&g.getAttribute('aria-pressed')!=='true'&&g.click(); },450);
  if(!tbar) return; tbar.querySelector('b').textContent=y; tbar.querySelector('input').value=i;
  tbar.querySelector('span').textContent=nm||(document.querySelector(`#t3-bg button[data-k="${k}"]`)||{}).textContent||'';
  tbar.querySelector('input').setAttribute('aria-valuetext',y); tbar.querySelectorAll('.ticks button').forEach((t,j)=>{ t.classList.toggle('on',j===i); t.setAttribute('aria-pressed',String(j===i)); }); }
function play(){ if(tPlay){ clearInterval(tPlay); tPlay=0; tbar.querySelector('[data-a="play"]').textContent='▶'; return; }
  tbar.querySelector('[data-a="play"]').textContent='❚❚'; if(tIdx>=avail.length-1) setEra(0);
  tPlay=setInterval(()=>{ if(tIdx>=avail.length-1){ play(); return; } setEra(tIdx+1); },2600); }
function openTime(){ if(!avail.length) return; if(!tbar){ tbar=document.createElement('div'); tbar.className='pro-time'; tbar.setAttribute('role','group'); tbar.setAttribute('aria-label','Time slider');
    tbar.innerHTML=`<header><b></b><span></span><button data-a="play" aria-label="Play through the years">▶</button><button data-a="x" aria-label="Close">×</button></header>
      <input type="range" min="0" max="${avail.length-1}" step="1" aria-label="Year"><div class="ticks">${avail.map(e=>`<button type="button">${e[0]}</button>`).join('')}</div>`;
    document.body.appendChild(tbar);
    tbar.querySelector('input').addEventListener('input',e=>setEra(+e.target.value));
    tbar.querySelector('.ticks').addEventListener('click',e=>{ const i=[...tbar.querySelectorAll('.ticks button')].indexOf(e.target.closest('button')); if(i>=0) setEra(i); });
    tbar.querySelector('[data-a="play"]').onclick=play; tbar.querySelector('[data-a="x"]').onclick=()=>{ if(tPlay) play(); tbar.hidden=true; }; }
  tbar.hidden=false; const cur=document.querySelector('#t3-bg button[aria-pressed="true"]'), ci=cur?avail.map(e=>e[1]).lastIndexOf(cur.dataset.k):-1; setEra(ci>=0?ci:avail.length-1); }
const t3=$('t3-bg');
if(t3&&!$('pro-timebtn')){ const b=document.createElement('button'); b.className='areabtn'; b.id='pro-timebtn'; b.textContent='Time slider: 1857 to today'; t3.after(b); b.onclick=openTime; }

// ---------- AR model for phones ----------
const mkWrap=()=>{ const root=new THREE.Group(); root.scale.setScalar(0.3048);   // feet to metres, true scale
  const keep=o=>{ const c=o.clone(true); const dead=[]; c.traverse(x=>{ if(x.userData.rpBatch||x.isLine||x.isPoints||x.isSprite) dead.push(x);
      else if(x.isMesh&&x.material&&!(x.material.isMeshStandardMaterial||x.material.isMeshBasicMaterial||x.material.isMeshLambertMaterial||x.material.isMeshPhongMaterial)){
        const u=x.material.uniforms||{}, col=(u.uColor||u.color||{}).value; x.material=new THREE.MeshBasicMaterial({color:col&&col.isColor?col:new THREE.Color(0x33aaff)}); } });
    dead.forEach(x=>x.parent&&x.parent.remove(x)); c.visible=true; return c; };
  const parts=[RP.house]; if(RP.base&&!RP.house.getObjectById(RP.base.id)) parts.push(RP.base); if(window.__xrayGrp) parts.push(window.__xrayGrp);
  parts.forEach(p=>{ if(p){ const c=keep(p); c.position.copy(p.position); c.quaternion.copy(p.quaternion); root.add(c); } });
  root.traverse(x=>{ if(x.isMesh&&x.material&&!Array.isArray(x.material)){ x.material=x.material.clone(); x.material.side=THREE.FrontSide; } });
  return root; };
async function exporter(kind){ const NEXT=!!RP.NEXT;
  if(kind==='usdz'){ if(!NEXT) throw new Error('classic'); const m=await import('three/addons/exporters/USDZExporter.js'); return m.USDZExporter; }
  if(NEXT){ const m=await import('three/addons/exporters/GLTFExporter.js'); return m.GLTFExporter; }
  if(!THREE.GLTFExporter) await new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js'; s.onload=ok; s.onerror=no; document.head.appendChild(s); });
  return THREE.GLTFExporter; }
let arBusy=false; async function saveAR(kind){ if(arBusy) return; arBusy=true; try{ await saveAR2(kind); } finally{ arBusy=false; } }
async function saveAR2(kind){ const msg=$('pro-armsg'), say=t=>{ if(msg) msg.textContent=t; };
  let dl=null; try{ dl=await claude.use('downloads'); }catch(_){}
  if(!dl){ say('Downloads work in the signed-in page on claude.ai or in the Claude app.'); return; }
  say('Building the model…');
  try{ const X=await exporter(kind), root=mkWrap(); let data;
    if(kind==='usdz'){ const ab=await new X().parseAsync(root); data=new Blob([ab],{type:'model/vnd.usdz+zip'}); }
    else data=await new Promise((ok,no)=>new X().parse(root,r=>ok(new Blob([r],{type:'model/gltf-binary'})),no,{binary:true,onlyVisible:false}));
    const r=await dl.save({filename:`28-river-park-ar.${kind==='usdz'?'usdz':'glb'}`,data});
    say(`${r&&r.status==='delivered'?'Sent':'Saved'}. Open it on your phone and place the back porch corner of the house on the real one.`); }
  catch(e){ say(String(e&&e.message)==='classic'?'iPhone files need the new engine (Layers > Display).':(e&&e.code==='declined'?'Not saved.':'Could not build the model here.')); console.warn('ar',e); } }
const walk=[...document.querySelectorAll('section[data-tab="explore"] button')].find(b=>/Walk around/.test(b.textContent));
if(walk&&!$('pro-ar')){ const d=document.createElement('div'); d.id='pro-ar';
  d.innerHTML='<div class="pro-ar"><button class="areabtn" data-k="glb">AR model · Android</button><button class="areabtn" data-k="usdz">AR model · iPhone</button></div><p class="small pro-msg" id="pro-armsg" aria-live="polite">House and buried lines at true scale, for your phone\'s AR viewer.</p>';
  walk.after(d); d.addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(b) saveAR(b.dataset.k); }); }
});
})();

