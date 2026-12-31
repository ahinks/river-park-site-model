/* 12/10/26 All model add-ons in one file (was one file each; merged to stay under the 512-file limit). Sources: site-model-src/x/. Each part keeps its own scope. */

/* ===== x/kit.js ===== */
;(function(){
/* 12/8/26 extension kit. Each feature lives in its own file under x/ and talks to the main page only through window.RP
   (the bridge at the end of the main script). To add a feature: write x/<name>.js, call RPX.ready(fn), add a <script> tag
   after kit.js in index.html. Nothing here edits the main script. */
(function(){
const q=[]; let done=false;
const RPX=window.RPX={
  // run fn(RP) once the main page has finished booting
  ready(fn){ if(done) { try{ fn(window.RP); }catch(e){ console.warn('rpx',e); } } else q.push(fn); },
  esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  LS:{get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }},
  // feet to 27' 1" style, to the nearest inch
  ftin(f){ const n=Math.round(Math.abs(f)*12), ft=Math.floor(n/12), inch=n%12; return (f<0?'-':'')+ft+"'"+(inch?' '+inch+'"':''); },
  // add a Plan tab tool: a chip in the tool row and a section; onVis(on) runs when it is shown or hidden
  addTool(id,label,html,onVis,before){ const RP=window.RP, pt=document.getElementById('ptools'), g=document.querySelector('[data-ptp="garage"]');
    if(!pt||!g||document.getElementById('xt-'+id)) return null;
    if(!RP.PLAN_IDS.includes(id)) RP.PLAN_IDS.push(id);
    const b=document.createElement('button'); b.setAttribute('role','tab'); b.dataset.pt=id; b.setAttribute('aria-selected','false'); b.textContent=label;
    const ref=before&&pt.querySelector(`[data-pt="${before}"]`); ref?pt.insertBefore(b,ref):pt.appendChild(b);
    const s=document.createElement('div'); s.className='sec'; s.dataset.ptp=id; s.id='xt-'+id; s.hidden=true; s.innerHTML=html; g.before(s);
    const prev=window.__xVis; window.__xVis=p=>{ if(prev) prev(p); try{ onVis&&onVis(p===id); }catch(e){ console.warn(id,e); } };
    if(RP.curTab==='plan'&&RP.planTool===id) onVis&&onVis(true);
    if(RPX.LS.get('rp-ptool','')===id) RP.setPlanTool(id);
    return s; },
  // chain a per-frame hook (runs only on frames that render)
  onFrame(fn){ const prev=window.__fh; window.__fh=d=>{ prev&&prev(d); try{ fn(d); }catch(e){} }; },
  // chain a tap handler: fn(e) returns {k,id} for INFO cards, or null
  onPick(fn){ const prev=window.__xPick; window.__xPick=e=>{ const r=fn(e); return r||(prev?prev(e):null); }; },
  // a dashed ribbon between two house-frame points
  dash(grp,a,b,w,y,color,op){ const RP=window.RP, n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));
    for(let i=0;i<n;i+=2){ const p=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]; const r=RP.ribbon([p(i),p(Math.min(n,i+1))],w,y,color,op); r.material.depthTest=false; r.renderOrder=15; grp.add(r); } },
  ring(grp,u,v,r,w,y,color,op){ const RP=window.RP, c=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2; c.push([u+r*Math.cos(a),v+r*Math.sin(a)]); }
    const m=RP.ribbon(c,w,y,color,op); m.material.depthTest=false; m.renderOrder=15; grp.add(m); return m; },
  label(grp,t,u,v,y,o){ const RP=window.RP, s=RP.sprite(t,Object.assign({h:3.4,size:40,weight:700,color:'#ffe9a6',pri:5},o||{})); s.position.set(u,y,v); s.userData.small=true; grp.add(s); RP.labelSprites.push(s); return s; },
  clear(grp){ const RP=window.RP; grp.children.slice().forEach(c=>{ grp.remove(c); const i=RP.labelSprites.indexOf(c); if(i>=0) RP.labelSprites.splice(i,1);
    c.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }); }
};
// the main page boots on a timer; wait for the bridge and the Plan tool row
let n=0; const t=setInterval(()=>{ n++; if(window.RP&&document.getElementById('ptools')&&n>=4){ clearInterval(t); done=true; q.splice(0).forEach(f=>{ try{ f(window.RP); }catch(e){ console.warn('rpx',e); } }); } else if(n>200) clearInterval(t); },500);
})();

})();

/* ===== x/engine.js ===== */
;(function(){
/* 12/9/26 Graphics engine switch (Layers > Display) and the "testing" note shown on the new engine.
   Current = three.js r128, the live model. New = three.js r170 (n/boot.js). The choice is kept in localStorage rp-engine;
   #next-engine or #current-engine in the link overrides it, so both can be open side by side. Switching reloads the page. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), NEXT=!!RP.NEXT;
function go(v){ LS.set('rp-engine',v); if(/^#(next|current)-engine$/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search); location.reload(); }
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab){ const d=document.createElement('div');
  d.innerHTML=`<div class="ds-lab">Graphics engine</div><div class="seg" role="radiogroup" aria-label="Graphics engine"><label><input type="radio" name="ds-eng" value="current"><span>Previous</span></label><label><input type="radio" name="ds-eng" value="next"><span>New</span></label></div><p class="small xe-why">New: true-to-life color, soft contact shadows, sharper sun shadows up close. Previous is lighter on old phones. Switching reloads the model.</p>`;
  lab.before(...d.children);
  document.querySelectorAll('input[name="ds-eng"]').forEach(r=>{ r.checked=(r.value==='next')===NEXT; r.addEventListener('change',()=>go(r.value==='next'?'next':'classic')); }); }
if(window.__NXFAIL){ const n=document.createElement('div'); n.id='nx-note'; n.setAttribute('role','status');
  n.innerHTML=`<span>The new graphics engine could not load here, so this is the previous one.</span><button type="button">Switch back</button>`;
  n.querySelector('button').remove(); document.body.appendChild(n); }
});

})();

/* ===== x/stakeout.js ===== */
;(function(){
/* 12/8/26 Plan > Find it: tape-measure stake-out. Phones can't share GPS with the page (the artifact frame blocks location),
   and phone GPS is only good to 10 to 16 ft anyway. Two tapes from two house corners get within inches of where the model
   puts a spot, so this gives those two numbers (like the 1966 driller did for the well), a square-off-the-wall method,
   and a back-solve: type what you measured and it pins the real spot. Coordinates are house-frame feet (u toward the
   north end, v toward the street; house is u 0 to 38.04, v 0 to 24.34). */
RPX.ready(RP=>{
const {esc,ftin,LS}=RPX, $=id=>document.getElementById(id);
const grp=new RP.THREE.Group(); grp.visible=false; RP.local.add(grp);
const Y=RP.GY+0.55;

// corners you can hook a tape on. conf: how well the model knows the corner relative to the house
const REFS=[
  {k:'FN',n:'front corner, utility (north) end',p:[38.04,24.34],conf:1},
  {k:'FS',n:'front corner, porch end',p:[0,24.34],conf:1},
  {k:'BN',n:'back corner, utility (north) end',p:[38.04,0],conf:1},
  {k:'PF',n:'porch front outside corner',p:[-15.98,12.49],conf:1},
  {k:'PB',n:'porch back outside corner',p:[-15.98,-2.86],conf:1},
  {k:'SNF',n:'shed corner nearest the house, north side',p:[43.8,-66.4],conf:0.6},
  {k:'SSF',n:'shed corner nearest the house, south side',p:[33.8,-66.4],conf:0.6}];
// what the house and porch block (tapes can't run through them)
const SOLID=[[0,38.04,0,24.34],[-15.98,0,-2.86,12.49],[38.04,40.6,10,14.7]];
const T=RP.SEP, tc=[(T.tank.u0+T.tank.u1)/2,(T.tank.v0+T.tank.v1)/2], F=T.field, lot=RP.Z.lot;
const SURE={plan:'From the 8/22/26 septic plan, laid out from the house. Expect about 1 to 2 ft of error.',
  well:'Best estimate from the 1966 well record and the confirmed pipe exit. Not found yet.',
  tax:'From the tax map, not a survey. Can be off by several feet. Never set a fence or build off this; hire a surveyor.',
  aerial:'Measured on aerial photos. Expect about 1 ft of error.'};
const BASE=[
  ['well','Well cap, look here first',[35.7,51.3],SURE.well],
  ['wellb','Well cap, backup spot (septic plan)',[-0.5,51],SURE.well],
  ['tank','New septic tank, center',tc,SURE.plan],
  ['dbox','Septic D-box',[T.db.u,T.db.v],SURE.plan],
  ['fieldn','Leach field, corner nearest the house (north)',[F.u1,F.v1],SURE.plan],
  ['fields','Leach field, corner nearest the house (south)',[F.u0,F.v1],SURE.plan],
  ['lotfn','Lot corner, street side, north',lot[1],SURE.tax],
  ['lotfs','Lot corner, street side, south',lot[2],SURE.tax],
  ['lotrn','Lot corner, back, north',lot[0],SURE.tax],
  ['lotrs','Lot corner, back, south',lot[3],SURE.tax]];
const st={on:false,key:LS.get('rp-so','well'),custom:null,found:null};

function targets(){ const out=BASE.map(([k,n,p,s])=>({k,n,p,s}));
  try{ (RP.BOOK.pins||[]).forEach(r=>{ if(r.u!=null&&r.v!=null&&r.u!==''&&isFinite(+r.u)) out.push({k:'pin-'+r.id,n:'Pin: '+(r.label||'Map pin'),p:[+r.u,+r.v],s:'Your own map pin.'}); }); }catch(e){}
  if(st.custom) out.push({k:'tap',n:'The spot you tapped',p:st.custom,s:'Exactly where you tapped on the model; the model itself is good to about 1 to 2 ft near the house.'});
  return out; }
const cur=()=>{ const L=targets(); return L.find(t=>t.k===st.key)||L[0]; };

// geometry
const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function segHitsBox(a,b,r){ const e=0.4, [u0,u1,v0,v1]=[r[0]+e,r[1]-e,r[2]+e,r[3]-e]; for(let i=1;i<40;i++){ const t=i/40, u=a[0]+(b[0]-a[0])*t, v=a[1]+(b[1]-a[1])*t; if(u>u0&&u<u1&&v>v0&&v<v1) return true; } return false; }
const clear=(a,b)=>!SOLID.some(r=>segHitsBox(a,b,r));
function bestPair(p){ let best=null;
  for(let i=0;i<REFS.length;i++) for(let j=i+1;j<REFS.length;j++){ const A=REFS[i], B=REFS[j];
    if(!clear(A.p,p)||!clear(B.p,p)) continue;
    const da=d2(A.p,p), db=d2(B.p,p); if(da<3||db<3) continue;
    const ang=Math.acos(Math.max(-1,Math.min(1,((A.p[0]-p[0])*(B.p[0]-p[0])+(A.p[1]-p[1])*(B.p[1]-p[1]))/(da*db))))*180/Math.PI;
    if(ang<25||ang>155) continue;
    const score=(da+db)/Math.sin(ang*Math.PI/180)/(A.conf*B.conf)*(Math.max(da,db)>100?1.6:1);
    if(!best||score<best.score) best={A,B,da,db,ang,score}; }
  return best; }
// the two points where tapes of length ra from a and rb from b cross
function cross(a,b,ra,rb){ const d=d2(a,b); if(d<1e-6||d>ra+rb||d<Math.abs(ra-rb)) return null;
  const x=(ra*ra-rb*rb+d*d)/(2*d), h=Math.sqrt(Math.max(0,ra*ra-x*x)), ex=[(b[0]-a[0])/d,(b[1]-a[1])/d], m=[a[0]+ex[0]*x,a[1]+ex[1]*x];
  return [[m[0]-ex[1]*h,m[1]+ex[0]*h],[m[0]+ex[1]*h,m[1]-ex[0]*h]]; }
function dirWord(from,to){ const du=to[0]-from[0], dv=to[1]-from[1]; return Math.abs(dv)>=Math.abs(du)?(dv>0?'toward the street':'toward the back yard'):(du>0?'toward the north (utility) end':'toward the south (porch) end'); }
// square off a wall: walk along the wall line from a corner, then straight out
const WALLS=[
  {n:'front wall',a:[38.04,24.34],b:[0,24.34],an:'utility-end front corner',bn:'porch-end front corner',out:[0,1]},
  {n:'back wall',a:[38.04,0],b:[0,0],an:'utility-end back corner',bn:'porch-end back corner (at the porch)',out:[0,-1]},
  {n:'north end wall',a:[38.04,24.34],b:[38.04,0],an:'front corner',bn:'back corner',out:[1,0]},
  {n:'porch end wall',a:[-15.98,12.49],b:[-15.98,-2.86],an:'porch front corner',bn:'porch back corner',out:[-1,0]}];
function square(p){ let best=null;
  WALLS.forEach(w=>{ const L=d2(w.a,w.b), ex=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L], q=[p[0]-w.a[0],p[1]-w.a[1]], along=q[0]*ex[0]+q[1]*ex[1], out=q[0]*w.out[0]+q[1]*w.out[1];
    if(out<2||out>80) return; const fromB=L-along, useA=Math.abs(along)<=Math.abs(fromB), s=useA?along:fromB;
    if(Math.abs(s)>60) return; const past=s<0, score=out+Math.abs(s)*(past?1.3:1); if(!best||score<best.score) best={w,useA,s,past,out,score,foot:[w.a[0]+ex[0]*along,w.a[1]+ex[1]*along],corner:useA?w.a:w.b}; });
  return best; }

// 3D
function draw(){ RPX.clear(grp); if(!st.on) { RP.requestRender(); return; } const t=cur(); if(!t){ RP.requestRender(); return; } const p=t.p, P=bestPair(p);
  RPX.ring(grp,p[0],p[1],1.6,0.5,Y,0x111111,0.7); RPX.ring(grp,p[0],p[1],1.6,0.28,Y+0.02,0xffd23f,1);
  RPX.dash(grp,[p[0]-1,p[1]],[p[0]+1,p[1]],0.22,Y+0.02,0xffd23f,1);
  if(P){ [[P.A,P.da],[P.B,P.db]].forEach(([R,d])=>{ RPX.dash(grp,R.p,p,0.32,Y,0xffd23f,0.95); RPX.ring(grp,R.p[0],R.p[1],0.8,0.3,Y,0xffd23f,1);
      RPX.label(grp,ftin(d),(R.p[0]+p[0])/2,(R.p[1]+p[1])/2,3.2); }); }
  const S=square(p); if(S){ RPX.dash(grp,S.corner,S.foot,0.24,Y+0.01,0x7fd7ff,0.95); RPX.dash(grp,S.foot,p,0.24,Y+0.01,0x7fd7ff,0.95); }
  if(st.found){ RPX.ring(grp,st.found[0],st.found[1],1.0,0.3,Y+0.03,0x3ddc84,1); RPX.label(grp,'Measured',st.found[0],st.found[1]-2.5,3,{color:'#b6f5cf'}); }
  RP.requestRender(); }

// panel
const html=`<h2>Find it with a tape</h2>
  <p class="small">Pick what you're looking for. Hook one tape on each corner shown and walk out the two lengths. Where they meet is the spot. Phones can't give this page GPS, and phone GPS is only good to 10 to 16 ft anyway.</p>
  <label class="xso-pick"><span>Find</span><select id="so-t"></select></label>
  <button type="button" class="areabtn" id="so-tap">Or tap any spot on the model</button>
  <div id="so-out" aria-live="polite"></div>
  <details class="more" id="so-found"><summary>I measured it: pin the real spot</summary>
    <p class="small">Type what the two tapes read where you found it. The model drops a green ring there and can save it as a map pin.</p>
    <div class="xso-in"><label><span id="so-la">Tape 1</span><input id="so-a" inputmode="decimal" placeholder="27 1 (ft in)"></label>
      <label><span id="so-lb">Tape 2</span><input id="so-b" inputmode="decimal" placeholder="44 9"></label></div>
    <button type="button" class="areabtn" id="so-go">Show where that is</button><div id="so-fres" aria-live="polite"></div></details>
  <button type="button" class="areabtn" id="so-card">Field card (big text for outside)</button>
  <details class="more"><summary>How sure are these spots?</summary><ul class="rules">
    <li>Tape numbers are as exact as the model. Near the house that's about 1 to 2 ft for things from the septic plan, and the well is still a best guess.</li>
    <li>Lot corners come from the tax map, not a survey. Use them to look for iron pins, never to set a fence.</li>
    <li>Keep each tape tight and level. Over 100 ft, mark the halfway point and pull twice.</li>
    <li>Call Dig Safe (811) at least 72 business hours before you probe or dig.</li></ul></details>`;
const sec=RPX.addTool('find','Find it',html,on=>{ st.on=on; grp.visible=on; draw(); },'garage');
if(!sec) return;
function fillSel(){ const s=$('so-t'), L=targets(); s.innerHTML=L.map(t=>`<option value="${esc(t.k)}"${t.k===st.key?' selected':''}>${esc(t.n)}</option>`).join(''); }
const parseFt=s=>{ s=String(s||'').trim().replace(/[\'"]/g,' ').replace(/ft|in/gi,' '); if(!s) return null; const m=s.split(/\s+/).filter(Boolean).map(Number); if(m.some(isNaN)) return null; return m[0]+(m[1]||0)/12; };
function out(){ const t=cur(); if(!t){ $('so-out').innerHTML=''; return; } const p=t.p, P=bestPair(p), S=square(p);
  let h=`<div class="verdict none xso-v"><b>${esc(t.n)}</b><span>${esc(t.s)}</span></div>`;
  if(P){ const other=cross(P.A.p,P.B.p,P.da,P.db), mirror=other&&(d2(other[0],p)<d2(other[1],p)?other[1]:other[0]);
    h+=`<ol class="xso-steps"><li>Hook a tape on the <b>${esc(P.A.n)}</b>. Mark <b>${ftin(P.da)}</b>.</li><li>Hook a second tape on the <b>${esc(P.B.n)}</b>. Mark <b>${ftin(P.db)}</b>.</li>
      <li>Swing both until the marks meet. ${mirror?`Two spots work; use the one ${esc(dirWord(mirror,p))}.`:''}</li></ol>`;
    if(Math.max(P.da,P.db)>100) h+=`<p class="small">One tape is over 100 ft. Mark the halfway point and pull it in two runs.</p>`;
    $('so-la').textContent='Tape from the '+P.A.n; $('so-lb').textContent='Tape from the '+P.B.n; }
  else h+=`<p class="small">No two corners give a clean crossing for this spot. Use the square-off method below.</p>`;
  if(S){ const w=S.w, cn=S.useA?w.an:w.bn, dirAlong=S.past?'keep going past the corner, in line with the '+w.n:'along the '+w.n;
    h+=`<p class="xso-sq"><b>Or square off the ${esc(w.n)}:</b> from the ${esc(cn)}, go ${ftin(Math.abs(S.s))} ${esc(dirAlong)}. Then turn square to the wall and go <b>${ftin(S.out)}</b> straight out. For a square turn: 3 ft along the wall, 4 ft out, and the diagonal reads 5 ft.</p>`; }
  $('so-out').innerHTML=h; $('so-fres').innerHTML=''; }
function pick(k){ st.key=k; st.found=null; LS.set('rp-so',k); fillSel(); out(); draw(); const t=cur(); if(t&&st.on) RP.flyLocal(t.p[0],t.p[1],0,80); }
sec.addEventListener('change',e=>{ if(e.target.id==='so-t') pick(e.target.value); });
$('so-tap').addEventListener('click',()=>RP.placeStart('point',{prompt:'Tap the spot you want to find',color:0xffd23f,done:p=>{ st.custom=[p[0],p[1]]; pick('tap'); }}));
$('so-go').addEventListener('click',()=>{ const t=cur(), P=t&&bestPair(t.p), a=parseFt($('so-a').value), b=parseFt($('so-b').value), R=$('so-fres');
  if(!P||a==null||b==null){ R.innerHTML='<p class="small">Type both tape readings, like 27 1 for 27 ft 1 in.</p>'; return; }
  const c=cross(P.A.p,P.B.p,a,b); if(!c){ R.innerHTML='<p class="small">Those two lengths can\'t meet. Check which corner each tape was on.</p>'; return; }
  const f=d2(c[0],t.p)<d2(c[1],t.p)?c[0]:c[1], off=d2(f,t.p); st.found=f; draw();
  R.innerHTML=`<p class="small">That's ${ftin(off)} from where the model had it, ${esc(dirWord(t.p,f))}.</p>`+(RP.BOOK.canWrite?`<button type="button" class="areabtn" id="so-pin">Save as a map pin</button>`:'<p class="small">To save it as a pin, open the page signed in as an editor, or send me the two numbers.</p>');
  const pb=$('so-pin'); if(pb) pb.addEventListener('click',async()=>{ pb.disabled=true; pb.textContent='Saving…';
    try{ await RP.BOOK.add('pins',{label:t.n.replace(/^Pin: /,'')+' (measured)',note:`Taped ${new Date().toLocaleDateString()}: ${ftin(a)} from the ${P.A.n}, ${ftin(b)} from the ${P.B.n}.`,u:+f[0].toFixed(2),v:+f[1].toFixed(2)}); pb.textContent='Saved to Map pins'; }
    catch(e){ pb.disabled=false; pb.textContent='Could not save. Try again'; } }); });
// field card: big, high-contrast steps for every target, readable in sun
$('so-card').addEventListener('click',()=>{ let ov=$('so-ov'); if(!ov){ ov=document.createElement('div'); ov.id='so-ov'; ov.className='xso-ov'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Field card'); document.body.appendChild(ov);
    ov.addEventListener('click',e=>{ if(e.target.closest('[data-x]')) ov.hidden=true; if(e.target.closest('[data-copy]')){ const txt=ov.querySelector('.xso-body').innerText; navigator.clipboard&&navigator.clipboard.writeText(txt).then(()=>{ e.target.textContent='Copied'; },()=>{ e.target.textContent='Copy blocked'; }); } }); }
  const L=targets().filter(t=>t.k!=='tap'||st.custom);
  ov.innerHTML=`<div class="xso-top"><b>Field card</b><button data-copy type="button">Copy text</button><button data-x type="button" aria-label="Close">Close</button></div><div class="xso-body">`+
    L.map(t=>{ const P=bestPair(t.p); return `<section><h3>${esc(t.n)}</h3>`+(P?`<p><big>${ftin(P.da)}</big> from the ${esc(P.A.n)}</p><p><big>${ftin(P.db)}</big> from the ${esc(P.B.n)}</p>`:'<p>Use the square-off steps in the app.</p>')+`</section>`; }).join('')+
    `<p class="xso-foot">Call Dig Safe, 811, before you probe or dig.</p></div>`; ov.hidden=false; });
RP.BOOK.onData&&RP.BOOK.onData(()=>{ if(document.activeElement!==$('so-t')) fillSel(); });
fillSel(); out();
});

})();

/* ===== x/repairs.js ===== */
;(function(){
/* 12/8/26 Plan > Repairs: the 10/21/26 inspection backlog as pins on the model, saved in the home book collection "fixes".
   Only people who can open the home book see it. Spots are house-frame feet; blank = spot not known.
   Priority: 1 safety, 2 soon, 3 when you can, 4 watch. */
RPX.ready(RP=>{
const {esc,LS}=RPX, $=id=>document.getElementById(id), THREE=RP.THREE;
// The list itself lives in the home book (collection fixes, seeded from the 10/21/26 inspection on 12/8/26), so public-link viewers never see it.
const PRI={'1':['Safety',0xd64545,'bad'],'2':['Soon',0xe0a000,'warn'],'3':['When you can',0x3f8fd8,'info'],'4':['Watch',0x8a918d,'info']};
const YF={Basement:-5.2,'1st floor':3.2,'2nd floor':12,Attic:19,Roof:25.5,Outside:2.5};
const isDone=r=>r.status==='Done'||r.status==='Fixed at closing';
const st={on:false,all:LS.get('rp-fx-all','0')==='1'};
const live=()=>!!RP.BOOK.live;
const rows=()=>RP.BOOK.data.fixes||[];
const rec=id=>rows().find(r=>r.id===id);
const hasSpot=r=>r.u!==null&&r.u!==''&&r.u!=null&&isFinite(+r.u)&&isFinite(+r.v);
const grp=new THREE.Group(); grp.visible=false; RP.local.add(grp);
const balls=[];
function draw(){ RPX.clear(grp); balls.length=0; if(!st.on){ RP.requestRender(); return; }
  rows().forEach(r=>{ if(!hasSpot(r)||(!st.all&&isDone(r))) return; const P=PRI[r.pri]||PRI['3'], y=YF[r.floor]??3, done=isDone(r);
    const m=new THREE.Mesh(new THREE.SphereGeometry(0.9,16,12),new THREE.MeshBasicMaterial({color:done?0x3ddc84:P[1],depthTest:false,transparent:true,opacity:done?0.55:0.95}));
    m.position.set(+r.u,y,+r.v); m.renderOrder=16; m.userData.fx=r.id; grp.add(m); balls.push(m);
    RPX.label(grp,r.item||'!',+r.u,+r.v,y+1.9,{h:2.4,size:34,color:'#ffffff',pri:6}); });
  RP.requestRender(); }
RPX.onPick(e=>{ if(!st.on||!balls.length) return null; RP.setNdc(e); const h=RP.ray.intersectObjects(balls,false)[0]; return h?{k:'fix',id:h.object.userData.fx}:null; });
RP.INFO.fix={kick:id=>{ const r=rec(id); return r?`Repair · ${(PRI[r.pri]||PRI['3'])[0]}${r.item?' · inspection '+r.item:''}`:'Repair'; },
  t:id=>{ const r=rec(id); return r?r.title:'Not found'; },
  s:id=>{ const r=rec(id); return r?[r.floor,r.area].filter(Boolean).join(' · '):''; },
  f:id=>{ const r=rec(id); if(!r) return []; const f=[['Status',r.status||'Open']]; if(r.cost) f.push(['Estimate or cost','$'+Number(r.cost).toLocaleString()]); if(r.who) f.push(['Who',r.who]); return f; },
  note:id=>{ const r=rec(id); return r?r.notes||'':''; },
  fly:id=>{ const r=rec(id); return r&&hasSpot(r)?[+r.u,+r.v,YF[r.floor]??3,r.floor==='Outside'||r.floor==='Roof'?60:45]:null; },
  acts:id=>{ const r=rec(id), a=[]; if(!r) return a;
    if(live()){ a.push(['Open in home book',()=>RP.BOOK.focus('fixes',id)]); if(RP.BOOK.canWrite&&!isDone(r)) a.push(['Mark done',async()=>{ try{ await RP.BOOK.update('fixes',id,{status:'Done'}); RP.INSPECT.refresh(); }catch(e){} }]); }
    return a; }};
const html=`<h2>Repairs from the inspection</h2>
  <p class="small" id="fx-sub"></p>
  <div class="bh-k" role="radiogroup" aria-label="Which repairs"><button type="button" role="radio" data-fa="0">Still open</button><button type="button" role="radio" data-fa="1">Everything</button></div>
  <div id="fx-list"></div>
  <div id="fx-save"></div>
  <p class="small">Pins show through walls. Tap one for details. Basement spots for the water heater, boiler and panel are approximate until the basement layout is fixed.</p>`;
const sec=RPX.addTool('fix','Repairs',html,on=>{ st.on=on; grp.visible=on; draw(); },'garage');
if(!sec) return;
function ui(){ const R=rows(), open=R.filter(r=>!isDone(r)), L=(st.all?R:open).slice().sort((a,b)=>(+a.pri||9)-(+b.pri||9)||isDone(a)-isDone(b));
  sec.querySelectorAll('[data-fa]').forEach(b=>b.setAttribute('aria-checked',String((b.dataset.fa==='1')===st.all)));
  const n1=open.filter(r=>r.pri==='1').length;
  $('fx-sub').textContent=!live()?'':`${open.length} open, ${n1} of them safety. ${R.length-open.length} done.`;
  let last=null; $('fx-list').innerHTML=L.map(r=>{ const P=PRI[r.pri]||PRI['3']; const head=r.pri!==last?`<h3 class="xfx-h">${esc(P[0])}</h3>`:''; last=r.pri;
    return head+`<button type="button" class="xfx-row${isDone(r)?' done':''}" data-fx="${esc(r.id)}"><span class="chip ${isDone(r)?'ok':P[2]}">${isDone(r)?'Done':esc(r.item||'New')}</span><span class="xfx-t">${esc(r.title)}<em>${esc(r.area||r.floor||'')}${hasSpot(r)?'':' · no pin yet'}</em></span></button>`; }).join('')||(live()&&RP.BOOK.ready?'<p class="small">Nothing open. Nice.</p>':'');
  $('fx-save').innerHTML=live()?(RP.BOOK.canWrite?'<p class="small">Add or edit repairs in Home book > Repairs.</p>':''):'<p class="small">The repair list is private to the home book. Open this page signed in as a household member to see it.</p>';
}
sec.addEventListener('click',e=>{ const a=e.target.closest('[data-fa]'); if(a){ st.all=a.dataset.fa==='1'; LS.set('rp-fx-all',st.all?'1':'0'); ui(); draw(); return; }
  const r=e.target.closest('[data-fx]'); if(r){ const x=rec(r.dataset.fx); if(x&&hasSpot(x)) RP.INSPECT.show('fix',{id:x.id,fly:true}); else if(x&&live()) RP.BOOK.focus('fixes',x.id); } });
RP.BOOK.onData&&RP.BOOK.onData(()=>{ ui(); if(st.on) draw(); });
ui();
});

})();

/* ===== x/look.js ===== */
;(function(){
/* 12/8/26 Look: closer-up realism, mostly for walk mode.
   1. Ground detail: the 15 cm aerial is soft at eye level, so the near terrain gets three layers of tiling noise that fade out by
      about 220 ft from the camera (orbit views are far enough away that nothing changes there).
   2. Grass: instanced tufts around you while walking, colored from the aerial under each tuft (so they match the lawn, follow
      the season tint and go dark at night), skipped where the photo is pavement, roof or water, and off the house, decks,
      pool, shed and driveway.
   3. Trees: lumpy multi-lobe crowns and tiered evergreens in place of the single blobs and cones, bare branches when the
      leaves are off, and a slow sway while walking. Same LiDAR positions, heights and picking as before.
   Graphics = Battery (or a phone in Auto) gets fewer tufts, low-poly crowns and no sway. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto');
const LOW=q==='battery'||(q==='auto'&&coarse), HIGH=q==='high'||(q==='auto'&&!coarse);
const uTime={value:0};
let s=11; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;

// ---------- shared: tileable noise texture (R coarse, G mid, B fine streaks) ----------
const DET=(()=>{ const N=256, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'), im=x.createImageData(N,N);
  const lat=(g,seed)=>{ let t=seed; const a=new Float32Array(g*g); for(let i=0;i<a.length;i++){ t=(t*16807)%2147483647; a[i]=t/2147483647; } return a; };
  const vn=(a,g,u,v)=>{ const fx=u*g, fy=v*g, i=Math.floor(fx), j=Math.floor(fy), tx=fx-i, ty=fy-j, sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty), I=k=>((k%g)+g)%g;
    const A=a[I(j)*g+I(i)], B=a[I(j)*g+I(i+1)], C=a[I(j+1)*g+I(i)], D=a[I(j+1)*g+I(i+1)]; return A+(B-A)*sx+(C-A)*sy+(A-B-C+D)*sx*sy; };
  const L=[[4,lat(4,3)],[8,lat(8,5)],[16,lat(16,7)],[32,lat(32,9)],[64,lat(64,13)]];
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const u=i/N, v=j/N;
    const r=0.5*vn(L[0][1],4,u,v)+0.3*vn(L[1][1],8,u,v)+0.2*vn(L[2][1],16,u,v);
    const g=0.55*vn(L[2][1],16,u,v)+0.45*vn(L[3][1],32,u,v);
    const b=0.6*vn(L[4][1],64,u,v)+0.4*vn(L[3][1],32,u*1,v*0.5+u*0.1);
    const k=(j*N+i)*4; im.data[k]=r*255; im.data[k+1]=g*255; im.data[k+2]=b*255; im.data[k+3]=255; }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=Math.min(8,RP.renderer.capabilities.getMaxAnisotropy()); return t; })();
const uDet={value:DET}, uDetK={value:1};
const DETAIL_GLSL=`
{ float dd=distance(vDW,cameraPosition), dk=uDetK*(1.0-smoothstep(45.0,220.0,dd));
  if(dk>0.001){ float n1=texture2D(uDet,vDW.xz/23.0).r, n2=texture2D(uDet,vDW.xz/6.1+0.37).g, n3=texture2D(uDet,vDW.xz/1.7+0.71).b;
    vec3 det=vec3((0.80+0.40*n1)*(0.88+0.24*n2)*(0.90+0.20*n3)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*det,dk); } }`;

// wrap an existing onBeforeCompile (the season / night patch) instead of replacing it
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag+'|'+(prev?prev.toString().length:0); mat.needsUpdate=true; }

// ---------- 1. ground detail on the near terrain ----------
function groundDetail(){ const m=RP.tNear&&RP.tNear.material; if(!m||m.userData.det) return !!(m&&m.userData.det); if(!m.userData.gp) return false;   // wait for the season patch
  m.userData.det=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,{uDet,uDetK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDW;').replace('#include <project_vertex>','#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDW; uniform sampler2D uDet; uniform float uDetK;').replace('#include <map_fragment>','#include <map_fragment>\n'+DETAIL_GLSL); },'det');
  RP.requestRender(); return true; }

// ---------- 2. grass tufts around you in walk mode ----------
const G={mesh:null,mask:null,mw:0,c:null,R:LOW?55:HIGH?100:75,N:LOW?9000:HIGH?42000:22000,failed:false};
function tuftGeo(){ const pos=[], col=[], B=LOW?5:8;
  for(let i=0;i<B;i++){ const a=rnd()*Math.PI*2, r=0.28*Math.sqrt(rnd()), x=Math.cos(a)*r, z=Math.sin(a)*r, h=0.75+0.5*rnd(), w=0.035+0.02*rnd(), ya=rnd()*Math.PI, lean=(rnd()-0.5)*0.35;
    const cx=Math.cos(ya)*w, cz=Math.sin(ya)*w, tx=x+Math.cos(a)*lean*h, tz=z+Math.sin(a)*lean*h;
    pos.push(x-cx,0,z-cz, x+cx,0,z+cz, tx,h,tz); col.push(0.55,0.55,0.55, 0.6,0.6,0.6, 1.18,1.18,1.18); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
// lawn mask from the color-infrared photo (same flight, same extent): live grass is bright red there; woods floor, pavement and roofs aren't
function grassMask(){ const img=RP.texCir&&RP.texCir.image; if(!img||!img.width) return false;
  try{ const W=1220, c=document.createElement('canvas'); c.width=c.height=W; const x=c.getContext('2d'); x.drawImage(img,0,0,W,W); const d=x.getImageData(0,0,W,W).data, M=new Uint8Array(W*W);
    for(let k=0;k<W*W;k++){ const r=d[k*4],g=d[k*4+1],b=d[k*4+2]; M[k]=r>95&&r>g*1.45&&r>b*1.25?1:0; }
    G.mask=M; G.mw=W; return true; }catch(e){ G.failed=true; return false; } }
const _v=new THREE.Vector3();
function blocked(x,z){ const p=RP.local.worldToLocal(_v.set(x,0,z)), u=p.x, v=p.z;
  if(u>-16.5&&u<41&&v>-3.5&&v<25) return true;                         // house, porch, chimney
  if(u>-3.6&&u<10.4&&v>-12.8&&v<0.5) return true;                       // rear deck
  if(u>40&&u<60&&v>-50&&v<-9) return Math.hypot(u-46.9,v+34.6)<15.5||(v>-21);   // pool and its deck
  if(u>33&&u<44.5&&v>-83&&v<-65.8) return true;                         // shed
  if(RP.inPoly(u,v,RP.Z.drive)) return true;                            // driveway
  return false; }
function grassBuild(cx,cz){ const m=G.mesh, M=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0), W=G.mw; let n=0;
  for(let i=0;i<G.N;i++){ const a=rnd()*Math.PI*2, r=G.R*Math.pow(rnd(),0.72), x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r;
    const px=Math.floor((x+610)/1220*W), pz=Math.floor((z+610)/1220*W); if(px<0||pz<0||px>=W||pz>=W||!G.mask[pz*W+px]) continue;
    if(blocked(x,z)) continue;
    const k=1+r/55, h=(0.32+0.2*rnd())*k; P.set(x,RP.TH(x,z)-0.04,z); Q.setFromAxisAngle(Y,rnd()*6.283); S.set(k,h,k); M.compose(P,Q,S); m.setMatrixAt(n++,M); }
  m.count=n; m.instanceMatrix.needsUpdate=true; G.c=[cx,cz]; RP.requestRender(); }
function grassInit(){ if(G.mesh||G.failed||!RP.tNear||!RP.texNear||!RP.texCir) return; if(!grassMask()) return;
  const mat=new THREE.MeshBasicMaterial({map:RP.texNear,vertexColors:true,side:THREE.DoubleSide});
  if(window.__T3&&window.__T3.patchGround) window.__T3.patchGround(mat);   // season tint, snow, night like the ground
  chain(mat,sh=>{ sh.uniforms.uTime=uTime;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]); float hh=position.y*position.y;
        transformed.x+=sin(uTime*1.8+ip.x*0.45+ip.z*0.21)*0.16*hh; transformed.z+=cos(uTime*1.3+ip.z*0.38+ip.x*0.1)*0.11*hh;`)
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+(RP.NEXT?'#ifdef USE_MAP\nvMapUv=vec2((instanceMatrix[3][0]+610.0)/1220.0,1.0-(instanceMatrix[3][2]+610.0)/1220.0);\n#endif':'#ifdef USE_UV\nvUv=vec2((instanceMatrix[3][0]+610.0)/1220.0,1.0-(instanceMatrix[3][2]+610.0)/1220.0);\n#endif'));
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vec3(0.93,1.07,0.86);'); },'grass');
  const m=new THREE.InstancedMesh(tuftGeo(),mat,G.N); m.count=0; m.frustumCulled=false; m.visible=false; m.renderOrder=-1; m.raycast=()=>{};
  RP.tNear.parent.add(m); G.mesh=m; }
function grassTick(){ if(!G.mesh) return; const on=RP.WALKING&&RP.tNear&&RP.tNear.visible&&RP.tNear.material.map===RP.texNear&&RP.P2.on&&RP.P2.k===1;
  G.mesh.visible=!!on; if(!on) return; const c=RP.camera.position; if(!G.c||Math.hypot(c.x-G.c[0],c.z-G.c[1])>G.R*0.28) grassBuild(c.x,c.z); }

// ---------- 3. trees ----------
function noisy(g,amt,seed){ const p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), n=Math.sin(x*12.9+y*78.2+z*37.7+seed)*43758.5453, f=1+amt*((n-Math.floor(n))-0.5)*2; p.setXYZ(i,x*f,y*f,z*f); } return g; }
function merge(parts){ let n=0; parts.forEach(g=>n+=g.attributes.position.count); const pos=new Float32Array(n*3), nor=new Float32Array(n*3), col=new Float32Array(n*3); let o=0;
  parts.forEach(g=>{ pos.set(g.attributes.position.array,o*3); nor.set(g.attributes.normal.array,o*3); col.set(g.attributes.color.array,o*3); o+=g.attributes.position.count; });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.computeBoundingSphere(); return g; }
// crown spans about y -1..1, radius 1 (the instance scale sets real size); soft normals and darker undersides read as foliage
function crownGeo(){ const det=LOW?0:1, L=[[0,0.1,0,0.62]]; for(let k=0;k<5;k++){ const a=k/5*Math.PI*2+rnd()*0.6, rr=0.42+0.12*rnd(); L.push([Math.cos(a)*0.46,-0.25+0.5*rnd(),Math.sin(a)*0.46,rr]); } L.push([0.08,0.52,-0.05,0.46]);
  const parts=L.map(([cx,cy,cz,r],i)=>{ const g=noisy(new THREE.IcosahedronGeometry(r,det),0.1,i*7.1).toNonIndexed(), p=g.attributes.position, nrm=new Float32Array(p.count*3), col=new Float32Array(p.count*3);
    for(let j=0;j<p.count;j++){ const x=p.getX(j)+cx, y=p.getY(j)+cy, z=p.getZ(j)+cz; p.setXYZ(j,x,y,z);
      const a=new THREE.Vector3(x-cx,y-cy,z-cz).normalize(), b=new THREE.Vector3(x,y,z).normalize(), nn=a.multiplyScalar(0.45).add(b.multiplyScalar(0.55)).normalize(); nrm.set([nn.x,nn.y,nn.z],j*3);
      const ao=0.68+0.4*Math.min(1,Math.max(0,(y+1)/2))+0.1*Math.min(1,Math.hypot(x,z)); col.set([ao,ao,ao],j*3); }
    g.setAttribute('normal',new THREE.BufferAttribute(nrm,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; });
  return merge(parts); }
// evergreen spans y -0.5..0.5, radius 1 at the base, in drooping tiers
function pineGeo(){ const T=LOW?3:5, parts=[];
  for(let i=0;i<T;i++){ const f=i/T, r=1.02*(1-f*0.78), h=0.42-f*0.12, base=-0.5+f*0.8, g=new THREE.ConeGeometry(r,h,LOW?7:10,1,true).toNonIndexed(), p=g.attributes.position, col=new Float32Array(p.count*3);
    g.rotateY(rnd()*3); for(let j=0;j<p.count;j++){ let y=p.getY(j)+base+h/2; const rr=Math.hypot(p.getX(j),p.getZ(j)); if(rr>r*0.9) y-=0.05; p.setY(j,y); const c=0.62+0.5*Math.min(1,(p.getY(j)-base)/h); col.set([c,c,c],j*3); }
    g.computeVertexNormals(); g.setAttribute('color',new THREE.BufferAttribute(col,3)); parts.push(g); }
  return merge(parts); }
// bare branches for leaf-off deciduous trees, in the crown's unit space
function branchGeo(){ const parts=[], up=new THREE.Vector3(0,1,0);
  const limb=(a,b,r0,r1)=>{ const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=B.clone().sub(A), L=d.length(), g=new THREE.CylinderGeometry(r1,r0,L,LOW?4:5,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,d.clone().normalize())); g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2); const n=g.toNonIndexed(); n.computeVertexNormals();
    const col=new Float32Array(n.attributes.position.count*3).fill(1); n.setAttribute('color',new THREE.BufferAttribute(col,3)); parts.push(n); };
  limb([0,-1.05,0],[0,0.2,0],0.07,0.035);
  for(let k=0;k<5;k++){ const a=k/5*Math.PI*2+rnd()*0.5, y0=-0.75+0.25*rnd(), e=[Math.cos(a)*0.82,0.15+0.5*rnd(),Math.sin(a)*0.82]; limb([0,y0,0],e,0.045,0.016);
    for(let t=0;t<2;t++){ const s0=[e[0]*0.55,y0+(e[1]-y0)*0.55,e[2]*0.55], b=a+(t?0.7:-0.7); limb(s0,[Math.cos(b)*0.75,e[1]+0.25,Math.sin(b)*0.75],0.022,0.008); } }
  limb([0,0.1,0],[0.1,0.85,0.05],0.03,0.01);
  return merge(parts); }
const TR={done:false,bare:null};
function windPatch(mat,amp,tag){ chain(mat,sh=>{ sh.uniforms.uTime=uTime;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  { vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]); float w=max(0.0,position.y+1.0)*0.5;
    transformed.x+=sin(uTime*0.9+ip.x*0.05+ip.z*0.031)*${amp}*w; transformed.z+=cos(uTime*0.67+ip.z*0.047)*${amp*0.8}*w; }
  #endif`); },tag); }
function trees(){ if(TR.done||!RP.iDec||!RP.iEv) return; TR.done=true;
  const iD=RP.iDec, iE=RP.iEv, oD=iD.geometry, oE=iE.geometry;
  iD.geometry=crownGeo(); iE.geometry=pineGeo(); oD.dispose(); oE.dispose();
  RP.decMat.vertexColors=true; RP.evMat.vertexColors=true;
  if(!LOW){ windPatch(RP.decMat,0.03,'wd'); windPatch(RP.evMat,0.02,'we'); }
  RP.decMat.needsUpdate=true; RP.evMat.needsUpdate=true;
  const bm=new THREE.MeshLambertMaterial({color:0x6a5a4c}); if(!LOW) windPatch(bm,0.03,'wb');
  const b=new THREE.InstancedMesh(branchGeo(),bm,iD.count); b.instanceMatrix=iD.instanceMatrix; b.frustumCulled=false; b.castShadow=true; b.receiveShadow=true; b.raycast=()=>{}; b.visible=false;
  RP.treeGrp.add(b); TR.bare=b; RP.requestRender(); }
function treeTick(){ if(!TR.bare) return; const off=!!RP.P2.leafOff; TR.bare.visible=off;
  if(off&&RP.decMat.opacity>0.3){ RP.decMat.opacity=0.24; } }

// ---------- wiring ----------
RPX.onFrame(()=>{ uTime.value=performance.now()/1000; grassTick(); treeTick(); });
let tries=0; const boot=setInterval(()=>{ tries++; try{ const gd=groundDetail(); trees(); if(RP.P2.ready&&RP.texCir&&RP.texCir.image&&RP.texCir.image.width) grassInit(); if((gd&&TR.done&&(G.mesh||G.failed))||tries>120) clearInterval(boot); }catch(e){ console.warn('look',e); clearInterval(boot); } },500);
// keep things moving while you walk, on computers only (phones save battery)
if(!LOW) setInterval(()=>{ if(RP.WALKING&&!document.hidden) RP.requestRender(); },40);
});

})();

/* ===== x/terrain.js ===== */
;(function(){
/* 12/8/26 Terrain from USGS 3DEP 1 m LiDAR (MA_ME_MA_QL2_UTM18, 2015 flight).
   The lot (±600 ft) and the ring to 0.55 mi were already 3DEP LiDAR heights (checked: within 0.5 ft of these tiles).
   This add-on does two things:
   1. Town hills: swaps the old 100 ft grid (decoded from colored map tiles, typically 8 ft off, 20 ft at the worst tenth)
      for a 50 ft grid straight from the LiDAR (p5/t3dem50.json, 2.8 MB). Computers and Graphics = High only; phones keep the old one.
   2. Relief that follows the sun: the ground's baked northwest hillshade is replaced by shading from LiDAR slopes, at
      1.7 ft per pixel on the lot (p5/relief-near.png), 5.7 ft on the ring (p5/relief-far.png) and 50 ft town-wide, lit from
      wherever the sun is (Sun & shade, Live sky). Stone walls, old roads, the river banks and the low back yard read better.
   Slope textures store dh/dx (R) and dh/dz (G) in world feet as 0.5 + slope x 0.5. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, T3=window.__T3;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto');
const HIGH=q==='high'||(q==='auto'&&!coarse), LOW=q==='battery';
const uL={value:new THREE.Vector3(-0.55,0.63,-0.55).normalize()}, uK={value:1};
const RELIEF_GLSL=`
{ vec2 ruv=(vRW.xz+uRHw)/(2.0*uRHw);
  if(ruv.x>0.0&&ruv.x<1.0&&ruv.y>0.0&&ruv.y<1.0){ vec2 g=(texture2D(uRel,ruv).rg-0.5)/0.5*uK;
    vec3 n=normalize(vec3(-g.x,1.0,-g.y)); float d=dot(n,uL)/max(uL.y,0.18);
    diffuseColor.rgb*=clamp(1.0+uAmt*(d-1.0),0.5,1.32); }
  else {
RELIEF_FALLBACK
  } }`;   // #include must start its own line or three.js leaves it unexpanded (12/8/26 fix)
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
// shade one ground material from a slope texture centered on the house; baked = the mesh's vertex colors hold the old hillshade
function relief(mat,tex,hw,amt,baked,tag){ if(!mat||mat.userData['rl'+tag]) return; mat.userData['rl'+tag]=1;
  chain(mat,sh=>{ Object.assign(sh.uniforms,{uRel:{value:tex},uRHw:{value:hw},uAmt:{value:amt},uL,uK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>','#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW; uniform sampler2D uRel; uniform float uRHw,uAmt,uK; uniform vec3 uL;')
      .replace('#include <color_fragment>',baked?RELIEF_GLSL.replace('RELIEF_FALLBACK','#include <color_fragment>'):'#include <color_fragment>\n'+RELIEF_GLSL.replace('RELIEF_FALLBACK','')); },'relief'+tag); RP.requestRender(); }
const ld=src=>new Promise(res=>new THREE.TextureLoader().load(src,t=>{ t.flipY=false; t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=4; t.needsUpdate=true; res(t); },undefined,()=>res(null)));
// town-wide slope texture from the 50 ft grid (computed here, 1 MB of GPU memory)
function townTex(j){ const bs=atob(j.b), u8=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u8[i]=bs.charCodeAt(i); const H=new Int16Array(u8.buffer), nx=j.nx, nz=j.nz, c=j.cell;
  const n=Math.max(nx,nz), D=new Uint8Array(n*n*4), x0=j.ext[0], z0=j.ext[2], W=n*c, h=(i,k)=>H[Math.min(nz-1,Math.max(0,k))*nx+Math.min(nx-1,Math.max(0,i))]/10;
  for(let k=0;k<n;k++) for(let i=0;i<n;i++){ const o=(k*n+i)*4; if(i>=nx||k>=nz){ D[o]=D[o+1]=128; D[o+3]=255; continue; }
    const gx=(h(i+1,k)-h(i-1,k))/(2*c), gz=(h(i,k+1)-h(i,k-1))/(2*c); D[o]=Math.max(0,Math.min(255,Math.round((0.5+gx*0.5)*255))); D[o+1]=Math.max(0,Math.min(255,Math.round((0.5+gz*0.5)*255))); D[o+2]=128; D[o+3]=255; }
  const t=new THREE.DataTexture(D,n,n,THREE.RGBAFormat); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearFilter; t.needsUpdate=true;
  return {t,hw:W/2,off:[x0+W/2,z0+W/2]}; }
// the town plane is not centered on the house, so its shader shifts by the grid's center
function reliefTown(mat,T){ if(!mat||mat.userData.rlT) return; mat.userData.rlT=1;
  chain(mat,sh=>{ Object.assign(sh.uniforms,{uRel:{value:T.t},uRHw:{value:T.hw},uROff:{value:new THREE.Vector2(...T.off)},uAmt:{value:1.0},uL,uK});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>','#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW; uniform sampler2D uRel; uniform float uRHw,uAmt,uK; uniform vec3 uL; uniform vec2 uROff;')
      .replace('#include <map_fragment>','#include <map_fragment>\n'+RELIEF_GLSL.replace('vRW.xz+uRHw','vRW.xz-uROff+uRHw').replace('RELIEF_FALLBACK','')); },'reliefT'); RP.requestRender(); }

const ST={near:null,far:null,dem:null};
const _d=new THREE.Vector3();
RPX.onFrame(()=>{ const s=RP.sun; if(s){ _d.copy(s.position).sub(s.target.position); if(_d.lengthSq()>1e-6){ _d.normalize(); if(_d.y<0.05) _d.y=0.05; uL.value.copy(_d).normalize(); } }
  uK.value=RP.P2.on?RP.P2.k:0; });
async function go(){
  if(!LOW){ const [a,b]=await Promise.all([ld('p5/relief-near.png'),ld('p5/relief-far.png')]); ST.near=a; ST.far=b; }
  if(HIGH&&T3&&T3.reloadDEM){ try{ const r=await fetch('p5/t3dem50.json'); if(r.ok){ const j=await r.json(); T3.reloadDEM(j); ST.dem=j; if(!LOW) ST.town=townTex(j); } }catch(e){ console.warn('terrain',e); } }
  let n=0; const t=setInterval(()=>{ n++; const tn=RP.tNear;   // the far ring mesh is the near mesh's sibling
    const far=tn&&tn.parent?tn.parent.children.find(m=>m!==tn&&m.isMesh&&m.geometry&&m.geometry.userData&&m.geometry.userData.M&&m.geometry.userData.M.hw>1000):null;
    if(tn&&tn.material.userData.gp&&ST.near) relief(tn.material,ST.near,660,1.1,true,'N');
    if(far&&far.material.userData.gp&&ST.far) relief(far.material,ST.far,2900,1.1,true,'F');
    if(ST.town&&T3.tmat) reliefTown(T3.tmat,ST.town);
    const done=(!ST.near||(tn&&tn.material.userData.rlN))&&(!ST.far||(far&&far.material.userData.rlF))&&(!ST.town||T3.tmat.userData.rlT);
    if(done||n>120) clearInterval(t); },500); }
go();
});

})();

/* ===== x/calendar.js ===== */
;(function(){
/* 12/8/26 Maintenance on your calendar: one .ics file with every scheduled home book task as a repeating all-day event
   with a reminder the day before. Seasonal jobs land in their month (SEASON below) instead of drifting from whenever they
   were last done. Event ids are stable (rp-maint-<task id>), so importing a fresh file into Apple or Outlook updates the
   same events; Google Calendar adds copies, so delete the old ones there first (or ask Claude to sync Google directly). */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc;
// month (1-12) and day each seasonal job should land on; every-6-month jobs get a second date six months later
const SEASON={spigot:[11,1],gutters:[5,15],boiler:[9,1],chimney:[9,15],poolclose:[9,15],poolopen:[5,25],poolsafety:[5,25],poolelec:[5,25],
  deck:[4,15],driveway:[6,15],attic:[2,1],radon:[1,15],welltest:[4,1],septicfilter:[4,15],extinguisher:[1,5],dryervent:[10,1],tank:[10,15],wh:[3,1],brine:[3,15],hood:[2,15],anode:[3,1],alarms:[3,8],gfci:[3,8]};
const pad=n=>String(n).padStart(2,'0'), ymd=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
const fold=s=>{ const out=[]; while(s.length>73){ out.push(s.slice(0,73)); s=' '+s.slice(73); } out.push(s); return out.join('\r\n'); };
const txt=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function first(r,today){ const every=+r.every;
  if(r.last){ const d=new Date(r.last+'T12:00:00'); d.setMonth(d.getMonth()+every); if(d>=today) return d; }
  const s=SEASON[r.id]; if(s){ const d=new Date(today.getFullYear(),s[0]-1,s[1],12); while(d<today) d.setMonth(d.getMonth()+(every<12?every:12)); return d; }
  if(r.last){ const d=new Date(r.last+'T12:00:00'); while(d<today) d.setMonth(d.getMonth()+every); return d; }
  const d=new Date(today); d.setDate(d.getDate()+14); return d; }   // never done, no season: two weeks out
window.RPNext=(r,t)=>{ if(!(+r.every>0)) return null; if(!t){ t=new Date(); t.setHours(0,0,0,0); }
  // never logged and its season started within the last 4 months (spigot in Nov, boiler in Sep): due now, not next year
  const s=SEASON[r.id]; if(!r.last&&s){ const step=+r.every<12?+r.every:12; let d=new Date(t.getFullYear()+1,s[0]-1,s[1],12); while(d>t) d.setMonth(d.getMonth()-step); if(t-d<=122*864e5) return new Date(t); }
  return first(r,t); };   // 12/15/26 shared first-due date (dashboard, home book, House health)
function ics(){ const rows=(RP.BOOK.data.maint||[]).filter(r=>+r.every>0), today=new Date(); today.setHours(0,0,0,0);
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//28 River Park//Home book//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:House maintenance'];
  rows.forEach(r=>{ const d=first(r,today), e=new Date(d); e.setDate(e.getDate()+1);
    L.push('BEGIN:VEVENT','UID:rp-maint-'+r.id+'@28riverpark','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+ymd(d),'DTEND;VALUE=DATE:'+ymd(e),
      'RRULE:FREQ=MONTHLY;INTERVAL='+(+r.every),fold('SUMMARY:'+txt(r.task)),fold('DESCRIPTION:'+txt((r.notes?r.notes+'\n\n':'')+'Every '+r.every+' month'+(+r.every>1?'s':'')+'. Log it with "Done today" in the home book.')),
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+txt(r.task),'TRIGGER:-P1D','END:VALARM','END:VEVENT'); });
  L.push('END:VCALENDAR'); return {text:L.join('\r\n')+'\r\n',n:rows.length}; }
const hp=document.querySelector('section.tabp[data-tab="home"]'); if(!hp) return;
const s=document.createElement('div'); s.className='sec'; s.id='xcal';
s.innerHTML=`<h2>Maintenance on your calendar</h2>
  <p class="small">Every scheduled job from the home book as a repeating event, with a reminder the day before. Seasonal jobs land in their month (spigot in November, boiler in September, pool in May and September).</p>
  <button type="button" class="areabtn" id="xcal-go">Download calendar file (.ics)</button>
  <p class="small" id="xcal-msg" aria-live="polite"></p>
  <details class="more"><summary>How to add it</summary><ul class="rules">
    <li>iPhone or Mac: open the file and choose Add All.</li>
    <li>Google Calendar: Settings, Import & export, Import. Delete the old copies before importing a newer file, or Google shows doubles.</li>
    <li>The file is a snapshot. When you change a schedule here, download it again.</li></ul></details>`;
const acts=hp.querySelector('.hos-acts'); const box=acts&&acts.closest('.sec'); box?box.after(s):hp.appendChild(s);
const DL=(async()=>{ try{ return await claude.use('downloads'); }catch(e){ return null; } })();
$('xcal-go').addEventListener('click',async()=>{ const m=$('xcal-msg'), b=$('xcal-go');
  if(!RP.BOOK.live||!RP.BOOK.ready){ m.textContent='The schedule is in the home book. Open this page signed in as a household member.'; return; }
  const {text,n}=ics(); if(!n){ m.textContent='No scheduled jobs yet.'; return; }
  const dl=await DL; if(!dl){ m.textContent='This view can\'t save files. Open the page in Claude to download it.'; return; }
  b.disabled=true; m.textContent='Saving…';
  try{ const r=await dl.save({filename:'house-maintenance.ics',data:new Blob([text],{type:'text/calendar'})}); m.textContent=`${r&&r.status==='delivered'?'Sent':'Saved'}: ${n} repeating jobs.`; }
  catch(e){ m.textContent='Not saved.'; } b.disabled=false; });
window.__rpIcs=ics;   // for testing
});

})();

/* ===== x/lighting.js ===== */
;(function(){
/* 12/8/26 Lighting test: Layers > Display > Lighting, Classic (default, unchanged) or Natural.
   Natural:
   - Khronos PBR Neutral tone mapping (as THREE.CustomToneMapping; r128 has no built-in Neutral). Only lit surfaces (house,
     trees, decks, neighbors) are tone mapped; photos, maps and labels are already display colors and are left alone,
     so the aerials and paint swatches keep their true colors.
   - Stronger, warmer sun and a softer sky fill for real contrast; the tone mapper rolls off highlights instead of
     clipping white siding.
   - Contact shading: soft darkening under every tree crown and a band around the house, porch and decks where they
     meet the ground (what ambient occlusion would add), sized from the LiDAR crowns and the model's footprints.
   Why not a three.js upgrade: the page is on r128 and its 1.4 MB of code and shader patches rely on r128 internals
   (vUv, chunk names, light units). Moving to r16x is a rewrite that can't be checked from the cloud (no WebGL there),
   so this gets the visible wins on the current engine. */
RPX.ready(RP=>{
if(RP.NEXT) return;   // the new engine has its own tone mapping and real AO (n/boot.js)
const THREE=RP.THREE, LS=RPX.LS, $=id=>document.getElementById(id);
const NEUTRAL=`vec3 CustomToneMapping( vec3 color ) {
  const float StartCompression=0.8-0.04; const float Desaturation=0.15;
  color*=toneMappingExposure;
  float x=min(color.r,min(color.g,color.b)); float offset=x<0.08?x-6.25*x*x:0.04; color-=offset;
  float peak=max(color.r,max(color.g,color.b)); if(peak<StartCompression) return color;
  const float d=1.0-StartCompression; float newPeak=1.0-d*d/(peak+d-StartCompression); color*=newPeak/peak;
  float g=1.0-1.0/(Desaturation*(peak-newPeak)+1.0); return mix(color,vec3(newPeak),g); }`;
const chunk=THREE.ShaderChunk.tonemapping_pars_fragment, re=/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/;
const canTM=re.test(chunk); if(canTM) THREE.ShaderChunk.tonemapping_pars_fragment=chunk.replace(re,NEUTRAL);
const st={on:false,ao:null,sunW:null,hemiW:null,sunB:0,hemiB:0};
const hemi=(()=>{ let h=null; RP.scene.traverse(o=>{ if(!h&&o.isHemisphereLight) h=o; }); return h; })();
function eachMat(f){ RP.scene.traverse(o=>{ const m=o.material; if(!m) return; (Array.isArray(m)?m:[m]).forEach(f); }); }
function flat(m){ return m.isMeshBasicMaterial||m.isSpriteMaterial||m.isLineBasicMaterial||m.isShaderMaterial||m.isPointsMaterial||m.isShadowMaterial; }
// ---- contact shading ----
const blob=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(0.55,'rgba(0,0,0,0.6)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })();
function buildAO(){ const G=new THREE.Group(); G.renderOrder=-0.5;
  const T=(RP.TREES||[]).filter(t=>!t.cut&&t.h>12);
  if(T.length){ const geo=new THREE.PlaneGeometry(2,2); geo.rotateX(-Math.PI/2);
    const mat=new THREE.MeshBasicMaterial({map:blob,transparent:true,opacity:0.38,depthWrite:false,toneMapped:false,color:0x000000});
    const im=new THREE.InstancedMesh(geo,mat,T.length), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3();
    T.forEach((t,i)=>{ const r=Math.max(4,Math.min(t.r,t.h*0.45))*0.85; P.set(t.x,RP.TH(t.x,t.z)+0.12,t.z); S.set(r,1,r); M.compose(P,Q,S); im.setMatrixAt(i,M); });
    im.frustumCulled=false; im.raycast=()=>{}; im.renderOrder=-0.5; im.userData.trees=mat; G.add(im); }
  // band around each footprint: dark at the wall, clear 5 ft out
  const rects=[RP.HOUSE_R,RP.PORCH_R,[38.04,40.6,10,14.7]], W=5, pos=[], al=[], v3=new THREE.Vector3();
  const wpt=(u,v)=>{ RP.local.updateMatrixWorld(true); v3.set(u,0,v); RP.local.localToWorld(v3); return [v3.x,RP.TH(v3.x,v3.z)+0.1,v3.z]; };
  rects.forEach(([u0,u1,v0,v1])=>{ const inner=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]], outer=[[u0-W,v0-W],[u1+W,v0-W],[u1+W,v1+W],[u0-W,v1+W]];
    for(let k=0;k<4;k++){ const a=inner[k], b=inner[(k+1)%4], A=outer[k], B=outer[(k+1)%4];
      [[a,1],[b,1],[B,0],[a,1],[B,0],[A,0]].forEach(([p,o])=>{ pos.push(...wpt(p[0],p[1])); al.push(o); }); } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('ao',new THREE.Float32BufferAttribute(al,1));
  const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uOp:{value:0.42}},
    vertexShader:'attribute float ao; varying float vA; void main(){ vA=ao; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'uniform float uOp; varying float vA; void main(){ gl_FragColor=vec4(0.0,0.0,0.0,vA*vA*uOp); }'});
  const band=new THREE.Mesh(g,sm); band.renderOrder=-0.5; band.raycast=()=>{}; G.add(band);
  RP.site.add(G); return G; }
// ---- switching ----
function apply(on){ st.on=on&&canTM; const R=RP.renderer;
  R.toneMapping=st.on?THREE.CustomToneMapping:THREE.NoToneMapping; R.toneMappingExposure=1.0;
  eachMat(m=>{ if(flat(m)) m.toneMapped=false; m.needsUpdate=true; });
  if(st.on&&!st.ao&&RP.P2.ready&&RP.TREES&&RP.TREES.length) st.ao=buildAO(); if(st.ao) st.ao.visible=st.on;
  RP.requestRender(); }
// the page sets light strengths itself (sun tool, night); scale whatever it last set
RPX.onFrame(()=>{ const s=RP.sun; if(!s) return;
  if(st.on){ if(st.sunW===null||Math.abs(s.intensity-st.sunW)>1e-6){ st.sunB=s.intensity; st.sunW=s.intensity=st.sunB*1.45; }
    if(hemi&&(st.hemiW===null||Math.abs(hemi.intensity-st.hemiW)>1e-6)){ st.hemiB=hemi.intensity; st.hemiW=hemi.intensity=st.hemiB*0.78; }
    if(st.ao){ const t=st.ao.children[0]; if(t&&t.userData.trees) t.userData.trees.opacity=RP.P2.leafOff?0.18:0.38; } }
  else if(st.sunW!==null){ if(Math.abs(s.intensity-st.sunW)<1e-6) s.intensity=st.sunB; if(hemi&&st.hemiW!==null&&Math.abs(hemi.intensity-st.hemiW)<1e-6) hemi.intensity=st.hemiB; st.sunW=st.hemiW=null; } });
// UI: a Lighting row in Layers > Display, above Live sky
const live=$('ds-live'); const lab=live&&live.closest('label');
if(lab&&canTM){ const d=document.createElement('div'); d.innerHTML=`<div class="ds-lab">Lighting (test)</div><div class="seg" role="radiogroup" aria-label="Lighting"><label><input type="radio" name="ds-light" value="classic"><span>Classic</span></label><label><input type="radio" name="ds-light" value="natural"><span>Natural</span></label></div>`;
  lab.before(...d.children);
  const cur=LS.get('rp-light','classic'); document.querySelectorAll('input[name="ds-light"]').forEach(r=>{ r.checked=r.value===cur; r.addEventListener('change',()=>{ LS.set('rp-light',r.value); apply(r.value==='natural'); }); }); }
// natural needs the trees for contact shading; wait for them if it was left on
if(LS.get('rp-light','classic')==='natural'){ let n=0; const t=setInterval(()=>{ n++; if((RP.P2.ready&&RP.TREES&&RP.TREES.length)||n>40){ clearInterval(t); apply(true); } },500); }
});

})();

/* ===== x/tiles.js ===== */
;(function(){
/* 12/9/26 Aerial 2025 out to 20 miles, sharp at every zoom.
   Replaces the single 4096 px town photo (about 4 m per pixel) with a quadtree of 512 px tiles (a/index.json, packed in image sheets a/s/*.webp):
   levels 0-5 everywhere in the 20 mile circle (down to 4 m per pixel), 6 within 4 miles (2 m), 7 within 1.5 miles (1 m),
   8 within 0.6 miles (0.5 m). Massachusetts: MassGIS spring 2025 15 cm orthos. Connecticut and gaps: Sentinel-2,
   1 April 2025 (10 m), color matched to the MassGIS photos. Heights: the town LiDAR grid, then USGS 1 arc-second
   (a/dem20.json) out to 20 miles. Only tiles near the view load; a capped cache disposes the rest.
   Active when the town map is Aerial 2025.
   12/9/26 USGS topo uses the same scheme (tp/, 8x8-tile sheets from level 4 to stay under the 512-file limit, levels 0-6, 2 m within 4 miles): MassGIS 1:25,000 scans for Massachusetts,
   USGS historical 1:24,000 GeoTIFFs (1953-84 editions) for Connecticut and the state-line strip, shifted from NAD27 by an
   offset measured against the MassGIS scans (pipeline: site-model-src/pipeline/topo.py, pack.py).
   Other town maps keep the old single image. */
RPX.ready(RP=>{
const T3=window.__T3; if(!T3||!T3.patchTown) return;
const THREE=RP.THREE, LS=RPX.LS;
const coarse=matchMedia('(pointer: coarse)').matches||(RP.PHONE&&RP.PHONE.matches);
const CAP=coarse?60:160, SEG=16, PX=512;
let D20=null, dOK=false, H=105600;
function dec(j){ const bs=atob(j.b), u=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u[i]=bs.charCodeAt(i); return Object.assign(j,{h:new Int16Array(u.buffer)}); }
function d20(x,z){ const D=D20; let fx=(x-D.ext[0])/D.cell, fz=(z-D.ext[2])/D.cell; fx=Math.min(D.nx-1.001,Math.max(0,fx)); fz=Math.min(D.nz-1.001,Math.max(0,fz));
  const i=fx|0, j=fz|0, tx=fx-i, tz=fz-j, n=D.nx, A=D.h; return ((A[j*n+i]*(1-tx)+A[j*n+i+1]*tx)*(1-tz)+(A[(j+1)*n+i]*(1-tx)+A[(j+1)*n+i+1]*tx)*tz)/10; }
// town LiDAR inside its grid, 1 arc-second outside, blended over the last 2000 ft so there is no step
function hgt(x,z){ const D=T3.DEM; if(!D20) return D&&D.ok?T3.demAt(x,z):0; if(!D||!D.ok) return d20(x,z);
  const e=D.e, w=Math.min(x-e[0],e[1]-x,z-e[2],e[3]-z); if(w<=0) return d20(x,z); const t=Math.min(1,w/2000); return t*T3.demAt(x,z)+(1-t)*d20(x,z); }
function geo(L,i,j,k){ const S=2*H/2**L, x0=-H+i*S, z0=-H+j*S, g=new THREE.PlaneGeometry(S,S,SEG,SEG); g.rotateX(-Math.PI/2);
  const p=g.attributes.position, cx=x0+S/2, cz=z0+S/2;
  for(let v=0;v<p.count;v++){ const x=p.getX(v)+cx, z=p.getZ(v)+cz; p.setY(v,k?hgt(x,z)*k-2.5-L*0.02:-10-L*0.02); }
  p.needsUpdate=true; g.computeBoundingSphere(); return {g,cx,cz}; }
const cam=new THREE.Vector3(), fr=new THREE.Frustum(), pm=new THREE.Matrix4(), box=new THREE.Box3();
// one tile set per town map: dir holds index.json and s/*.webp sheets
function TileSet(dir){
const G=new THREE.Group(); G.visible=false; RP.scene.add(G);   // no group renderOrder: it would sort the tiles ahead of the sky dome, which then paints over them
const have=new Map(), SH=new Map(), cache=new Map();   // cache: key -> {mesh, tex, ready, used, kV, L, i, j}
// image sheets: one per level for 0-3, then 4x4 (aerial) or 8x8 (topo) blocks of 512 px tiles; recent decoded sheets stay cached
const DETAIL=coarse?2.2:1.25;   // screen pixels per map pixel before finer tiles are fetched; phones pack 2.6 or more real pixels into each, so a step coarser looks the same
const BUDGET=(coarse?16:48)*1048576;   // decoded sheet pixels kept for reuse (a 4096 px sheet is 16 M)
const sheet=n=>{ let e=SH.get(n); if(!e){ e={px:0,p:null}; e.p=fetch(dir+'/s/'+n+'.webp').then(r=>{ if(!r.ok) throw 0; return r.blob(); }).then(b=>createImageBitmap(b)).then(bm=>{ e.px=bm.width*bm.height; trim(); return bm; }).catch(x=>{ SH.delete(n); throw x; }); }
  SH.delete(n); SH.set(n,e); return e.p; };
function trim(){ let t=0; for(const e of SH.values()) t+=e.px; for(const [k,e] of SH){ if(t<=BUDGET||SH.size<=1) break; SH.delete(k); t-=e.px; e.p.then(bm=>bm.close&&bm.close()).catch(()=>{}); } }
function tile(L,i,j){ const key=L+'/'+j+'/'+i; let c=cache.get(key); if(c) return c;
  const k=T3.kT(), {g,cx,cz}=geo(L,i,j,k);
  const m=T3.patchTown(new THREE.MeshBasicMaterial({fog:true,polygonOffset:true,polygonOffsetFactor:-L,polygonOffsetUnits:-L*2}));
  // keep real shadows: the town patch turns near-black pixels grey, which only suits the old image's no-data holes
  const ob=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{ ob.call(m,sh,r); sh.fragmentShader=sh.fragmentShader.replace(/\n if\(max\(diffuseColor\.r[^\n]*/,''); }; m.customProgramCacheKey=()=>'tiles';
  const mesh=new THREE.Mesh(g,m); mesh.position.set(cx,0,cz); mesh.renderOrder=-10+L*0.01; mesh.frustumCulled=true; mesh.visible=false; mesh.raycast=()=>{};
  c={mesh,ready:false,used:0,kV:k,L,i,j}; cache.set(key,c); G.add(mesh);
  const r=have.get(L+'/'+j+'/'+i);
  if(!r){ c.failed=true; return c; }
  sheet(r[2]).then(bm=>{ const cv=document.createElement('canvas'); cv.width=cv.height=PX; cv.getContext('2d').drawImage(bm,r[3]*PX,r[4]*PX,PX,PX,0,0,PX,PX);
    const t=new THREE.CanvasTexture(cv); if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace; else t.encoding=THREE.sRGBEncoding;
    t.anisotropy=RP.renderer.capabilities.getMaxAnisotropy(); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    m.map=t; m.needsUpdate=true; c.tex=t; c.ready=true; RP.requestRender(); }).catch(()=>{ c.failed=true; });
  return c; }
function drop(){ if(cache.size<=CAP) return; const a=[...cache.entries()].filter(([,c])=>c.L>2&&!c.mesh.visible).sort((x,y)=>x[1].used-y[1].used);
  for(const [key,c] of a.slice(0,cache.size-CAP)){ G.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); c.tex&&c.tex.dispose(); cache.delete(key); } }
let frame=0;
function update(){ frame++; const C=RP.camera; C.updateMatrixWorld(); pm.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse); fr.setFromProjectionMatrix(pm); cam.copy(C.position);
  const k=T3.kT(), fov=C.fov*Math.PI/180, hpx=RP.renderer.domElement.clientHeight||800, want=[];
  (function walk(L,i,j){ const S=2*H/2**L, x0=-H+i*S, z0=-H+j*S;
    box.min.set(x0,-500,z0); box.max.set(x0+S,2000,z0+S); if(!fr.intersectsBox(box)) return;
    const dx=Math.max(x0-cam.x,0,cam.x-(x0+S)), dz=Math.max(z0-cam.z,0,cam.z-(z0+S)), dist=Math.max(1,Math.hypot(dx,dz,cam.y-(k?hgt(cam.x,cam.z)*k:0)));
    const texel=S/PX, onScreen=texel/(2*dist*Math.tan(fov/2)/hpx);   // screen pixels per texel
    const kids=[[2*i,2*j],[2*i+1,2*j],[2*i,2*j+1],[2*i+1,2*j+1]].filter(([a,b])=>have.has((L+1)+'/'+b+'/'+a));
    if(onScreen>DETAIL&&kids.length===4){ kids.forEach(([a,b])=>walk(L+1,a,b)); return; }
    want.push([L,i,j]); })(0,0,0);
  const show=new Set();
  for(const [L,i,j] of want){ let l=L, a=i, b=j, c=tile(l,a,b); c.used=frame;
    // while it loads, show the closest parent we already have; ask only for the small top sheets, not every level in between
    while(!c.ready&&l>0){ l--; a>>=1; b>>=1; const p=cache.get(l+'/'+b+'/'+a); if(p||l<2||c.failed){ c=p||tile(l,a,b); c.used=frame; } }
    if(c.ready) show.add(c); }
  for(const c of cache.values()){ const on=show.has(c); if(on&&c.kV!==k){ c.mesh.geometry.dispose(); c.mesh.geometry=geo(c.L,c.i,c.j,k).g; c.kV=k; } c.mesh.visible=on; }
  drop(); }
fetch(dir+'/index.json').then(r=>r.json()).then(ix=>{ for(const L in ix.lv) for(const r of ix.lv[L]) have.set(L+'/'+r[1]+'/'+r[0],r); RP.requestRender(); }).catch(e=>console.warn('tiles',dir,e));
return {G, ready:()=>dOK&&have.size>0, update}; }
// town map key -> tile set; the old town image and its near-view drape step aside while one is on
const SETS={aerial:TileSet('a'), topo79:TileSet('tp')};
// Flood zones over the tiles: the old town image baked FEMA in, the tiles need their own drape (p4/fema.webp over the town map extent, transparent outside zones)
let FL=null, flK=null;
function flood(on){ const cb=document.getElementById('t3-flood'); on=on&&cb&&cb.checked;
  if(!on){ if(FL) FL.visible=false; return; }
  if(!FL){ const e=T3.T3D.ext, w=e[1]-e[0], d=e[3]-e[2], g=new THREE.PlaneGeometry(w,d,200,200); g.rotateX(-Math.PI/2);
    const t=new THREE.Texture(); fetch('p4/fema.webp').then(r=>r.blob()).then(b=>createImageBitmap(b,{imageOrientation:'flipY'})).then(bm=>{ t.image=bm; t.flipY=false; t.needsUpdate=true; RP.requestRender(); }).catch(e=>console.warn('flood',e)); if(THREE.SRGBColorSpace) t.colorSpace=THREE.SRGBColorSpace; else t.encoding=THREE.sRGBEncoding;
    t.anisotropy=RP.renderer.capabilities.getMaxAnisotropy();
    const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0.5,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-24});
    // skip the lot ring, which has its own flood drape
    m.onBeforeCompile=sh=>{ sh.uniforms.uHole=T3.U.hole;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFw=(modelMatrix*vec4(position,1.0)).xz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFw; uniform float uHole;').replace('void main() {','void main() {\n if(uHole>0.0&&abs(vFw.x)<uHole&&abs(vFw.y)<uHole) discard;'); };
    m.customProgramCacheKey=()=>'tflood';
    FL=new THREE.Mesh(g,m); FL.position.set((e[0]+e[1])/2,0,(e[2]+e[3])/2); FL.renderOrder=-9; FL.frustumCulled=false; FL.raycast=()=>{}; RP.scene.add(FL); }
  const k=T3.kT(); if(flK!==k){ flK=k; const p=FL.geometry.attributes.position, cw=FL.geometry.parameters.width/200, cd=FL.geometry.parameters.height/200; for(let v=0;v<p.count;v++){ const x=p.getX(v)+FL.position.x, z=p.getZ(v)+FL.position.z; let h=-1e9; if(k){ for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) h=Math.max(h,hgt(x+a*cw*0.5,z+b*cd*0.5)); } p.setY(v,k?h*k+5:-9); } p.needsUpdate=true; }   // 12/10/26: each vertex takes the highest ground within half a cell, plus 5 ft, so the sheet never dips under the tiles (that dip striped the flood shading)
  FL.visible=true; }
RPX.onFrame(()=>{ const tk=T3.getTk(); let any=false;
  for(const k in SETS){ const S=SETS[k], on=tk===k&&S.ready(); any=any||on;
    if(on){ T3.town.visible=false; if(T3.dmesh) T3.dmesh.visible=false; try{ S.update(); }catch(e){ console.warn('tiles',e); } } S.G.visible=on; }
  try{ flood(any); }catch(e){ console.warn('flood',e); } });
fetch('a/dem20.json').then(r=>r.ok?r.json():null).then(d=>{ if(d) D20=dec(d); }).catch(()=>{}).then(()=>{ dOK=true; RP.requestRender(); });
// let the view travel the whole 20 miles
if(T3.T3D) T3.T3D.rext=[-H,H,-H,H];
RP.controls.maxDistance=Math.max(RP.controls.maxDistance,160000);
});
})();

/* ===== x/motion.js ===== */
;(function(){
/* 12/9/26 Motion and trees.
   - Trees button in the map controls (same switch as Layers > Trees).
   - The LiDAR trees only cover the neighborhood, so they fade out as you zoom past it (2,200 to 3,400 ft away) and come back as you zoom in.
   - Wind: crowns sway a little when you are close. Desktop only, off for reduced motion and Battery mode, and it rests after 45 s without input.
   - Panels ease in. Reduced motion turns all of this off. (The opening flight is in main/sky/arrival.js.) */
RPX.ready(RP=>{
const THREE=RP.THREE, C=RP.camera, ctl=RP.controls, cb=document.getElementById('l-trees');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches||(RP.PHONE&&RP.PHONE.matches);
const q=RPX.LS.get('rp-q','auto');
let lastInput=performance.now();
['pointerdown','wheel','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{ lastInput=performance.now(); },{passive:true,capture:true}));

// ---- trees button
const bar=document.getElementById('mapctl');
if(bar&&cb&&!document.getElementById('mc-trees')){
  const b=document.createElement('button'); b.id='mc-trees'; b.title='Trees on or off'; b.setAttribute('aria-label','Show trees');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c-3 0-5 2.3-5 5 0 .6.1 1.1.3 1.6A4 4 0 0 0 9 17h6a4 4 0 0 0 1.7-7.4c.2-.5.3-1 .3-1.6 0-2.7-2-5-5-5z"/><path d="M12 11v10"/></svg>';
  const sync=()=>{ b.setAttribute('aria-pressed',String(cb.checked)); b.classList.toggle('off',!cb.checked); };
  b.addEventListener('click',()=>{ cb.click(); sync(); });
  cb.addEventListener('change',sync); sync();
  const town=document.getElementById('mc-town'); town?bar.insertBefore(b,town):bar.appendChild(b);
}

// ---- fade the neighborhood trees with distance
const NEAR=2200, FAR=3400; let base=null, fState=1;
function fade(){ const D=RP.iDec; if(!D||!cb||!cb.checked) return; const G=D.parent, mats=[RP.iDec.material,RP.iEv.material,RP.iTrunk.material];
  const d=C.position.distanceTo(ctl.target), f=Math.max(0,Math.min(1,(FAR-d)/(FAR-NEAR)));
  G.visible=f>0;
  if(f>=1){ if(base){ mats.forEach((m,i)=>{ const t=m.transparent; m.transparent=base[i].t; m.opacity=base[i].o; if(t!==m.transparent) m.needsUpdate=true; }); base=null; } fState=1; return; }
  if(!base) base=mats.map(m=>({t:m.transparent,o:m.opacity}));
  if(Math.abs(f-fState)>0.01||f===0){ mats.forEach((m,i)=>{ if(!m.transparent){ m.transparent=true; m.needsUpdate=true; } m.opacity=base[i].o*f; }); fState=f; } }
RPX.onFrame(fade);

// ---- wind in the crowns
const WIND=!reduce&&!coarse&&q!=='battery';
const uW={value:0}, uA={value:0};
function sway(m,tag){ if(!m||m.userData.wind) return; m.userData.wind=1; const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r);
    sh.uniforms.uWind=uW; sh.uniforms.uWA=uA;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind,uWA;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ vec3 ip=vec3(instanceMatrix[3]); float h=clamp(position.y+0.6,0.0,1.6), ph=ip.x*0.045+ip.z*0.037;\n  transformed.x+=uWA*h*(sin(uWind*1.1+ph)*0.6+sin(uWind*2.3+ph*1.7)*0.25);\n  transformed.z+=uWA*h*cos(uWind*0.9+ph*1.3)*0.5; }\n#endif'); };
  const pk=m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.customProgramCacheKey=()=>(pk?pk():'')+'|wind'+tag; m.needsUpdate=true; }
if(WIND){ let on=false, tick=0;
  const loop=t=>{ requestAnimationFrame(loop); const D=RP.iDec; if(!D) return;
    if(!D.material.userData.wind){ sway(D.material,'d'); sway(RP.iEv.material,'e'); }
    const d=C.position.distanceTo(ctl.target);
    const want=cb&&cb.checked&&D.parent.visible&&d<1800&&!document.hidden&&t-lastInput<45000;
    // ease the sway in and out so it never snaps
    const a=want?0.045:0; uA.value+=(a-uA.value)*0.05; if(Math.abs(uA.value-a)<0.0005) uA.value=a;
    on=want||uA.value>0; if(!on) return;
    uW.value=t/1000; if((++tick)%2===0) RP.requestRender(); };
  requestAnimationFrame(loop); }
});

})();

/* ===== x/polish.js ===== */
;(function(){
/* 12/10/26 Polish: map crossfades, play the sun through a day, and a livelier story of the land.
   - Every map switch (Aerial, Topo, the old maps, the Through time slider and the tour) dissolves from the old picture
     to the new one: a snapshot of the last frame fades out once the new map has loaded.
   - "Play the day" sweeps the Sun & shade time slider from sunrise to evening.
   - Story tour: the house is hidden before 1966 and rises out of the ground at the River Park Drive stop, the camera drifts
     slowly at each stop, and a thin bar shows time to the next stop.
   Reduced motion: no dissolve, no drift, no rise; Play the day steps by the hour. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), T3=window.__T3, R=RP.renderer, gl=R&&R.domElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
const battery=()=>RPX.LS.get('rp-q','')==='battery';

// ---- crossfade on map switches
let ov=null, grabQ=null;
if(R&&gl&&!reduce){
  const r0=R.render.bind(R);
  R.render=(s,c)=>{ r0(s,c); if(grabQ&&R.getRenderTarget()===null&&!grabQ.q){ grabQ.q=1; queueMicrotask(()=>{ const g=grabQ; grabQ=null; g&&g.done(); }); } };
  ov=document.createElement('canvas'); ov.className='xf-ov'; ov.setAttribute('aria-hidden','true'); gl.after(ov); }
function grab(){ return new Promise(res=>{ if(!ov){ res(false); return; }
  const to=setTimeout(()=>{ grabQ=null; res(false); },250);
  grabQ={done(){ clearTimeout(to); try{ ov.width=gl.width; ov.height=gl.height; ov.getContext('2d').drawImage(gl,0,0);
      Object.assign(ov.style,{left:gl.offsetLeft+'px',top:gl.offsetTop+'px',width:gl.clientWidth+'px',height:gl.clientHeight+'px'});
      ov.classList.remove('go'); ov.style.opacity='1'; ov.hidden=false; res(true); }catch(e){ res(false); } }};
  RP.requestRender(); }); }
function release(){ if(!ov||ov.hidden) return; requestAnimationFrame(()=>requestAnimationFrame(()=>{ ov.classList.add('go'); ov.style.opacity='0'; RP.requestRender(); })); }
if(ov){ ov.hidden=true; ov.addEventListener('transitionend',()=>{ if(ov.style.opacity==='0') ov.hidden=true; }); }
let seq=0;
async function fadeAround(fn){ const s=++seq, had=await grab(); let r; try{ r=await fn(); } finally { if(had&&s===seq) release(); } return r; }
if(T3&&T3.setTown){ const st=T3.setTown;
  T3.setTown=(k,lot)=>(k===T3.getTk()?st(k,lot):fadeAround(()=>st(k,lot)));
  // the Layers buttons call the page's own setTown: dissolve those too
  const bg=$('t3-bg'); bg&&bg.addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(!b||b.dataset.k===T3.getTk()||!ov) return;
    e.stopImmediatePropagation(); T3.setTown(b.dataset.k); },true); }

// ---- play the sun through a day
const st=$('stime'), sunOn=$('l-sun');
if(st&&sunOn&&!$('xs-play')){ const lab=st.previousElementSibling, b=document.createElement('button');
  b.type='button'; b.id='xs-play'; b.className='xs-play'; b.textContent='Play the day'; b.setAttribute('aria-pressed','false');
  (lab||st).after(b); let raf=0, tm=0;
  const set=v=>{ st.value=v; st.dispatchEvent(new Event('input',{bubbles:true})); };
  const stop=()=>{ cancelAnimationFrame(raf); clearTimeout(tm); raf=tm=0; st.step='15'; st.value=Math.round(+st.value/15)*15; b.textContent='Play the day'; b.setAttribute('aria-pressed','false'); };
  b.addEventListener('click',()=>{ if(raf||tm){ stop(); return; }
    if(!sunOn.checked){ sunOn.checked=true; sunOn.dispatchEvent(new Event('change',{bubbles:true})); }
    const a=+st.min, z=+st.max; let v=+st.value>=z-30?a:+st.value; b.textContent='Pause'; b.setAttribute('aria-pressed','true');
    if(reduce){ const hop=()=>{ v=Math.min(z,v+60); set(v); tm=v<z?setTimeout(hop,700):0; if(!tm) stop(); }; hop(); return; }
    st.step='1'; const span=30000*(z-v)/(z-a), t0=performance.now(), v0=v, every=coarse||battery()?3:1; let n=0;
    const tick=t=>{ const k=Math.min(1,(t-t0)/Math.max(1,span)); if(++n%every===0||k>=1) set(v0+(z-v0)*k); raf=k<1?requestAnimationFrame(tick):0; if(!raf) stop(); };
    raf=requestAnimationFrame(tick); });
  st.addEventListener('pointerdown',()=>{ if(raf||tm) stop(); }); }

// ---- story of the land
const Tour=window.__tour, H=RP.house;
if(Tour&&H){ const go0=Tour.go.bind(Tour), end0=Tour.end.bind(Tour), hold0=Tour.hold.bind(Tour), C=RP.controls;
  const y0=H.position.y, nb=$('l-nbr'); let nbWas=null, rise=0, drift=0;
  const setNbr=on=>{ if(nb&&nb.checked!==on){ nb.checked=on; nb.dispatchEvent(new Event('change',{bubbles:true})); } };
  const stopDrift=()=>{ clearTimeout(drift); drift=0; C.autoRotate=false; };
  ['pointerdown','wheel','keydown'].forEach(ev=>gl&&gl.addEventListener(ev,stopDrift,{passive:true}));
  function bar(){ const el=Tour.el; if(!el) return; let p=$('tour-bar'); if(!p){ p=document.createElement('div'); p.id='tour-bar'; p.className='tour-bar'; p.innerHTML='<i></i>'; el.appendChild(p); }
    const i=p.firstChild; i.style.animation='none'; void i.offsetWidth; i.style.animation=''; i.style.animationDuration=(+el.dataset.dur||17000)+'ms'; p.classList.toggle('run',!!Tour.play); }
  function riseHouse(){ cancelAnimationFrame(rise); H.visible=true; if(reduce){ H.position.y=y0; RP.requestRender(); return; }
    H.position.y=y0-34; const t0=performance.now()+2400;
    const f=t=>{ const k=Math.max(0,Math.min(1,(t-t0)/5200)), e=1-Math.pow(1-k,3); H.position.y=y0-34*(1-e); RP.requestRender(); rise=k<1?requestAnimationFrame(f):0; };
    rise=requestAnimationFrame(f); }
  Tour.go=function(i){ const r=go0(i); if(this.i<0) return r;
    if(nbWas===null&&nb) nbWas=nb.checked;
    const ty=$('tour-y'); if(ty) ty.style.fontSize=ty.textContent.length>14?'17px':ty.textContent.length>7?'21px':''; const ds=(this.el&&this.el.dataset)||{}, y=+ds.y||2026, build=!!ds.build; window.__flyK=1.8;
    cancelAnimationFrame(rise); rise=0;
    if(build){ setNbr(nbWas!==false); riseHouse(); }
    else if(y<1963){ H.visible=false; setNbr(false); }
    else { H.visible=true; H.position.y=y0; setNbr(nbWas!==false); }
    RP.requestRender(); stopDrift();
    if(!reduce&&!battery()&&this.play) drift=setTimeout(()=>{ if(Tour.i>=0&&Tour.play){ C.autoRotate=true; C.autoRotateSpeed=coarse?0.14:0.2; RP.requestRender(); } },4200);
    bar(); return r; };
  Tour.hold=function(){ hold0(); stopDrift(); const p=$('tour-bar'); p&&p.classList.remove('run'); };
  const pl=()=>$('tour-pl'); document.addEventListener('click',e=>{ if(e.target!==pl()) return; if(Tour.play) bar(); else { stopDrift(); const p=$('tour-bar'); p&&p.classList.remove('run'); } });
  Tour.end=function(){ window.__flyK=1; end0(); stopDrift(); cancelAnimationFrame(rise); rise=0; H.visible=true; H.position.y=y0; if(nbWas!==null){ setNbr(nbWas); nbWas=null; } RP.requestRender(); }; }
});

})();

/* ===== x/motion2.js ===== */
;(function(){
/* 12/10/26 Richer motion.
   - Tab bar: the highlight slides between tabs with a little spring; the icon pops.
   - Story captions: the year counts up or down to the next stop, and the words fade in one after another.
   - Story camera: a slow push in while it drifts.
   - Lake Hitchcock stop: the glacial lake rises across the valley at about its real level (166 to 202 ft, USGS GQ-678),
     tilted the way the old shorelines are. Approximate.
   Reduced motion: none of this moves; captions and the lake just appear. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), THREE=RP.THREE, T3=window.__T3, C=RP.controls, cam=RP.camera;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- sliding tab highlight
const tb=$('tabbar');
if(tb&&!reduce){ const ind=document.createElement('span'); ind.className='xt-ind'; ind.setAttribute('aria-hidden','true'); tb.prepend(ind); tb.classList.add('xt-slide');
  const place=(anim)=>{ const b=tb.querySelector('button[aria-selected="true"]'); if(!b){ ind.style.opacity='0'; return; }
    ind.style.transition=anim?'':'none'; ind.style.opacity='1';
    Object.assign(ind.style,{left:b.offsetLeft+'px',top:b.offsetTop+'px',width:b.offsetWidth+'px',height:b.offsetHeight+'px'}); };
  new MutationObserver(m=>{ if(m.some(r=>r.attributeName==='aria-selected'&&r.target.getAttribute('aria-selected')==='true')){ place(true);
      const s=tb.querySelector('button[aria-selected="true"] svg'); if(s){ s.classList.remove('xt-pop'); void s.getBBox; requestAnimationFrame(()=>s.classList.add('xt-pop')); } } })
    .observe(tb,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
  addEventListener('resize',()=>place(false)); setTimeout(()=>place(false),300); }

// ---- story captions and camera
const Tour=window.__tour;
if(Tour){ let lastY=null, cnt=0;
  const go1=Tour.go.bind(Tour);
  Tour.go=function(i){ const r=go1(i); if(this.i<0) return r; const el=this.el, y=+el.dataset.y, ty=$('tour-y'), lab=ty&&ty.textContent;
    if(!reduce){
      // count the year when both ends are plain years
      cancelAnimationFrame(cnt);
      if(ty&&/^\d{4}$/.test(lab)&&lastY!=null&&lastY>1000&&Math.abs(y-lastY)>1){ const a=lastY, b=+lab, t0=performance.now(), D=Math.min(1400,300+Math.abs(b-a)*8);
        const f=t=>{ const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3); ty.textContent=Math.round(a+(b-a)*e); cnt=k<1?requestAnimationFrame(f):0; }; ty.textContent=a; cnt=requestAnimationFrame(f); }
      // words arrive one after another
      [$('tour-t'),$('tour-p')].forEach((n,j)=>{ if(!n) return; const w=n.textContent.split(/(\s+)/); n.textContent='';
        let k=0; w.forEach(s=>{ if(/^\s+$/.test(s)||!s){ n.appendChild(document.createTextNode(s)); return; } const sp=document.createElement('span'); sp.className='xw'; sp.textContent=s;
          sp.style.animationDelay=(j?250:0)+Math.min(k++,60)*22+'ms'; n.appendChild(sp); }); });
    }
    lastY=y; lake(/Hitchcock/.test(($('tour-t')||{}).textContent||''));
    return r; };
  const end1=Tour.end.bind(Tour); Tour.end=function(){ end1(); lastY=null; lake(false); };
  // slow push in while the tour camera drifts
  RPX.onFrame(()=>{ if(!C.autoRotate||!Tour.el||Tour.el.hidden||Tour.i<0) return; const off=cam.position.clone().sub(C.target); if(off.length()<200) return; cam.position.copy(C.target).add(off.multiplyScalar(0.99975)); });
}

// ---- Glacial Lake Hitchcock: a flat sheet at the old lake level, shown only where today's ground is lower (USGS 3DEP 1 arc-second grid)
let L=null, lk=0, D=null, dP=null;
function grid(){ if(!dP) dP=fetch('a/dem20.json').then(r=>r.json()).then(j=>{ const bs=atob(j.b), u=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u[i]=bs.charCodeAt(i); j.h=new Int16Array(u.buffer); D=j; return j; }).catch(()=>null); return dP; }
async function lake(on){ cancelAnimationFrame(lk);
  if(!on){ if(L&&L.visible){ const m=L.material, o0=m.opacity, t0=performance.now(); const f=t=>{ const k=Math.min(1,(t-t0)/1500); m.opacity=o0*(1-k); RP.requestRender(); if(k<1) lk=requestAnimationFrame(f); else L.visible=false; }; lk=requestAnimationFrame(f); } return; }
  const k=T3&&T3.kT&&T3.kT(); if(!k||!T3.ll2w) return; if(!(await grid())) return;
  if(!Tour||Tour.i<0) return;
  const S=2, n=Math.floor((D.nx-1)/S), REF=D.ref_ft||233.48;
  if(!L){ const W=n*S*D.cell, g=new THREE.PlaneGeometry(W,W,n,n); g.rotateX(-Math.PI/2); g.translate(D.ext[0]+W/2,0,D.ext[2]+W/2);
    const c=new Float32Array((n+1)*(n+1)*4); for(let v=0;v<c.length;v+=4){ c[v]=0.18; c[v+1]=0.43; c[v+2]=0.62; } g.setAttribute('color',new THREE.BufferAttribute(c,4));
    L=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:true}));
    L.frustumCulled=false; L.renderOrder=5; L.raycast=()=>{}; L.userData.e=new Float32Array((n+1)*(n+1));
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const gi=Math.min(D.nx-1,i*S), gj=Math.min(D.nz-1,j*S); L.userData.e[j*(n+1)+i]=D.h[gj*D.nx+gi]/10+REF; }
    RP.scene.add(L); }
  // level in feet above sea level, USGS GQ-678: 166 ft at 42.000 N, 202 ft at 42.125 N, rising to the north
  const zA=T3.ll2w(42.0,-72.43)[1], zB=T3.ll2w(42.125,-72.43)[1], p=L.geometry.attributes.position, col=L.geometry.attributes.color, E=L.userData.e;
  const lvl=z=>166+(z-zA)/(zB-zA)*36;
  const set=dy=>{ for(let v=0;v<p.count;v++){ const z=p.getZ(v), w=lvl(z)+dy; p.setY(v,(w-REF)*k+1); col.array[v*4+3]=Math.max(0,Math.min(1,(w-E[v])/12)); } p.needsUpdate=true; col.needsUpdate=true; };
  L.visible=true;
  if(reduce){ set(0); L.material.opacity=0.74; RP.requestRender(); return; }
  const t0=performance.now()+1000, Dur=7000; let fr=0;
  const f=t=>{ const q=Math.max(0,Math.min(1,(t-t0)/Dur)), e=1-Math.pow(1-q,3); if(++fr%2===0||q>=1) set(-60*(1-e)); L.material.opacity=0.74*Math.min(1,q*4); RP.requestRender(); lk=q<1?requestAnimationFrame(f):0; };
  set(-60); lk=requestAnimationFrame(f); }
});

})();

/* ===== x/materials.js ===== */
;(function(){
/* 12/10/26 House materials, made in the shader (no image files):
   - Roof: 3-tab asphalt shingles, 12" tabs, staggered courses, a shadow line under each course and per-tab tone.
   - Siding: horizontal laps (4" exposure) with a soft shadow under each lap.
   - Deck: 5.5" boards with gaps, per-board tone and wood grain on the tops.
   - Sheen: a soft sun highlight on the siding and deck on the new engine (the previous engine lights per vertex, so it gets texture only).
   Patterns use the house's own coordinates in feet, so they line up with the walls. */
RPX.ready(RP=>{
const THREE=RP.THREE;
const COMMON=`varying vec3 vOP; varying vec3 vON;
float xh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float xn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(xh(i),xh(i+vec2(1,0)),f.x),mix(xh(i+vec2(0,1)),xh(i+vec2(1,1)),f.x),f.y); }`;
const PAT={
  roof:`{ vec3 n=normalize(vON); vec2 hz=vec2(n.x,n.z); float L=length(hz); vec2 t=L>0.2?vec2(-hz.y,hz.x)/L:vec2(1.0,0.0);
    float u=dot(vOP.xz,t), v=vOP.y/0.34, row=floor(v), fv=fract(v), uu=u+mod(row,2.0)*0.5, tab=floor(uu), fu=fract(uu);
    float k=0.9+0.16*xh(vec2(row,tab))+0.05*(xn(vOP.xz*9.0+vOP.y*9.0)-0.5);
    k*=mix(0.62,1.0,smoothstep(0.0,0.14,fv)); k*=mix(0.75,1.0,smoothstep(0.0,0.025,min(fu,1.0-fu)));
    xs=0.18; xp=24.0; diffuseColor.rgb*=k; }`,
  side:`{ float v=vOP.y/0.3333, fv=fract(v); float k=mix(0.8,1.0,smoothstep(0.0,0.2,fv))*(1.0-0.04*fv)*(0.985+0.03*xn(vOP.xz*0.7+vOP.y)); xs=0.32; xp=40.0; diffuseColor.rgb*=k; }`,
  deck:`{ if(normalize(vON).y>0.6){ float w=vOP.x/0.479, b=floor(w), fw=fract(w);
      float g=smoothstep(0.0,0.05,fw)*smoothstep(1.0,0.95,fw); float tone=0.88+0.2*xh(vec2(b,7.0));
      float grain=0.94+0.1*xn(vec2(vOP.x*40.0,vOP.z*1.4+b*13.0));
      diffuseColor.rgb*=mix(0.38,tone*grain,g); } xs=0.22; xp=18.0; }`,
  // gray paint worn to the grain, with the strip of newer bare boards seen in the inspection photos
  pdeck:`{ if(normalize(vON).y>0.6){ float w=vOP.x/0.479, b=floor(w), fw=fract(w); float g=smoothstep(0.0,0.05,fw)*smoothstep(1.0,0.95,fw), tone=0.9+0.16*xh(vec2(b,7.0)), gr=xn(vec2(vOP.x*40.0,vOP.z*1.4+b*13.0));
      float bare=step(106.0,b)*step(b,112.0); vec3 c=mix(diffuseColor.rgb*(0.93+0.1*gr),vec3(0.50,0.33,0.145)*(0.72+0.5*gr),bare); diffuseColor.rgb=c*mix(0.3,tone,g); } xs=0.18; xp=18.0; }`,
  // running bond, 8 by 2 1/4 in. brick, light mortar; mixed red, rose, tan and a few cream bricks like the real stack
  brick:`{ vec3 n=abs(normalize(vON)); vec2 p=n.y>0.6?vOP.xz:(n.x>0.6?vOP.zy:vOP.xy); p+=20.0; float row=floor(p.y/0.222); vec2 q=vec2(p.x/0.69+mod(row,2.0)*0.5,p.y/0.222), id=floor(q), f=fract(q);
      float m=smoothstep(0.02,0.045,min(f.x,1.0-f.x))*smoothstep(0.06,0.15,min(f.y,1.0-f.y)), k=xh(id), k2=xh(id+37.0);
      vec3 c=k<0.6?mix(vec3(0.23,0.070,0.052),vec3(0.36,0.125,0.090),k2):k<0.82?mix(vec3(0.38,0.21,0.155),vec3(0.46,0.29,0.22),k2):k<0.93?vec3(0.60,0.50,0.38):vec3(0.20,0.15,0.12);
      c*=0.85+0.3*xn(p*14.0); diffuseColor.rgb*=mix(vec3(0.42,0.39,0.34)*(0.85+0.2*xn(p*9.0)),c,m); }`,
  oldbrick:`{ vec3 n=abs(normalize(vON)); vec2 p=(n.x>0.6?vOP.zy:vOP.xy)+20.0; float row=floor(p.y/0.222); vec2 f=fract(vec2(p.x/0.69+mod(row,2.0)*0.5,p.y/0.222)); diffuseColor.rgb*=mix(0.6,1.0,smoothstep(0.02,0.05,min(f.x,1.0-f.x))*smoothstep(0.05,0.14,min(f.y,1.0-f.y)))*(0.55+0.8*xn(p*3.0)); }`,
  concrete:`{ vec2 p=vOP.xz+vOP.y*vec2(1.3,0.7); diffuseColor.rgb*=0.72+0.3*xn(p*1.4)+0.22*xn(p*22.0); }`,
  ribs:`{ float a=atan(vOP.x,vOP.z)*150.0; diffuseColor.rgb*=0.84+0.16*smoothstep(-0.5,0.6,sin(a)); }`,
  t111:`{ vec3 n=abs(normalize(vON)); float s=(n.x>0.6?vOP.z:vOP.x)/0.667, f=fract(s); if(n.y<0.6) diffuseColor.rgb*=mix(0.6,1.0,smoothstep(0.0,0.05,min(f,1.0-f)))*(0.9+0.16*xn(vec2(s*20.0,vOP.y*1.5))); }`,
  lattice:`{ vec3 n=abs(normalize(vON)); if(n.y<0.6){ float s=n.x>0.7?vOP.z:vOP.x; float a=fract((s+vOP.y)/0.42), b=fract((s-vOP.y)/0.42); if(a>0.36&&b>0.36) discard; diffuseColor.rgb*=a<=0.36?1.0:0.72; } else discard; }`};
function patch(m,kind){ if(!m||m.userData.xmat) return; m.userData.xmat=kind; const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position; vON=normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\n'+COMMON+'\nfloat xs=0.0, xp=20.0;')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+PAT[kind]);
    if(/vViewPosition/.test(f)&&f.includes('#include <normal_fragment_begin>')&&f.includes('#include <opaque_fragment>'))
      f=f.replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS > 0
      { vec3 V=normalize(vViewPosition), Hh=normalize(directionalLights[0].direction+V); float s=pow(max(dot(normalize(normal),Hh),0.0),xp)*xs;
        float lit=clamp(dot(outgoingLight,vec3(0.33))/max(dot(diffuseColor.rgb,vec3(0.33)),0.02)*0.6,0.0,1.0);
        outgoingLight+=directionalLights[0].color*s*lit; }
      #endif
      #include <opaque_fragment>`);
    sh.fragmentShader=f; };
  const pk=m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.customProgramCacheKey=()=>(pk?pk():'')+'|xmat'+kind; m.needsUpdate=true; }
patch(RP.roofMat,'roof'); patch(RP.sideMat,'side'); patch(RP.sideMatC,'side'); patch(RP.deckMat,'deck');
patch(RP.poolDeckMat,'pdeck'); patch(RP.brickMat,'brick'); patch(RP.brickOldMat,'oldbrick'); patch(RP.crownMat,'concrete'); patch(RP.stepMat,'concrete'); patch(RP.concMat,'concrete'); patch(RP.slabMatB,'concrete'); patch(RP.poolWall,'ribs'); patch(RP.shedMat,'t111'); patch(RP.latticeMat,'lattice');
RP.requestRender();
});

})();

/* ===== x/basement2.js ===== */
;(function(){
/* 12/10/26 Basement details from Hinksy's three clips and 40 photos. The room layout itself (cross wall with the bifold door
   west of the stair top, laundry straight through it, bar alcove, workshop, mechanicals) now lives in the main script.
   This file adds the smaller things the photos show: zone valves and expansion tank on the boiler, the whole-house filter and
   automatic shutoff, the CentriPro pump control, plastic shelving, a tool chest, the grow tent by the stair framing, and the
   network rack at the foot of the stair. Spots marked ≈ are by eye, within a few feet. */
RPX.ready(RP=>{
const THREE=RP.THREE, B=RP.base, BF=RP.BF; if(!B||BF==null) return;
const M=c=>new THREE.MeshLambertMaterial({color:c});
const gray=M(0x9aa0a6), dark=M(0x26292d), green=M(0x3fae8f), cream=M(0xe9e6dc), red=M(0xb33a3a);
const box=(u0,u1,v0,v1,y0,y1,m)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(u1-u0,y1-y0,v1-v0),m); o.position.set((u0+u1)/2,(y0+y1)/2,(v0+v1)/2); o.castShadow=o.receiveShadow=true; B.add(o); return o; };
const cyl=(u,v,r,y0,h,m)=>{ const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),m); o.position.set(u,y0+h/2,v); o.castShadow=true; B.add(o); return o; };
const tag=(t,u,v,y)=>{ const s=RP.sprite(t,{h:2.2,size:40,weight:700,color:'#ffffff',pri:5}); s.position.set(u,y,v); s.userData.small=true; B.add(s); RP.labelSprites.push(s); };
// boiler extras
box(33.6,34.2,11.6,12.2,BF+5.0,BF+5.7,cream); box(33.6,34.2,12.6,13.2,BF+5.0,BF+5.7,cream);
cyl(33.4,14.4,0.45,BF+4.6,1.1,gray); tag('Zone valves + expansion tank',33.4,13.2,BF+7.0);
// water entry by the well tank
cyl(32.2,23.25,0.28,BF+2.2,1.3,M(0x2f6fb4)); box(32.6,33.2,23.2,23.6,BF+3.9,BF+4.4,green);
box(35.0,35.9,23.56,23.64,BF+3.8,BF+5.2,gray);
tag('Gas meter + filter + auto shutoff ≈',32.8,22.6,BF+7.6); tag('Well pump control ≈',35.5,23.3,BF+6.0);
tag('Generac transfer switch ≈',36.9,16.2,BF+6.2);
// workshop extras
box(34.8,36.6,6.6,8.2,BF,BF+3.6,red); tag('L workbench + tool chest ≈',33,3.2,BF+7.6);
tag('Paneled wall + door ≈',27,1.4,BF+7.0);
box(27.4,29.2,10.4,11.8,BF,BF+5.6,cream); tag('Shelving ≈',28.3,11.1,BF+7.0);
box(24.2,27.0,19.4,22.4,BF,BF+6.6,M(0x1b1d1f)); tag('Grow tent ≈',25.6,20.9,BF+8.0);
// network rack at the foot of the stair, family room side
box(18.5,20.2,18.2,19.8,BF,BF+3.4,dark); tag('Network rack ≈',19.3,19,BF+5.0);
// bulkhead: the wood-paneled door on the back wall (photos 57, 60) is taken as the way out to it. The hatch is a standard
// steel cellar door (about 4' 3" wide, 6' long, 2' 6" high at the house); position and size are estimates.
{ const L=RP.local, GY=RP.GY, conc=M(0xa9a59c), steelG=M(0x5f6a63), stepM=M(0x8f8b83), dk=M(0x15171a);
  const U0=25.0, U1=29.3, D=-6.0, n=Math.ceil((GY-BF)/0.62), run=(-D-0.4)/n, rise=(GY-BF)/n;
  box(25.7,28.3,-0.02,0.01,BF,BF+6.4,dk); box(25.7,28.3,0.69,0.72,BF,BF+6.4,dk);              // opening through the foundation
  box(U0,U0+0.5,D,0,BF,GY+0.7,conc); box(U1-0.5,U1,D,0,BF,GY+0.7,conc); box(U0,U1,D,D+0.5,BF,GY+0.7,conc);   // areaway walls
  box(U0+0.5,U1-0.5,D+0.5,0,BF-0.3,BF,conc);
  for(let i=0;i<n;i++){ const v1=-0.4-i*run; box(U0+0.5,U1-0.5,v1-run,v1,BF,BF+(i+1)*rise,stepM); }       // steps up and out, away from the house
  tag('Bulkhead stairs ≈',(U0+U1)/2,D/2,GY+1.6);
  // the steel hatch stays outside with the house, so it shows in every view
  const g=new THREE.Group(); L.add(g); const hi=GY+2.5, lo=GY+0.75, len=Math.hypot(-D,hi-lo);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(U1-U0,0.12,len),steelG); lid.position.set((U0+U1)/2,(hi+lo)/2,D/2); lid.rotation.x=-Math.atan2(hi-lo,-D); lid.castShadow=lid.receiveShadow=true; g.add(lid);
  const side=(u)=>{ const sh=new THREE.Shape(); sh.moveTo(0,0); sh.lineTo(-D,0); sh.lineTo(0,hi-lo); sh.lineTo(0,0); const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.1,bevelEnabled:false}),steelG);
    m.rotation.y=Math.PI/2; m.position.set(u,lo,0); g.add(m); };
  side(U0); side(U1-0.1);
  }
RP.requestRender();
});

})();

/* ===== x/ground.js ===== */
;(function(){
/* 12/10/26 Ground, water and seasons. Everything is made in the shader or from data already in the page (no image files).
   1. Ground near the house: the aerial is sorted by color into lawn (green or dormant tan), pavement (dark gray) and gravel or concrete
      (light gray), and each gets its own fine pattern: blades and a faint mowing stripe, asphalt grain, and pebbles.
      Fades out by about 450 ft from the camera, so the Lot and House views show it and the Site view is unchanged.
   2. Moving river: the MassDEP perennial stream line (the Scantic, about 300 ft away) gets a soft water ribbon with ripples
      that flow downhill. Downhill comes from the LiDAR ground at the two ends. It sits over the aerial, so where the mapped
      line and the photo disagree you may see the ribbon a little off the real channel.
   3. Seasons (Display > Season): Fall gives each leafy tree its own red, orange, gold or late-green color.
      Winter deepens the snow on the ground, keeps paved areas plowed and wet-dark, frosts the roof and evergreens,
      partly ices the river and adds falling snow near the camera.
   Reduced motion: the river and snow stay still. Graphics = Battery: fewer flakes, slower updates. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, X=window.__T3;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=LS.get('rp-q','auto'), LOW=q==='battery'||(q==='auto'&&coarse);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const U={time:{value:0},snow:X&&X.U?X.U.snow:{value:0},night:X&&X.U?X.U.night:{value:0},ice:{value:0}};
const season=()=>{ const r=document.querySelector('input[name="ds-season"]:checked'); return r?r.value:LS.get('rp-season','spring'); };
const NOISE=`float gH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y); }`;

// ---------- 1. ground surfaces ----------
const GRID=window.__gridU={uGrid:{value:0},uInvL:{value:new THREE.Matrix4()}};
const gridSync=()=>{ RP.local.updateMatrixWorld(true); GRID.uInvL.value.copy(RP.local.matrixWorld).invert(); }; gridSync(); setTimeout(gridSync,3000);
const SURF_PRE=`
float gdPave=0.0; vec3 gdRaw=diffuseColor.rgb;
{ vec3 c=diffuseColor.rgb; float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), sat=mx-mn, l=dot(c,vec3(0.299,0.587,0.114));
  float dd=distance(vDW,cameraPosition), k=1.0-smoothstep(120.0,450.0,dd);
  float gray=1.0-smoothstep(0.05,0.11,sat);
  float grass=(1.0-gray)*step(c.b,max(c.r,c.g))*smoothstep(0.08,0.16,l);   // green or dormant tan turf; not water, not pavement
  float asph=gray*(1.0-smoothstep(0.30,0.42,l))*smoothstep(0.10,0.16,l);
  float grav=gray*smoothstep(0.38,0.52,l);
  gdPave=max(asph,grav);
  if(k>0.001){ vec2 p=vDW.xz;
    float blade=gN(vec2(p.x*7.0+gN(p*0.9)*2.0,p.y*1.6))*0.6+gN(p*18.0)*0.4;
    float stripe=0.5+0.5*sin((p.x*0.62+p.y*0.78)*0.35);
    vec3 gcol=c*(0.82+0.32*blade)*(0.96+0.08*stripe);
    float grit=gN(p*22.0)*0.6+gN(p*61.0)*0.4;
    vec3 acol=c*(0.86+0.26*grit)*(0.97+0.06*gN(p*0.7));
    vec2 cell=floor(p*4.0), f=fract(p*4.0)-0.5; float r=gH(cell), peb=1.0-smoothstep(0.18,0.34+0.1*r,length(f+vec2(gH(cell+3.1),gH(cell+7.7))*0.3-0.15));
    vec3 vcol=c*(0.84+0.2*gN(p*9.0))+vec3(0.10,0.09,0.07)*peb*(r-0.35);
    vec3 o=c; o=mix(o,gcol,grass); o=mix(o,acol,asph); o=mix(o,vcol,grav);
    diffuseColor.rgb=mix(c,o,k); } }`;
const SURF_POST=`
if(uSnow>0.0){ vec3 wet=gdRaw*0.78*mix(vec3(1.0),vec3(0.24,0.28,0.42),uNight);
  diffuseColor.rgb=mix(diffuseColor.rgb,wet,gdPave*uSnow*0.8);
  float sp=step(0.985,gH(floor(vDW.xz*6.0)))*(1.0-gdPave)*uSnow*(1.0-uNight)*(1.0-smoothstep(40.0,160.0,distance(vDW,cameraPosition)));
  diffuseColor.rgb+=vec3(0.25)*sp; }
// 12/10/26 survey grid in the house's own frame: 10 ft lines, 50 ft majors, fading out past about 120 ft from the house
if(uGrid>0.0){ vec2 q=(uInvL*vec4(vDW,1.0)).xz, c=q-vec2(19.0,12.0); float rr=length(c), fade=uGrid*(1.0-smoothstep(70.0,160.0,rr))*(1.0-smoothstep(500.0,1400.0,distance(vDW,cameraPosition)));
  vec2 g1=abs(fract(q/10.0-0.5)-0.5)/fwidth(q/10.0), g5=abs(fract(q/50.0-0.5)-0.5)/fwidth(q/50.0);
  float l1=1.0-min(min(g1.x,g1.y),1.0), l5=1.0-min(min(g5.x,g5.y),1.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.93,1.0),(l1*0.07+l5*0.17)*fade); }`;
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
function ground(){ const m=RP.tNear&&RP.tNear.material; if(!m) return false; if(m.userData.surf) return true; if(!m.userData.det) return false;   // after the season and detail patches
  m.userData.surf=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,GRID); sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGrid; uniform mat4 uInvL;\n'+NOISE)
      .replace('#include <map_fragment>','#include <map_fragment>\n'+SURF_PRE).replace('#include <color_fragment>','#include <color_fragment>\n'+SURF_POST); },'surf');
  RP.requestRender(); return true; }

// ---------- 2. moving river ----------
const R={mesh:null,ver:-1,pts:null};
function riverBuild(){ const L=RP.GEO&&RP.GEO.stream; if(!L||!L.length||!RP.P2.ready) return false;
  RP.local.updateMatrixWorld(true); let pts=[];
  L.forEach(line=>{ for(let i=0;i<line.length-1;i++){ const a=line[i], b=line[i+1], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));
    for(let k=0;k<n;k++){ const t=k/n; pts.push(RP.local.localToWorld(new THREE.Vector3(a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t))); } } });
  const e=L[L.length-1][L[L.length-1].length-1]; pts.push(RP.local.localToWorld(new THREE.Vector3(e[0],0,e[1])));
  if(RP.TH(pts[0].x,pts[0].z)<RP.TH(pts[pts.length-1].x,pts[pts.length-1].z)) pts.reverse();      // flow from the high end to the low end
  R.pts=pts; const n=pts.length, W=26, A=5, pos=new Float32Array(n*A*3), uv=new Float32Array(n*A*2), idx=[]; let s=0;
  for(let i=0;i<n;i++){ const p=pts[i], a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)], dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    if(i) s+=pts[i].distanceTo(pts[i-1]);
    for(let j=0;j<A;j++){ const f=j/(A-1)-0.5, k=i*A+j; pos[k*3]=p.x+nx*W*f; pos[k*3+2]=p.z+nz*W*f; uv[k*2]=s; uv[k*2+1]=f+0.5; } }
  for(let i=0;i<n-1;i++) for(let j=0;j<A-1;j++){ const a=i*A+j, b=a+1, c=a+A, d=c+1; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(idx);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uIce:U.ice,uNight:U.night},
    vertexShader:`varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec2 vUv; varying vec3 vW; uniform float uTime,uIce,uNight; ${NOISE}
      void main(){ float edge=smoothstep(0.0,0.3,vUv.y)*smoothstep(1.0,0.7,vUv.y), sp=mix(1.6,0.25,uIce);
        vec2 p=vec2(vUv.x-uTime*sp,(vUv.y-0.5)*26.0);
        float r=gN(p*vec2(0.16,0.34))*0.55+gN(p*vec2(0.55,1.1)+vec2(uTime*0.3,0.0))*0.3+gN(p*2.1)*0.15;
        vec3 c=mix(vec3(0.09,0.20,0.22),vec3(0.30,0.44,0.44),r); c+=vec3(0.55,0.6,0.58)*smoothstep(0.78,0.9,r)*(1.0-uIce);
        c=mix(c,vec3(0.80,0.86,0.90)*(0.9+0.1*gN(p*0.8)),uIce*smoothstep(0.1,0.45,abs(vUv.y-0.5)+0.25*gN(p*0.2)));
        c*=mix(vec3(1.0),vec3(0.24,0.28,0.42),uNight);
        gl_FragColor=vec4(c,edge*0.62); }`});
  const m=new THREE.Mesh(g,mat); m.renderOrder=-1; m.frustumCulled=false; m.raycast=()=>{}; RP.scene.add(m); R.mesh=m; return true; }
function riverDrape(){ if(!R.mesh||R.ver===RP.P2.ver) return; R.ver=RP.P2.ver; const P=R.mesh.geometry.attributes.position.array;
  for(let i=0;i<P.length;i+=3) P[i+1]=RP.TH(P[i],P[i+2])+0.35; R.mesh.geometry.attributes.position.needsUpdate=true; R.mesh.geometry.computeBoundingSphere(); }
function riverOn(){ const t=RP.tNear; return !!(R.mesh&&t&&t.visible&&RP.P2.on&&t.material.map===RP.texNear); }

// ---------- 3. seasons ----------
const F={orig:null,applied:''}, PAL=[[0.78,0.18,0.10],[0.86,0.36,0.08],[0.92,0.62,0.12],[0.80,0.70,0.18],[0.55,0.20,0.12],[0.42,0.52,0.18]];
const ROOF0=RP.roofMat.color.clone(), SNOWROOF=new THREE.Color(0xe9eef2), EVE=new THREE.Color(0x000000), EVW=new THREE.Color(0x2e3436);
function fall(on){ const m=RP.iDec; if(!m||!m.instanceColor) return; const a=m.instanceColor.array; if(!F.orig) F.orig=Float32Array.from(a);
  if(on){ let s=5; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<a.length/3;i++){ const c=PAL[Math.floor(rnd()*PAL.length)], v=0.85+0.3*rnd(); a[i*3]=c[0]*v*1.6; a[i*3+1]=c[1]*v*1.6; a[i*3+2]=c[2]*v*1.6; } }
  else a.set(F.orig);
  m.instanceColor.needsUpdate=true; }
const SN={pts:null};
function snowBuild(){ const N=LOW?900:2600, pos=new Float32Array(N*3); for(let i=0;i<N;i++){ pos[i*3]=(Math.random()-0.5)*240; pos[i*3+1]=Math.random()*120; pos[i*3+2]=(Math.random()-0.5)*240; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  SN.pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:0.45,transparent:true,opacity:0.85,depthWrite:false}));
  SN.pts.frustumCulled=false; SN.pts.raycast=()=>{}; SN.pts.visible=false; RP.scene.add(SN.pts); }
function snowTick(dt){ if(!SN.pts||!SN.pts.visible) return; const P=SN.pts.geometry.attributes.position.array, c=RP.camera.position, t=U.time.value;
  for(let i=0;i<P.length;i+=3){ P[i+1]-=dt*3.2; P[i]+=Math.sin(t*0.8+i)*dt*0.6;
    if(P[i+1]<-60) P[i+1]+=120; }
  SN.pts.position.set(Math.floor(c.x/240)*240,c.y-60,Math.floor(c.z/240)*240);
  // wrap flakes into a 240 ft box centred on the camera
  const ox=c.x-SN.pts.position.x, oz=c.z-SN.pts.position.z;
  for(let i=0;i<P.length;i+=3){ if(P[i]-ox>120) P[i]-=240; else if(P[i]-ox<-120) P[i]+=240; if(P[i+2]-oz>120) P[i+2]-=240; else if(P[i+2]-oz<-120) P[i+2]+=240; }
  SN.pts.geometry.attributes.position.needsUpdate=true; }
function seasonTick(){ const s=season(), win=s==='winter';
  if(F.applied!==s&&RP.iDec&&RP.iDec.instanceColor){ fall(s==='fall'); F.applied=s; }
  if(s==='fall'&&RP.decMat.color.getHex()!==0xffffff){ RP.decMat.color.set(0xffffff); }
  if(win&&U.snow.value>0&&U.snow.value<0.85) U.snow.value=0.85;
  const rh=RP.roofMat.color.getHex(); if(win&&rh===ROOF0.getHex()) RP.roofMat.color.copy(SNOWROOF); else if(!win&&rh===SNOWROOF.getHex()) RP.roofMat.color.copy(ROOF0);
  if(RP.evMat.emissive){ const want=win?EVW:EVE; if(!RP.evMat.emissive.equals(want)) RP.evMat.emissive.copy(want); }
  U.ice.value=win?0.7:0;
  if(SN.pts) SN.pts.visible=win&&!still&&RP.camera.position.distanceTo(RP.controls.target)<4000; }

// ---------- wiring ----------
let last=performance.now();
RPX.onFrame(()=>{ const now=performance.now(), dt=Math.min(0.1,(now-last)/1000); last=now; if(!still) U.time.value=now/1000;
  seasonTick(); riverDrape(); if(R.mesh) R.mesh.visible=riverOn(); snowTick(dt); });
document.addEventListener('change',e=>{ if(e.target&&e.target.name==='ds-season') setTimeout(()=>{ F.applied=''; seasonTick(); RP.requestRender(); },60); });
let tries=0; const boot=setInterval(()=>{ tries++; try{ const g=ground(), r=R.mesh||riverBuild(); if(!SN.pts) snowBuild(); if((g&&r)||tries>160) clearInterval(boot); }catch(e){ console.warn('ground',e); clearInterval(boot); } },500);
// keep the water and snow moving while they're on screen (not with reduced motion, not in a hidden tab)
if(!still) setInterval(()=>{ if(document.hidden||(window.__active&&!window.__active())) return; const near=RP.camera.position.distanceTo(RP.controls.target)<3500;
  if((SN.pts&&SN.pts.visible)||(R.mesh&&R.mesh.visible&&near)) RP.requestRender(); },LOW?90:45);
});

})();

/* ===== x/night.js ===== */
;(function(){
/* 12/10/26 Night mode. The sky, stars and darkening already follow the Sun & shade time; this adds what a house does at night.
   - Night button (moon, in the map controls): jumps the time to 11 PM, the slider's latest; press again to go back.
   - Windows glow warm as it gets dark (the window glass picks up an emissive tint that follows the page's own night level).
   - Lights by the front door, the back door to the deck and in the screened porch, each with a soft pool on the ground.
     Fixture spots are assumed (by the doors), not taken from photos.
   No images: the glow is a small canvas gradient. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, $=id=>document.getElementById(id); if(!X||!X.U) return;
const NIGHT=X.U.night, GY=RP.GY;
const glowTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,236,190,1)'); g.addColorStop(0.25,'rgba(255,200,120,0.55)'); g.addColorStop(1,'rgba(255,170,80,0)'); x.fillStyle=g; x.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c); })();
const grp=new THREE.Group(); RP.local.add(grp); grp.visible=false;
const halo=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
const pool=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.8});
[[17.9,24.7,6.9,11],[6.2,-0.3,6.9,10],[-8,4.8,8.0,12]].forEach(([u,v,y,r])=>{
  const s=new THREE.Sprite(halo); s.scale.set(3.2,3.2,1); s.position.set(u,y,v); s.raycast=()=>{}; grp.add(s);
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.7,0.35),new THREE.MeshBasicMaterial({color:0xfff1c8})); b.position.set(u,y,v); grp.add(b);
  const p=new THREE.Mesh(new THREE.CircleGeometry(r,32),pool); p.rotation.x=-Math.PI/2; p.position.set(u,GY+0.25,v+(v>20?r*0.5:v<0?-r*0.5:0)); p.renderOrder=8; p.raycast=()=>{}; grp.add(p); });
// window glass glows from inside
const glassMats=new Set(); RP.house.traverse(o=>{ if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.transparent&&o.material.emissive&&o.material.opacity<0.6&&o.material.color&&o.material.color.b>o.material.color.r) glassMats.add(o.material); });
const base=new Map(); glassMats.forEach(m=>base.set(m,m.opacity));
const warm=new THREE.Color(1.0,0.74,0.42); let lastK=-1;
RPX.onFrame(()=>{ const k=Math.min(1,NIGHT.value/0.6); if(Math.abs(k-lastK)<0.01) return; lastK=k;
  glassMats.forEach(m=>{ m.emissive.copy(warm).multiplyScalar(0.95*k); m.opacity=base.get(m)+((m.side===THREE.DoubleSide?0.5:0.9)-base.get(m))*k; });
  grp.visible=k>0.25; halo.opacity=pool.opacity=Math.min(1,(k-0.25)/0.5); });
// the Night button
const bar=$('mapctl'), st=$('stime'), sun=$('l-sun');
if(bar&&st&&sun&&!$('mc-night')){ const b=document.createElement('button'); b.id='mc-night'; b.title='Night: jump to 11 PM (press again to go back)'; b.setAttribute('aria-label','Night view'); b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/></svg>';
  let prev=null; const set=v=>{ st.value=v; st.dispatchEvent(new Event('input',{bubbles:true})); };
  b.addEventListener('click',()=>{ if(prev==null){ prev={v:st.value,sun:sun.checked}; if(!sun.checked){ sun.checked=true; sun.dispatchEvent(new Event('change',{bubbles:true})); } set(st.max); b.setAttribute('aria-pressed','true'); }
    else { set(prev.v); if(!prev.sun){ sun.checked=false; sun.dispatchEvent(new Event('change',{bubbles:true})); } prev=null; b.setAttribute('aria-pressed','false'); } RP.requestRender(); });
  const t=$('mc-trees')||$('mc-town'); t?bar.insertBefore(b,t):bar.appendChild(b); }
RP.requestRender();
});

})();

/* ===== x/finish.js ===== */
;(function(){
/* 12/22/26 House finish: the last details that make the house sit in its yard instead of on a photo.
   1. Lawn patch: the 2025 aerial still shows the real roof edge, gutters, back deck and the house's own shadow around the
      model, which read as a pale halo. Inside that outline the ground samples a clean stretch of the front lawn from the
      same photo instead, with a soft uneven edge. Only for the 2025 photo; the older maps are left alone.
   2. Driveway: solid asphalt with grain, so the car in the photo no longer shows through.
   3. Window glass: reflects the live sky, the treeline and the sun, darker straight on and brighter at an angle, and glows
      warm from inside at night. Room brightness varies by window. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, SKY=window.__hos&&window.__hos.skyU, NIGHT=X&&X.U?X.U.night:{value:0}, SNOW=X&&X.U?X.U.snow:{value:0};
const OLD=+THREE.REVISION.replace(/\D.*/,'')<152;
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
const NOISE=`float fH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float fN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(fH(i),fH(i+vec2(1,0)),f.x),mix(fH(i+vec2(0,1)),fH(i+vec2(1,1)),f.x),f.y); }`;

// ---------- 1. lawn patch ----------
const uLawn={value:new THREE.Vector2()}, uLawnOn={value:1}, uLInv={value:new THREE.Matrix4()};
{ RP.local.updateMatrixWorld(true); uLInv.value.copy(RP.local.matrixWorld).invert();
  const a=RP.local.localToWorld(new THREE.Vector3(0,0,0)), b=RP.local.localToWorld(new THREE.Vector3(57,0,54)); uLawn.value.set(b.x-a.x,b.z-a.z); }   // 57 ft north and 54 ft toward the road: open lawn on the 2025 photo
const LAWN=`
if(uLawnOn>0.5){ vec2 q=(uLInv*vec4(vDW,1.0)).xz; float w=(fN(q*0.45)-0.5)*3.0+(fN(q*1.7)-0.5)*1.2;
  vec2 e=min(q-vec2(-17.0,-14.0),vec2(57.5,27.6)-q); float in1=smoothstep(-0.8,2.4,min(e.x,e.y)+w*0.55);
  if(in1>0.001){ vec4 lt=texture2D(map,vec2((vDW.x+uLawn.x+610.0)/1220.0,1.0-(vDW.z+uLawn.y+610.0)/1220.0)); ${OLD?'lt=mapTexelToLinear(lt);':''}
    diffuseColor.rgb=mix(diffuseColor.rgb,lt.rgb,in1); } }`;
function lawn(){ const m=RP.tNear&&RP.tNear.material; if(!m||!m.userData.surf) return false; if(m.userData.lawn) return true; m.userData.lawn=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,{uLawn,uLawnOn,uLInv});
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec2 uLawn; uniform float uLawnOn; uniform mat4 uLInv;\n'+NOISE)
      .replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP'+LAWN+'\n#endif'); },'lawn');
  RP.requestRender(); return true; }
let n=0; const wait=setInterval(()=>{ if(lawn()||++n>120) clearInterval(wait); },500);
RPX.onFrame(()=>{ if(RP.tNear) uLawnOn.value=RP.tNear.material.map===RP.texNear?1:0; });

// ---------- 2. driveway ----------
if(RP.driveMat){ RP.driveMat.opacity=1; RP.driveMat.color.set(0x5b5b5c);   // worn asphalt, not fresh black
  chain(RP.driveMat,sh=>{ Object.assign(sh.uniforms,{uDrN:NIGHT,uDrS:SNOW});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDP; uniform float uDrN,uDrS;\n'+NOISE)
      .replace('#include <map_fragment>',`#include <map_fragment>
      { vec2 p=vDP.xz; float d=distance(vDP,cameraPosition), k=1.0-smoothstep(90.0,320.0,d);
        float g=fN(p*17.0)*0.6+fN(p*47.0)*0.4, big=fN(p*0.16)*0.6+fN(p*0.5+7.0)*0.4;
        diffuseColor.rgb*=(0.86+0.3*big)*mix(1.0,0.8+0.42*g,k);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*0.72,uDrS*0.7);
        diffuseColor.rgb*=mix(vec3(1.0),vec3(0.16,0.19,0.30),uDrN); }`); },'drive'); }

// ---------- 3. window glass ----------
const GL=`
{ vec3 V=normalize(vGP-cameraPosition), N=normalize(vGN); if(dot(N,V)>0.0) N=-N;
  vec2 wob=vec2(fN(vec2(vGP.x+vGP.z,vGP.y)*0.8),fN(vec2(vGP.x-vGP.z,vGP.y)*0.8+9.0))-0.5; N=normalize(N+vec3(wob.x,wob.y*0.8,wob.x)*0.035);   // panes are never quite flat
  vec3 R=reflect(V,N); float y=R.y, up=smoothstep(0.0,0.035,y-0.05-0.10*fN(vec2(atan(R.x,R.z)*9.0,1.0))-0.05*fN(vec2(atan(R.x,R.z)*31.0,4.0)));
  vec3 skyc=mix(uGHor,uGZen,pow(clamp(y,0.0,1.0),0.55)); vec3 tree=mix(uGGnd*0.55,uGHor*0.62,0.5);
  float sd=max(dot(R,normalize(uGSun)),0.0); skyc+=uGGlow*(pow(sd,6.0)*0.3+pow(sd,60.0)*0.8)*uGVis;
  vec3 refl=mix(tree,skyc,up); refl=pow(max(refl,0.0),vec3(2.2)); refl+=pow(sd,900.0)*vec3(9.0,8.0,6.2)*uGVis;
  float F=0.30+0.70*pow(1.0-abs(dot(N,V)),4.0);
  vec2 room=floor(vec2(vGL.x/9.0,vGL.z/12.2)+0.5); float lit=0.45+0.75*fH(room+floor(vGP.y/9.0)*3.0);
  float g=clamp(uGNight/0.6,0.0,1.0); g*=g;
  vec3 inside=vec3(0.018,0.024,0.030)*(1.0-g)+vec3(1.0,0.56,0.23)*lit*g*(0.85+0.25*fN(vec2((vGP.x+vGP.z)*1.3,vGP.y*0.9)));
  float a=gl_FragColor.a; gl_FragColor.rgb=mix(mix(inside,refl,F*(1.0-0.75*g)),mix(gl_FragColor.rgb,refl,F),step(a,0.5)); }`;
if(SKY&&RP.glassMats) RP.glassMats.forEach((m,i)=>chain(m,sh=>{ Object.assign(sh.uniforms,{uGHor:SKY.uHor,uGZen:SKY.uZen,uGGnd:SKY.uGnd,uGGlow:SKY.uGlow,uGSun:SKY.uSun,uGVis:SKY.uSunVis,uGNight:NIGHT,uGInv:uLInv});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGN,vGL; uniform mat4 uGInv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGP=(modelMatrix*vec4(transformed,1.0)).xyz; vGN=mat3(modelMatrix)*normal; vGL=(uGInv*vec4(vGP,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGN,vGL; uniform vec3 uGHor,uGZen,uGGnd,uGGlow,uGSun; uniform float uGVis,uGNight;\n'+NOISE)
      .replace('#include <tonemapping_fragment>',GL+'\n#include <tonemapping_fragment>'); },'glass'+i));
RP.requestRender();
});

})();
/* ===== x/interior.js ===== */
;(function(){
/* 12/24/26 Inside the house: finished, empty rooms ready for furniture.
   From Hinksy: wood floors in every room; tile in the kitchen that runs through the hall into the bathroom and up to the basement
   door, stopping at the dining and living rooms; a small tile patch inside the front door, as wide as the staircase;
   polished marble look vinyl in the upstairs bathroom.
   From the listing floor plan: kitchen layout, bathroom fixtures, stairs, doors and closets, at their drawn spots and sizes.
   From photos (inspection report 10/2026, Hinksy's 12/10/26 photos, the listing), 12/25/26: honey oak kitchen with speckled laminate, the
   range, gray white tile with dark grout, stained six panel doors and trim, louvered closets, hall, living room, primary bedroom, stair
   hall and bathroom wall colors, the downstairs bath's wainscot and wallpaper, ceiling beams, fireplace and stained stairs.
   Estimates: dining room and the two smaller bedrooms' walls (taken as off white), where the baseboard heaters run, trim widths, fridge,
   dishwasher and microwave finish, louvers on the closets not in a photo.
   To furnish a room, add boxes to F1 or F2 below with put(). Coordinates are house feet: u north, v toward the road, y up. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, NIGHT=X&&X.U?X.U.night:{value:0}, {wallMat1,wallMat2,wall2}=RP.interior;

// ---------- light ----------
// The page has one sun and one sky and no lamps, so indoor surfaces get a little bounce light: daylight by day, lamps at night.
const uFill={value:new THREE.Color()}, DAY=new THREE.Color(0.40,0.395,0.38), LAMP=new THREE.Color(0.80,0.62,0.42); let lastN=-1;
RPX.onFrame(()=>{ const k=Math.min(1,NIGHT.value/0.6); if(Math.abs(k-lastN)<0.01) return; lastN=k; uFill.value.copy(DAY).lerp(LAMP,k); });
uFill.value.copy(DAY);
function patch(m,tag,frag,shine=''){ const prev=m.onBeforeCompile, pk=m.customProgramCacheKey;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r); Object.assign(sh.uniforms,{uFill,uInv1,uInv2,uRC,uPaper});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIW=(modelMatrix*vec4(transformed,1.0)).xyz; vIN=mat3(modelMatrix)*normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN; uniform vec3 uFill; uniform mat4 uInv1,uInv2; uniform vec3 uRC[8]; uniform sampler2D uPaper; float fillK=1.0;');
    if(frag) f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+frag);
    const add='outgoingLight+=diffuseColor.rgb*uFill*fillK;\n', end=/#include <opaque_fragment>|gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);/;
    sh.fragmentShader=f.replace(end,s=>add+shine+s); };
  const own=pk&&pk!==THREE.Material.prototype.customProgramCacheKey?pk.bind(m):null;
  m.customProgramCacheKey=()=>(own?own():'')+'|in'+tag; m.needsUpdate=true; return m; }
const uInv1={value:new THREE.Matrix4()}, uInv2={value:new THREE.Matrix4()};
RPX.onFrame(()=>{ uInv1.value.copy(RP.f1.matrixWorld).invert(); uInv2.value.copy(RP.f2.matrixWorld).invert(); });

// ---------- textures, drawn here so nothing extra has to load ----------
function canvasTex(px,ft,draw){ const c=document.createElement('canvas'); c.width=c.height=px; draw(c.getContext('2d'),px); const t=new THREE.CanvasTexture(c);
  t.encoding=THREE.sRGBEncoding; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1/ft,1/ft); t.anisotropy=Math.min(8,RP.renderer.capabilities.getMaxAnisotropy()); return t; }
let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
// 2 1/4 in. oak strips, 32 to a 6 ft tile
const woodTex=canvasTex(1024,6,(g,S)=>{ const n=32, h=S/n;
  for(let r=0;r<n;r++){ let x=-rnd()*S*0.5; const x0=x, joints=[]; while(x<S){ joints.push(x); x+=S*(0.32+rnd()*0.4); }
    joints.forEach((a,i)=>{ const b=i+1<joints.length?joints[i+1]:S+x0, l=46+rnd()*12, hu=24+rnd()*7, y=r*h;
      const plank=ox=>{ g.save(); g.beginPath(); g.rect(a+ox,y,b-a,h); g.clip(); g.fillStyle=`hsl(${hu} 50% ${l}%)`; g.fillRect(a+ox,y,b-a,h);
        for(let k=0;k<9;k++){ const yy=y+gr[k]*h; g.strokeStyle=`hsl(${hu-4} 46% ${l-9-ga[k]*8}% / ${0.18+ga[k]*0.3})`; g.lineWidth=0.6+ga[k]*1.6; g.beginPath(); g.moveTo(a+ox,yy); g.bezierCurveTo(a+ox+(b-a)*0.3,yy+(ga[k]-0.5)*8,a+ox+(b-a)*0.7,yy-(ga[k]-0.5)*8,b+ox,yy); g.stroke(); }
        g.fillStyle='rgb(50 28 12 / .55)'; g.fillRect(a+ox,y,1.4,h); g.restore(); };
      const gr=[], ga=[]; for(let k=0;k<9;k++){ gr.push(rnd()); ga.push(rnd()); } plank(0); if(a<0) plank(S); if(b>S) plank(-S); });
    g.fillStyle='rgb(50 28 12 / .5)'; g.fillRect(0,r*h,S,1.3); } });
// 12 in. tile, 4 to a side: gray white with dark brown grout
const tileTex=canvasTex(1024,4,(g,S)=>{ const n=4, h=S/n; g.fillStyle='#2e2723'; g.fillRect(0,0,S,S);
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const l=80+rnd()*4; g.fillStyle=`hsl(220 7% ${l}%)`; g.fillRect(i*h+3,j*h+3,h-6,h-6);
    g.save(); g.beginPath(); g.rect(i*h+3,j*h+3,h-6,h-6); g.clip();
    for(let k=0;k<26;k++){ const x=i*h+rnd()*h, y=j*h+rnd()*h, r=14+rnd()*52, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${210+rnd()*20} 6% ${l+(rnd()-0.6)*9}% / .3)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
    g.restore(); g.fillStyle='rgb(255 255 255 / .35)'; g.fillRect(i*h+3,j*h+3,h-6,2); g.fillRect(i*h+3,j*h+3,2,h-6); } });
const brickTex=canvasTex(512,2.667,(g,S)=>{ g.fillStyle='#a79c8f'; g.fillRect(0,0,S,S); const rows=12, h=S/rows, w=S/4;
  for(let r=0;r<rows;r++) for(let i=-1;i<4;i++){ const a=[rnd(),rnd()], x=i*w+(r%2)*w/2, d=ox=>{ g.fillStyle=a[1]<0.62?`hsl(${8+a[0]*8} ${34+a[1]*14}% ${32+a[0]*13}%)`:a[1]<0.86?`hsl(${18+a[0]*8} 26% ${50+a[0]*12}%)`:`hsl(${28+a[0]*8} 20% ${66+a[0]*9}%)`; g.fillRect(x+ox+2.5,r*h+2.5,w-5,h-5); }; if(i===-1&&!(r%2)) continue; if(i===-1) continue; d(0); if(x+w>S) d(-S); } });
const boardTex=canvasTex(512,2,(g,S)=>{ for(let i=0;i<4;i++){ const l=55+rnd()*4; g.fillStyle=`hsl(200 5% ${l}%)`; g.fillRect(0,i*S/4,S,S/4); g.fillStyle='rgb(30 34 36 / .7)'; g.fillRect(0,i*S/4,S,4); } });
// sheet vinyl printed as white marble, 8 ft to a side so the bathroom never shows a repeat
const marbleTex=canvasTex(1024,8,(g,S)=>{ g.fillStyle='#eeedea'; g.fillRect(0,0,S,S);
  for(let k=0;k<70;k++){ const x=rnd()*S, y=rnd()*S, r=50+rnd()*150, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${210+rnd()*20} 5% ${rnd()<0.5?80:97}% / .28)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
  // a vein wanders, thins out and sometimes forks; a wide faint pass under a thin dark one gives it depth
  const vein=(x,y,dir,len,w,a)=>{ let d=dir; for(let i=0;i<len;i++){ d+=(rnd()-0.5)*0.75+(dir-d)*0.14; const st=7+rnd()*9, nx=x+Math.cos(d)*st, ny=y+Math.sin(d)*st, f=1-i/len*0.75;
      [[9,0.07],[3.6,0.16],[1,0.6]].forEach(([m,o])=>{ g.strokeStyle=`rgb(98 102 110 / ${o*a*f})`; g.lineWidth=w*m*f*(0.7+rnd()*0.6); g.beginPath(); g.moveTo(x,y); g.lineTo(nx,ny); g.stroke(); });
      x=nx; y=ny; if(w>0.9&&rnd()<0.07) vein(x,y,d+(rnd()<0.5?-1:1)*(0.45+rnd()*0.5),len*0.4,w*0.55,a*0.8); } };
  g.lineCap='round'; for(let k=0;k<9;k++) vein(-60+rnd()*S*0.9,-40+k*S/8+rnd()*50,0.75+(rnd()-0.5)*0.35,95,1.1+rnd()*1.1,0.75); for(let k=0;k<22;k++) vein(rnd()*S,rnd()*S,0.75+(rnd()-0.5)*1.5,28,0.6,0.5); });

// wood grain for cabinets, doors and trim, running up the board: fine pores plus the wavy cathedral figure
function grain(hu,sa,li,amt){ return canvasTex(512,2,(g,S)=>{ g.fillStyle=`hsl(${hu} ${sa}% ${li}%)`; g.fillRect(0,0,S,S);
  for(let k=0;k<26;k++){ const x=rnd()*S, w=10+rnd()*40; g.fillStyle=`hsl(${hu-3+rnd()*6} ${sa}% ${li+(rnd()-0.5)*amt}% / .35)`; [0,-S,S].forEach(o=>g.fillRect(x+o,0,w,S)); }
  for(let k=0;k<150;k++){ const x=rnd()*S, a=2+rnd()*7, f=1+Math.floor(rnd()*2), ph=rnd()*6.28, dk=li-amt*(0.5+rnd()*0.7); g.strokeStyle=`hsl(${hu-5} ${sa+4}% ${dk}% / ${0.15+rnd()*0.35})`; g.lineWidth=0.5+rnd()*1.5;
    [0,-S,S].forEach(o=>{ g.beginPath(); for(let y=0;y<=S;y+=16){ const xx=x+o+a*Math.sin(y/S*6.2832*f+ph); y?g.lineTo(xx,y):g.moveTo(xx,y); } g.stroke(); }); } }); }
const oakTex=grain(28,50,44,15), stainTex=grain(18,40,31,10), stairTex=grain(16,46,32,9);
// louvered closet doors: a slat every 2 in. with its own shadow
const louvTex=canvasTex(256,1.333,(g,S)=>{ const n=8, h=S/n; for(let i=0;i<n;i++){ const q=g.createLinearGradient(0,i*h,0,(i+1)*h); q.addColorStop(0,'hsl(20 46% 37%)'); q.addColorStop(0.55,'hsl(18 46% 29%)'); q.addColorStop(0.8,'hsl(15 50% 15%)'); q.addColorStop(1,'hsl(15 50% 9%)'); g.fillStyle=q; g.fillRect(0,i*h,S,h+1); } });
// speckled laminate counter
const lamTex=canvasTex(512,1.5,(g,S)=>{ g.fillStyle='#d3cfc8'; g.fillRect(0,0,S,S); for(let k=0;k<15000;k++){ const v=rnd(); g.fillStyle=v<0.45?`rgb(120 113 104 / ${0.25+rnd()*0.4})`:v<0.6?'rgb(84 76 68 / .45)':'rgb(250 249 246 / .6)'; const w=0.8+rnd()*1.6; g.fillRect(rnd()*S,rnd()*S,w,w); } });
// downstairs bath wallpaper: cream with trailing magnolias
const paperTex=canvasTex(1024,2.5,(g,S)=>{ g.fillStyle='#ece4cf'; g.fillRect(0,0,S,S); const at=(x,y,d)=>{ [-S,0,S].forEach(a=>[-S,0,S].forEach(b=>{ if(x+a>-150&&x+a<S+150&&y+b>-150&&y+b<S+150){ g.save(); g.translate(x+a,y+b); d(); g.restore(); } })); };
  const petal=(an,l,w,c)=>{ g.save(); g.rotate(an); g.fillStyle=c; g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(l*0.35,-w,l*0.8,-w*0.8,l,0); g.bezierCurveTo(l*0.8,w*0.8,l*0.35,w,0,0); g.fill(); g.restore(); };
  for(let i=0;i<6;i++) for(let j=0;j<6;j++){ const x=(i+(j%2)*0.5+0.12+rnd()*0.3)*S/6, y=(j+0.2+rnd()*0.4)*S/6, t=rnd()*6.28, sd=[...Array(16)].map(rnd);
    at(x,y,()=>{ g.rotate(t); g.strokeStyle='rgb(110 104 78 / .7)'; g.lineWidth=3; g.beginPath(); g.moveTo(-95,14); g.quadraticCurveTo(-20,-22,88,8); g.stroke();
      for(let k=0;k<8;k++) petal(k*0.8+sd[k]*0.6,52+sd[k+8]*26,13+sd[k]*5,`hsl(${88+sd[k]*22} ${16+sd[k+8]*10}% ${34+sd[k]*17}% / .9)`);
      for(let k=0;k<5;k++) petal(k*1.257+sd[k],32+sd[k+4]*8,14,`hsl(${42+sd[k]*8} 52% ${76+sd[k+5]*10}%)`); g.fillStyle='#b99a4e'; g.beginPath(); g.arc(0,0,6,0,7); g.fill(); petal(2.5+sd[1],74,8,'hsl(330 12% 58% / .7)'); }); } });

// ---------- walls: each room's own color, baseboard and, in the downstairs bath, wainscot and wallpaper ----------
// uRC: 0 off white (living, dining, small bedrooms), 1 kitchen, 2 hall cream, 3 stained baseboard, 4 primary bedroom yellow, 5 upstairs bath yellow, 6 stair hall green, 7 white woodwork
const uRC={value:[0xeee9e2,0xefe9da,0xefe5c6,0x6e4630,0xefe4bd,0xecd98f,0xccd0b4,0xf4f2ea].map(c=>new THREE.Color(c))}, uPaper={value:paperTex};
// The outer third of an outside wall is siding, not paint: the walls are built in pieces, and a bright inside color there showed as cracks from the yard.
const WALL=(inv,rooms,front)=>`{ vec3 q=(${inv}*vec4(vIW,1.0)).xyz, nn=normalize(mat3(${inv})*vIN); if(q.x<0.3||q.x>37.68||q.z<0.3||q.z>${front}){ fillK=0.0; diffuseColor.rgb=uRC[7]; } else if(abs(nn.y)<0.5){ vec2 r=q.xz+nn.xz*0.25; float h=q.y, s=abs(nn.x)>0.5?q.z:q.x; vec3 c=uRC[0], bb=uRC[3]; bool wains=false;
  ${rooms}
  if(wains){ if(h<4.02){ float t=abs(fract(s/1.15)-0.5)*1.15; c=uRC[7]*(1.0-0.26*smoothstep(0.02,0.0,abs(t-0.13)))*(1.0-0.3*smoothstep(3.72,3.84,h)*step(h,3.84)); } else c=texture2D(uPaper,vec2(s,h)/2.5).rgb; bb=uRC[7]; }
  diffuseColor.rgb=c; if(h>-0.05&&h<0.46) diffuseColor.rgb=bb*mix(1.0,0.6,smoothstep(0.425,0.45,h))*mix(0.7,1.0,smoothstep(0.03,0.06,h)); } }`;
const R1=`if(r.y<12.14&&r.x<15.66) c=uRC[1]; else if(r.y<8.78&&r.x>15.66&&r.x<23.68) wains=true; else if(r.y<12.14&&r.x>15.66&&r.x<23.68) c=uRC[2];`;
const R2=`if(r.x>23.7&&r.x<27.8&&r.y<8.4) c=uRC[5]; else if(r.x>25.75) c=uRC[4]; else if(r.y>8.35&&r.y<11.95&&r.x>14.0) c=uRC[6];`;
patch(wallMat1,'w1',WALL('uInv1',R1,'24.04')); patch(wallMat2,'w2',WALL('uInv2',R2,'20.93')); patch(wall2,'w2c',WALL('uInv2',R2,'20.93'));

// ---------- materials ----------
const std=(tag,o)=>{ const m=patch(new THREE.MeshLambertMaterial(o),tag); m.userData.inside=true; return m; };
// the polish: follow the reflected sight line to the bathroom's back wall and show its window there, pale walls everywhere else
const POLISH=`{ vec3 q=(uInv2*vec4(vIW,1.0)).xyz, e=normalize((uInv2*vec4(vIW-cameraPosition,0.0)).xyz); vec3 rr=vec3(e.x,abs(e.y),e.z);
  float t=(0.45-q.z)/min(rr.z,-0.001); vec2 w=q.xy+rr.xy*t; float b=0.05+t*0.02;
  float win=step(rr.z,-0.001)*smoothstep(24.28-b,24.28+b,w.x)*smoothstep(26.83+b,26.83-b,w.x)*smoothstep(2.6-b,2.6+b,w.y)*smoothstep(6.8+b,6.8-b,w.y)*(1.0-0.5*smoothstep(0.1+b,0.1,abs(w.y-4.7)));
  float day=smoothstep(0.16,0.0,uFill.r-uFill.b), fr=0.17+0.6*pow(1.0-clamp(-e.y,0.0,1.0),4.0);
  outgoingLight=mix(outgoingLight,mix(uFill*1.5,mix(vec3(0.02,0.025,0.04),vec3(0.95,1.0,1.06),day),win),fr); }
`;
const M={marble:patch(new THREE.MeshLambertMaterial({map:marbleTex}),'mb','',POLISH),wood:std('wd',{map:woodTex}),tile:std('tl',{map:tileTex}),brick:std('bk',{map:brickTex}),board:std('bd',{map:boardTex}),ceil:std('p',{color:0xf6f3ec}),
  white:std('p',{color:0xf7f6f1}),cab:std('ok',{map:oakTex}),groove:std('p',{color:0x5b3414}),groove2:std('p',{color:0x3a2014}),stain:std('st',{map:stainTex}),stair:std('sr',{map:stairTex}),louv:std('lv',{map:louvTex}),lam:std('lm',{map:lamTex}),edge:std('p',{color:0xa9a79f}),shade:std('p',{color:0xe3dfd6}),brass:std('p',{color:0xb08d4a}),mirror:std('p',{color:0xd3dcde}),chrome:std('p',{color:0xd4d8da}),live:std('p',{color:0xeee9e2}),bed:std('p',{color:0xefe4bd}),lamp:std('p',{color:0xfff3da}),vinyl:new THREE.MeshLambertMaterial({color:0xf6f7f5}),toe:std('p',{color:0x3b3a37}),steel:std('p',{color:0xb9bdc0}),black:std('p',{color:0x1e2022}),
  knob:std('p',{color:0x8d8a84}),stone:std('p',{color:0x4d5356}),por:std('p',{color:0xfcfcfa}),glass:new THREE.MeshLambertMaterial({color:0xcfe3ea,transparent:true,opacity:0.22,depthWrite:false})};

// ---------- builder: boxes gather by material and become one mesh each, so the whole interior is a couple dozen draw calls ----------
function level(parent){ const G=new THREE.Group(); G.userData.interior=true; parent.add(G); const bags=new Map();
  const bag=(m,ghost)=>{ const k=m.uuid+(ghost?'g':''); if(!bags.has(k)) bags.set(k,{m,ghost,p:[],n:[],t:[]}); return bags.get(k); };
  return {G,
    // solid box; ghost: you can walk through it (doors you pass, stairs that move you to the next floor)
    put(m,u0,u1,v0,v1,y0,y1,ghost){ const g=new THREE.BoxGeometry(Math.abs(u1-u0),y1-y0,Math.abs(v1-v0)).toNonIndexed(), P=g.attributes.position, N=g.attributes.normal, b=bag(m,ghost), cu=(u0+u1)/2, cy=(y0+y1)/2, cv=(v0+v1)/2;
      for(let i=0;i<P.count;i++){ const x=P.getX(i)+cu, y=P.getY(i)+cy, z=P.getZ(i)+cv, nx=N.getX(i), ny=N.getY(i); b.p.push(x,y,z); b.n.push(nx,ny,N.getZ(i)); if(Math.abs(ny)>0.5) b.t.push(x,z); else if(Math.abs(nx)>0.5) b.t.push(z,y); else b.t.push(x,y); } g.dispose(); },
    // a round part (knobs, lamps, faucets): r0 at the bottom, r1 at the top, standing on y or lying along u or v
    round(m,u,y,v,r0,r1,h,ax,ghost=true){ const g=new THREE.CylinderGeometry(r1,r0,h,16).toNonIndexed(); if(ax==='u') g.rotateZ(Math.PI/2); if(ax==='v') g.rotateX(Math.PI/2); const P=g.attributes.position, N=g.attributes.normal, b=bag(m,ghost);
      for(let i=0;i<P.count;i++){ b.p.push(P.getX(i)+u,P.getY(i)+y,P.getZ(i)+v); b.n.push(N.getX(i),N.getY(i),N.getZ(i)); b.t.push(P.getX(i)+P.getZ(i),P.getY(i)); } g.dispose(); },
    // flat finish facing up (floor) or down (ceiling, so it never hides a room from above). Not solid: the slabs carry you.
    flat(m,u0,u1,v0,v1,y,down){ const g=new THREE.PlaneGeometry(u1-u0,v1-v0); g.rotateX(down?Math.PI/2:-Math.PI/2); g.translate((u0+u1)/2,y,(v0+v1)/2);
      const P=g.attributes.position, T=g.attributes.uv; for(let i=0;i<P.count;i++) T.setXY(i,P.getX(i),P.getZ(i)); const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.userData.noEdge=true; G.add(o); return o; },
    // a handrail: a box stretched from a to b, each [u,y,v]
    beam(m,a,b,h,w){ const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), g=new THREE.BoxGeometry(d.length(),h,w), o=new THREE.Mesh(g,m); o.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),d.clone().normalize()); o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); o.castShadow=o.receiveShadow=true; o.userData.noEdge=o.userData.noWalk=true; o.raycast=()=>{}; G.add(o); },
    build(){ bags.forEach(b=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.t,2));
      const o=new THREE.Mesh(g,b.m); o.castShadow=!b.m.transparent; o.receiveShadow=true; o.userData.noEdge=true; o.userData.noWalk=!!b.ghost; if(b.ghost||b.m.transparent) o.raycast=()=>{}; G.add(o); }); bags.clear(); } }; }
const F1=level(RP.f1), F2=level(RP.f2);
// the floor plan drawings stood in for floors until now
[RP.f1,RP.f2].forEach(f=>f.children.forEach(o=>{ if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.material.map) o.visible=false; }));

// a doorway in an inside wall: the wall above it, casing on both sides, and what hangs in it
// along 'u' or 'v'; a..b is the opening, c0..c1 the wall's thickness. kind: open, door (closed), slide (two sliding panels)
function doorway(F,wall,trim,ax,a,b,c0,c1,kind,ghost){ const H=6.8, W=0.26, e=0.045, put=(m,x0,x1,z0,z1,y0,y1,g)=>ax==='u'?F.put(m,x0,x1,z0,z1,y0,y1,g):F.put(m,z0,z1,x0,x1,y0,y1,g), mid=(c0+c1)/2;
  put(wall,a-0.03,b+0.03,c0+0.004,c1-0.004,H,8);
  [[a-W,a+0.03],[b-0.03,b+W]].forEach(([x0,x1])=>put(trim,x0,x1,c0-e,c1+e,0,H+W,true)); put(trim,a,b,c0-e,c1+e,H-0.03,H+W,true);
  const leaf=(x0,x1,z,g)=>{ put(trim,x0,x1,z-0.06,z+0.06,0.05,H-0.05,g); const w=x1-x0, n=w>1.9?2:1, pw=(w-0.35*(n+1))/n;   // six panels: a dark groove around each raised field
    for(let i=0;i<n;i++) [[0.75,2.75],[3.35,5.45],[5.8,6.4]].forEach(([y0,y1])=>{ const p0=x0+0.35+i*(pw+0.35); put(M.groove2,p0-0.03,p0+pw+0.03,z-0.064,z+0.064,y0-0.03,y1+0.03,true); put(trim,p0+0.03,p0+pw-0.03,z-0.085,z+0.085,y0+0.03,y1-0.03,g); }); };
  const louver=(x0,x1,z,g)=>{ put(trim,x0,x1,z-0.05,z+0.05,0.05,H-0.05,g); [[0.65,2.75],[3.15,6.3]].forEach(([y0,y1])=>put(M.louv,x0+0.32,x1-0.32,z-0.054,z+0.054,y0,y1,true)); };
  const knob=(m,x,z,rr,h)=>ax==='u'?F.round(m,x,3.05,z,rr,rr,h,'v'):F.round(m,z,3.05,x,rr,rr,h,'u');
  if(kind==='door'){ leaf(a+0.05,b-0.05,mid,ghost); knob(M.black,b-0.34,mid,0.1,0.44); knob(M.black,b-0.34,mid,0.14,0.15); }
  if(kind==='slide'){ const m=(a+b)/2; louver(a+0.03,m+0.1,mid-0.07,ghost); louver(m-0.1,b-0.03,mid+0.07,ghost); [a+0.2,b-0.2].forEach((x,i)=>knob(M.por,x,mid+(i?0.07:-0.07),0.07,0.16)); } }
// an outside window from inside: stained casing and stool (oak in the kitchen, white in the bathrooms), white vinyl double hung sashes with
// 3 by 2 grids in each sash, the same grids on the outside, and a baseboard heater below where the room has one
function windows(F,H,sill,uMax,vMax,trimOf,heat){ H.openings.forEach(o=>{ if(o.kind!=='window') return; const au=o.b[0]-o.a[0]>o.b[1]-o.a[1], trim=trimOf(o), W=0.27, d=0.07, T=6.8, a=o.a[au?0:1], b=o.b[au?0:1], low=(au?o.a[1]:o.a[0])<1, max=au?vMax:uMax;
  const q=(m,x0,x1,z0,z1,y0,y1)=>{ const c0=low?z0:max-z1, c1=low?z1:max-z0; au?F.put(m,x0,x1,c0,c1,y0,y1,true):F.put(m,c0,c1,x0,x1,y0,y1,true); };   // z runs from the outside face inward
  [[a-W,a],[b,b+W]].forEach(([x0,x1])=>q(trim,x0,x1,0.47,0.47+d,sill,T+W)); q(trim,a,b,0.47,0.47+d,T,T+W); q(trim,a-W-0.08,b+W+0.08,0.42,0.66,sill-0.1,sill); q(trim,a-W,b+W,0.47,0.47+d,sill-0.38,sill-0.1);
  const n=Math.max(1,Math.round((b-a)/3.3)), my=(sill+T)/2; for(let i=1;i<n;i++){ const x=a+(b-a)*i/n; q(M.white,x-0.19,x+0.19,0.27,0.34,sill,T); }
  q(M.white,a,b,0.27,0.34,my-0.09,my+0.09); q(M.white,a,b,0.27,0.34,sill,sill+0.12); q(M.white,a,b,0.27,0.34,T-0.12,T);
  for(let i=0;i<n;i++){ const x0=a+(b-a)*i/n+(i?0.19:0), x1=a+(b-a)*(i+1)/n-(i<n-1?0.19:0); q(M.white,x0,x0+0.11,0.27,0.34,sill,T); q(M.white,x1-0.11,x1,0.27,0.34,sill,T);
    [[M.white,0.285,0.315],[M.vinyl,0.13,0.17]].forEach(([m,z0,z1])=>{ for(let k=1;k<3;k++){ const x=x0+(x1-x0)*k/3; q(m,x-0.035,x+0.035,z0,z1,sill,T); } [(sill+my)/2,(my+T)/2].forEach(y=>q(m,x0,x1,z0,z1,y-0.035,y+0.035)); }); }
  if(heat(o)){ q(M.white,a-0.9,b+0.9,0.47,0.7,0.12,0.68); q(M.toe,a-0.85,b+0.85,0.7,0.705,0.56,0.6); q(M.toe,a-0.85,b+0.85,0.48,0.66,0.05,0.12); } }); }

// ---------- 1st floor ----------
const Y=0.035, YT=0.055;
F1.flat(M.wood,0.2,37.9,0.2,24.1,Y);
F1.flat(M.tile,0.2,15.75,0.2,12.14,YT); F1.flat(M.tile,15.75,23.7,0.2,12.14,YT);        // kitchen, then the bathroom and the hall to the basement door
F1.flat(M.tile,17.1,23.68,20.3,24.1,YT);                                                   // inside the front door, as wide as the staircase
F1.flat(M.board,-15.9,0,-2.8,12.4,Y);
F1.put(M.stair,8.89,12.28,12.1,12.2,0.03,0.085,true); F1.put(M.stair,23.62,23.74,8.95,12.0,0.03,0.085,true);   // thresholds where tile meets wood
// ceiling, with the stair opening left out
[[0.1,20.42,0.1,24.2],[23.42,37.95,0.1,24.2],[20.42,23.42,0.1,12.2],[20.42,23.42,20.05,24.2]].forEach(r=>F1.flat(M.ceil,...r,7.97,true));
doorway(F1,wallMat1,M.stain,'u',8.889,12.275,12.011,12.275,'open');            // kitchen to dining
doorway(F1,wallMat1,M.stain,'u',13.704,19.259,12.011,12.275,'slide');          // hall closet
doorway(F1,wallMat1,M.stain,'u',20.529,23.333,12.011,12.275,'door',true);      // basement door
doorway(F1,wallMat1,M.stain,'v',8.942,12.011,23.545,23.81,'open');             // hall to living room
doorway(F1,wallMat1,M.stain,'u',19.048,21.376,8.624,8.942,'open');             // bathroom
doorway(F1,wallMat1,M.stain,'v',5.979,8.519,18.307,18.571,'slide');            // linen closet
doorway(F1,wallMat1,M.stain,'u',12.857,16.667,16.772,17.037,'slide');          // dining closet
F1.put(M.stain,19.08,19.2,6.35,8.6,0.05,6.75,true);                             // bathroom door, standing open
const kitchenWin=o=>o.a[1]<1&&o.a[0]<15, bathWin=o=>o.a[1]<1&&o.a[0]>15&&o.a[0]<23;
windows(F1,RP.HS.fp1,3,38.04,24.34,o=>kitchenWin(o)?M.cab:bathWin(o)?M.white:M.stain,o=>!kitchenWin(o));
// sliding door to the porch: one glass panel fixed, one open
{ const u0=0.16,u1=0.36; [[3.97,4.15],[6.95,7.13],[9.93,10.1]].forEach(([a,b])=>F1.put(M.white,u0,u1,a,b,0,6.8,true)); F1.put(M.white,u0,u1,3.97,7.1,0.03,0.3,true); F1.put(M.white,u0,u1,3.97,10.1,6.62,6.82,true); F1.put(M.glass,0.24,0.28,4.1,7.0,0.3,6.65,true); }

// kitchen, laid out as drawn on the floor plan
{ const p=F1.put, B=0.476, Yc=2.9, K=0.3, D=2.42, E=15.608;
  // base cabinets along the back wall and down the east side, with a dark toe kick
  const base=(u0,u1,v0,v1)=>p(M.cab,u0,u1,v0,v1,K,Yc);
  p(M.toe,3.98,15.5,B,D-0.25,0.05,K); p(M.toe,13.8,E,2.4,2.96,0.05,K); p(M.toe,13.8,E,5.55,8.6,0.05,K);
  base(3.98,5.19,B,D-0.06); base(7.2,7.93,B,D-0.06); base(10.07,E,B,D-0.06); p(M.cab,7.93,10.07,B,D-0.06,K,Yc-0.57); p(M.cab,7.93,10.07,2.17,D-0.06,Yc-0.57,Yc); base(13.62,E,D-0.06,2.96); base(13.62,E,5.52,8.6);
  // counters, cut around the sink
  p(M.lam,3.95,7.9,B,D+0.04,Yc,Yc+0.13); p(M.lam,10.1,E,B,D+0.04,Yc,Yc+0.13); p(M.lam,7.9,10.1,B,0.75,Yc,Yc+0.13); p(M.lam,7.9,10.1,2.15,D+0.04,Yc,Yc+0.13);
  p(M.lam,13.5,E,D+0.04,2.96,Yc,Yc+0.13); p(M.lam,13.5,E,5.52,8.66,Yc,Yc+0.13);
  // the same laminate runs up the wall to the uppers, with a dark seam at the counter; black outlet covers
  p(M.lam,3.95,7.1,B,B+0.05,Yc+0.13,4.5); p(M.lam,11.3,E,B,B+0.05,Yc+0.13,4.5); p(M.lam,E-0.05,E,B,8.66,Yc+0.13,4.5);
  p(M.black,3.95,7.1,B,B+0.065,Yc+0.13,Yc+0.15,true); p(M.black,11.3,E,B,B+0.065,Yc+0.13,Yc+0.15,true); p(M.black,E-0.065,E,B,2.99,Yc+0.13,Yc+0.15,true); p(M.black,E-0.065,E,5.49,8.66,Yc+0.13,Yc+0.15,true);
  p(M.groove,7.2,E,D-0.02,D+0.045,Yc-0.015,Yc,true); [[11.95,12.25],[4.6,4.8]].forEach(([a,b])=>p(M.black,a,b,B+0.05,B+0.065,3.6,3.98,true)); p(M.black,E-0.065,E-0.05,6.9,7.2,3.6,3.98,true);
  // two bowl sink under the window, white enamel (Kohler Lakefield)
  [[7.95,8.95],[9.05,10.05]].forEach(([a,b])=>{ p(M.por,a,b,0.75,2.15,Yc-0.55,Yc-0.5); p(M.por,a,a+0.04,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,b-0.04,b,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,a,b,0.75,0.79,Yc-0.5,Yc+0.12); p(M.por,a,b,2.11,2.15,Yc-0.5,Yc+0.12); });
  p(M.por,8.95,9.05,0.75,2.15,Yc-0.1,Yc+0.12); F1.round(M.chrome,9,Yc+0.15,0.6,0.42,0.42,0.03); F1.round(M.chrome,9,Yc+0.4,0.6,0.09,0.06,0.5); p(M.chrome,8.95,9.05,0.56,1.3,Yc+0.6,Yc+0.68,true); F1.round(M.chrome,9,Yc+0.56,1.27,0.05,0.05,0.14); p(M.chrome,8.97,9.03,0.35,0.6,Yc+0.7,Yc+0.75,true);
  [8.45,9.55].forEach(u=>F1.round(M.black,u,Yc-0.49,1.45,0.13,0.13,0.02));
  // doors and drawers: a raised frame per door
  const front=(ax,a,b,c,y0,y1,s)=>{ const q=(m,x0,x1,o0,o1,yy0,yy1)=>{ const z0=c+s*o0, z1=c+s*o1; ax==='u'?p(m,x0,x1,Math.min(z0,z1),Math.max(z0,z1),yy0,yy1,true):p(m,Math.min(z0,z1),Math.max(z0,z1),x0,x1,yy0,yy1,true); };
    const g=0.035, kn=(x,y)=>ax==='u'?F1.round(M.black,x,y,c+s*0.13,0.05,0.05,0.1,'v'):F1.round(M.black,c+s*0.13,y,x,0.05,0.05,0.1,'u');
    if(y1-y0>0.9){ const f=0.21; q(M.cab,a+g,b-g,0,0.04,y0,y1); q(M.groove,a+f-0.02,b-f+0.02,0.04,0.046,y0+f-0.02,y1-f+0.02);   // raised panel door
      q(M.cab,a+g,a+f,0.04,0.075,y0,y1); q(M.cab,b-f,b-g,0.04,0.075,y0,y1); q(M.cab,a+f,b-f,0.04,0.075,y1-f,y1); q(M.cab,a+f,b-f,0.04,0.075,y0,y0+f); q(M.cab,a+f+0.06,b-f-0.06,0.046,0.07,y0+f+0.06,y1-f-0.06);
      kn(b-0.12,y1>4?y0+0.3:y1-0.3); [y0+0.2,y1-0.35].forEach(y=>q(M.black,a+g-0.02,a+g+0.02,0.06,0.09,y,y+0.15)); }
    else { q(M.groove,a+g-0.012,b-g+0.012,0,0.01,y0-0.012,y1+0.012); q(M.cab,a+g,b-g,0,0.055,y0,y1); q(M.cab,a+g+0.05,b-g-0.05,0.055,0.075,y0+0.05,y1-0.05); kn((a+b)/2,(y0+y1)/2); } };
  const run=(ax,a,b,c,s,stack)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++){ const x0=a+(b-a)*i/n, x1=a+(b-a)*(i+1)/n;
    if(i===stack){ [[K+0.05,0.94],[0.99,1.57],[1.62,2.2],[2.26,Yc-0.05]].forEach(([y0,y1])=>front(ax,x0,x1,c,y0,y1,s)); continue; } front(ax,x0,x1,c,K+0.05,2.2,s); front(ax,x0,x1,c,2.26,Yc-0.05,s); } };
  run('u',3.98,5.19,D-0.06,1); run('u',7.22,13.5,D-0.06,1,2);   // drawers just right of the sink
  run('v',5.55,8.58,13.62,-1);
  // uppers from the dashed lines on the plan, kept clear of the window
  const up=(u0,u1,v0,v1,y0)=>p(M.cab,u0,u1,v0,v1,y0,7.1); up(3.98,6.95,B,1.5,4.5); up(11.35,E,B,1.5,4.5); up(14.58,E,1.5,2.96,4.5); up(14.58,E,2.96,5.52,5.9); up(14.58,E,5.52,8.6,4.5); up(0.62,3.95,B,1.5,6.1);
  const ups=(ax,a,b,c,s,y0)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++) front(ax,a+(b-a)*i/n,a+(b-a)*(i+1)/n,c,y0+0.04,7.06,s); };
  ups('u',3.98,6.95,1.5,1,4.5); ups('u',11.35,14.5,1.5,1,4.5); ups('v',5.55,8.58,14.58,-1,4.5); ups('v',2.98,5.5,14.58,-1,5.9); ups('u',0.62,3.95,1.5,1,6.1);
  // fridge, dishwasher and gas range (in the inspection report; finishes are a guess)
  p(M.steel,0.66,3.9,0.6,2.95,0.1,5.75); p(M.black,0.7,3.86,2.95,2.99,0.1,0.2,true); p(M.steel,0.68,3.88,2.98,3.12,0.25,3.95); p(M.steel,0.68,3.88,2.98,3.12,4.0,5.72); p(M.knob,3.55,3.65,3.12,3.24,1.9,3.7,true); p(M.knob,3.55,3.65,3.12,3.24,4.2,5.3,true);
  p(M.steel,5.22,7.17,0.6,2.45,0.3,2.86); p(M.black,5.22,7.17,2.45,2.47,2.5,2.84,true); p(M.knob,5.45,6.95,2.45,2.57,2.34,2.42,true); p(M.toe,5.22,7.17,0.6,2.2,0.05,0.3);
  // Frigidaire Gallery slide-in gas range: controls on the front, five burners, bowed handles, no backguard
  { const f=13.45, hb=(y,r)=>{ F1.round(M.chrome,f-0.17,y,4.24,r,r,1.7,'v'); [[3.22,0.62],[5.26,-0.62]].forEach(([v])=>F1.round(M.chrome,f-0.08,y,v,r*0.9,r*0.9,0.2,'u')); [3.31,5.17].forEach(v=>p(M.chrome,f-0.16,f-0.08,v-0.13,v+0.13,y-r*0.8,y+r*0.8,true)); };
    p(M.black,f+0.04,E,3.02,5.46,0.05,0.14); p(M.steel,f,E,2.99,5.49,0.14,3.0); p(M.steel,f-0.06,f+0.12,2.99,5.49,2.52,3.03); p(M.black,f-0.005,f,3.0,5.48,2.44,2.52,true);
    p(M.black,f-0.03,f,3.05,5.43,0.86,2.18,true); p(M.steel,f-0.03,f,3.0,5.48,2.18,2.44,true); p(M.steel,f-0.03,f,3.0,5.48,0.16,0.82,true); hb(2.3,0.045); hb(0.68,0.04);
    p(M.black,f-0.075,f-0.06,3.84,4.64,2.6,2.95,true); p(M.lamp,f-0.08,f-0.075,4.16,4.36,2.8,2.87,true); for(let i=0;i<2;i++) for(let j=0;j<5;j++) p(M.knob,f-0.08,f-0.075,4.08+j*0.08,4.1+j*0.08,2.66+i*0.06,2.68+i*0.06,true);
    [3.22,3.5,4.84,5.08,5.32].forEach(v=>{ F1.round(M.black,f-0.075,2.78,v,0.115,0.115,0.03,'u'); F1.round(M.chrome,f-0.15,2.78,v,0.085,0.1,0.14,'u'); p(M.steel,f-0.23,f-0.2,v-0.02,v+0.02,2.7,2.86,true); });
    p(M.black,f+0.12,E-0.06,3.0,5.48,3.0,3.05); p(M.black,E-0.27,E-0.06,3.0,5.48,3.05,3.2,true); p(M.black,E-0.3,E-0.06,3.9,4.58,3.2,3.27,true);
    [[14.0,3.42,0.17],[14.85,3.42,0.12],[14.0,5.06,0.2],[14.85,5.06,0.1]].forEach(([u,v,r])=>{ F1.round(M.knob,u,3.065,v,r+0.03,r+0.03,0.03); F1.round(M.toe,u,3.095,v,r,r,0.04); });
    p(M.toe,14.1,14.75,4.15,4.33,3.05,3.11,true);
    [[3.04,3.82],[3.86,4.62],[4.66,5.44]].forEach(([a,b],i)=>{ const u0=f+0.16,u1=E-0.32,m=(a+b)/2,y0=3.14,y1=3.19, g=(...z)=>p(M.toe,...z,y0,y1,true); g(u0,u1,a,a+0.04); g(u0,u1,b-0.04,b); g(u0,u0+0.04,a,b); g(u1-0.04,u1,a,b); g((u0+u1)/2-0.02,(u0+u1)/2+0.02,a,b);
      if(i===1){ g(u0,u1,m-0.09,m-0.06); g(u0,u1,m+0.06,m+0.09); g(u0+0.4,u0+0.43,a,b); g(u1-0.43,u1-0.4,a,b); } else { g(u0,u1,m-0.02,m+0.02); g(u0+0.38,u0+0.41,a,b); g(u1-0.41,u1-0.38,a,b); }
      [[u0+0.02,a+0.02],[u0+0.02,b-0.02],[u1-0.02,a+0.02],[u1-0.02,b-0.02]].forEach(([u,v])=>p(M.toe,u-0.02,u+0.02,v-0.02,v+0.02,3.05,y0,true)); }); }
  // over the range microwave (Frigidaire Gallery, replaced the hood 12/25/26): size, keypad side and stainless finish are a guess until the label is in
  { const f=E-1.25, y0=4.5, y1=5.88; p(M.steel,f,E,2.99,5.49,y0,y1); p(M.steel,f-0.06,f,3.0,4.86,y0+0.03,y1-0.13,true); p(M.black,f-0.075,f-0.06,3.14,4.6,y0+0.15,y1-0.25,true);
    p(M.black,f-0.06,f,4.88,5.48,y0+0.03,y1-0.13,true); p(M.knob,f-0.2,f-0.14,4.68,4.76,y0+0.14,y1-0.24,true); [y0+0.18,y1-0.34].forEach(y=>p(M.knob,f-0.15,f-0.06,4.69,4.75,y,y+0.06,true));
    p(M.steel,f-0.066,f-0.06,4.98,5.38,y1-0.36,y1-0.24,true); for(let i=0;i<4;i++) for(let j=0;j<3;j++) p(M.knob,f-0.066,f-0.06,5.0+j*0.13,5.09+j*0.13,y0+0.16+i*0.17,y0+0.25+i*0.17,true);
    for(let i=0;i<3;i++) p(M.black,f-0.01,f,3.1,5.38,y1-0.1+i*0.03,y1-0.085+i*0.03,true); } }
// bathroom fixtures from the plan
function toilet(F,u0,u1,v0,v1,back){ const m=(v0+v1)/2, n=back>0; F.put(M.por,n?u1-0.65:u0,n?u1:u0+0.65,v0,v1,1.25,2.45); F.put(M.por,n?u0+0.55:u0+0.6,n?u1-0.6:u1-0.55,m-0.4,m+0.4,0.05,1.2); F.put(M.por,n?u0:u0+0.6,n?u1-0.6:u1,m-0.62,m+0.62,1.15,1.38); }
{ const p=F1.put; [[15.9,16.15,0.5,5.42],[18.2,18.45,0.5,5.42],[16.15,18.2,0.5,0.8],[16.15,18.2,5.1,5.42]].forEach(r=>p(M.por,...r,0.05,1.65)); p(M.por,16.15,18.2,0.8,5.1,0.05,0.45);
  p(M.steel,17.1,17.25,0.5,0.95,2.1,2.25,true); p(M.steel,17.12,17.23,0.48,0.85,6.3,6.42,true); p(M.steel,17,17.35,0.75,1.05,6.1,6.3,true);
  toilet(F1,21.15,23.5,1.45,2.75,1);
  // white vanity with false fronts over two door pairs, a drawer between; cultured marble top with an oval bowl
  p(M.white,21.65,23.53,3.35,8.55,0.3,2.7); p(M.toe,21.85,23.53,3.35,8.55,0.05,0.3); p(M.por,21.55,23.53,3.3,8.6,2.7,2.83); p(M.por,23.45,23.53,3.3,8.6,2.83,3.1,true);
  { const fr=(v0,v1,y0,y1,kv)=>{ p(M.edge,21.635,21.65,v0,v1,y0,y1,true); p(M.white,21.6,21.64,v0+0.03,v1-0.03,y0+0.03,y1-0.03,true); if(kv){ F1.round(M.chrome,21.56,y1-y0>0.8?y1-0.3:(y0+y1)/2,kv,0.045,0.045,0.08,'u'); } };
    [[3.42,5.3],[6.6,8.48]].forEach(([a,b])=>{ const m=(a+b)/2; fr(a,b,2.15,2.62); fr(a,m,0.36,2.1,m-0.13); fr(m,b,0.36,2.1,m+0.13); }); fr(5.4,6.5,2.15,2.62,5.95); fr(5.4,6.5,0.36,2.1,6.3); }
  for(let k=0;k<3;k++){ F1.round(M.shade,22.5,2.834+k*0.001,4.7,0.62-k*0.16,0.62-k*0.16,0.004); } F1.round(M.chrome,22.5,2.84,4.7,0.06,0.06,0.006);
  F1.round(M.chrome,23.2,2.98,4.7,0.07,0.05,0.3); p(M.chrome,22.85,23.2,4.66,4.74,3.05,3.11,true); [4.35,5.05].forEach(v=>F1.round(M.chrome,23.2,2.92,v,0.09,0.07,0.18));
  p(M.mirror,23.49,23.53,3.6,7.9,4.12,6.35,true);
  p(M.chrome,23.4,23.53,5.0,7.0,6.62,6.78,true); [5.3,6.0,6.7].forEach(v=>{ F1.round(M.chrome,23.3,6.74,v,0.03,0.03,0.3,'u'); F1.round(M.lamp,23.15,6.55,v,0.24,0.1,0.42); });
  [[15.9,23.53,0.47,0.55],[23.46,23.54,0.5,8.6],[15.85,15.93,5.5,8.6]].forEach(r=>p(M.white,...r,3.96,4.1,true));                 // chair rail on top of the wainscot
  p(M.por,15.75,15.9,0.5,5.42,1.65,6.6,true); p(M.por,15.9,18.45,0.47,0.5,1.65,6.6,true);                                              // fiberglass surround
  // blinds in the window, half open
  for(let y=3.15;y<6.75;y+=0.17) p(M.white,18.5,21.5,0.36,0.44,y,y+0.03,true); }
// hall wall by the bathroom: thermostat, black switch plate and the door chime
{ const p=F1.put; p(M.white,22.55,22.95,8.945,9.03,4.85,5.2,true); p(M.toe,22.6,22.78,9.03,9.035,4.98,5.14,true); p(M.black,23.05,23.3,8.945,8.965,4.45,4.85,true); p(M.por,22.2,22.5,8.945,9.12,6.45,7.35,true); }
// living room: exposed beams running to the fireplace wall and a thin wood strip where wall meets ceiling (two beams in the photo, the third by spacing)
{ const p=F1.put; [7.75,13.1,18.45].forEach(v=>{ p(M.stain,23.82,37.6,v-0.27,v+0.27,7.42,7.97,true); p(M.stain,23.82,37.6,v-0.31,v+0.31,7.88,7.97,true); });
  [[23.81,37.6,0.47,0.53],[23.81,37.6,23.82,23.88],[37.52,37.58,0.5,9.6],[37.52,37.58,15.0,23.85],[23.81,23.87,0.5,23.85]].forEach(r=>p(M.stain,...r,7.82,7.97,true)); }
// fireplace: brick face up to a stained mantel, white wall above, raised brick hearth with a slate top
{ const p=F1.put, x0=37.3, x1=38.2, h=0.72; p(M.brick,x0,x1,9.65,10.75,0.05,4.3); p(M.brick,x0,x1,13.85,14.95,0.05,4.3); p(M.brick,x0,x1,10.75,13.85,3.25,4.3); p(M.black,37.95,x1,10.75,13.85,0.05,3.25); p(M.black,37.36,37.97,10.72,10.77,h,3.25,true); p(M.black,37.36,37.97,13.83,13.88,h,3.25,true);
  p(M.brick,35.95,x0,9.65,14.95,0.05,h-0.1); p(M.stone,35.88,37.95,9.6,15.0,h-0.1,h); p(M.live,x0+0.05,x1,9.65,14.95,4.5,7.97); p(M.stain,36.8,x0+0.06,9.4,15.2,4.36,4.52); p(M.stain,36.98,x0+0.02,9.5,15.1,4.22,4.36);
  p(M.toe,37.45,37.9,11.5,13.1,h+0.12,h+0.18,true); for(let v=11.55;v<13.1;v+=0.25) p(M.toe,37.42,37.88,v,v+0.04,h,h+0.3,true); }
// stairs up from the front entry: 4 steps, a landing, 6 more. You still ride them the way you did: walk in and you are upstairs.
{ const p=F1.put, R=0.75, tread=(u0,u1,v0,v1,y)=>{ p(M.stair,u0,u1,v0,v1,0.05,y-0.1,true); p(M.stair,u0-0.07,u1+0.04,v0-0.02,v1+0.07,y-0.1,y,true); };
  for(let i=0;i<4;i++) tread(17.12+0.8*i,17.92+0.8*i,17.06,20.2,R*(i+1));
  tread(20.32,23.52,17.1,20.2,R*5);
  for(let j=1;j<=6;j++){ const v1=17.1-0.84*(j-1), v0=v1-0.84, y=R*(5+j); p(M.stair,20.45,23.5,v0,v1,y-R-0.1,y-0.1,true); p(M.stair,20.45,23.5,v0,v1+0.08,y-0.1,y,true); }
  // railing on the open side
  const post=(u,y0,y1)=>p(M.stain,u-0.15,u+0.15,19.98,20.28,y0,y1,true); post(17.3,0.05,4.0); post(20.5,3.75,7.0); post(23.3,3.75,7.0);
  for(let i=0;i<4;i++) for(const k of [0.25,0.75]){ const u=17.12+0.8*(i+k); if(u<17.6) continue; p(M.stain,u-0.05,u+0.05,20.08,20.18,R*(i+1),3.0+(u-17.3)*0.9375+0.05,true); }
  F1.beam(M.stair,[17.3,3.15,20.13],[20.5,6.15,20.13],0.17,0.2);
  for(let u=20.95;u<23.2;u+=0.42) p(M.stain,u-0.05,u+0.05,20.08,20.18,3.75,6.6,true); p(M.stair,20.5,23.4,20.03,20.23,6.6,6.75,true); }

// wall rail beside the upper run, in two parts so it splits with the floors
F1.beam(M.stair,[23.3,6.75,17.1],[23.3,7.9,15.82],0.16,0.16); F2.beam(M.stair,[23.3,-1.1,15.82],[23.3,2.25,12.1],0.16,0.16);

// ---------- 2nd floor ----------
[[0.2,2.4,2.9,21.1],[2.4,20.45,0.2,21.1],[23.42,35.6,0.2,21.1],[35.6,37.8,2.9,21.1],[20.45,23.42,0.2,12.1]].forEach(r=>F2.flat(M.wood,...r,Y));
F2.flat(M.marble,23.85,27.8,0.2,8.3,YT); F2.put(M.steel,27.74,27.86,0.72,3.02,0.03,0.075,true);   // bathroom, with a metal strip where it meets the wood
[[0.2,2.6,2.9,21.1],[2.6,35.4,0.2,21.1],[35.4,37.8,2.9,21.1]].forEach(r=>F2.flat(M.ceil,...r,7.3,true));
doorway(F2,wall2,M.stain,'u',15.0,17.662,8.201,8.525,'open');
doorway(F2,wall2,M.stain,'u',14.784,17.41,11.763,12.05,'open');
doorway(F2,wall2,M.stain,'u',18.129,19.928,11.763,12.05,'door');
doorway(F2,wall2,M.stain,'v',8.669,11.439,25.827,26.115,'open');
doorway(F2,wall2,M.stain,'v',0.719,3.022,27.662,27.95,'open');
doorway(F2,wall2,M.stain,'v',2.086,7.302,20.863,21.151,'slide');
doorway(F2,wall2,M.stain,'v',14.964,20.18,17.626,17.95,'slide');
doorway(F2,wall2,M.stain,'v',14.029,19.245,25.396,25.719,'slide');
windows(F2,RP.HS.fp2,2.6,37.95,21.22,()=>M.stain,o=>!(o.a[1]<1&&o.a[0]>23&&o.a[0]<28));
toilet(F2,24.02,26.3,0.85,2.1,-1);
{ const p=F2.put; p(M.white,24.02,25.85,2.7,4.6,0.05,2.65); p(M.por,24.0,25.95,2.62,4.68,2.65,2.78); p(M.knob,24.5,25.5,3.1,4.2,2.78,2.8); F2.round(M.chrome,24.2,2.95,3.65,0.07,0.05,0.34); p(M.chrome,24.2,24.6,3.61,3.69,3.05,3.12,true); p(M.mirror,24.01,24.04,2.8,4.5,3.5,6.0,true);
  p(M.por,24.84,27.64,5.3,8.18,0.05,0.4); p(M.glass,24.84,27.64,5.3,5.36,0.4,6.2,true);
  // white surround, yellow wall above it, chrome framed sliding doors, hand shower
  p(M.por,24.7,27.7,8.1,8.21,0.4,6.0,true); p(M.por,27.58,27.68,5.36,8.2,0.4,6.0,true); p(M.por,24.76,24.88,5.36,8.2,0.4,6.0,true);
  p(M.chrome,24.84,27.64,5.26,5.4,6.1,6.24,true); p(M.chrome,24.84,27.64,5.26,5.4,0.4,0.48,true); [24.84,26.18,27.58].forEach(u=>p(M.chrome,u,u+0.06,5.28,5.38,0.45,6.15,true)); p(M.chrome,25.1,26.0,5.22,5.26,3.2,3.26,true);
  F2.round(M.chrome,27.45,6.35,6.9,0.04,0.04,0.4,'u'); F2.round(M.chrome,27.2,6.25,6.9,0.16,0.08,0.12); p(M.chrome,27.42,27.45,6.94,6.98,3.6,6.3,true); F2.round(M.chrome,27.58,3.6,6.9,0.18,0.18,0.06,'u');
  F2.round(M.black,26.2,7.22,6.8,0.18,0.2,0.16); F2.round(M.lamp,26.2,6.95,6.8,0.13,0.13,0.4); }
// primary bedroom: the white ceiling fan with a brass hub in the listing photo
{ const u=31.8, v=10.6; F2.round(M.white,u,7.1,v,0.12,0.25,0.4); F2.round(M.brass,u,6.72,v,0.3,0.36,0.3); F2.round(M.lamp,u,6.42,v,0.2,0.3,0.28); for(let k=0;k<5;k++){ const a=k*1.2566, g=new THREE.BoxGeometry(1.75,0.03,0.45), o=new THREE.Mesh(g,M.white); g.translate(1.3,0,0); o.rotation.y=a; o.position.set(u,6.78,v); o.castShadow=true; o.userData.noEdge=o.userData.noWalk=true; o.raycast=()=>{}; F2.G.add(o); } }
// the sill on top of the foundation, so no daylight shows between the basement wall and the floor above
[[0.03,38,0.03,0.72],[0.03,38,23.62,24.3],[0.03,0.72,0.72,23.62],[37.32,38,0.72,23.62]].forEach(r=>F1.put(M.white,...r,-1.1,-0.88,true));
F1.build(); F2.build();

// ---------- room names on the floor, for the views from above ----------
const names=[]; function name(F,t,u,v,w){ const c=document.createElement('canvas'); c.width=512; c.height=96; const g=c.getContext('2d'); g.font='600 52px Archivo, system-ui, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#2a2018'; g.fillText(t,256,50);
  const x=new THREE.CanvasTexture(c); x.encoding=THREE.sRGBEncoding; x.anisotropy=4; const geo=new THREE.PlaneGeometry(w,w*96/512); geo.rotateX(-Math.PI/2); const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:x,transparent:true,opacity:0.72,depthWrite:false})); o.position.set(u,0.09,v); o.raycast=()=>{}; o.userData.noEdge=true; o.renderOrder=2; F.G.add(o); names.push(o); }
name(F1,'Kitchen',7.6,7.6,8); name(F1,'Dining',7.6,18.3,8); name(F1,'Living room',30.6,12.2,10); name(F1,'Bath',20.1,3.4,3.6); name(F1,'Porch',-8,4.8,8);
name(F2,'Back bedroom',9,6.6,10); name(F2,'Front bedroom',8.6,16.4,10); name(F2,'Primary bedroom',31.8,11,10); name(F2,'Hall',19.6,10.2,5);
// walking: no names underfoot and no drafting lines on the walls
RPX.onFrame(()=>{ const w=RP.WALKING, open=!w&&(!RP.roof.visible||RP.f2.position.y>9.5); if(open!==names.open){ names.open=open; names.forEach(o=>{ o.visible=open; }); }
  if(w===names.w) return; names.w=w; RP.interior.edges.forEach(m=>{ m.visible=!w; }); if(window.__techEdge) window.__techEdge.visible=!w; });
window.RPInterior={F1,F2,M,level,canvasTex,std,patch};
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});

})();
/* ===== x/basement-finish.js ===== */
;(function(){
/* 12/25/26 Basement surfaces, from Hinksy's 40 photos (12/10/26). The layout stays in main/house/basement.js; this file dresses it:
   dark gray loop carpet, white textured walls over blue gray with a white chair rail and base, drop ceiling with light panels,
   oak bar, white accordion doors, carpeted stair with a wood rail; bare joists, center beam and stained concrete on the utility side.
   Estimates: rail height, ceiling grid and light spots, joist spacing (16 in.). */
RPX.ready(RP=>{ const I=window.RPInterior; if(!I) return;
const THREE=RP.THREE, {level,canvasTex,std,patch,M}=I, BF=RP.BF, W=0.7, FV=23.64, DW=12.65, CY=-1.55, B=level(RP.base), p=B.put;
let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const dots=(g,S,n,f)=>{ for(let k=0;k<n;k++){ const w=f(g); g.fillRect(rnd()*S,rnd()*S,w,w); } };
const carpet=std('cp',{map:canvasTex(512,1.6,(g,S)=>{ g.fillStyle='#4b4947'; g.fillRect(0,0,S,S); dots(g,S,26000,c=>{ const v=rnd(); c.fillStyle=v<0.5?'rgb(27 26 25 / .5)':v<0.9?'rgb(128 126 124 / .4)':'rgb(160 150 140 / .4)'; return 1.5+rnd()*2; }); })});
const plaster=std('pl',{map:canvasTex(512,4,(g,S)=>{ g.fillStyle='#e6e1df'; g.fillRect(0,0,S,S); g.lineCap='round'; for(let k=0;k<900;k++){ const x=rnd()*S, y=rnd()*S, a=rnd()*6.28; g.strokeStyle=rnd()<0.5?'rgb(255 255 255 / .22)':'rgb(176 166 166 / .16)'; g.lineWidth=3+rnd()*8; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*24,y+Math.sin(a)*24); g.stroke(); } })});
const tile=std('dc',{map:canvasTex(1024,4,(g,S)=>{ g.fillStyle='#dcd9d1'; g.fillRect(0,0,S,S); dots(g,S,2600,c=>{ c.fillStyle='rgb(92 88 80 / .5)'; return 1.5+rnd()*4; }); g.fillStyle='#f1f0ec'; [0,S/2].forEach(x=>g.fillRect(x,0,20,S)); g.fillRect(0,0,S,20); g.fillStyle='rgb(60 58 54 / .35)'; [20,S/2+20].forEach(x=>g.fillRect(x,0,3,S)); g.fillRect(0,20,S,3); })});
const blue=std('p',{color:0x9aa2ad}), wood=std('p',{color:0xb18d63}), under=std('p',{color:0xa27a4e}), panel=new THREE.MeshBasicMaterial({color:0xfdfdf6});

// ---------- finished side ----------
B.flat(carpet,W,14.5,W,DW-0.35,BF+0.07); B.flat(carpet,W,20.35,DW-0.35,FV,BF+0.07); B.flat(carpet,20.35,23.4,DW-0.35,FV,BF+0.07);
// a wall skin along u or v at c, facing dir s: blue gray below the rail, textured white above. low=false: white all the way (stairwell, over the door)
function wall(ax,a,b,c,s,y0=BF,low=true){ const q=(m,z,y1,y2)=>{ const c0=Math.min(c,c+s*z), c1=Math.max(c,c+s*z); ax==='u'?p(m,a,b,c0,c1,y1,y2,true):p(m,c0,c1,a,b,y1,y2,true); };
  if(!low){ q(plaster,0.03,y0,CY); return; } q(blue,0.03,BF,BF+2.75); q(plaster,0.03,BF+2.75,CY); q(M.white,0.09,BF+2.7,BF+2.82); q(M.white,0.06,BF+2.62,BF+2.92); q(M.white,0.06,BF,BF+0.42); }
wall('v',W,FV,W,1); wall('u',W,23.4,FV,-1); wall('u',W,10.5,W,1); wall('u',12.9,14.5,W,1); wall('u',10.5,12.9,W,1,BF,true); wall('v',W,DW,14.5,-1); wall('u',14.5,16.35,DW,1); wall('u',19.65,20.35,DW,1); wall('u',16.35,19.65,DW,1,BF+6.8,false); wall('v',DW-0.35,FV,23.4,-1,BF,false);
// drop ceiling, left open over the stair, with a white edge around the opening
[[W,14.5,W,DW-0.35],[W,20.35,DW-0.35,FV],[20.35,23.4,20.6,FV]].forEach(r=>B.flat(tile,...r,CY,true));
p(M.white,20.3,20.4,DW,20.6,CY-0.03,-0.95,true); p(M.white,20.35,23.4,20.55,20.65,CY-0.03,-0.95,true);
[[4,17.5],[12,17.5],[4,7.5],[17,20],[10,9.5]].forEach(([u,v])=>{ const o=B.flat(panel,u-0.92,u+0.92,v-1.9,v+1.9,CY-0.01,true); o.receiveShadow=false; });
// casing and the accordion doors, folded back to each side
[[16.35,16.6],[19.4,19.65]].forEach(([a,b])=>p(M.white,a,b,DW-0.4,DW+0.08,BF,BF+7,true)); p(M.white,16.35,19.65,DW-0.4,DW+0.08,BF+6.75,BF+7,true);
for(let i=0;i<5;i++){ p(M.white,16.62+i*0.09,16.66+i*0.09,DW-0.33,DW-0.02,BF+0.08,BF+6.7,true); p(M.white,18.93+i*0.09,18.97+i*0.09,DW-0.33,DW-0.02,BF+0.08,BF+6.7,true); }
p(M.white,15.4,15.75,DW+0.03,DW+0.09,BF+4.7,BF+4.95,true); p(M.toe,15.46,15.6,DW+0.09,DW+0.095,BF+4.8,BF+4.9,true);   // thermostat
// stair: carpet over every tread and riser, white stringer on the room side, wood rail on the wall
{ const n=12, v0=12.3, run=0.85, rise=-BF/n; for(let i=0;i<n;i++){ const y=-(i+1)*rise; if(y<BF+0.1) break; p(carpet,20.3,23.38,v0+i*run-0.02,v0+(i+1)*run+0.1,y-0.13,y+0.07,true); p(carpet,20.36,23.38,v0+(i+1)*run-0.02,v0+(i+1)*run+0.03,y-rise,y-0.05,true); if(v0+i*run>=DW) p(M.white,20.3,20.36,v0+i*run,v0+(i+1)*run+0.1,y-0.35,y-0.13,true); }
  B.beam(wood,[23.2,-0.55+2.9,12.5],[23.2,BF+3.3,22.0],0.14,0.12); }
// oak bar: framed panels under the dark top, black foot rail
{ const z=6.4; p(M.cab,7.28,14.32,4.58,z+0.02,BF+0.05,BF+3.59,true); for(let i=0;i<5;i++){ const a=7.35+i*1.39, b=a+1.32; p(M.groove,a+0.17,b-0.17,z+0.02,z+0.03,BF+0.75,BF+3.3,true); p(M.cab,a+0.23,b-0.23,z+0.03,z+0.07,BF+0.81,BF+3.24,true); }
  p(M.cab,7.28,14.32,z+0.02,z+0.1,BF+0.05,BF+0.4,true); B.round(M.black,10.8,BF+0.55,z+0.4,0.05,0.05,6.9,'u'); [7.6,10.8,14.0].forEach(u=>p(M.black,u-0.03,u+0.03,z+0.05,z+0.42,BF+0.5,BF+0.58,true)); }
B.build();

// ---------- utility side: framing overhead. Only while walking, or it would hide the basement from above ----------
const T=level(RP.base); [[14.9,20.3,W,12.0],[23.8,37.3,W,12.0],[23.8,37.3,12.5,FV]].forEach(([a,b,v0,v1])=>{ for(let u=a+0.2;u<b;u+=1.333) T.put(wood,u,u+0.13,v0,v1,-1.72,-0.93,true); T.flat(under,a,b,v0,v1,-0.925,true); });
T.put(wood,14.9,20.3,12.0,12.3,-1.95,-0.95,true); T.put(wood,23.8,37.3,12.0,12.45,-1.95,-0.95,true); T.build();
RPX.onFrame(()=>{ if(T.G.visible!==RP.WALKING) T.G.visible=RP.WALKING; });

// ---------- everything else down here gets the same indoor bounce light as the rooms ----------
const outside=new Set(RP.glassMats); RP.local.traverse(o=>{ let q=o; while(q&&q!==RP.base) q=q.parent; if(!q&&o.material) [].concat(o.material).forEach(m=>outside.add(m)); });
const seen=new Set(); RP.base.traverse(o=>{ if(o.isMesh) o.receiveShadow=false;   // no sun gets down here; the shadow map only drew bands on the walls
  const m=o.material; if(!o.isMesh||!m||!m.isMeshLambertMaterial||m.transparent||seen.has(m)||outside.has(m)||m.userData.inside) return; seen.add(m); patch(m,'bf'); });
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});
})();
/* ===== x/yard-finish.js ===== */
;(function(){
/* 12/24/26 The yard up close.
   1. Turf: inside the lot the 6 in. photo pixels turn to mush near the ground, so the lawn gets clumps, blades and small tone
      shifts that hold from about 10 to 300 ft. The photo still sets the color.
   2. Shrubs under the front windows. Their spots and kind are a guess, there to ground the house; not a record of what grows there.
   3. The trees on this lot, from the LiDAR, stay up when the Trees layer is off. The removed front-yard trees stay out. */
RPX.ready(RP=>{
const THREE=RP.THREE, L=RP.local, X=window.__T3, SNOW=X&&X.U?X.U.snow:{value:0}, NIGHT=X&&X.U?X.U.night:{value:0};

// ---------- 1. turf ----------
const uTInv={value:new THREE.Matrix4()}; L.updateMatrixWorld(true); uTInv.value.copy(L.matrixWorld).invert();
const TURF=`
{ vec2 q=(uTInv*vec4(vDW,1.0)).xz; vec2 e=min(q-vec2(-79.0,-124.0),vec2(73.0,76.0)-q); float inL=smoothstep(-2.0,6.0,min(e.x,e.y));
  float d=distance(vDW,cameraPosition), k=inL*(1.0-smoothstep(150.0,330.0,d))*(1.0-uTSnow)*(1.0-gdPave);
  vec3 c=diffuseColor.rgb; float lum=dot(c,vec3(0.3,0.59,0.11)); k*=smoothstep(0.012,0.05,lum);
  if(k>0.001){ vec2 p=vDW.xz; float near=1.0-smoothstep(35.0,110.0,d);
    float a=gN(p*0.22+3.0), b=gN(p*0.75+gN(p*0.4)*1.6), s=gN(vec2(p.x*2.6+b*1.5,p.y*2.1)), f=gN(vec2(p.x*9.0+s*2.0,p.y*5.5));
    vec3 turf=mix(vec3(0.105,0.135,0.045),vec3(0.185,0.185,0.075),smoothstep(0.25,0.8,a*0.6+b*0.4))*clamp(lum/0.15,0.0,1.5);
    vec3 o=mix(c,turf,0.42); o*=(0.80+0.24*b+0.18*s)*mix(1.0,0.74+0.52*f,near); diffuseColor.rgb=mix(c,o,k); } }`;
function turf(){ const m=RP.tNear&&RP.tNear.material; if(!m||!m.userData.lawn) return false; if(m.userData.turf) return true; m.userData.turf=1;
  const prev=m.onBeforeCompile, pk=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=(sh,r)=>{ prev.call(m,sh,r); Object.assign(sh.uniforms,{uTInv,uTSnow:SNOW,uTOn});
    // after the lawn patch and the surface sorting, before the survey grid and snow
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform mat4 uTInv; uniform float uTSnow,uTOn;').replace('#include <color_fragment>','#include <color_fragment>\nif(uTOn>0.5)'+TURF); };
  m.customProgramCacheKey=()=>pk()+'|turf'; m.needsUpdate=true; RP.requestRender(); return true; }
const uTOn={value:1}; let n=0; const iv=setInterval(()=>{ if(turf()||++n>120) clearInterval(iv); },500);
RPX.onFrame(()=>{ if(RP.tNear) uTOn.value=RP.tNear.material.map===RP.texNear?1:0; });   // the old maps are left alone

// ---------- 2. shrubs ----------
const site=new THREE.Group(); site.userData.noFade=true; RP.site.add(site);
let seed=23; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function shrubGeo(){ const parts=[]; for(let i=0;i<7;i++){ const g=new THREE.IcosahedronGeometry(0.5+0.18*rnd(),2), a=i/7*6.283, r=i?0.42:0; const P=g.attributes.position;
    for(let k=0;k<P.count;k++){ const x=P.getX(k),y=P.getY(k),z=P.getZ(k), j=1+0.10*Math.sin(x*17+y*11)*Math.sin(z*19+y*7); P.setXYZ(k,x*j+Math.cos(a)*r,y*j*0.9+0.42+(i?0:0.16),z*j+Math.sin(a)*r); }
    parts.push(g.index?g.toNonIndexed():g); }
  const pos=[], col=[]; parts.forEach(g=>{ const P=g.attributes.position; for(let k=0;k<P.count;k++){ const y=P.getY(k), c=(0.45+0.6*Math.min(1,Math.max(0,y)))*(0.85+0.3*rnd()); pos.push(P.getX(k),y,P.getZ(k)); col.push(c,c,c); } g.dispose(); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
const spots=[[1.6,2.0],[4.4,1.6],[7.4,1.75],[10.4,1.6],[13.6,1.9],[24.4,1.9],[27.2,1.6],[30.3,1.75],[33.3,1.6],[36.4,2.0]];
const shrubMat=new THREE.MeshLambertMaterial({color:0x4c6a35,vertexColors:true}), shrubs=new THREE.InstancedMesh(shrubGeo(),shrubMat,spots.length);
shrubs.castShadow=shrubs.receiveShadow=true; shrubs.raycast=()=>{}; shrubs.frustumCulled=false; site.add(shrubs);
// a mulch bed under them, following the ground
const bedMat=new THREE.MeshLambertMaterial({color:0x6b3426});   // red brown bark mulch
[[0.2,15.4],[22.4,37.9]].forEach(([u0,u1])=>{ const N=24, pos=[], idx=[]; for(let i=0;i<=N;i++){ const u=u0+(u1-u0)*i/N, w=2.9+0.35*Math.sin(u*1.3)+0.2*Math.sin(u*3.1); [24.3,24.3+w*Math.min(1,Math.min(i,N-i)*0.5+0.35)].forEach(v=>{ const p=L.localToWorld(new THREE.Vector3(u,0,v)); pos.push(p.x,RP.TH(p.x,p.z)+0.12,p.z); }); }
  for(let i=0;i<N;i++){ const a=i*2; idx.push(a,a+1,a+2,a+2,a+1,a+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N3=g.attributes.normal; for(let i=0;i<N3.count;i++) if(N3.getY(i)<0) N3.setXYZ(i,-N3.getX(i),-N3.getY(i),-N3.getZ(i));
  const o=new THREE.Mesh(g,bedMat); bedMat.side=THREE.DoubleSide; o.receiveShadow=true; o.raycast=()=>{}; site.add(o); });
function place(){ const m=new THREE.Matrix4(), q=new THREE.Quaternion(), s=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0); seed=91;
  spots.forEach(([u,r],i)=>{ const p=L.localToWorld(new THREE.Vector3(u,0,24.4+1.45+0.25*rnd())); p.y=RP.TH(p.x,p.z)-0.1; q.setFromAxisAngle(Y,rnd()*6.28); s.set(r*1.0,r*(0.92+0.2*rnd()),r*1.0); m.compose(p,q,s); shrubs.setMatrixAt(i,m); const c=0.88+0.24*rnd(); shrubs.setColorAt(i,new THREE.Color(c,c,c*0.95)); });
  shrubs.instanceMatrix.needsUpdate=true; if(shrubs.instanceColor) shrubs.instanceColor.needsUpdate=true; }
place();
const green=new THREE.Color(0x4c6a35), white=new THREE.Color(0xe8edf0);
RPX.onFrame(()=>{ shrubMat.color.copy(green).lerp(white,Math.min(0.65,SNOW.value*0.65)).multiplyScalar(1-0.55*NIGHT.value); });

// ---------- 3. this lot's own trees ----------
// The photo was taken with the leaves off, so they stand bare like the woods around them; summer and fall add the crowns.
function bareTree(){ const pos=[], nor=[], A=new THREE.Vector3(), B=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  const limb=(a,dir,len,r0,r1,sides)=>{ const b=a.clone().addScaledVector(dir,len); A.crossVectors(dir,Math.abs(dir.y)>0.95?new THREE.Vector3(1,0,0):up).normalize(); B.crossVectors(dir,A).normalize();
    const ring=(c,r,k)=>{ const t=k/sides*Math.PI*2, n=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)); return [c.clone().addScaledVector(n,r),n]; };
    for(let k=0;k<sides;k++){ const [p0,n0]=ring(a,r0,k),[p1,n1]=ring(a,r0,k+1),[p2,n2]=ring(b,r1,k),[p3,n3]=ring(b,r1,k+1); [[p0,n0],[p2,n2],[p1,n1],[p1,n1],[p2,n2],[p3,n3]].forEach(([p,n])=>{ pos.push(p.x,p.y,p.z); nor.push(n.x,n.y,n.z); }); } return b; };
  const grow=(a,dir,len,r,depth)=>{ let p=a, d=dir.clone(); const seg=depth>2?3:2; for(let i=0;i<seg;i++){ const r1=r*(1-0.26/seg*1.4); p=limb(p,d,len/seg,r,r1,depth>2?7:depth>1?5:3); r=r1; d.add(new THREE.Vector3((rnd()-0.5)*0.22,0.05,(rnd()-0.5)*0.22)).normalize();
      if(depth>0&&(i>0||depth<3)){ const n=depth>2?2:1, a0=rnd()*6.28; for(let k=0;k<n;k++){ const t=a0+k*2.6, s=new THREE.Vector3(Math.cos(t),0.75+0.5*rnd(),Math.sin(t)).normalize(); grow(p,s.lerp(d,0.35).normalize(),len*(0.5+0.18*rnd()),r*0.5,depth-1); } } }
    if(depth>0) for(let k=0;k<3;k++){ const t=rnd()*6.28, s=new THREE.Vector3(Math.cos(t)*0.6,0.9,Math.sin(t)*0.6).normalize(); grow(p,s.lerp(d,0.4).normalize(),len*(0.48+0.2*rnd()),r*0.62,depth-1); } };
  grow(new THREE.Vector3(0,-0.01,0),new THREE.Vector3(0,1,0),0.52,0.0125,4);
  let top=0, wide=0; for(let i=0;i<pos.length;i+=3){ top=Math.max(top,pos[i+1]); wide=Math.max(wide,Math.hypot(pos[i],pos[i+2])); } for(let i=0;i<pos.length;i++) pos[i]/=top;
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.userData.wide=wide/top; return g; }
const barkMat=new THREE.MeshLambertMaterial({color:0x81766a}); seed=5; const forms=[bareTree(),bareTree(),bareTree()];
const bare=[], crowns=[]; let ver=-1; const leafy=()=>{ const r=document.querySelector('input[name="ds-season"]:checked'); return !!r&&/summer|fall/.test(r.value); };
function lotTrees(){ if(!RP.iDec||!RP.TREES.length) return; bare.concat(crowns).forEach(o=>site.remove(o)); bare.length=crowns.length=0;
  const inLot=t=>{ if(t.cut) return false; const p=L.worldToLocal(new THREE.Vector3(t.x,0,t.z)); return RP.inPoly(p.x,p.z,RP.Z.lot); }, m=new THREE.Matrix4(), c=new THREE.Color(), q=new THREE.Quaternion(), T=RP.TREES.filter(t=>inLot(t)&&!t.ev);
  forms.forEach((g,f)=>{ const list=T.filter((t,i)=>i%3===f); if(!list.length) return; const o=new THREE.InstancedMesh(g,barkMat,list.length);
    list.forEach((t,j)=>{ const w=Math.max(t.h*0.55,Math.min(t.h*0.95,Math.max(6,t.r)/g.userData.wide)); q.setFromAxisAngle(new THREE.Vector3(0,1,0),t.i*2.4); m.compose(new THREE.Vector3(t.x,RP.TH(t.x,t.z)-0.2,t.z),q,new THREE.Vector3(w,t.h,w)); o.setMatrixAt(j,m); }); bare.push(o); });
  [[RP.iDec,RP.decIdx],[RP.iEv,RP.evIdx]].forEach(([src,list])=>{ const k=[]; list.forEach((t,i)=>{ if(inLot(t)) k.push(i); }); if(!k.length) return;
    const o=new THREE.InstancedMesh(src.geometry,src.material,k.length); k.forEach((i,j)=>{ src.getMatrixAt(i,m); o.setMatrixAt(j,m); if(src.instanceColor){ src.getColorAt(i,c); o.setColorAt(j,c); } }); crowns.push(o); });
  bare.concat(crowns).forEach(o=>{ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; o.raycast=()=>{}; site.add(o); }); }
RPX.onFrame(()=>{ if(RP.P2.ver!==ver&&RP.iDec){ ver=RP.P2.ver; place(); setTimeout(()=>{ lotTrees(); RP.requestRender(); },400); }
  const eras=RP.tNear&&RP.tNear.material.map!==RP.texNear, v=!RP.treeGrp.visible&&!eras, lf=v&&leafy(); bare.forEach(o=>{ o.visible=v; }); crowns.forEach(o=>{ o.visible=lf; });
  barkMat.color.set(0x81766a).multiplyScalar(1-0.6*NIGHT.value); });
// ---------- 4. the pool cover: on from October to April, or whenever fall or winter is picked, off for summer ----------
let cov=null; RPX.onFrame(()=>{ const r=document.querySelector('input[name="ds-season"]:checked'), s=r?r.value:'', m=new Date().getMonth(), on=s==='summer'?false:s==='fall'||s==='winter'?true:m>8||m<4; if(on===cov) return; cov=on; RP.poolCover.visible=on; window.__shadowDirty&&window.__shadowDirty(); RP.requestRender(); });
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});

})();
/* ===== x/xray.js ===== */
;(function(){
/* 12/10/26 X-ray utilities: the house's pipes and lines drawn at their depth and seen through walls and ground (toggle in the
   map controls, the eye button). Colors follow the APWA marking code: blue water, yellow gas, green sewer, red electric.
   Solid = from a record or a photo. Faded = estimated route (labelled ≈).
   Sources: sewer, tank, D-box and field from the Aug 22, 2026 septic plan (sewer set on the basement drain exit); well line exit
   confirmed on site 12/8/26 and the well 27' out per the 1966 driller's tie (likely, not confirmed); well depth 109 ft, bedrock
   57 ft (1966 record, likely); gas meter, boiler, water heater, softener and tanks from the basement photos; 100 A service and
   gas range from the inspection. Not known: whether the electric service is overhead or buried, the gas service route to the
   street, pipe runs inside the walls. */
RPX.ready(RP=>{
const THREE=RP.THREE, $=id=>document.getElementById(id), GY=RP.GY, BF=RP.BF, BC=RP.BC, SEP=RP.SEP;
const grp=new THREE.Group(); RP.local.add(grp); grp.visible=false; window.__xrayGrp=grp;
const C={water:0x3a8ee6,gas:0xf2c230,sewer:0x3fbf5a,elec:0xe04848};
// 12/10/26 flow: bright pulses travel along each line in the direction it carries (water and gas toward the fixtures,
// sewer away from the house, power out from the panel). Reduced motion: the lines stay still.
const uT={value:0}, SPEED={[C.water]:9,[C.gas]:6,[C.sewer]:3.5,[C.elec]:16};
function line(pts,col,r,est,still){ const path=new THREE.CurvePath(); for(let i=0;i<pts.length-1;i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]),new THREE.Vector3(...pts[i+1])));
  const seg=Math.max(8,pts.length*6), g=new THREE.TubeGeometry(path,seg,r,8,false), len=path.getLength();
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{uT,uC:{value:new THREE.Color(col)},uA:{value:est?0.5:0.95},uL:{value:len},uS:{value:still?0:(SPEED[col]||6)},uGap:{value:col===C.sewer?9:6}},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`varying vec2 vUv; uniform float uT,uA,uL,uS,uGap; uniform vec3 uC;
      void main(){ float s=fract((vUv.x*uL-uT*uS)/uGap), p=uS>0.0?smoothstep(0.0,0.12,s)*(1.0-smoothstep(0.12,0.55,s)):0.0;
        float rim=0.75+0.25*abs(sin(vUv.y*6.2832));
        vec3 c=uC*(0.62+0.38*rim)+mix(vec3(0.0),vec3(1.0)*0.55+uC*0.45,p);
        gl_FragColor=vec4(c,uA*(0.75+0.25*p)); }`});
  const mesh=new THREE.Mesh(g,m); mesh.renderOrder=30; mesh.raycast=()=>{}; grp.add(mesh); return mesh; }
function tag(t,u,y,v,col){ const s=RP.sprite(t,{h:2.6,size:40,weight:700,color:col||'#ffffff',pri:6}); s.position.set(u,y,v); s.userData.small=true; s.material.depthTest=false; s.renderOrder=31; grp.add(s); RP.labelSprites.push(s); }
const P=(u,y,v)=>[u,y,v], J=BC-0.5;              // J: just under the floor joists in the basement
// ---- water: well → front wall → pressure tank → filter → softener → up to the joists → water heater, kitchen and baths
const [wu,wv]=SEP.well, D=GY-5;                  // frost depth for a well line, about 5 ft (assumed)
line([P(wu,GY-109,wv),P(wu,GY+0.9,wv)],C.water,0.28,true); tag('Well ≈ 109 ft deep · bedrock 57 ft (1966 record, likely)',wu+4,GY-30,wv,'#cfe6ff');
line([P(wu,GY-57,wv-0.6),P(wu+1.6,GY-57,wv-0.6)],0x8a7a6a,0.12,true,true);
line([P(wu,D,wv),P(34.8,D,24.34),P(34.8,BF+2,23.9)],C.water,0.22,true); tag('Well line ≈ (straight route assumed)',(wu+34.8)/2+2,D+1.5,(wv+24.34)/2,'#cfe6ff');
line([P(34.8,BF+2,23.9),P(33.6,BF+2,22.4),P(32.2,BF+2.5,23.2),P(31.0,BF+3.5,22.6),P(31.0,J,22.6),P(35.9,J,12),P(35.9,J,9.6),P(35.9,BF+4.6,9.6)],C.water,0.12,true);
line([P(31.0,J,22.6),P(24.2,J,12),P(24.2,J,4),P(24.2,0,4)],C.water,0.12,true); line([P(24.2,J,8),P(10,J,8),P(10,0,8)],C.water,0.12,true);
tag('Supply inside ≈',28,J+0.8,17,'#cfe6ff');
// ---- gas: meter (inside, front wall) → boiler and water heater; branch to the kitchen range; service out to the street
const gm=[33.15,BF+4.2,V()];
function V(){ return 24.34-0.75; }
line([gm,P(33.15,J,V()),P(35.5,J,V()-4),P(35.5,J,12.7),P(35.5,BF+3.4,12.7)],C.gas,0.1,true);
line([P(35.5,J,12.7),P(35.5,J,9.6),P(35.9,BF+4.7,9.6)],C.gas,0.1,true);
line([P(33.15,J,V()),P(20,J,V()-6),P(8,J,10),P(8,0,10)],C.gas,0.1,true); tag('Gas to range ≈',9,0.8,10,'#ffe9a6');
line([P(33.15,GY-2.5,88),P(33.15,GY-2.5,24.5),P(33.15,BF+4.2,24.34)],C.gas,0.16,true); tag('Gas service ≈ (route to the street main assumed)',33.15,GY-0.5,60,'#ffe9a6');
tag('Gas meter + main shutoff',33.15,BF+6.2,23.2,'#ffe9a6');
// ---- sewer and septic (from the septic plan)
const T=SEP.tank, Fd=SEP.field, sw=SEP.sewerU;
line([P(24.85,0,2.85),P(24.85,BF+1.45,2.85),P(24.85,BF+1.45,0),P(sw,GY-4.6,T.v1)],C.sewer,0.24,false); tag('Building sewer (septic plan)',sw+2,GY-3,T.v1/2,'#c9f5d2');
line([P(sw,GY-5,T.v0),P(SEP.db.u,GY-3.6,SEP.db.v),P(Fd.u0,GY-2.6,SEP.db.v)],C.sewer,0.2,false); tag('Effluent to D-box and field',sw+3,GY-2.5,(T.v0+SEP.db.v)/2,'#c9f5d2');
const tk=new THREE.Mesh(new THREE.BoxGeometry(T.u1-T.u0,5,T.v1-T.v0),new THREE.MeshBasicMaterial({color:C.sewer,transparent:true,opacity:0.3,depthTest:false,depthWrite:false}));
tk.position.set((T.u0+T.u1)/2,GY-3.5,(T.v0+T.v1)/2); tk.renderOrder=29; grp.add(tk);
[Fd.v0+2.25,Fd.v0+6.75].forEach(lv=>line([P(Fd.u0,GY-2.4,lv),P(Fd.u1,GY-2.4,lv)],C.sewer,0.14,false));
// ---- electric: what's known
tag('Panel · 100 A service (overhead or buried not known)',37.0,BF+7.6,18.6,'#ffc9c9');
line([P(37.1,BF+5.6,18.6),P(37.1,J,18.6),P(30,J,18.6),P(30,0,18.6)],C.elec,0.08,true);
// ---- keep the pulses moving while X-ray is on
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!still) setInterval(()=>{ if(!grp.visible||document.hidden||(window.__active&&!window.__active())) return; uT.value=performance.now()/1000; RP.requestRender(); },33);
// ---- the toggle
const bar=$('mapctl');
if(bar&&!$('mc-xray')){ const b=document.createElement('button'); b.id='mc-xray'; b.title='X-ray utilities: pipes and lines through walls and ground'; b.setAttribute('aria-label','X-ray utilities'); b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2v2M12 20v2"/></svg>';
  b.addEventListener('click',()=>{ grp.visible=!grp.visible; b.setAttribute('aria-pressed',String(grp.visible)); RP.requestRender(); });
  const t=$('mc-night')||$('mc-trees')||$('mc-town'); t?bar.insertBefore(b,t):bar.appendChild(b); }
});

})();

/* ===== x/fade.js ===== */
;(function(){
/* 12/10/26 Layers fade instead of snapping. After any tap on a layer switch, view, floor or Show button, anything in the scene
   that turns on fades in and anything that turns off fades out (about half a second), then every material goes back exactly
   as it was. Camera moves were already eased. Reduced motion: no fades. */
RPX.ready(RP=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const DUR=480, roots=()=>[RP.scene,RP.site,RP.house,RP.local,RP.base].filter(Boolean);
const skip=o=>o.isCamera||o.isLight||o.userData.noFade||o.type==='Scene';
const state=new Map(), fading=new Map();
function snap(){ roots().forEach(r=>r.children.forEach(o=>{ if(!skip(o)&&!fading.has(o)) state.set(o,o.visible); })); }
// each fading mesh gets its own copy of its material for the fade, so shared materials elsewhere never flicker
function cl(m){ const c=m.clone(); if(m.onBeforeCompile) c.onBeforeCompile=m.onBeforeCompile; if(m.customProgramCacheKey) c.customProgramCacheKey=m.customProgramCacheKey;
  if(m.uniforms) c.uniforms=m.uniforms; c.transparent=true; c.userData.op=m.opacity; return c; }
function fade(o,dir){ const parts=[]; let n=0; o.traverse(c=>{ if(c.material) n++; }); if(n>300) return;   // big tile sets already dissolve on their own
  o.traverse(c=>{ if(!c.material||c.userData.fadeOrig) return; c.userData.fadeOrig=c.material; c.material=Array.isArray(c.material)?c.material.map(cl):cl(c.material); parts.push(c); });
  if(!parts.length) return;
  if(dir<0) o.visible=true;
  const t0=performance.now(); fading.set(o,dir); if(window.__peelHook) window.__peelHook(o,dir);
  const each=f=>parts.forEach(c=>(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>{ m.opacity=m.userData.op*f; }));
  const done=()=>{ parts.forEach(c=>{ const cur=c.material; c.material=c.userData.fadeOrig; delete c.userData.fadeOrig; (Array.isArray(cur)?cur:[cur]).forEach(m=>{ if(!m.uniforms) m.dispose(); }); });
    if(fading.get(o)===dir){ fading.delete(o); if(dir<0) o.visible=false; state.set(o,o.visible); } RP.requestRender(); };
  const step=t=>{ const k=Math.min(1,(t-t0)/DUR), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    each(dir>0?e:1-e); if(window.__shadowDirty) window.__shadowDirty(); RP.requestRender();
    if(k<1&&fading.get(o)===dir) requestAnimationFrame(step); else done(); };
  each(dir>0?0:1); requestAnimationFrame(step); }
// watch for changes for a short while after each tap; some views switch after a short delay
let until=0, raf=0;
function watch(){ until=performance.now()+1600; if(!raf) raf=requestAnimationFrame(tick); }
function tick(){ raf=0; roots().forEach(r=>r.children.forEach(o=>{ if(skip(o)) return; const was=state.get(o);
    if(fading.has(o)) return;
    if(was===undefined){ state.set(o,o.visible); return; }
    if(was!==o.visible){ state.set(o,o.visible); fade(o,o.visible?1:-1); } }));
  if(performance.now()<until) raf=requestAnimationFrame(tick); }
snap();
const ui=e=>{ const t=e.target; if(!t||!t.closest) return; if(t.closest('input[type=checkbox],input[type=radio],button,[role=tab],label')) { snap(); watch(); } };
document.addEventListener('pointerdown',ui,true); document.addEventListener('keydown',e=>{ if(/^(Enter| |[1-5fFtT])$/.test(e.key)) { snap(); watch(); } },true);
document.addEventListener('change',()=>watch(),true);
});

})();

/* ===== x/peel.js ===== */
;(function(){
/* 12/10/26 Floor peel. The floors move on a spring instead of jumping: Split pulls the levels apart with a slight overshoot,
   and when you switch floors the levels being hidden lift away as they fade (roof highest, then the 2nd floor; the 1st floor
   lifts a little) while the basement drops in from below. Works with the layer fades in x/fade.js. Reduced motion: no motion. */
RPX.ready(RP=>{
if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const K=210, C=20;                                   // spring stiffness and damping: about 0.7 damping ratio, a small overshoot
const LIFT=new Map([[RP.roof,22],[RP.f2,14],[RP.f1,8],[RP.base,-10]]);
const S=new Map(); [...LIFT.keys()].forEach(o=>{ if(o) S.set(o,{y:o.position.y,v:0,page:o.position.y,w:o.position.y,off:0}); });
let raf=0, last=0;
function kick(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(step); } }
function step(t){ raf=0; const dt=Math.min(0.033,(t-last)/1000); last=t; let moving=false;
  S.forEach((s,o)=>{ if(o.position.y!==s.w){ s.page=o.position.y; }               // the page moved it (Split, layout): new target
    const tgt=s.page+s.off, a=-K*(s.y-tgt)-C*s.v; s.v+=a*dt; s.y+=s.v*dt;
    if(Math.abs(s.y-tgt)<0.002&&Math.abs(s.v)<0.002){ s.y=tgt; s.v=0; } else moving=true;
    o.position.y=s.y; s.w=s.y; });
  if(RP.f2&&RP.clipU){ RP.f2.updateMatrixWorld(true); RP.clipU.uInv.value.copy(RP.f2.matrixWorld).invert(); }
  if(window.__shadowDirty) window.__shadowDirty(); RP.requestRender(); if(moving) raf=requestAnimationFrame(step); }
// fade.js calls this when a level starts fading in (dir 1) or out (dir -1)
window.__peelHook=(o,dir)=>{ const s=S.get(o); if(!s) return; const L=LIFT.get(o);
  if(o.position.y!==s.w) s.page=o.position.y;
  if(dir>0){ s.y=s.page+L; s.v=0; s.off=0; } else { s.off=L; setTimeout(()=>{ s.off=0; s.y=s.page; s.v=0; o.position.y=s.page; s.w=s.page; },700); }
  kick(); };
// Split and the floor slider: watch for the page moving a level
RPX.onFrame(()=>{ S.forEach((s,o)=>{ if(o.position.y!==s.w){ const p=o.position.y; o.position.y=s.y; s.page=p; s.w=s.y; kick(); } }); });
});

})();

/* ===== x/tech.js ===== */
;(function(){
/* 12/10/26 Technical look (Layers > Display > Technical look, on by default), after digital-twin and 3D-map apps:
   - crisp edge outlines on the house, porch, basement and outbuildings
   - a survey grid on the ground in the house's own frame (10 ft lines, 50 ft majors), fading out about 120 ft from the house
   - a monospace readout: the view centre's latitude and longitude, heading, tilt, camera height and a scale bar
   Pipes, labels, glass and map overlays get no outlines. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS, $=id=>document.getElementById(id), T3=window.__T3;
let on=LS.get('rp-tech','1')==='1';
// ---- outlines
const edgeMat=new THREE.LineBasicMaterial({color:0x0d1317,transparent:true,opacity:0.42});
window.__techEdge=edgeMat;   // x/interior.js hides the outlines while you walk
const edges=[]; let built=false;
// one merged line set per level (a handful of draw calls instead of hundreds); pieces that hide on their own (the chimney
// stack, anything outside the footprint) keep their own outline so it hides with them
function build(){ if(built) return; built=true; const inv=new THREE.Matrix4(), mm=new THREE.Matrix4(), v=new THREE.Vector3(), w=new THREE.Vector3();
  [RP.f1,RP.f2,RP.roof,RP.base].filter(Boolean).forEach(g=>{ g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); const pos=[];
    g.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.userData.noEdge||!o.geometry||!o.geometry.attributes.position) return;
      const m=Array.isArray(o.material)?o.material[0]:o.material; if(!m||m.transparent||m.depthWrite===false) return;
      if(o.geometry.attributes.position.count>6000) return;
      const eg=new THREE.EdgesGeometry(o.geometry,28);
      if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      let solo=bb.max.x>39.5||bb.min.x<-0.3&&g!==RP.f1; for(let p=o.parent;p&&p!==g;p=p.parent) if(!p.visible) solo=true;
      if(solo){ const e=new THREE.LineSegments(eg,edgeMat); e.raycast=()=>{}; e.userData.noEdge=true; e.renderOrder=1; o.add(e); edges.push(e); return; }
      mm.multiplyMatrices(inv,o.matrixWorld); const P=eg.attributes.position;
      for(let i=0;i<P.count;i+=2){ v.fromBufferAttribute(P,i).applyMatrix4(mm); w.fromBufferAttribute(P,i+1).applyMatrix4(mm); if(!RP.onSeam(v,w)) pos.push(v.x,v.y,v.z,w.x,w.y,w.z); } eg.dispose(); });
    if(!pos.length) return; const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const e=new THREE.LineSegments(geo,edgeMat); e.raycast=()=>{}; e.userData.noEdge=true; e.renderOrder=1; e.frustumCulled=false; g.add(e); edges.push(e); }); }
// ---- readout
const hud=document.createElement('div'); hud.id='tech-hud'; hud.setAttribute('aria-hidden','true');
hud.innerHTML='<span data-k="ll"></span><span data-k="hdg"></span><span data-k="tilt"></span><span data-k="alt"></span><span class="sc"><i></i><b data-k="sc"></b></span>';
document.body.appendChild(hud);
const st=document.createElement('style'); st.textContent=`
#tech-hud{position:fixed;right:calc(78px + env(safe-area-inset-right,0px));bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:3;display:flex;gap:12px;align-items:center;
  padding:6px 10px;border-radius:8px;background:var(--glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgb(255 255 255 / .08);
  font:500 10.5px/1.2 ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;letter-spacing:.02em;color:var(--fg);font-variant-numeric:tabular-nums;pointer-events:none;
  transition:opacity .3s}
#tech-hud.off{opacity:0}
#tech-hud span{white-space:nowrap} #tech-hud [data-k="hdg"],#tech-hud [data-k="tilt"],#tech-hud [data-k="alt"]{opacity:.72}
#tech-hud .sc{display:flex;align-items:center;gap:6px} #tech-hud .sc i{display:block;height:5px;border:1px solid currentColor;border-top:0}
@media (max-width:700px){ #tech-hud{display:none} }
body.walking #tech-hud{display:none}`;
document.head.appendChild(st);
const K={}; hud.querySelectorAll('[data-k]').forEach(e=>K[e.dataset.k]=e); const bar=hud.querySelector('.sc i');
const nice=f=>{ const p=10**Math.floor(Math.log10(f)), n=f/p; return (n>=5?5:n>=2?2:1)*p; };
let lastT=0; const fwd=new THREE.Vector3();
function readout(){ if(!on||!T3||!T3.w2ll) return; const now=performance.now(); if(now-lastT<120) return; lastT=now;
  const c=RP.camera, t=RP.controls.target, d=c.position.distanceTo(t);
  const [la,lo]=T3.w2ll(t.x,t.z); fwd.subVectors(t,c.position); fwd.y=0; fwd.normalize();
  const [la2,lo2]=T3.w2ll(t.x+fwd.x*100,t.z+fwd.z*100);
  let hdg=Math.atan2((lo2-lo)*Math.cos(la*Math.PI/180),la2-la)*180/Math.PI; hdg=(hdg+360)%360;
  const tilt=Math.acos(Math.max(-1,Math.min(1,(c.position.y-t.y)/Math.max(1e-6,d))))*180/Math.PI;
  const g=RP.TH?RP.TH(c.position.x,c.position.z):0, alt=c.position.y-g;
  const ftPerPx=2*d*Math.tan(c.fov*Math.PI/360)/Math.max(1,innerHeight), want=ftPerPx*90, v=nice(want), px=Math.round(v/ftPerPx);
  K.ll.textContent=`${Math.abs(la).toFixed(5)}°${la>=0?'N':'S'} ${Math.abs(lo).toFixed(5)}°${lo>=0?'E':'W'}`;
  K.hdg.textContent=`HDG ${String(Math.round(hdg)%360).padStart(3,'0')}°`; K.tilt.textContent=`TILT ${Math.round(tilt)}°`;
  K.alt.textContent=`ALT ${alt>=5280?(alt/5280).toFixed(1)+' mi':Math.round(alt)+' ft'}`;
  bar.style.width=px+'px'; K.sc.textContent=v>=5280?(v/5280)+' mi':v+' ft'; }
// ---- switch
function apply(){ build(); edges.forEach(e=>e.visible=on); if(window.__gridU) window.__gridU.uGrid.value=on?1:0; hud.classList.toggle('off',!on); RP.requestRender(); }
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab&&!$('ds-tech')){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-tech"><span class="sw" style="background:#9fd3ff"></span><span class="n">Technical look</span><span class="d">outlines, grid, readout</span>';
  lab.before(l); const cb=l.querySelector('input'); cb.checked=on; cb.addEventListener('change',()=>{ on=cb.checked; LS.set('rp-tech',on?'1':'0'); apply(); }); }
RPX.onFrame(readout);
setTimeout(apply,1500);   // after the basement and other add-ons have built their meshes
});

})();

/* ===== x/perf.js ===== */
;(function(){
/* 12/10/26 Performance.
   1. Shadows on demand: the sun's shadow map is redrawn only when something that casts a shadow can have changed (the camera
      or view moves, you touch a control, a level springs or fades, the sun moves). Water ripples, X-ray pulses, snow and the
      night glow animate without paying for a second full shadow render each frame.
   2. Idle: looping animations (river, X-ray pulses, snow) pause after 45 s (15 s on phones) without input, and wake on the next touch.
   3. On high-density screens (phones, retina), the canvas renders at a lower resolution while the camera is moving and
      returns to full sharpness about a quarter second after it stops. */
RPX.ready(RP=>{
const R=RP.renderer, C=RP.camera, T=RP.controls.target;
const coarse=matchMedia('(pointer: coarse)').matches||RP.PHONE.matches, q=RPX.LS.get('rp-q','auto'), phone=coarse&&q==='auto';
let lastInput=performance.now(), dirtyUntil=performance.now()+15000, lastShadow=0;
const touch=()=>{ lastInput=performance.now(); dirtyUntil=Math.max(dirtyUntil,lastInput+1200); };
['pointerdown','pointermove','wheel','keydown','input','change','touchstart'].forEach(e=>addEventListener(e,e2=>{ if(e2.type==='pointermove'&&!e2.buttons) { lastInput=performance.now(); return; } touch(); },{passive:true,capture:true}));
window.__active=()=>performance.now()-lastInput<(phone?15000:45000);
window.__shadowDirty=()=>{ dirtyUntil=Math.max(dirtyUntil,performance.now()+120); };
// is the view moving? (orbiting, flying or walking)
const lp=new RP.THREE.Vector3(), lt=new RP.THREE.Vector3(), lr=new RP.THREE.Quaternion(); let movedAt=0;
// 1. shadows on demand. On phones a moving view refreshes them about 5 times a second instead of every frame, and once more when it stops.
R.shadowMap.autoUpdate=false; R.shadowMap.needsUpdate=true; const GAP=phone?200:0; let owed=false;
RPX.onFrame(()=>{ const now=performance.now(), moved=lp.distanceToSquared(C.position)>1e-6||lt.distanceToSquared(T)>1e-6;
  if(lp.distanceTo(C.position)>2e-4*Math.max(5,C.position.distanceTo(T))||1-Math.abs(lr.dot(C.quaternion))>1e-8) movedAt=now;   // the last crawl of a coasting view counts as still
  lp.copy(C.position); lt.copy(T); lr.copy(C.quaternion);
  if(moved||now<dirtyUntil||now-lastShadow>10000) owed=true;           // the live sun creeps; refresh now and then
  if(owed&&now-lastShadow>=GAP){ R.shadowMap.needsUpdate=true; lastShadow=now; owed=false; } });
const setPR=v=>{ if(Math.abs(R.getPixelRatio()-v)<0.01) return; R.setPixelRatio(v); R.setSize(RP.stage.clientWidth,RP.stage.clientHeight,false); };
const dpr=devicePixelRatio||1;
if(phone){
  /* 4. Phones: hold a smooth frame rate, spend the leftover on looks.
     While the view moves, the contact shading (a second full pass over the scene) is off; it fades back in when you stop.
     Frame times are timed while moving. If they stay long, step down one level: less resolution in motion, then a smaller
     shadow map, then less resolution at rest and no contact shading. The level is remembered, and each visit starts one
     better, so one slow day does not stick. */
  const TIERS=[{move:1,k:1,sm:2048,ao:1},{move:0.67,k:1,sm:2048,ao:1},{move:0.67,k:1,sm:1024,ao:1},{move:0.6,k:0.84,sm:1024,ao:0},{move:0.5,k:0.67,sm:1024,ao:0}];
  const ao=()=>window.__NXAO, S=window.__slow; let cut=1, tier=Math.max(0,Math.min(TIERS.length-1,+RPX.LS.get('rp-tier','0')-1||0)), full=0, low=false, last=0, n=0, sum=0, tm=0, fadeAt=0; const settle=performance.now()+9000;   // loading makes the first seconds uneven, so they are not timed
  const use=i=>{ tier=i; const t=TIERS[i]; S.k=t.k; S.sm=t.sm; RPX.LS.set('rp-tier',String(i)); document.documentElement.classList.toggle('slow',i>0); };
  use(tier); if(tier) window.__hos.applyQuality();
  const wake=()=>{ clearTimeout(tm); tm=setTimeout(RP.requestRender,230); };   // the view may stop asking for frames, so ask for the one that sharpens it
  let busy=false; const rest=now=>{ busy=false;
    if(low){ low=false; setPR(full); } if(!RP.WALKING) window.__hos.applyQuality(); fadeAt=now; last=0; n=sum=0; RP.requestRender(); };
  RPX.onFrame(()=>{ const now=performance.now(), t=TIERS[tier], moving=now-movedAt<200, A=ao();
    if(moving){ busy=true; wake();
      if(A) A.enabled=false;
      const want=document.body.classList.contains('arriving')?Math.min(t.move,0.75):t.move;   // the opening flight always gets the lighter picture
      if(!low&&want<1){ low=true; full=R.getPixelRatio(); cut=0; } if(low&&cut!==want){ cut=want; setPR(full*want); }
      if(last&&now>settle){ const dt=now-last; if(dt<700){ sum+=Math.min(dt,250); n++; } if(n>=40||(n>=8&&sum>1500)){ const avg=sum/n; n=sum=0; if(avg>27&&tier<TIERS.length-1){ use(tier+1); } } } last=now; return; }
    if(busy) rest(now); if(!A) return; const k=t.ao?Math.min(1,(now-fadeAt)/260):0; A.enabled=k>0; if(k>0){ A.blendIntensity=k; if(k<1) RP.requestRender(); } });
  window.__tier={get i(){ return tier; },use,TIERS};
}
else if(dpr>1.6){ // 3. lower resolution while moving, high-density screens only
  let full=null, low=false, tm=0;
  RP.controls.addEventListener('change',()=>{ if(RP.WALKING) return;
    if(!low){ full=R.getPixelRatio(); if(full>1.25){ low=true; setPR(Math.max(1,full*0.6)); } }
    clearTimeout(tm); tm=setTimeout(()=>{ if(low){ low=false; setPR(full); RP.requestRender(); } },260); }); }
});

})();
/* ===== x/glass.js ===== */
;(function(){
/* 12/11/26 Glass menus. Panels, map controls, cards and the readout become see-through frosted glass:
   lower opacity, stronger blur and colour lift, a light top edge. The render loop only draws when
   something changes, so the blur costs nothing while the view is still. Phones and low-core devices
   get a lighter blur. Turned off by Display > Glass menus, and by the system's reduce-transparency setting. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), root=document.documentElement;
const S=':is(.panel,.insp,.area,.popen,.mapctl,.compass,.hint,.wk-bar,.placebar,.p3card,.en-tip,.mapwrap .legend,.keys,.bmload,#tech-hud)';
const css=`
:root.glass{--glass:rgb(248 251 250 / .7);--glass-line:rgb(255 255 255 / .6);--glass-hi:rgb(255 255 255 / .7);--glass-tour:rgb(18 26 30 / .5)}
:root.glass[data-theme="dark"]{--glass:rgb(14 20 18 / .76);--glass-line:rgb(255 255 255 / .13);--glass-hi:rgb(255 255 255 / .16)}
@media (prefers-color-scheme:dark){:root.glass:not([data-theme="light"]){--glass:rgb(14 20 18 / .76);--glass-line:rgb(255 255 255 / .13);--glass-hi:rgb(255 255 255 / .16)}}
:root.glass ${S}{background:var(--glass)!important;border-color:var(--glass-line)!important;
  -webkit-backdrop-filter:blur(26px) saturate(1.8) brightness(1.05);backdrop-filter:blur(26px) saturate(1.8) brightness(1.05);
  box-shadow:inset 0 1px 0 var(--glass-hi),0 10px 34px rgb(0 0 0 / .22)!important}
/* dark: hold the backdrop down so a bright sky or lawn behind the glass never washes out the text */
:root.glass[data-theme="dark"] ${S}{-webkit-backdrop-filter:blur(26px) saturate(1.3) brightness(.55);backdrop-filter:blur(26px) saturate(1.3) brightness(.55)}
@media (prefers-color-scheme:dark){:root.glass:not([data-theme="light"]) ${S}{-webkit-backdrop-filter:blur(26px) saturate(1.3) brightness(.55);backdrop-filter:blur(26px) saturate(1.3) brightness(.55)}}
:root.glass #tech-hud{border-radius:8px;padding:5px 9px;border:1px solid var(--glass-line)}
:root.glass .tour{background:var(--glass-tour)!important;-webkit-backdrop-filter:blur(26px) saturate(1.6);backdrop-filter:blur(26px) saturate(1.6);box-shadow:inset 0 1px 0 rgb(255 255 255 / .14)}
:root.glass .insp header,:root.glass .tabbar{background:transparent!important;-webkit-backdrop-filter:none;backdrop-filter:none}
:root.glass.lite ${S},:root.glass.lite .tour{-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4)}
:root.glass.lite{--glass:rgb(248 251 250 / .78)}
:root.glass.lite[data-theme="dark"]{--glass:rgb(14 20 18 / .82)}
@media (prefers-color-scheme:dark){:root.glass.lite:not([data-theme="light"]){--glass:rgb(14 20 18 / .82)}}
@media (prefers-reduced-transparency:reduce){:root.glass ${S},:root.glass .tour{background:var(--panel)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root.glass ${S}{background:var(--panel)!important}}`;
const st=document.createElement('style'); st.id='x-glass'; st.textContent=css; document.head.appendChild(st);
const lite=(window.devicePixelRatio>1.6&&Math.min(screen.width,screen.height)<700)||(navigator.hardwareConcurrency||8)<=4;
let on=LS.get('rp-glass','1')==='1';
function apply(){ root.classList.toggle('glass',on); root.classList.toggle('lite',on&&lite); }
apply();
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab&&!$('ds-glass')){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-glass"><span class="sw" style="background:linear-gradient(135deg,#fff,#bcd7e6)"></span><span class="n">Glass menus</span><span class="d">see-through panels</span>';
  lab.before(l); const cb=l.querySelector('input'); cb.checked=on; cb.addEventListener('change',()=>{ on=cb.checked; LS.set('rp-glass',on?'1':'0'); apply(); }); }
});
})();

/* ===== x/sundate.js ===== */
;(function(){
/* 12/11/26 Sun study: any date. */
RPX.ready(RP=>{
  const first=document.querySelector('input[name="sday"]');
  const seg=first&&first.closest('.seg');
  if(!seg)return;
  const START=[0,31,59,90,120,151,181,212,243,273,304,334];
  const dayOf=md=>{const p=md.split('-');return START[+p[0]-1]+(+p[1])-1;};
  const fmt=n=>new Date(2027,0,1+n).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const row=document.createElement('div');
  row.className='range';
  row.id='sd-any';
  row.innerHTML='<label for="sd-date">Any date <b id="sd-date-v"></b></label><input type="range" id="sd-date" min="0" max="364" step="1">';
  seg.insertAdjacentElement('afterend',row);
  const hid=document.createElement('label');
  hid.hidden=true;
  hid.innerHTML='<input type="radio" name="sday" id="sd-any-r" value="6-21">';
  seg.appendChild(hid);
  const radio=document.getElementById('sd-any-r');
  const slider=document.getElementById('sd-date');
  const label=document.getElementById('sd-date-v');
  const show=n=>{slider.value=String(n);label.textContent=fmt(n);};
  slider.addEventListener('input',()=>{
    const n=+slider.value;
    const dt=new Date(2027,0,1+n);
    label.textContent=fmt(n);
    radio.value=(dt.getMonth()+1)+'-'+dt.getDate();
    radio.checked=true;
    const sun=document.getElementById('l-sun');
    if(sun&&!sun.checked){sun.checked=true;sun.dispatchEvent(new Event('change',{bubbles:true}));}
    radio.dispatchEvent(new Event('change',{bubbles:true}));
    const st=document.getElementById('stime');
    if(st)st.dispatchEvent(new Event('input',{bubbles:true}));
  });
  seg.addEventListener('change',e=>{
    const t=e.target;
    if(t===radio||t.name!=='sday')return;
    show(dayOf(t.value));
  });
  const cur=document.querySelector('input[name="sday"]:checked');
  show(dayOf(cur?cur.value:'6-21'));
});
})();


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

/* ===== x/models.js ===== */
;(function(){
/* 12/11/26 Model detail pass.
   1. Gutters (aluminum K-style, per the inspection) along both eaves, with downspouts at the corners (spots assumed).
   2. Neighbor houses are plain soft shapes, so this house is the one with the detail (12/24/26; they had made-up windows and doors).
   3. X-ray pipes inside the footprint now move with the basement when floors split or peel. */
RPX.ready(RP=>{
const THREE=RP.THREE, L=RP.local;
// ---------- 1. gutters and downspouts ----------
setTimeout(()=>{ try{
  if(!RP.roof||RP.roof.userData.gutters) return; RP.roof.userData.gutters=1;
  L.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(L.matrixWorld).invert(), bb=new THREE.Box3(), tmp=new THREE.Box3(), M=new THREE.Matrix4();
  RP.roof.traverse(o=>{ if(!o.isMesh||!o.geometry) return; const g=o.geometry; if(!g.boundingBox) g.computeBoundingBox(); M.multiplyMatrices(inv,o.matrixWorld); tmp.copy(g.boundingBox).applyMatrix4(M);
    if(tmp.max.x>39.5) return; bb.union(tmp); });
  if(bb.isEmpty()) return;
  const mat=new THREE.MeshLambertMaterial({color:0xf1f1ee}), eY=bb.min.y, u0=Math.max(bb.min.x,-1), u1=Math.min(bb.max.x,39);
  const toRoof=p=>RP.roof.worldToLocal(L.localToWorld(p));
  const piece=(geo,u,y,v,parent)=>{ const m=new THREE.Mesh(geo,mat); m.castShadow=true; const p=parent===RP.roof?toRoof(new THREE.Vector3(u,y,v)):(parent.worldToLocal(L.localToWorld(new THREE.Vector3(u,y,v)))); m.position.copy(p); parent.add(m); return m; };
  [bb.min.z-0.18,bb.max.z+0.18].forEach(v=>{ piece(new THREE.BoxGeometry(u1-u0,0.42,0.42),(u0+u1)/2,eY-0.12,v,RP.roof); });
  const f1=RP.f1||RP.house, gy=RP.GY;
  [[u0+0.4,bb.min.z-0.18],[u1-0.4,bb.min.z-0.18],[u0+0.4,bb.max.z+0.18],[u1-0.4,bb.max.z+0.18]].forEach(([u,v])=>{
    const h=eY-0.3-gy; piece(new THREE.BoxGeometry(0.26,h,0.2),u,gy+h/2,v,f1);
    piece(new THREE.BoxGeometry(0.26,0.2,1.2),u,gy+0.12,v+(v<12?-0.5:0.5),f1); });
  RP.requestRender(); window.__shadowDirty&&window.__shadowDirty();
}catch(e){ console.warn('gutters',e); } },900);

// ---------- 2. neighbor houses ----------
const done=new WeakSet();
function facade(w){ const P=w.geometry.parameters; if(!P||done.has(w)) return; done.add(w);
  const m=w.material.clone(), H=P.height;
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vP; varying vec3 vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vP=position; vN=normal;');
    sh.fragmentShader=`varying vec3 vP; varying vec3 vN;\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(abs(vN.y)<0.5){ float h=vP.y+${(H/2).toFixed(2)};
      vec3 c=vec3(0.50,0.485,0.455); c*=mix(0.72,1.0,smoothstep(0.0,5.5,h)); c*=0.985+0.015*step(0.5,fract(h/0.6));   // soft shade where it meets the ground, faint laps
      diffuseColor.rgb=c; }`); };
  m.customProgramCacheKey=()=>'nbrsoft'+H.toFixed(1);
  w.material=m; }
function scan(){ let n=0; RP.scene.traverse(o=>{ if(o.userData&&o.userData.nbr!==undefined){ const w=o.children.find(c=>c.isMesh&&c.geometry&&c.geometry.type==='BoxGeometry'&&c.geometry.parameters&&c.geometry.parameters.height>6); if(w){ facade(w); o.children.forEach(r=>{ if(r!==w&&r.material&&!r.material.userData.soft){ r.material.userData.soft=1; r.material.color.lerp(new THREE.Color(0x77756f),0.6); } }); n++; } } }); if(n) RP.requestRender(); return n; }
let tries=0; const iv=setInterval(()=>{ if(scan()||++tries>20) clearInterval(iv); },3000);

// ---------- 3. X-ray inside the footprint follows the basement ----------
setTimeout(()=>{ const X=window.__xrayGrp, B=RP.base; if(!X||!B) return;
  const inner=new THREE.Group(), c=new THREE.Vector3(), bx=new THREE.Box3();
  X.children.slice().forEach(o=>{ if(o.isSprite) c.copy(o.position); else { if(!o.geometry) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); bx.getCenter(c); }
    if(c.x>-0.5&&c.x<38.6&&c.z>-0.6&&c.z<24.9&&c.y<1.5){ X.remove(o); inner.add(o); } });
  X.add(inner); const y0=B.position.y;
  RPX.onFrame(()=>{ const dy=B.position.y-y0; if(Math.abs(inner.position.y-dy)>1e-3) inner.position.y=dy; });
},2500);
});
})();

/* RP map icon set: one line-icon family for every map button. */
(()=>{
const I = {
  zoomIn: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M8 10.5h5M10.5 8v5M16 16l5.5 5.5"/>',
  zoomOut: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M8 10.5h5M16 16l5.5 5.5"/>',
  tilt3d: '<path d="M12 2.5l8 4.5v9l-8 4.5-8-4.5v-9z"/><path d="M4 7l8 4.5 8-4.5M12 11.5v9"/>',
  tilt2d: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-2.8 3-2.8 16 0 19M12 2.5c2.8 3 2.8 16 0 19"/>',
  home: '<path d="M3 10.5L12 3l9 7.5V21H3z"/><path d="M10 21v-5h4v5"/>',
  trees: '<path d="M12 3l6 8h-3l4 5.5H5l4-5.5H6z"/><path d="M12 16.5V21"/>',
  night: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  xray: '<path d="M2.5 12C5 7.5 8.5 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 2.5v2M20 2.5v2M4 19.5v2M20 19.5v2"/>',
  fly: '<path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-3.5-7.5L3.5 10z"/>',
  site: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  lot: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 8h8v8H8z"/>',
  house: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
  street: '<path d="M7 2.5v19M17 2.5v19"/><path d="M12 3v3.5M12 10.25v3.5M12 17.5v3.5"/>',
  basement: '<path d="M12 3v15M7 13l5 5 5-5"/><path d="M3 21h18"/>',
  layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5l9 4.5 9-4.5"/>',
  floor2: '<path d="M4 4h16v6H4zM4 14h16v6H4z"/>',
  floor1: '<path d="M4 9h16v6H4z"/>',
  split: '<rect x="3" y="4" width="4.5" height="16" rx="1"/><rect x="16.5" y="4" width="4.5" height="16" rx="1"/><path d="M11 12H8.5M10 10.5L8.5 12 10 13.5M13 12h2.5M14 10.5l1.5 1.5-1.5 1.5"/>',
  clean: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17v4M17 19h4"/>',
  utilities: '<path d="M9 3v5M15 3v5"/><path d="M6.5 8h11v4a5.5 5.5 0 0 1-11 0z"/><path d="M12 17.5V21"/>',
  zoning: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  survey: '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  measure: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  pin: '<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
  clear: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  paint: '<path d="M20.5 3.5l-9 9"/><path d="M11.5 12.5c-2.5 0-4 1.5-4 3.5 0 1.5-1 2.5-2 3 1.5 1 6 1.5 7.5.5 1-1 1-2.5.5-3.5z"/>',
  reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 3.5V8.5h5"/>',
  rotate: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V8.5h-5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  trace: '<circle cx="5" cy="19" r="1.4" fill="currentColor"/><circle cx="19" cy="5" r="1.4" fill="currentColor"/><path d="M6.5 17.5C9 12 15 12 17.5 6.5"/>',
  check: '<circle cx="12" cy="12" r="9.5"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
  network: '<circle cx="12" cy="5.5" r="2.5"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M10.5 7.5l-3.5 8.5M13.5 7.5l3.5 8.5M8 18.5h8"/>',
  plus: '<path d="M12 4.5v15M4.5 12h15"/>',
  list: '<path d="M9 6.5h11.5M9 12h11.5M9 17.5h11.5"/><circle cx="4.5" cy="6.5" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="17.5" r="1" fill="currentColor"/>',
  download: '<path d="M12 3.5v12M7 10.5l5 5 5-5"/><path d="M3.5 15.5v3.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3.5"/>',
  shield: '<path d="M12 2.5l8 3v6c0 4.8-3.4 8.6-8 10-4.6-1.4-8-5.2-8-10v-6z"/>',
  wrench: '<path d="M14.5 4.5a5 5 0 0 0-6.2 6.5L3.5 16a2.1 2.1 0 0 0 3 3l5-4.8A5 5 0 0 0 19.5 9.5l-2.5 2.5-2.8-.5-.5-2.8 2.5-2.5z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z"/><path d="M12 6.5v14"/>',
  file: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8 13h8M8 17h5"/>',
  zip: '<rect x="3" y="3.5" width="18" height="5" rx="1"/><path d="M5 8.5v11.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 12.5h4"/>',
  area: '<path d="M5 6l8-3 6 5-2 9-9 2-3-6z"/><circle cx="5" cy="6" r="1.4" fill="currentColor"/><circle cx="19" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="19" r="1.4" fill="currentColor"/>',
  height: '<path d="M12 21V4M8 8l4-4 4 4M3 21h18"/>',
  profile: '<path d="M3 3.5v17h18"/><path d="M6.5 15l4-5 3.5 3.5 4.5-6"/>',
  camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.5l1.5-2.5h6l1.5 2.5h2.5a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  ar: '<path d="M12 7.5l4 2.3v4.5l-4 2.3-4-2.3V9.8z"/><path d="M3 8V4.5h3.5M17.5 4.5H21V8M21 16v3.5h-3.5M6.5 19.5H3V16"/>',
  save: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21L12 16.5 6.5 21V4.5a1 1 0 0 1 1-1z"/>',
  close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>'
};

const ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ri"';
const svg = name => '<svg '+ATTRS+'>'+(I[name]||'')+'</svg>';
window.RPIcons = {I, svg};

const CSS = '.ri{width:18px;height:18px;flex:none;vertical-align:-3px}' +
  'button .ri+span, button .ri + *{margin-left:0}' +
  'button.has-ri{display:inline-flex;align-items:center;gap:6px;justify-content:center}' +
  '.views button.has-ri,.floors button.has-ri,.presets button.has-ri{flex-direction:column;gap:2px;padding-top:6px;padding-bottom:5px;line-height:1.1}.views button.has-ri .ri,.floors button.has-ri .ri,.presets button.has-ri .ri{width:17px;height:17px;vertical-align:0}' +
  '.mapctl button .ri{width:20px;height:20px}' +
  '@media (prefers-reduced-motion:no-preference){button.has-ri .ri{transition:transform .18s ease}button.has-ri:active .ri{transform:scale(.9)}}';
try {
  if (!document.getElementById('ri-css')) {
    const st = document.createElement('style');
    st.id = 'ri-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
} catch (e) {}

const MC = {'mc-in':'zoomIn','mc-out':'zoomOut','mc-town':'globe','mc-home':'home','mc-trees':'trees','mc-night':'night','mc-xray':'xray','mc-fly':'fly'};
const TXT = [
  ['#v-site','site'], ['#v-lot','lot'], ['#v-house','house'], ['#v-street','street'], ['#v-base','basement'],
  ['[data-fl="all"]','layers'], ['[data-fl="2"]','floor2'], ['[data-fl="1"]','floor1'], ['[data-fl="B"]','basement'], ['[data-fl="split"]','split'],
  ['[data-p="clean"]','clean'], ['[data-p="util"]','utilities'], ['[data-p="plan"]','zoning'], ['[data-p="survey"]','survey'],
  ['#t-measure','measure'], ['#t-clear','clear'], ['#t-pin','pin'],
  ['#paint-front','paint'], ['#paint-reset','reset'], ['#g-rot','rotate'],
  ['#s-best','target'], ['#s-far','target'], ['#g-best','target'],
  ['#bu-trace','trace'], ['#bu-check','check'], ['#nt-plan','network'], ['#nt-add','plus'], ['[data-bt="net"]','list'],
  ['#ha-kit','download'], ['#open-emerg','shield'], ['#open-maint','wrench'], ['#open-book','book'], ['#open-file','file'],
  ['#bk-zip','zip'], ['#bk-json','download'], ['#t3-fly','globe'], ['#open-area','site'], ['#sv-save','save'],
  ['#t-area','area'], ['#t-height','height'], ['#t-profile','profile'], ['#ar-glb','ar'], ['#ar-usdz','ar']
];

const safe = fn => { try { fn(); } catch (e) {} };

// Map controls: replace the existing svg (or text) and keep aria-label/title.
function setMc(mc){
  for (const id in MC){
    const name = MC[id];
    const b = mc.querySelector('#'+id);
    if (!b || (b.dataset.ri === name && b.querySelector('.ri'))) continue;
    const old = b.querySelector('svg');
    if (old) old.outerHTML = svg(name); else b.innerHTML = svg(name);
    b.dataset.ri = name;
  }
}

// Text buttons: prepend an icon, never touch the text or listeners.
function setTxt(root){
  for (const [sel, name] of TXT) safe(() => {
    const b = root.querySelector(sel);
    if (!b || b.querySelector('.ri')) return;
    b.insertAdjacentHTML('afterbegin', svg(name));
    b.classList.add('has-ri');
  });
}

// Close-only buttons: swap the x glyph for the close icon.
function setClose(root){
  for (const b of root.querySelectorAll('button.x')) safe(() => {
    const t = b.textContent.trim();
    if ((t === '×' || t === '✕') && !b.querySelector('.ri')) {
      b.textContent = '';
      b.insertAdjacentHTML('beforeend', svg('close'));
      b.classList.add('has-ri');
    }
  });
}

function apply(root = document){
  safe(() => { const mc = root.querySelector('#mapctl'); if (mc) setMc(mc); });
  safe(() => setTxt(root));
  safe(() => setClose(root));
  safe(watch);
}

// Re-apply map controls when other scripts rebuild #mapctl (debounced).
let obsT = 0, watched = null;
const obs = new MutationObserver(() => {
  clearTimeout(obsT);
  obsT = setTimeout(() => safe(() => {
    const mc = document.getElementById('mapctl');
    if (mc) setMc(mc);
  }), 100);
});
function watch(){
  const mc = document.getElementById('mapctl');
  if (mc && mc !== watched) { watched = mc; obs.observe(mc, {childList: true}); }
}

function init(){
  apply();
  setTimeout(() => apply(), 1500);
  setTimeout(() => apply(), 5000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

(() => {
  'use strict';
  const KEY = 'rp-sound';
  const NAV = new Set(['mc-in', 'mc-out', 'mc-home', 'mc-town', 'mc-tilt', 'mc-fly']);
  const VIEW_SEL = '#v-site,#v-lot,#v-house,#v-street,#v-base';
  const SPLIT_SEL = 'button[data-fl="split"]';
  const last = Object.create(null);
  let on = false, ctx = null, master = null, noiseBuf = null;

  try { on = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 20;
      comp.ratio.value = 2;
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // Fast attack, exponential decay envelope.
  function shape(g, t, dur, peak, att) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // Oscillator gliding f0 -> f1 over dur.
  function tone(type, f0, f1, t, dur, peak) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    shape(g, t, dur, peak, 0.004);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Short lowpass-filtered noise burst.
  function burst(t, dur, peak) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass';
    f.frequency.value = 4000;
    shape(g, t, dur, peak, 0.003);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.01);
  }

  // Bandpass noise sweep 300 -> 1400 -> 500 Hz, Q 0.8.
  function sweep(t, dur, peak) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(1400, t + dur * 0.5);
    f.frequency.exponentialRampToValueAtTime(500, t + dur);
    shape(g, t, dur, peak, dur * 0.4);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.8);
    s.stop(t + dur + 0.02);
  }

  const CUES = {
    tap: t => tone('triangle', 1800, 1200, t, 0.04, 0.5),
    toggleOn: t => { tone('sine', 660, 660, t, 0.06, 0.5); tone('sine', 990, 990, t + 0.06, 0.06, 0.5); },
    toggleOff: t => { tone('sine', 990, 990, t, 0.06, 0.5); tone('sine', 660, 660, t + 0.06, 0.06, 0.5); },
    snap: t => { tone('sine', 2400, 2400, t, 0.025, 0.4); burst(t, 0.015, 0.3); },
    whoosh: t => sweep(t, 0.6, 0.5),
    peel: t => { tone('sine', 180, 240, t, 0.25, 0.5); sweep(t, 0.3, 0.15); },
    done: t => { tone('sine', 880, 880, t, 0.3, 0.4); tone('sine', 1320, 1320, t, 0.3, 0.4); }
  };

  function play(name) {
    try {
      if (!on || document.hidden || !CUES[name]) return;
      const now = Date.now();
      if (last[name] && now - last[name] < 60) return;
      last[name] = now;
      getCtx();
      CUES[name](ctx.currentTime + 0.005);
    } catch (e) { /* never throw */ }
  }

  function setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function mountToggle() {
    try {
      const glass = document.getElementById('ds-glass');
      if (!glass || document.getElementById('ds-sound')) return;
      const gl = glass.closest('label');
      if (!gl) return;
      const lbl = document.createElement('label');
      lbl.className = gl.className;
      lbl.innerHTML = '<input type="checkbox" id="ds-sound"><span class="sw" style="background:linear-gradient(135deg,#ffe9a8,#f2c400)"></span><span class="n">Sound cues</span><span class="d">soft clicks and swooshes</span>';
      const inp = lbl.querySelector('input');
      inp.checked = on;
      gl.after(lbl);
      inp.addEventListener('change', () => {
        setOn(inp.checked);
        if (inp.checked) play('toggleOn');
      });
    } catch (e) { /* ignore */ }
  }

  function boot() {
    mountToggle();
    setTimeout(mountToggle, 2000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  document.addEventListener('click', e => {
    try {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      if (NAV.has(b.id) || b.matches(VIEW_SEL)) play('whoosh');
      else if (b.matches(SPLIT_SEL)) play('peel');
      else if (b.hasAttribute('aria-pressed')) {
        setTimeout(() => {
          try { play(b.getAttribute('aria-pressed') === 'true' ? 'toggleOn' : 'toggleOff'); } catch (err) { /* ignore */ }
        }, 0);
      } else play('tap');
    } catch (err) { /* ignore */ }
  }, { capture: true, passive: true });

  window.addEventListener('rp:snap', () => play('snap'));
  window.addEventListener('rp:done', () => play('done'));

  window.RPSound = { play, on: () => on, setOn };
})();

/* 12/11/26 premium details: hover highlight + name tag (mouse only), haptics on snaps and floor switches,
   depth-of-field toggle, loading screen hand-off. Icons and sound live in their own IIFEs. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), T=RP.THREE;
// ---------- loading screen hand-off ----------
// The heavy setup (terrain, trees, joining the house) happens behind it, so the opening flight has the phone to itself. At most 12 s.
{ const t0=performance.now(); let up=0; const w=setInterval(()=>{ const now=performance.now(), late=now-t0>12000; if(!up&&(RP.P2.ready||RP.P2.err)) up=now;
  if(!late&&!(window.__warm&&up&&now-up>900&&now-t0>1900)) return; clearInterval(w); try{ window.__batch&&window.__batch.joinAll(); }catch(e){ console.warn('batch',e); }
  RP.requestRender(); requestAnimationFrame(()=>requestAnimationFrame(()=>{ window.__rpLoad&&window.__rpLoad.done(); })); },100); }

// ---------- haptics (phones only; Android vibrates, iPhone Safari ignores it) ----------
const coarse=matchMedia('(pointer: coarse)').matches;
const buzz=ms=>{ if(coarse&&navigator.vibrate){ try{ navigator.vibrate(ms); }catch(e){} } };
addEventListener('rp:snap',()=>buzz(8));
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.floors button[data-fl],#mc-tilt,.views button'); if(b) buzz(b.dataset.fl==='split'?[6,40,10]:12); },true);

// ---------- depth of field toggle (Display) ----------
const glass=$('ds-glass');
if(glass&&!$('ds-dof')&&window.__NXDOF){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-dof"><span class="sw" style="background:radial-gradient(circle,#fff 30%,#9ab 100%)"></span><span class="n">Depth of field</span><span class="d">soft background in close-ups</span>';
  glass.closest('label').after(l); const c=$('ds-dof'); c.checked=RPX.LS.get('rp-dof','1')!=='0';
  c.addEventListener('change',()=>{ RPX.LS.set('rp-dof',c.checked?'1':'0'); RP.requestRender(); }); }

// ---------- hover highlight with a name tag (mouse and pen only) ----------
if(!matchMedia('(hover: hover) and (pointer: fine)').matches||!RP.hotHit) return;
const name=(k,id)=>{ const I=RP.INFO&&RP.INFO[k]; if(!I) return null; try{ const t=typeof I.t==='function'?I.t(id):I.t; return t?String(t):null; }catch(e){ return null; } };
const tag=document.createElement('div'); tag.className='rp-htag'; tag.setAttribute('aria-hidden','true'); document.body.appendChild(tag);
const st=document.createElement('style'); st.textContent=`.rp-htag{position:fixed;z-index:60;pointer-events:none;padding:4px 9px;border-radius:7px;font:600 12px var(--f-ui,system-ui);letter-spacing:.01em;
  color:#fff;background:rgba(18,28,36,.78);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,.18);
  opacity:0;transform:translate(-50%,-150%) scale(.96);transition:opacity .14s ease,transform .14s ease;white-space:nowrap}
.rp-htag.on{opacity:1;transform:translate(-50%,-170%) scale(1)}
@media (prefers-reduced-motion:reduce){.rp-htag{transition:none}}`; document.head.appendChild(st);
const fill=new T.MeshBasicMaterial({color:0xf2c400,transparent:true,opacity:0.12,depthWrite:false});
const edge=new T.LineBasicMaterial({color:0xf2c400,transparent:true,opacity:0.95,depthTest:false});
const hl=new T.Group(); hl.renderOrder=20; RP.scene.add(hl); hl.visible=false;
let cur=null, last=0, pend=null, busy=false;
function setHL(m){ if(m===cur) return; cur=m; hl.children.forEach(c=>{ if(c.isLineSegments) c.geometry.dispose(); }); hl.clear(); hl.visible=!!m;
  if(m){ const f=new T.Mesh(m.geometry,fill), l=new T.LineSegments(new T.EdgesGeometry(m.geometry,25),edge); l.renderOrder=20; hl.add(f,l);
    m.updateMatrixWorld(true); hl.matrixAutoUpdate=false; hl.matrix.copy(m.matrixWorld); hl.matrixWorldNeedsUpdate=true; }
  RP.stage.style.cursor=m?'pointer':''; RP.requestRender(); }
function probe(e){ busy=false; if(RP.WALKING||document.querySelector('.placing')){ setHL(null); tag.classList.remove('on'); return; }
  let m=null; try{ m=RP.hotHit(e); }catch(_){}
  const n=m&&name(m.userData.hot,m.userData.id);
  if(!n){ setHL(null); tag.classList.remove('on'); return; }
  setHL(m); tag.textContent=n; tag.style.left=e.clientX+'px'; tag.style.top=e.clientY+'px'; tag.classList.add('on'); }
RP.stage.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'&&e.pointerType!=='pen') return; if(e.buttons){ if(cur){ setHL(null); tag.classList.remove('on'); } return; }
  tag.style.left=e.clientX+'px'; tag.style.top=e.clientY+'px'; pend=e; const t=performance.now();
  if(!busy&&t-last>60){ last=t; busy=true; requestAnimationFrame(()=>probe(pend)); } },{passive:true});
RP.stage.addEventListener('pointerleave',()=>{ setHL(null); tag.classList.remove('on'); });
RP.stage.addEventListener('pointerdown',()=>{ tag.classList.remove('on'); },{passive:true});
});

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
const wide=()=>Math.min(1.8,Math.max(1,0.8*innerHeight/Math.max(1,innerWidth)));   // step back on a tall screen so the subject fits
const fly=(d,pol,az)=>T3.flyTo(hw.x,hw.z,d<2000?d*wide():d,pol,az);
const css=document.createElement('style'); css.textContent=`
.sr-lb{position:fixed;left:0;right:0;height:9vh;z-index:46;background:#020406;pointer-events:none;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.7,.2,1)}.sr-lb.t{top:0;transform-origin:top}.sr-lb.b{bottom:0;transform-origin:bottom}.sr-on .sr-lb{transform:scaleY(1)}
.sr-on #panel,.sr-on .mapctl,.sr-on #hint,.sr-on #compass,.sr-on #tech-hud,.sr-on .tabbar{opacity:0!important;pointer-events:none!important;transition:opacity .6s}
.sr-film{position:fixed;inset:0;z-index:47;pointer-events:none;color:#fff;font-family:var(--f-ui,system-ui)}
.sr-film::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgb(3 7 10 / .74),rgb(3 7 10 / .30) 36%,transparent 62%)}.sr-film:has(.sr-title)::before{background:radial-gradient(ellipse at center,rgb(3 7 10 / .58),rgb(3 7 10 / .18) 62%,transparent)}
.sr-on .pins3d{opacity:0!important;pointer-events:none}.sr-on .pins3d *{pointer-events:none!important}
.sr-card{position:absolute;left:max(28px,6vw);bottom:calc(9vh + 28px);max-width:min(560px,calc(100vw - 56px));text-shadow:0 2px 30px rgba(0,0,0,.6)}
.sr-card b{display:block;font:700 clamp(54px,11vw,120px)/.9 var(--f-disp,var(--f-ui,system-ui));letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.sr-card span{display:block;margin-top:12px;font:500 clamp(15px,3.6vw,21px)/1.35 var(--f-ui,system-ui);color:#e4ebf0;max-width:30ch}
.sr-card small{display:block;margin-top:8px;font:400 12.5px/1.4 var(--f-num,ui-monospace,monospace);color:#c4d0d9}
.sr-card>*{opacity:0;transform:translateY(18px);filter:blur(6px);transition:opacity .9s ease,transform 1.1s cubic-bezier(.2,.7,.2,1),filter .9s ease}.sr-card.in>*{opacity:1;transform:none;filter:none}.sr-card.in>:nth-child(2){transition-delay:.18s}.sr-card.in>:nth-child(3){transition-delay:.36s}
.sr-card.out>*{opacity:0;transform:translateY(-10px);transition-duration:.5s;transition-delay:0s}
.sr-title{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px}
.sr-title.end{place-items:end center;padding-bottom:calc(9vh + 5vh)}.sr-film:has(.sr-title.end)::before{background:linear-gradient(to top,rgb(3 7 10 / .86),rgb(3 7 10 / .4) 38%,transparent 64%)}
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
 {t:14000,card:['1966','Permit No. 53, issued May 15, 1966','Hampden building permit'],go:()=>{ S.ln&&lines(false); fly(330,0.98); }},
 {t:21500,card:['1,715 sf','A gambrel colonial: 924 sf down, 791 sf up, 3 bedrooms','Measured plan. The assessor lists 1,786 sf.'],go:()=>fly(150,1.17),orbit:0.06},
 {t:29000,card:['109 ft','Private well, drilled March 30, 1966. Water stands 10 ft down.','MassDEP well 636687. Some line routes are estimates.'],go:()=>{ window.__noLabels=false; press('mc-xray',true)&&(S.x=true); fly(210,0.82); },orbit:0.05},
 {t:37000,card:['233 ft','Above sea level, on the old shore of Glacial Lake Hitchcock','USGS GQ-678; yard elevation from LiDAR'],go:()=>{ window.__noLabels=true; if(S.x){ press('mc-xray',false); S.x=false; } fly(150,1.3,0.95); },orbit:0.07},
 {t:45500,end:true,go:()=>fly(210,1.25)}];
// one afternoon passes during the film: shadows stretch, the sun sets on the last card and the windows come on (film ms, minutes of the day)
const CLOCK=[[0,930],[14000,1020],[29000,1110],[36500,1185],[44500,1330],[52000,1350]];
function clock(t){ const st=$('stime'), i=Math.max(0,CLOCK.findIndex((c,k)=>k===CLOCK.length-1||t<CLOCK[k+1][0])), A=CLOCK[i], B=CLOCK[Math.min(CLOCK.length-1,i+1)], f=B===A?1:Math.min(1,(t-A[0])/(B[0]-A[0]));
  st.value=A[1]+(B[1]-A[1])*f; st.dispatchEvent(new Event('input',{bubbles:true})); }
function clockOn(){ const st=$('stime'), sun=$('l-sun'); if(!st||!sun) return; press('mc-night',false); S.clk={v:st.value,sun:sun.checked,step:st.step,at:-1e9}; st.step='any'; if(!sun.checked){ sun.checked=true; sun.dispatchEvent(new Event('change',{bubbles:true})); } clock(0); }
function clockOff(){ const st=$('stime'), sun=$('l-sun'), c=S.clk; if(!c) return; S.clk=null; st.step=c.step; st.value=c.v; st.dispatchEvent(new Event('input',{bubbles:true})); sun.checked=c.sun; sun.dispatchEvent(new Event('change',{bubbles:true})); }
// the lot lines and the survey grid are drafting aids: only the acreage card needs them
const lines=v=>{ const e=$('l-lines'); if(e&&e.checked!==v) e.click(); }, grid=v=>{ const g=window.__gridU; if(g) g.uGrid.value=v; };
const LEN=52000; const S={el:null,t:0,last:0,raf:0,i:-1,x:false,n:false,hold:false,lb:null};
function score(on){ const M=window.RPScore; if(!M) return; if(on&&RPX.LS.get('rp-ls-sound','0')==='1'){ M.start(); M.set('k66'); setTimeout(()=>S.el&&M.set('warm'),36000); } else M.stop(); }
function card(c){ const box=S.el.querySelector('.sr-card'); box.classList.add('out'); setTimeout(()=>{ if(!S.el) return; box.className='sr-card'; window.RPHaptic&&window.RPHaptic('card'); box.innerHTML=`<b>${esc(c[0])}</b><span>${esc(c[1])}</span><small>${esc(c[2])}</small>`; void box.offsetWidth; box.classList.add('in'); },reduce?0:450); }
function title(t,end){ const d=document.createElement('div'); d.className='sr-title'+(end?' end':''); d.innerHTML=`<div><h2>${esc(t[0])}</h2><p>${esc(t[1])}</p>${t[2]?`<small>${esc(t[2])}</small>`:''}${end?'<div class="sr-end"><button type="button" class="pri" data-a="story">Play the story of the land</button><button type="button" data-a="again">Watch again</button><button type="button" data-a="x">Done</button></div>':''}</div>`;
  S.el.appendChild(d); requestAnimationFrame(()=>d.classList.add('in')); window.RPHaptic&&window.RPHaptic(end?'welcome':'card'); if(end) d.addEventListener('click',e=>{ const a=e.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a; if(k==='again'){ stop(); start(); } else { stop(); if(k==='story'&&window.RPLandStory) window.RPLandStory.open(0); } });
  return d; }
function hold(){ S.hold=true; }
function start(){ if(S.el) return; if(window.RPLandStory) window.RPLandStory.close(); const el=document.createElement('div'); el.className='sr-film'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Showcase film');
  el.innerHTML='<div class="sr-card"></div><div class="sr-ctl"><button type="button" data-a="x">Close</button></div><div class="sr-bar"></div>'; document.body.appendChild(el); S.el=el;
  S.lb=['t','b'].map(k=>{ const d=document.createElement('div'); d.className='sr-lb '+k; document.body.appendChild(d); return d; }); requestAnimationFrame(()=>document.body.classList.add('sr-on'));
  el.querySelector('[data-a="x"]').onclick=stop; el.addEventListener('keydown',e=>{ if(e.key==='Escape') stop(); }); setTimeout(()=>el.querySelector('[data-a="x"]').focus(),60);
  RP.stage.addEventListener('pointerdown',hold,{passive:true}); RP.stage.addEventListener('wheel',hold,{passive:true});
  if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek');
  const fz=$('t3-flood'); S.fz=!!(fz&&fz.checked); if(S.fz) fz.click();   // flood tint off for a clean picture; put back at the end
  clockOn(); S.ln=!!($('l-lines')||{}).checked; S.gr=window.__gridU?window.__gridU.uGrid.value:0; grid(0); window.__noLabels=true; S.t=0; S.i=-1; S.hold=false; S.last=performance.now(); score(true); try{ window.dispatchEvent(new CustomEvent('rp:fly')); }catch(e){}
  const f=now=>{ if(!S.el) return; const dt=Math.min(100,now-S.last); S.last=now; S.t+=dt; if(S.clk&&S.t-S.clk.at>160&&S.t<LEN){ S.clk.at=S.t; clock(S.t); }
    while(S.i+1<SHOTS.length&&S.t>=SHOTS[S.i+1].t){ S.i++; const s=SHOTS[S.i]; S.hold=false; try{ s.go(); }catch(e){ console.warn('showcase',e); }
      const old=S.el.querySelector('.sr-title'); if(old){ old.classList.add('out'); setTimeout(()=>old.remove(),900); }
      if(s.title) title(s.title); else if(s.card) card(s.card); else if(s.end){ const b=S.el.querySelector('.sr-card'); b.classList.add('out'); title(['Welcome home',window.RPVisitor&&window.RPVisitor()?'Built in 1966. Now have a look around yourself.':'Built in 1966. Yours since November 2026.'],true); } }
    const s=SHOTS[Math.max(0,S.i)]; if(s.orbit&&!reduce&&!S.hold&&S.t-s.t>2400){ const a=s.orbit*dt/1000, tg=ctl.target, p=cam.position, x=p.x-tg.x, z=p.z-tg.z, ca=Math.cos(a), sa=Math.sin(a); p.x=tg.x+x*ca-z*sa; p.z=tg.z+x*sa+z*ca; ctl.update(); RP.requestRender(); }
    S.el.querySelector('.sr-bar').style.width=Math.min(100,S.t/LEN*100)+'%';
    S.raf=requestAnimationFrame(f); };
  S.raf=requestAnimationFrame(f); }
function stop(){ if(!S.el) return; cancelAnimationFrame(S.raf); score(false); if(S.fz){ const fz=$('t3-flood'); if(fz&&!fz.checked) fz.click(); S.fz=false; } clockOff(); if(S.ln) lines(true); grid(S.gr); window.__noLabels=false; if(S.x) press('mc-xray',false); if(S.n) press('mc-night',false); S.x=S.n=false;
  document.body.classList.remove('sr-on'); const el=S.el, lb=S.lb; S.el=null; S.lb=null; el.style.transition='opacity .5s'; el.style.opacity='0'; setTimeout(()=>{ el.remove(); lb&&lb.forEach(d=>d.remove()); },900);
  RP.stage.removeEventListener('pointerdown',hold); RP.stage.removeEventListener('wheel',hold); }
window.RPShowcase={start,stop,seek:t=>{ S.t=t; }};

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


/* 12/15/26 Then and now. Freezes the current 3D view, shows today's picture on the right of a draggable line and
   the chosen era live on the left (old atlases and topo maps for the town, 1952 / 1990s / 2001 aerials for the lot).
   Uses the same map buttons as the time slider and puts the view back when it closes. Deep link: #then-now. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ERAS=[['1857','m1857',null,'1857 county map'],['1870','m1870',null,'1870 Beers atlas'],['1893','t1893',null,'1893 USGS topo'],['1912','m1912',null,'1912 atlas'],
  ['1952','a1952','1952','1952 aerial'],['1979','topo79',null,'1979 USGS topo'],['1990s','bw90','1990s','1990s aerial'],['2001','aerial','2001','2001 aerial, lot only']];
const has=k=>!!document.querySelector(`#t3-bg button[data-k="${k}"]`);
const pressed=sel=>{ const b=document.querySelector(sel+'[aria-pressed="true"]'); return b; };
const press=b=>{ if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const css=document.createElement('style'); css.textContent=`
.tn{position:fixed;z-index:42;inset:0;pointer-events:none}
.tn-img{position:absolute;pointer-events:none;user-select:none;-webkit-user-select:none}
.tn-hit{position:absolute;pointer-events:auto;cursor:ew-resize;touch-action:none}
.tn-line{position:absolute;top:0;bottom:0;width:0;border-left:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 24px rgba(0,0,0,.35);pointer-events:none}
.tn-knob{position:absolute;top:50%;left:-22px;width:44px;height:44px;margin-top:-22px;border-radius:50%;background:#fff;color:#14181c;display:grid;place-items:center;box-shadow:0 4px 18px rgba(0,0,0,.4);pointer-events:auto;cursor:ew-resize;border:0;touch-action:none}
.tn-knob:focus-visible{outline:3px solid #f2c400;outline-offset:2px}
.tn-tag{position:absolute;top:14px;padding:6px 12px;border-radius:16px;background:rgba(10,14,18,.62);color:#fff;font:700 13px var(--f-ui,system-ui);white-space:nowrap;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.tn-tag small{font-weight:500;opacity:.8;margin-left:6px}
.tn-bar{position:fixed;z-index:43;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:4px;padding:6px;border-radius:26px;background:rgba(12,16,20,.66);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);color:#fff;max-width:calc(100vw - 20px);box-sizing:border-box;font:600 13px var(--f-ui,system-ui);animation:tnIn .4s cubic-bezier(.2,.7,.2,1) both}
@keyframes tnIn{from{opacity:0;transform:translate(-50%,14px)}}
.tn-yrs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory}.tn-yrs::-webkit-scrollbar{display:none}
.tn-bar button{flex:none;min-height:38px;padding:0 11px;border-radius:19px;border:0;background:transparent;color:#fff;font:inherit;cursor:pointer;scroll-snap-align:center;white-space:nowrap}
.tn-bar button[aria-pressed=true]{background:#f2c400;color:#14181c}.tn-bar .sep{width:1px;height:24px;background:rgba(255,255,255,.2);flex:none;margin:0 2px}
.tn-bar button:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.tn-wait{position:fixed;z-index:43;left:50%;top:calc(70px + env(safe-area-inset-top,0px));transform:translateX(-50%);padding:6px 14px;border-radius:16px;background:rgba(10,14,18,.62);color:#fff;font:600 13px var(--f-ui,system-ui);opacity:0;transition:opacity .3s;pointer-events:none}.tn-wait.on{opacity:1}
@media (max-width:700px){.tn-bar{left:10px;right:10px;transform:none;flex-wrap:wrap;justify-content:center;border-radius:22px}.tn-yrs{width:100%}@keyframes tnIn{from{opacity:0}}.tn-tag{font-size:12px}}
@media (prefers-reduced-motion:reduce){.tn-bar{animation:none}}`;
document.head.appendChild(css);
const S={el:null,bar:null,img:null,f:0.5,era:null,prevBg:null,prevGy:null,tok:0};
const H=n=>window.RPHaptic&&window.RPHaptic(n);
function grab(tries){ return new Promise((ok,no)=>{ RP.requestRender(); requestAnimationFrame(()=>{ try{ const src=RP.renderer.domElement, c=document.createElement('canvas'); c.width=src.width; c.height=src.height; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const p=x.getImageData(c.width>>1,c.height>>1,1,1).data; if(p[3]===0&&tries>0) return grab(tries-1).then(ok,no); ok(c); }catch(e){ no(e); } }); }); }
function rect(){ return RP.renderer.domElement.getBoundingClientRect(); }
function layout(){ if(!S.el) return; const r=rect(); [S.img,S.hit].forEach(n=>{ n.style.left=r.left+'px'; n.style.top=r.top+'px'; n.style.width=r.width+'px'; n.style.height=r.height+'px'; }); place(); }
function place(){ const r=rect(), x=r.width*S.f; S.img.style.clipPath=`inset(0 0 0 ${x}px)`; S.line.style.left=(r.left+x)+'px'; S.line.style.top=r.top+'px'; S.line.style.height=r.height+'px';
  S.tl.style.left=(r.left+Math.max(10,x-S.tl.offsetWidth-14))+'px'; S.tl.style.top=(r.top+14)+'px'; S.tr.style.left=(r.left+Math.min(r.width-S.tr.offsetWidth-10,x+14))+'px'; S.tr.style.top=(r.top+14)+'px';
  S.tl.style.opacity=x>S.tl.offsetWidth+24?1:0; S.tr.style.opacity=r.width-x>S.tr.offsetWidth+24?1:0; S.knob.setAttribute('aria-valuenow',Math.round(S.f*100)); }
function sweep(from,to,ms){ if(reduce){ S.f=to; place(); return; } const t0=performance.now(); const f=t=>{ if(!S.el) return; const k=Math.min(1,(t-t0)/ms), e=1-Math.pow(1-k,3); S.f=from+(to-from)*e; place(); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function setEra(e){ S.era=e; const tok=++S.tok; S.bar.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.y===e[0]));
  S.tl.innerHTML=`${esc(e[0])}<small>${esc(e[3].replace(/^\d+s? /,''))}</small>`; H('tick');
  const w=S.wait; w.textContent=`Loading ${e[0]}…`; w.classList.add('on');
  press(document.querySelector(`#t3-bg button[data-k="${e[1]}"]`)); const gy=document.querySelector(`#gyears button[data-y="${e[2]||'2025'}"]`); setTimeout(()=>{ if(tok===S.tok) press(gy); },450);
  setTimeout(()=>{ if(tok!==S.tok||!S.el) return; w.classList.remove('on'); RP.requestRender(); sweep(Math.min(.92,S.f+.3),.5,1100); },1700); place(); }
async function open(year){ if(S.el) return; if(window.RPLandStory) window.RPLandStory.close(); if(window.RPShowcase) window.RPShowcase.stop();
  const eras=ERAS.filter(e=>has(e[1])); if(!eras.length) return;
  S.prevBg=pressed('#t3-bg button'); S.prevGy=pressed('#gyears button');
  // today's picture: aerial 2025 everywhere
  const now=document.querySelector('#t3-bg button[data-k="aerial"]'), gy25=document.querySelector('#gyears button[data-y="2025"]'); const changed=(now&&now.getAttribute('aria-pressed')!=='true')||(gy25&&gy25.getAttribute('aria-pressed')!=='true');
  press(now); press(gy25); if(changed) await new Promise(r=>setTimeout(r,1600));
  let cv; try{ cv=await grab(3); }catch(e){ console.warn('then-now',e); return; }
  const el=document.createElement('div'); el.className='tn'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Then and now');
  el.innerHTML='<img class="tn-img" alt=""><div class="tn-hit"></div><div class="tn-line"><button type="button" class="tn-knob" role="slider" aria-label="Divider between then and today" aria-valuemin="0" aria-valuemax="100"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6-6 6 6 6M15 6l6 6-6 6"/></svg></button></div><div class="tn-tag l"></div><div class="tn-tag r">Today<small>2025 aerial</small></div>';
  document.body.appendChild(el); S.el=el; S.img=el.querySelector('.tn-img'); S.hit=el.querySelector('.tn-hit'); S.line=el.querySelector('.tn-line'); S.knob=el.querySelector('.tn-knob'); S.tl=el.querySelector('.tn-tag.l'); S.tr=el.querySelector('.tn-tag.r');
  S.img.src=cv.toDataURL('image/jpeg',0.92);
  const w=document.createElement('div'); w.className='tn-wait'; w.setAttribute('role','status'); document.body.appendChild(w); S.wait=w;
  const bar=document.createElement('div'); bar.className='tn-bar'; bar.setAttribute('role','toolbar'); bar.setAttribute('aria-label','Then and now');
  bar.innerHTML=`<div class="tn-yrs" role="group" aria-label="Compare today with">${eras.map(e=>`<button type="button" data-y="${e[0]}" aria-pressed="false" title="${esc(e[3])}">${e[0]}</button>`).join('')}</div><span class="sep"></span><button type="button" data-a="move">Move view</button><button type="button" data-a="x">Done</button>`;
  document.body.appendChild(bar); S.bar=bar;
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.y) setEra(eras.find(x=>x[0]===b.dataset.y)); else if(b.dataset.a==='x') close(); else if(b.dataset.a==='move') moveView(); });
  // drag anywhere on the picture, or the knob; arrows on the knob
  const drag=e=>{ const r=rect(); S.f=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); place(); };
  let down=false; const dn=e=>{ down=true; try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){} drag(e); H('tick'); }, mv=e=>{ if(down) drag(e); }, up=()=>{ down=false; };
  [S.hit,S.knob].forEach(n=>{ n.addEventListener('pointerdown',dn); n.addEventListener('pointermove',mv); n.addEventListener('pointerup',up); n.addEventListener('pointercancel',up); });
  S.knob.addEventListener('keydown',e=>{ const d=e.key==='ArrowLeft'?-.05:e.key==='ArrowRight'?.05:e.key==='Home'?-1:e.key==='End'?1:0; if(d){ e.preventDefault(); S.f=Math.max(0,Math.min(1,S.f+d)); place(); } else if(e.key==='Escape') close(); });
  S.key=e=>{ if(e.key==='Escape') close(); }; addEventListener('keydown',S.key); addEventListener('resize',layout);
  if(RP.PHONE&&RP.PHONE.matches&&window.__setSheet) window.__setSheet('peek');
  S.f=1; layout(); const pick=eras.find(e=>e[0]===String(year))||eras.find(e=>e[0]==='1952')||eras[0]; setEra(pick); setTimeout(()=>S.knob&&S.knob.focus({preventScroll:true}),60); }
// leave the comparison so the camera can move, then compare again from the new spot
function moveView(){ const yr=S.era&&S.era[0]; const keepBg=S.prevBg, keepGy=S.prevGy; teardown(); S.prevBg=keepBg; S.prevGy=keepGy; S.resume=yr;
  const b=document.createElement('div'); b.className='tn-bar'; b.innerHTML='<span style="padding:0 10px">Move the view, then</span><button type="button" data-a="go" aria-pressed="true">Compare here</button><button type="button" data-a="x">Done</button>';
  document.body.appendChild(b); S.mbar=b; b.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return; b.remove(); S.mbar=null; if(t.dataset.a==='go'){ const p=S.prevBg, g=S.prevGy; open(S.resume).then(()=>{ S.prevBg=p; S.prevGy=g; }); } else restore(); }); }
function teardown(){ S.tok++; if(S.el){ S.el.remove(); S.el=null; } if(S.bar){ S.bar.remove(); S.bar=null; } if(S.wait){ S.wait.remove(); S.wait=null; } removeEventListener('keydown',S.key); removeEventListener('resize',layout); }
function restore(){ press(S.prevBg); press(S.prevGy); S.prevBg=S.prevGy=null; RP.requestRender(); }
function close(){ if(S.mbar){ S.mbar.remove(); S.mbar=null; } teardown(); restore(); }
window.RPThenNow={open,close};
// entry points: Through time (Layers), Home history, search
const add=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='Compare then and now'; b.onclick=()=>open(); a.after(b); };
add('tt-tour','tn-open'); add('hos-tour','tn-open2','areabtn');
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Tool','Then and now','Drag a line to compare an old map or aerial with today','then now compare history old map aerial 1952 1870 atlas past before after swipe',()=>open(),true); }; }
});
/* 12/15/26 House health (Home tab, under the dashboard): one card that says what the house needs from you.
   Rows: safety repairs still open (from Plan > Repairs), maintenance overdue or never logged (with a quick catch-up list),
   backup age, and key contacts with no phone. Each row has one action. Only shows for a signed-in household view
   (the home book is private), so public-link viewers never see it. Never-logged tasks use window.RPNext (calendar IIFE),
   the same first-due date the calendar file uses, so the dashboard, home book and calendar agree. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, B=()=>RP.BOOK;
const hos=$('hos'); if(!hos||$('hh')) return;
const KEY=['electric','gasco','plumber','electrician','heating','well','septicpump'];
const DAY=864e5, today0=()=>{ const d=new Date(); d.setHours(0,0,0,0); return d; };
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmt=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:d.getFullYear()!==new Date().getFullYear()?'numeric':undefined});
const st={open:false,msg:''};
function next(r){ const ev=+r.every; if(!ev) return null;
  if(r.last){ const d=new Date(r.last+'T12:00:00'); d.setMonth(d.getMonth()+ev); return d; }
  return window.RPNext?window.RPNext(r,today0()):null; }
function model(){ const D=B().data||{}, now=Date.now();
  const fx=(D.fixes||[]).filter(r=>!(r.status==='Done'||r.status==='Fixed at closing'));
  const safety=fx.filter(r=>String(r.pri)==='1');
  const M=(D.maint||[]).filter(r=>+r.every>0).map(r=>({r,d:next(r)}));
  const eod=today0().getTime()+DAY, over=M.filter(x=>x.d&&(x.r.last?x.d<now:x.d<eod)), never=M.filter(x=>!x.r.last).sort((a,b)=>(a.d||0)-(b.d||0));
  const soon=M.filter(x=>x.d&&x.d>=now&&x.d-now<=30*DAY).sort((a,b)=>a.d-b.d);
  const bk=B().meta&&B().meta.backup, bkAge=bk&&bk.at?Math.floor((now-bk.at)/DAY):null;
  const C=(D.contacts||[]), blank=KEY.map(k=>C.find(c=>c.id===k)).filter(c=>c&&!String(c.phone||'').trim());
  return {fx,safety,over,never,soon,bkAge,blank}; }
function row(k,lvl,title,sub,act,label){ return `<li class="hh-${lvl}"><i aria-hidden="true"></i><div><b>${esc(title)}</b><span>${esc(sub)}</span></div>${act?`<button type="button" class="hh-b" data-hh="${act}">${esc(label)}</button>`:''}</li>`; }
function render(){ const el=$('hh'); if(!el) return; const bk=B();
  if(!bk.live||!bk.ready){ el.hidden=true; return; } el.hidden=false;
  const m=model(), L=[];
  L.push(m.safety.length?row('s','bad',`${m.safety.length} safety repair${m.safety.length>1?'s':''} open`,m.safety.slice(0,2).map(r=>r.title).join(' · '),'fix','Show'):
    row('s','ok','No open safety repairs',`${m.fx.length} other repair${m.fx.length===1?'':'s'} on the list`,'fix','List'));
  const mt=m.over.length?['warn',`${m.over.length} maintenance task${m.over.length>1?'s':''} due now`,m.over.map(x=>x.r.task).slice(0,2).join(' · ')]:
    m.soon.length?['ok',`${m.soon.length} due in the next 30 days`,`Next: ${m.soon[0].r.task}, ${fmt(m.soon[0].d)}`]:['ok','Maintenance is caught up',''];
  L.push(row('m',mt[0],mt[1],mt[2]||(m.never.length?`${m.never.length} never logged; their first dates follow the season`:''),'cal',m.never.length?(st.open?'Close':'Catch up'):'Open'));
  const snapTxt=SNAP.at?` · auto snapshot ${fmt(new Date(SNAP.at))}`:'';
  L.push(m.bkAge==null?row('b','warn','Never backed up','A full backup saves every record, photo and PDF to a .zip you keep'+snapTxt,'bk','Back up'):
    m.bkAge>35?row('b','warn',`Last backup ${m.bkAge} days ago`,'Once a month keeps it safe if the page is ever lost'+snapTxt,'bk','Back up'):
    row('b','ok',`Backed up ${m.bkAge===0?'today':m.bkAge+' day'+(m.bkAge>1?'s':'')+' ago'}`,'Next one due in '+(35-m.bkAge)+' days'+snapTxt,'bk','Back up'));
  L.push(m.blank.length?row('c','warn',`${m.blank.length} key contact${m.blank.length>1?'s':''} without a phone`,m.blank.map(c=>c.role).slice(0,3).join(' · '),'ct','Fill in'):row('c','ok','Key contacts are filled in','','',''));
  const need=L.filter(x=>!x.includes('hh-ok')).length;
  let cu='';
  if(st.open&&m.never.length) cu=`<div class="hh-cu"><p class="small">Done any of these since you moved in? Log it and the next date moves to match. Otherwise leave it: it's scheduled for its season.</p><ul>${m.never.map(x=>`<li><div><b>${esc(x.r.task)}</b><span>${x.d?'First due '+esc(fmt(x.d)):''} · every ${+x.r.every} mo</span></div>${bk.canWrite?`<button type="button" class="hh-b" data-done="${esc(x.r.id)}">Done today</button><label class="hh-e">Earlier<input type="date" max="${iso(new Date())}" data-when="${esc(x.r.id)}" aria-label="Date you last did ${esc(x.r.task)}"></label>`:''}</li>`).join('')}</ul></div>`;
  el.innerHTML=`<div class="hh-hd"><h3>House health</h3><span class="hh-n ${need?'warn':'ok'}">${need?need+' need'+(need>1?'':'s')+' you':'All good'}</span></div><ul class="hh-l">${L.join('')}</ul>${cu}<p class="small" id="hh-msg" aria-live="polite">${esc(st.msg)}</p>`; }
async function log(id,when){ const r=(B().data.maint||[]).find(x=>x.id===id); if(!r) return;
  try{ await B().update('maint',id,{last:when,history:[when,...(r.history||[])].filter((v,i,a)=>a.indexOf(v)===i).sort().reverse().slice(0,40)}); st.msg=`Logged: ${r.task}.`; try{ window.RPHaptic&&window.RPHaptic('ok'); }catch(e){} }
  catch(e){ st.msg='Could not save. Are you signed in as an editor?'; } render(); }
// Monthly automatic snapshot: an editor's visit saves every home book record as a JSON file in the artifact's own storage
// (no photos; the full .zip backup still covers those and lives off the platform). Last one is noted in meta/autosnap.
const SNAP={at:null};
async function autosnap(){ const bk=B(); if(!bk.live||!bk.ready||!bk.canWrite||!bk.rawDb) return;
  try{ const ref=bk.rawDb.doc('meta/autosnap'); const g=await ref.get(); const prev=g&&g.exists?(typeof g.data==='function'?g.data():g.data):null; SNAP.at=prev&&prev.at||null;
    if(SNAP.at&&Date.now()-SNAP.at<30*DAY){ render(); return; }
    const A=await claude.use('assets'); if(!A) return;
    const cols={}; Object.keys(bk.SCHEMA).forEach(c=>cols[c]=(bk.data[c]||[]).map(r=>JSON.parse(JSON.stringify(r))));
    const n=Object.values(cols).reduce((a,x)=>a+x.length,0); if(n<20) return;   // never snapshot a half-loaded book
    const body=JSON.stringify({format:'river-park-home-book',version:1,kind:'auto-snapshot',exported:new Date().toISOString(),records:n,collections:cols});
    const f=new File([body],`home-book-snapshot-${iso(new Date())}.json`,{type:'application/json'});
    const r=await A.upload(f); SNAP.at=Date.now(); await ref.set({at:SNAP.at,asset:r.id,records:n,bytes:r.sizeBytes||body.length}); render(); }
  catch(e){ /* no snapshot this visit */ } }
const box=document.createElement('div'); box.id='hh'; box.className='hh'; box.hidden=true; hos.after(box);
box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.done) return log(b.dataset.done,iso(new Date()));
  const a=b.dataset.hh;
  if(a==='fix'){ RP.setTab&&RP.setTab('plan','fix'); }
  else if(a==='cal'){ if(model().never.length){ st.open=!st.open; render(); } else B().open('maint'); }
  else if(a==='bk'){ st.msg='Making the backup…'; render(); window.__backup&&window.__backup('zip',$('hh-msg')); }
  else if(a==='ct'){ const c=model().blank[0]; if(c) B().focus('contacts',c.id); } });
box.addEventListener('change',e=>{ const i=e.target.closest('[data-when]'); if(i&&i.value) log(i.dataset.when,i.value); });
B().onData&&B().onData(()=>render());
setInterval(()=>{ if(!box.hidden) render(); },60000); setTimeout(render,1200);
{ let tries=0; const go=()=>{ const bk=B(); if(bk.live&&bk.ready) autosnap(); else if(++tries<20) setTimeout(go,3000); }; setTimeout(go,8000); }
const css=document.createElement('style'); css.textContent=`.hh{margin:12px 0 4px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.hh-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}.hh-hd h3{margin:0;font-size:15px}
.hh-n{font:600 12px var(--f-ui,system-ui);padding:3px 9px;border-radius:10px;background:rgba(63,174,106,.15);color:#2f8f55}.hh-n.warn{background:rgba(224,161,0,.16);color:#a87400}
.hh-l,.hh-cu ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}
.hh-l li,.hh-cu li{display:flex;align-items:center;gap:10px}.hh-l li>div,.hh-cu li>div{flex:1;min-width:0;display:grid}.hh-l b,.hh-cu b{font-size:13.5px}.hh-l span,.hh-cu span{font-size:12px;opacity:.72;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-l i{flex:none;width:9px;height:9px;border-radius:50%;background:#3fae6a}.hh-warn i{background:#e0a100}.hh-bad i{background:#d9442b}
.hh-b{flex:none;min-height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--line);background:transparent;color:inherit;font:600 12.5px var(--f-ui,system-ui);cursor:pointer}
.hh-b:focus-visible,.hh-e input:focus-visible{outline:2px solid #f2c400;outline-offset:2px}
.hh-cu{margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}.hh-e{flex:none;display:flex;align-items:center;gap:4px;font-size:12px;opacity:.85}.hh-e input{font:12px var(--f-ui,system-ui);max-width:128px;background:transparent;color:inherit;border:1px solid var(--line);border-radius:8px;padding:3px 4px}
@media (max-width:520px){.hh-cu li{flex-wrap:wrap}.hh-cu li>div{flex-basis:100%}}`; document.head.appendChild(css);
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Home','House health','What the house needs from you: safety repairs, maintenance, backup, contacts','health status overdue backup catch up maintenance repairs safety contacts needs',()=>{ RP.setTab&&RP.setTab('home'); setTimeout(()=>{ const h=$('hh'); h&&h.scrollIntoView({block:'start',behavior:'smooth'}); },300); },true); }; }
});

/* 12/22/26 Home Assistant readings for the site model. Off until the db doc meta/ha says {on:true}.
   Reads the viewer's own "Home Assistant" connector (mcp capability) with one read-only tool, homeassistant__GetLiveContext.
   Privacy: a reading is held in memory and drawn, nothing else. Never write one to the db, assets, localStorage or a log:
   the page has a public link, and power or temperature patterns can show that nobody is home.
   Only entities named in SLOTS are kept. Anything else Home Assistant exposes is dropped in read().
   Alarms belong to Home Assistant itself (push to phones). This page only sees a leak while it is open.
   While meta/ha is missing or off, nothing calls the connector, so nobody is asked to connect one. Signed-out visitors can't read
   that doc, and have no connector, so they never see the card. js-yaml 4 loads from cdnjs only once the card is on.
   On the home server (docker/) there is no connector: the server reads Home Assistant itself and claude.use('mcp') hands over its answer.
   The first part is plain logic with its own tests (tests/ha); the second part is the card under House health. */
(function(root){
'use strict';
const SERVER='Home Assistant', TOOL='homeassistant__GetLiveContext', EVERY=60000;
// id = the gear id in the home book (collection "net"). name = what the entity must be called in Home Assistant.
// u, v = home book spots, in feet from the house corner. They are approximate.
const SLOTS=[
  {id:'lk-wh',  kind:'leak', name:'Water heater leak',    label:'Water heater', u:32.2,v:14.2},
  {id:'lk-well',kind:'leak', name:'Well tank leak',       label:'Well tank',    u:34.8,v:20.1},
  {id:'lk-boil',kind:'leak', name:'Boiler leak',          label:'Boiler',       u:35.5,v:9.8},
  {id:'lk-soft',kind:'leak', name:'Softener leak',        label:'Softener',     u:29.0,v:21.0},
  {id:'lk-wash',kind:'leak', name:'Washer leak',          label:'Washer',       u:29.8,v:4.2},
  {id:'tmp',    kind:'temp', name:'Basement temperature', label:'Basement air', u:30.4,v:9.2},
  {id:'hum',    kind:'hum',  name:'Basement humidity',    label:'Basement humidity'},
  {id:'pw-main',kind:'power',name:'Main panel power',     label:'Main panel'},
  {id:'pw-sub', kind:'power',name:'Generac panel power',  label:'Generac sub panel',load:1},
  {id:'pw-pump',kind:'power',name:'Well pump power',      label:'Well pump',load:1},
  {id:'pw-boil',kind:'power',name:'Boiler power',         label:'Boiler power',load:1},
  {id:'pw-fridge',kind:'power',name:'Refrigerator power', label:'Refrigerator',load:1},
  {id:'pw-laun',kind:'power',name:'Washer and dryer power',label:'Washer and dryer',load:1}];
// Power comes from a Refoss EM16P through the refoss_rpc integration, which names a sensor "<channel name> power". So the
// channel is called "Well pump" in the meter. "Main panel" and "Generac panel" are merged channels (both legs added).
// load = can only use power, so a reading below zero means its clamp is on backwards. The mains may go negative with solar.
// Starting points, not house rules. Pipes are at risk near 32 F; 45 and 40 leave time to react.
const LIMIT={coldWarn:45,coldBad:40,damp:60};
const GONE=new Set(['unavailable','unknown','','none']);
// Codes after which the viewer may no longer see the data, so anything on screen has to go.
const DENIED=new Set(['needs_reauth','server_not_connected','server_not_found','selection_required','blocked_by_policy','approval_required','not_in_manifest']);
const HELP={
  needs_reauth:'Home Assistant needs a new sign-in. Reconnect it in claude.ai Settings, Connectors.',
  server_not_connected:'Home Assistant is not connected. Add it in claude.ai Settings, Connectors, or check that the house is online.',
  server_not_found:'The Home Assistant connector was removed. Add it again in claude.ai Settings, Connectors.',
  selection_required:'You have two connectors named Home Assistant. Choose one when claude.ai asks.',
  approval_required:'This page needs your approval to read Home Assistant.',
  not_in_manifest:'Home Assistant is turned off for this page.',
  blocked_by_policy:'This Home Assistant tool is not available to the page.',
  server_unavailable:'Home Assistant did not answer. The house may have lost power or internet.',
  tool_error:'Home Assistant answered with an error. Check which sensors are exposed.',
  bad_shape:'Home Assistant answered in a form this page does not know. It may have been updated.'};
const norm=s=>String(s==null?'':s).trim().toLowerCase().replace(/\s+/g,' ');

function parse(payload,yaml){
  if(payload&&Array.isArray(payload.entities)) return payload.entities;   // the home server has already picked them out
  yaml=yaml||root.jsyaml;
  let t=payload; if(t&&typeof t==='object') t=t.result;
  if(typeof t!=='string') throw {code:'bad_shape'};
  const at=t.search(/^- /m); if(at<0) throw {code:'bad_shape'};
  let L; try{ L=yaml.load(t.slice(at),{schema:yaml.FAILSAFE_SCHEMA}); }catch(e){ throw {code:'bad_shape'}; }   // failsafe: every value stays text
  if(!Array.isArray(L)) throw {code:'bad_shape'};
  return L.filter(e=>e&&typeof e==='object').map(e=>({names:String(e.names||'').split(',').map(norm),domain:String(e.domain||''),state:String(e.state==null?'':e.state),attr:e.attributes||{}}));
}
function one(s,found){
  const r={id:s.id,kind:s.kind,label:s.label,u:s.u,v:s.v,level:'none',text:'Not set up'};
  if(!found.length) return r;
  if(found.length>1) return {...r,level:'off',text:'Two sensors share this name'};
  const e=found[0], st=norm(e.state);
  if(GONE.has(st)) return {...r,level:'off',text:'Not reporting'};
  if(s.kind==='leak') return st==='on'?{...r,level:'bad',text:'Water detected'}:st==='off'?{...r,level:'ok',text:'Dry'}:{...r,level:'off',text:'Not reporting'};
  let n=Number(e.state); if(!Number.isFinite(n)) return {...r,level:'off',text:'Not reporting'};
  const unit=String(e.attr.unit_of_measurement||'');
  if(s.kind==='temp'){ if(/c/i.test(unit)) n=n*9/5+32;
    return {...r,n,level:n<=LIMIT.coldBad?'bad':n<=LIMIT.coldWarn?'warn':'ok',text:Math.round(n)+' °F'}; }
  if(s.kind==='hum') return {...r,n,level:n>=LIMIT.damp?'warn':'ok',text:Math.round(n)+'%'};
  if(/^kw$/i.test(unit)) n*=1000;
  if(s.load&&n<-5) return {...r,level:'off',text:'Clamp may be on backwards'};
  n=Math.round(s.load?Math.max(0,n):n)||0;   // small negatives on an idle circuit are noise
  return {...r,n,level:'ok',text:n.toLocaleString('en-US')+' W'};
}
const DOMAIN={leak:'binary_sensor',temp:'sensor',hum:'sensor',power:'sensor'};
const read=(entities,slots=SLOTS)=>slots.map(s=>one(s,entities.filter(e=>e.domain===DOMAIN[s.kind]&&e.names.includes(norm(s.name)))));
function headline(rows){
  const g=l=>rows.filter(r=>r.level===l), leaks=g('bad').filter(r=>r.kind==='leak'), cold=rows.find(r=>r.kind==='temp'&&(r.level==='bad'||r.level==='warn'));
  if(leaks.length) return {level:'bad',text:'Water at the '+leaks.map(r=>r.label.toLowerCase()).join(' and ')};
  if(cold) return {level:cold.level,text:'Basement is down to '+cold.text};
  if(g('off').length) return {level:'warn',text:g('off').length===1?g('off')[0].label+' sensor needs a look':g('off').length+' sensors need a look'};
  const damp=g('warn')[0]; if(damp) return {level:'warn',text:'Basement is damp, '+damp.text};
  const L=rows.filter(r=>r.kind==='leak'&&r.level==='ok').length;
  return L?{level:'ok',text:'Basement is dry'}:{level:'none',text:'No sensors yet'};
}
/* watch(cb): cb gets {state:'data',rows,head,at} | {state:'stale',msg} (keep the last rows, say they are old)
   | {state:'denied',code,msg} (take the rows down) | {state:'absent'} (draw nothing: public visitor). Returns stop(). */
function watch(cb,o={}){
  let stop=()=>{}, dead=false;
  const fail=e=>{ const code=e&&e.code||'upstream_error', msg=root.RP_HOST&&e&&e.message||HELP[code]||'Could not read Home Assistant.';
    cb(DENIED.has(code)?{state:'denied',code,msg}:{state:'stale',code,msg}); };
  const take=res=>{ try{ const rows=read(parse(res.payload,o.yaml)); cb({state:'data',rows,head:headline(rows),at:res.cache?res.cache.storedAt:Date.now()}); }catch(e){ fail(e); } };
  (async()=>{ let M=null; try{ M=await (o.use||(n=>root.claude.use(n)))('mcp'); }catch(e){}
    if(dead) return; if(!M) return cb({state:'absent'});
    stop=M.watchTool(SERVER,TOOL,{},ev=>{ if(!dead) ev.type==='data'?take(ev.result):fail(ev.error); },{refetchInterval:EVERY,cache:{staleTime:30000,gcTime:EVERY*5}}); })();
  return ()=>{ dead=true; stop(); };
}
const api={SERVER,TOOL,SLOTS,LIMIT,parse,read,headline,watch};
if(typeof module==='object'&&module.exports) module.exports=api; else root.RPHA=api;

if(typeof RPX==='object') RPX.ready(RP=>{
const YAML='https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js';
const $=id=>document.getElementById(id), at=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const after=$('hh')||$('hos'); if(!after||$('ha')) return;
const box=document.createElement('section'); box.id='ha'; box.className='hh'; box.hidden=true; box.setAttribute('aria-label','House sensors'); after.after(box);
let stop=null, last=null;
function draw(head,level,note,rows,old){ box.hidden=false;
  const mk=(t,c,x)=>{ const e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; };
  const hd=mk('div','hh-hd'), ul=mk('ul','hh-l'), msg=mk('p','small',note); hd.append(mk('h3','','House sensors'),mk('span','hh-n '+(level==='ok'?'ok':'warn'),head)); msg.setAttribute('role','status');
  if(level==='bad') hd.lastChild.style.cssText='background:#c4231b;color:#fff';
  if(old) ul.style.opacity=.55;
  for(const r of rows){ const li=mk('li',{bad:'hh-bad',ok:'hh-ok'}[r.level]||'hh-warn'), d=mk('div'); d.append(mk('b','',r.label),mk('span','',r.text)); li.append(mk('i'),d); ul.append(li); }
  box.replaceChildren(hd,ul,msg); }
function take(x){
  if(x.state==='data'){ last=x; return draw(x.head.text,x.head.level,'Live from Home Assistant, '+at(x.at)+(root.RP_HOST?'.':'. Only you can see this.'),x.rows.filter(r=>r.level!=='none')); }
  if(x.state==='stale'&&last) return draw('Not live','warn',x.msg+' Showing '+at(last.at)+'.',last.rows.filter(r=>r.level!=='none'),true);
  last=null; if(x.state==='absent'){ box.hidden=true; box.replaceChildren(); } else draw('No reading','warn',x.msg,[]); }
const yaml=()=>root.jsyaml||root.RP_HOST?Promise.resolve():new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=YAML; s.onload=ok; s.onerror=no; document.head.append(s); });
function on(yes){ if(yes===!!stop) return; if(!yes){ stop(); stop=null; return take({state:'absent'}); }
  let dead=false, end=()=>{}; stop=()=>{ dead=true; end(); };
  yaml().then(()=>{ if(!dead) end=api.watch(take); },()=>{ if(!dead) take({state:'stale',msg:'The sensor reader did not load. Reload the page.'}); }); }
let tries=0; (function wait(){ const B=RP.BOOK; if(B&&B.live&&B.rawDb){ try{ B.rawDb.doc('meta/ha').onSnapshot(s=>on(!!(s&&s.exists&&s.data().on===true)),()=>on(false)); }catch(e){} } else if(++tries<40) setTimeout(wait,1500); })();
});
})(typeof window==='object'?window:globalThis);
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
/* 12/15/26 Room scans. Links every room to the Gaussian splat viewer (a separate private artifact, so the big scan
   files never count against this artifact's file cap). Entry points: a "3D scan" link in the walk bar that follows the
   room you're standing in, a Room scans card on Home, an action on the House card, and search ("kitchen scan"). */
(function(){
const VIEW='https://claude.ai/artifact/H4P7n9vx5r2DyZ7jvm3Rm7';
const FL=[['Basement','basement',[['Bar area','bar-area'],['Laundry','laundry'],['Family room','family-room'],['Utility and workshop','utility-room']]],
  ['1st floor','first-floor',[['Kitchen','kitchen'],['Dining area','dining-area'],['Living room','living-room'],['Front entry','front-entry'],['Hall','downstairs-hall'],['Bathroom','downstairs-bathroom'],['Screened porch','screened-porch']]],
  ['2nd floor','second-floor',[['Primary bedroom','primary-bedroom'],['Front bedroom','front-bedroom'],['Back bedroom','back-bedroom'],['Hall','upstairs-hall'],['Bathroom','upstairs-bathroom']]]];
// walk bar text is "<level> · <room>" using the main script's raw room names
const WALK={'1st floor':{Kitchen:'kitchen',Bathroom:'downstairs-bathroom',Hall:'downstairs-hall',Stairs:'front-entry','Front entry':'front-entry','Dining area':'dining-area','Living room':'living-room','':'first-floor'},
  '2nd floor':{Hall:'upstairs-hall',Stairs:'upstairs-hall',Bathroom:'upstairs-bathroom','Primary bedroom':'primary-bedroom','Back bedroom':'back-bedroom','Front bedroom':'front-bedroom','':'second-floor'},
  'Basement':{'Bar area':'bar-area',Laundry:'laundry','Family room':'family-room','Utility room':'utility-room','':'basement'},
  'Screened porch':{'':'screened-porch'}};
const url=k=>VIEW+'#'+k;
RPX.ready(RP=>{
const $=id=>document.getElementById(id);
const css=document.createElement('style'); css.textContent=`
.rs-card{margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px}
.rs-card h3{margin:0 0 2px;font-size:16px}.rs-card p{margin:0 0 8px;font-size:12.5px;opacity:.75}
.rs-fl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}.rs-fl b{font-size:12px;opacity:.7;width:100%}
.rs-a{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border-radius:16px;border:1px solid var(--line);color:inherit;text-decoration:none;font:600 12.5px var(--f-ui,system-ui)}
.rs-a:hover{border-color:#f2c400}.rs-a:focus-visible{outline:2px solid #f2c400;outline-offset:2px}.rs-a.hl{background:#f2c400;color:#1a1600;border-color:#f2c400}
#wk-scan{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:18px;background:#f2c400;color:#1a1600;font:700 13px var(--f-ui,system-ui);text-decoration:none;white-space:nowrap}
#wk-scan[hidden]{display:none}`; document.head.appendChild(css);
// Home card
function card(){ const hos=$('hos'); if(!hos||$('rs-card')) return; const d=document.createElement('div'); d.className='rs-card'; d.id='rs-card';
  d.innerHTML='<h3>Inside the house: 3D scans</h3><p>Walk through each room as a Gaussian splat scan. Rooms without a scan open a two minute phone guide.</p>'+
    FL.map(([n,fk,rs])=>`<div class="rs-fl"><b>${n}</b><a class="rs-a" data-k="${fk}" href="${url(fk)}" target="_blank" rel="noopener">Whole floor</a>${rs.map(([t,k])=>`<a class="rs-a" data-k="${k}" href="${url(k)}" target="_blank" rel="noopener">${t}</a>`).join('')}</div>`).join('');
  const acts=hos.querySelector('.hos-acts'); (acts||hos.lastElementChild).after(d); }
card();
function show(k){ RP.setTab&&RP.setTab('home'); setTimeout(()=>{ card(); const c=$('rs-card'); if(!c) return; c.scrollIntoView({block:'center',behavior:'smooth'});
  c.querySelectorAll('.rs-a').forEach(a=>a.classList.toggle('hl',a.dataset.k===k)); },300); }
// walk bar link follows the room you're in
const lvl=$('wk-level');
if(lvl&&!$('wk-scan')){ const a=document.createElement('a'); a.id='wk-scan'; a.target='_blank'; a.rel='noopener'; a.hidden=true; a.textContent='3D scan';
  const where=lvl.closest('.wk-where'); (where||lvl).after(a);
  const sync=()=>{ const [lv,rm]=(lvl.textContent||'').split(' · '); const m=WALK[lv]; const k=m&&(m[rm||'']||m['']);
    a.hidden=!k; if(k){ a.href=url(k); a.title='Open the 3D scan of this room in a new tab'; a.setAttribute('aria-label','Open the 3D scan of '+(rm||lv)); } };
  new MutationObserver(sync).observe(lvl,{childList:true,characterData:true,subtree:true}); sync(); }
// House card action
try{ const h=RP.INFO&&RP.INFO.house; if(h){ h.acts=h.acts||[]; if(!h.acts.some(x=>x[0]==='Room scans (3D)')) h.acts.push(['Room scans (3D)',()=>show('')]); } }catch(e){}
// search
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a);
  a('tool','Home','Room scans (3D)','Gaussian splat scans of every room, with a phone capture guide','scan scans splat gaussian 3d interior inside rooms walkthrough tour polycam scaniverse',()=>show(''),true);
  FL.forEach(([n,fk,rs])=>rs.forEach(([t,k])=>a('tool','Scan',(n==='1st floor'||n==='2nd floor')&&/Hall|Bathroom/.test(t)?n+' '+t.toLowerCase():t,'3D scan · '+n,'scan splat 3d inside interior '+t.toLowerCase()+' '+n.toLowerCase(),()=>show(k),true))); }; }
const hash=()=>{ const h=decodeURIComponent((location.hash||'').slice(1)).toLowerCase(); if(h==='scans'||h==='room-scans') setTimeout(()=>show(''),1500); };
addEventListener('hashchange',hash); hash();
window.RPScans={url,show};
});
})();

/* ===== x/report.js (House report PDF; source addons/report-src.js) ===== */
/* 12/17/26 House report: a letter-size PDF for an insurer, an appraiser or a buyer.
   Page 1: a 3D render of the front of the house, the address and the headline facts.
   Then 3D views (back yard, overhead), property facts taken from the INFO cards (house, porch, deck,
   pool, shed, driveway, well, septic), and, for the signed-in household only, records from the home book:
   systems and appliances, maintenance status, improvements and receipts, documents on file.
   Contacts, shutoffs, breakers and notes are never included. Built with jsPDF 2.5.1 (cdnjs) and saved
   through the downloads capability. Open it from Home (button after #hos-tour), search "report", or #report. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, THREE=RP.THREE, L=RP.local;
const JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const INK=[28,36,32], MUTED=[91,103,97], RULE=[211,216,209], ACC=[226,180,0], BAND=[22,28,25];
const S={el:null,busy:false,blob:null,lib:null};
const css=`#rpr{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:rgba(10,14,12,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:var(--f-ui)}
#rpr .rpr-c{width:min(460px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:var(--panel);color:var(--fg);border:1px solid var(--line);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.35);padding:20px 20px 16px}
#rpr h2{margin:0;font:800 24px/1.1 var(--f-ui);letter-spacing:-.01em}#rpr .rpr-s{margin:6px 0 14px;color:var(--muted);font-size:14px;line-height:1.45}
#rpr label{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.35;cursor:pointer}
#rpr label input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--accent);flex:none}#rpr label small{display:block;color:var(--muted);font-size:13px}
#rpr label.off{opacity:.45;cursor:default}
#rpr .rpr-b{display:flex;gap:8px;margin-top:14px}#rpr .rpr-b button{flex:1;min-height:44px;border-radius:9px;border:1px solid var(--line);background:var(--chip);color:var(--fg);font:700 15px var(--f-ui);cursor:pointer}
#rpr .rpr-b .go{background:var(--accent);color:var(--accent-ink);border-color:transparent}#rpr .rpr-b button:disabled{opacity:.5;cursor:default}
#rpr .rpr-m{min-height:20px;margin-top:10px;font-size:13.5px;color:var(--muted)}#rpr .rpr-bar{height:3px;border-radius:2px;background:var(--line);overflow:hidden;margin-top:10px}#rpr .rpr-bar i{display:block;height:100%;width:0;background:var(--accent);transition:width .3s}
#rpr button:focus-visible,#rpr input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`;
if(!$('rpr-css')){ const st=document.createElement('style'); st.id='rpr-css'; st.textContent=css; document.head.appendChild(st); }

// ---------- data ----------
const book=()=>{ const B=RP.BOOK; return B&&B.live&&B.ready?B:null; };
const today=()=>{ const d=new Date(); return d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}); };
// jsPDF's standard fonts are WinAnsi: swap the symbols the INFO cards use for plain words.
const pl=s=>String(s==null?'':s).replace(/✓/g,'(meets)').replace(/✗/g,'(short)').replace(/≈/g,'~').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/×/g,'x').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g,'');
const facts=k=>{ const I=RP.INFO&&RP.INFO[k]; if(!I) return null; let f=[]; try{ f=typeof I.f==='function'?I.f():(I.f||[]); }catch(e){ f=[]; }
  const v=x=>typeof x==='function'?x():x; let note=''; try{ note=v(I.note)||''; }catch(e){}
  return {t:v(I.t),s:v(I.s),kick:I.kick,rows:f.filter(r=>r&&r[0]!=null).map(r=>[pl(r[0]),pl(r[1])]),note:pl(note)}; };
const FACT_KEYS=['house','porch','deck','chimney','pool','shed','drive','well','tank','dbox','leach'];
const fmtD=s=>{ if(!s) return ''; const d=new Date(String(s).length===10?s+'T12:00:00':s); return isNaN(d)?pl(s):d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); };
const money=n=>isFinite(+n)&&n!==''&&n!=null?'$'+(+n).toLocaleString('en-US',{maximumFractionDigits:0}):'';

// ---------- 3D captures ----------
const W=(u,y,v)=>{ L.updateMatrixWorld(true); return L.localToWorld(new THREE.Vector3(u,y,v)); };
const VIEWS={front:{n:'Front of the house',pos:[58,30,88],tgt:[17,7,14]},back:{n:'Back yard, septic field and pool',pos:[-34,62,-104],tgt:[30,0,-36]},over:{n:'Lot from above',pos:[14,330,60],tgt:[16,0,-14]}};
const raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// read the canvas in the same frame the page renders (the drawing buffer is cleared after it is shown)
async function grab(tries){ RP.requestRender(); await raf();
  const src=RP.renderer.domElement, w=src.width, h=src.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const a=x.getImageData(w>>1,h>>1,1,1).data, b=x.getImageData(w>>2,h>>2,1,1).data; if(a[3]===0&&b[3]===0&&tries>0) return grab(tries-1); return c; }
// crop to an aspect ratio and shrink to at most maxW px wide, as JPEG
function crop(c,ar,maxW){ let sw=c.width, sh=Math.round(sw/ar); if(sh>c.height){ sh=c.height; sw=Math.round(sh*ar); }
  const sx=(c.width-sw)>>1, sy=(c.height-sh)>>1, ow=Math.min(maxW,sw), oh=Math.round(ow/ar), o=document.createElement('canvas'); o.width=ow; o.height=oh;
  const x=o.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(c,sx,sy,sw,sh,0,0,ow,oh); return o.toDataURL('image/jpeg',0.86); }
// renders are taken in daylight: the live sky (real clock) and the night button are switched off for the shots and put back after
function daylight(){ const undo=[], live=$('ds-live'), nb=$('mc-night');
  if(live&&live.checked){ live.checked=false; live.dispatchEvent(new Event('change')); undo.push(()=>{ live.checked=true; live.dispatchEvent(new Event('change')); }); }
  if(nb&&nb.getAttribute('aria-pressed')==='true'){ nb.click(); undo.push(()=>nb.click()); }
  return ()=>undo.reverse().forEach(f=>{ try{ f(); }catch(e){} }); }
async function capture(keys,step){ const cam=RP.camera, C=RP.controls, p0=cam.position.clone(), t0=C.target.clone(), out={};
  const sel=document.querySelectorAll('.insp,.ph-thumb'); sel.forEach(n=>n.style.visibility='hidden'); const undo=daylight();
  try{ for(const k of keys){ const v=VIEWS[k]; cam.position.copy(W(...v.pos)); C.target.copy(W(...v.tgt)); C.update(); window.__shadowDirty&&window.__shadowDirty();
      for(let i=0;i<8;i++){ RP.requestRender(); await raf(); } await wait(700);
      const c=await grab(3); out[k]=crop(c,k==='front'?1.6:1.85,1800); step&&step(); } }
  finally{ undo(); cam.position.copy(p0); C.target.copy(t0); C.update(); window.__shadowDirty&&window.__shadowDirty(); RP.requestRender(); sel.forEach(n=>n.style.visibility=''); }
  return out; }

// ---------- PDF ----------
function loadLib(){ if(window.jspdf) return Promise.resolve(window.jspdf); if(S.lib) return S.lib;
  S.lib=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=JSPDF; s.onload=()=>window.jspdf?ok(window.jspdf):no(new Error('jsPDF missing')); s.onerror=()=>{ S.lib=null; no(new Error('jsPDF did not load')); }; document.head.appendChild(s); });
  return S.lib; }
function build(J,o,img){ const doc=new J.jsPDF({unit:'pt',format:'letter',compress:true}); const PW=612, PH=792, M=48, CW=PW-2*M; let y=0, page=1;
  const col=c=>doc.setTextColor(c[0],c[1],c[2]), fill=c=>doc.setFillColor(c[0],c[1],c[2]), draw=c=>doc.setDrawColor(c[0],c[1],c[2]);
  const font=(w,s)=>{ doc.setFont('helvetica',w); doc.setFontSize(s); };
  const foot=()=>{ font('normal',8); col(MUTED); doc.text('28 River Park Drive, Hampden, MA  ·  House report  ·  '+today(),M,PH-26); doc.text(String(page),PW-M,PH-26,{align:'right'}); };
  const newPage=()=>{ foot(); doc.addPage(); page++; y=M; };
  const need=h=>{ if(y+h>PH-52) newPage(); };
  const h2=(t,sub)=>{ need(60); font('bold',17); col(INK); doc.text(pl(t),M,y+14); fill(ACC); doc.rect(M,y+21,26,2.5,'F'); y+=34; if(sub){ font('normal',9.5); col(MUTED); const L2=doc.splitTextToSize(pl(sub),CW); doc.text(L2,M,y); y+=L2.length*12+6; } };
  // table: cols [{h,w,align}], rows [[..]]
  const table=(cols,rows)=>{ const pad=5, lh=11.5; const head=()=>{ font('bold',8.5); col(MUTED); let x=M; cols.forEach(c=>{ doc.text(c.h.toUpperCase(),c.align==='right'?x+c.w-pad:x+pad,y+10,{align:c.align||'left'}); x+=c.w; }); y+=15; draw(INK); doc.setLineWidth(.8); doc.line(M,y,M+CW,y); y+=2; };
    need(40); head();
    rows.forEach(r=>{ font('normal',9.5); const cells=r.map((v,i)=>doc.splitTextToSize(pl(v),cols[i].w-2*pad)); const h=Math.max(...cells.map(c=>c.length))*lh+8;
      if(y+h>PH-52){ newPage(); head(); } let x=M; col(INK);
      cells.forEach((c,i)=>{ if(i===0) doc.setFont('helvetica','bold'); else doc.setFont('helvetica','normal'); doc.text(c,cols[i].align==='right'?x+cols[i].w-pad:x+pad,y+12,{align:cols[i].align||'left'}); x+=cols[i].w; });
      y+=h; draw(RULE); doc.setLineWidth(.5); doc.line(M,y,M+CW,y); });
    y+=16; };

  // ----- cover -----
  fill(BAND); doc.rect(0,0,PW,PH,'F');
  const hh=Math.round(PW/1.6); if(img.front) doc.addImage(img.front,'JPEG',0,0,PW,hh,undefined,'FAST');
  fill(ACC); doc.rect(M,hh+40,34,3.5,'F');
  font('bold',36); doc.setTextColor(255,255,255); doc.text('28 River Park Drive',M,hh+84);
  font('normal',14); doc.setTextColor(214,222,218); doc.text('Hampden, Massachusetts  ·  House report  ·  '+today(),M,hh+108);
  const H=facts('house'), lot=[['Built','1966'],['Living area','1,715 sf'],['Lot','0.69 ac'],['Bedrooms','3'],['Flood zone','X'],['Water','Private well']];
  const sw=CW/3; lot.forEach((s,i)=>{ const x=M+(i%3)*sw, yy=hh+150+Math.floor(i/3)*62; font('normal',9); doc.setTextColor(160,172,166); doc.text(s[0].toUpperCase(),x,yy); font('bold',22); doc.setTextColor(255,255,255); doc.text(s[1],x,yy+26); });
  font('normal',9); doc.setTextColor(150,162,156);
  const cov=doc.splitTextToSize('Gambrel colonial on a 150 x 200 ft lot (30,000 sf) beside the Scantic River. FEMA panel 25013C0440E (2013) maps the lot in Zone X, minimal flood hazard. Renders come from the interactive 3D site model, built from aerial photos, state LiDAR and the town and state records listed inside. Figures marked ~ are measured from aerials or LiDAR, not a survey.',CW);
  doc.text(cov,M,PH-64-cov.length*11+11);
  page++; doc.addPage(); y=M;

  // ----- views -----
  if(o.views&&(img.back||img.over)){ h2('The property in 3D','Rendered from the site model. Septic layout follows the design plan dated 8/22/26.');
    [['back',VIEWS.back.n],['over',VIEWS.over.n]].forEach(([k,n])=>{ if(!img[k]) return; const ih=CW/1.85; need(ih+30); doc.addImage(img[k],'JPEG',M,y,CW,ih,undefined,'FAST'); y+=ih+14; font('bold',9.5); col(MUTED); doc.text(n,M,y); y+=20; }); }

  // ----- facts -----
  if(o.facts){ if(y>M) newPage(); h2('Property facts','From the 1966 building permit, the MassDEP well record, the Title 5 septic design, FEMA and the assessor, as summarized in the site model.');
    FACT_KEYS.forEach(k=>{ const F=facts(k); if(!F||!F.rows.length) return; need(30+F.rows.length*14);
      font('bold',11.5); col(INK); doc.text(pl(F.t),M,y+10); font('normal',9); col(MUTED); doc.text(pl([F.kick,F.s].filter(Boolean).join('  ·  ')),M+150,y+10); y+=16;
      table([{h:'Item',w:150},{h:'Detail',w:CW-150}],F.rows); y-=6; if(F.note){ font('normal',8.5); col(MUTED); const n=doc.splitTextToSize(F.note,CW); need(n.length*11); doc.text(n,M,y); y+=n.length*11+12; } }); }

  // ----- home book (household only) -----
  const B=o.book&&book(), D=B?B.data:null;
  if(D&&o.sys&&(D.systems||[]).length){ newPage(); h2('Systems and appliances','From the household\'s home book. Serial numbers are left out.');
    const r=(D.systems||[]).slice().sort((a,b)=>String(a.category||'').localeCompare(String(b.category||''))||String(a.name||'').localeCompare(String(b.name||'')));
    table([{h:'Item',w:150},{h:'Category',w:90},{h:'Make and model',w:150},{h:'Installed',w:62},{h:'Warranty',w:CW-452}],r.map(s=>[s.name,s.category,[s.make,s.model].filter(Boolean).join(' '),fmtD(s.installed),fmtD(s.warranty)])); }
  if(D&&o.maint&&(D.maint||[]).length){ need(120); h2('Maintenance','Every recurring job, when it was last done and when it is next due.');
    const r=(D.maint||[]).slice().sort((a,b)=>B.dueInfo(a).k-B.dueInfo(b).k);
    table([{h:'Task',w:190},{h:'Every',w:60},{h:'Last done',w:90},{h:'Status',w:CW-340}],r.map(m=>[m.task,m.every?m.every+' mo':'',fmtD(m.last)||'Not logged',B.dueInfo(m).txt])); }
  if(D&&o.proj&&(D.projects||[]).length){ need(120); const P=(D.projects||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))), cap=P.filter(p=>p.capital).reduce((s,p)=>s+(+p.cost||0),0);
    h2('Improvements and receipts',cap?`Capital improvements on file: ${money(cap)}. Keep the receipts; they usually add to the cost basis when the house is sold.`:'');
    table([{h:'Project',w:190},{h:'Date',w:80},{h:'By',w:110},{h:'Capital',w:50},{h:'Cost',w:CW-430,align:'right'}],P.map(p=>[p.title,fmtD(p.date),p.who,p.capital?'Yes':'',money(p.cost)])); }
  if(D&&o.docs&&(D.docs||[]).length){ need(120); h2('Documents on file','Kept in the home book. Ask the owner for copies.');
    const r=(D.docs||[]).slice().sort((a,b)=>String(a.kind||'').localeCompare(String(b.kind||''))||String(a.title||'').localeCompare(String(b.title||'')));
    table([{h:'Document',w:260},{h:'Kind',w:120},{h:'Date',w:CW-380}],r.map(d=>[d.title,d.kind,fmtD(d.date)])); }
  need(40); font('normal',8.5); col(MUTED); const disc=doc.splitTextToSize('Prepared by the owner from public records and the household\'s own notes. It is not a survey, an appraisal or a home inspection. Measurements marked ~ are estimates from aerial photos and LiDAR.',CW); doc.text(disc,M,y+8);
  foot(); return doc.output('blob'); }

// ---------- panel ----------
const OPT=[['views','3D views','Back yard and an overhead view of the lot',1],['facts','Property facts','House, porch, deck, pool, shed, driveway, well and septic',1],
  ['sys','Systems and appliances','Home book. Make, model, install date, warranty',0],['maint','Maintenance status','Home book. Last done and next due for each job',0],
  ['proj','Improvements and receipts','Home book. Dates, costs, capital improvements',0],['docs','Documents on file','Home book. Titles and dates only',0]];
function open(){ if(S.el) return; const B=book(); const el=document.createElement('div'); el.id='rpr'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','rpr-t');
  el.innerHTML=`<div class="rpr-c"><h2 id="rpr-t">House report</h2><p class="rpr-s">A PDF for an insurer, an appraiser or a buyer: a 3D cover of the house, the key facts, and the home book records you pick. Contacts, shutoff spots, breakers and notes are never included.</p>
    ${OPT.map(([k,t,s,pub])=>{ const ok=pub||!!B; return `<label class="${ok?'':'off'}"><input type="checkbox" id="rpr-${k}" ${ok?'checked':'disabled'}><span>${esc(t)}<small>${esc(ok||pub?s:'Shows in the signed-in household view')}</small></span></label>`; }).join('')}
    <div class="rpr-bar" hidden><i></i></div><div class="rpr-m" id="rpr-m" aria-live="polite"></div>
    <div class="rpr-b"><button type="button" data-a="x">Close</button><button type="button" class="go" data-a="go" id="rpr-go">Make the PDF</button></div></div>`;
  document.body.appendChild(el); S.el=el; S.blob=null;
  el.addEventListener('click',e=>{ if(e.target===el) return close(); const b=e.target.closest('button'); if(!b) return; if(b.dataset.a==='x') close(); else if(b.dataset.a==='go') S.blob?save():make(); });
  el.addEventListener('change',()=>{ S.blob=null; $('rpr-go').textContent='Make the PDF'; });
  S.key=e=>{ if(e.key==='Escape') close(); }; addEventListener('keydown',S.key); setTimeout(()=>$('rpr-go')&&$('rpr-go').focus(),50);
}
function close(){ if(!S.el||S.busy) return; S.el.remove(); S.el=null; removeEventListener('keydown',S.key); }
const msg=t=>{ const m=$('rpr-m'); if(m) m.textContent=t; };
const bar=p=>{ const b=S.el&&S.el.querySelector('.rpr-bar'); if(!b) return; b.hidden=p==null; b.firstChild.style.width=Math.round((p||0)*100)+'%'; };
async function make(){ if(S.busy) return; S.busy=true; const go=$('rpr-go'); go.disabled=true; const o={}; OPT.forEach(([k])=>{ const c=$('rpr-'+k); o[k]=!!(c&&c.checked); }); o.book=o.sys||o.maint||o.proj||o.docs;
  const keys=['front'].concat(o.views?['back','over']:[]); let n=0; const step=()=>{ n++; bar(0.1+0.6*n/keys.length); };
  try{ msg('Loading the PDF maker…'); bar(0.05); const J=await loadLib();
    msg('Rendering the house…'); const img=await capture(keys,step);
    msg('Laying out the pages…'); bar(0.8); await wait(30); S.blob=build(J,o,img); bar(1);
    const kb=Math.round(S.blob.size/1024); msg(`Ready: ${kb>1024?(kb/1024).toFixed(1)+' MB':kb+' KB'}.`); go.textContent='Save the PDF'; window.__rprLast=S.blob; }
  catch(e){ console.warn('report',e); msg(/load/.test(e&&e.message)?'The PDF maker could not load. Check the connection and try again.':'Something went wrong making the PDF. Try again.'); bar(null); }
  finally{ S.busy=false; go.disabled=false; } }
async function save(){ let dl=null; try{ dl=await claude.use('downloads'); }catch(_){}
  if(!dl){ msg('Saving works in the signed-in page on claude.ai or in the Claude app.'); return; }
  const d=new Date(), n=`28-river-park-house-report-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.pdf`;
  try{ const r=await dl.save({filename:n,data:S.blob}); msg(r&&r.status==='delivered'?'PDF sent.':'PDF saved.'); }catch(e){ msg(e&&e.code==='declined'?'Not saved.':'Could not save the PDF here.'); } }

// ---------- entry points ----------
const add=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='House report (PDF)'; b.onclick=()=>open(); a.after(b); };
add('hos-tour','rpr-open','areabtn');
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Home','House report (PDF)','A PDF for insurance, an appraisal or a sale: 3D cover, property facts, home book records','report pdf insurance appraisal sale buyer packet print export summary facts sheet listing',()=>open(),true); }; }
window.RPReport={open,close,_build:build,_capture:capture};
});
/* ===== x/file-check.js ===== */
/* 12/22/26 Map file check, opened with the link #file-check. Loads the town-wide tile bundle of every flat map layer and asks
   upload storage for every bundle kept there, then says which layers are complete. Use it after moving map files, or when a map layer comes up blank. */
(function(){
const NAMES={street:'Street map',aerial:'Aerial 2025',lidar:'LiDAR relief',slope:'Slope',fema:'Flood zones',topo79:'USGS topo',bw90:'1990s aerial',a1952:'1952 aerial',
  t1958:'1958 topo',t1944:'1944 topo',m1912:'1912 atlas',m1894:'1894 atlas',t1893:'1893 topo',m1870:'1870 atlas',m1857:'1857 map'};
window.RPFileCheck=async()=>{
  document.getElementById('file-check')?.remove();
  const box=document.createElement('section'); box.id='file-check'; box.setAttribute('role','status'); box.setAttribute('aria-label','Map file check');
  box.style.cssText='position:fixed;z-index:60;right:16px;top:16px;width:min(320px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:14px 16px;border-radius:14px;background:var(--panel);color:var(--fg);border:1px solid var(--line);font-size:14px;line-height:1.6';
  const head=document.createElement('b'), list=document.createElement('ul'), x=document.createElement('button');
  head.textContent='Checking map files…'; list.style.cssText='list-style:none;margin:8px 0;padding:0'; x.type='button'; x.className='areabtn'; x.textContent='Close'; x.onclick=()=>box.remove();
  box.append(head,list,x); document.body.append(box);
  let ids; try{ ids=await RPTiles.ids(); }catch(e){ head.textContent='The map file list did not load.'; return; }
  const layers=Object.keys(NAMES);
  // answered? the download is dropped as soon as the headers arrive, so this stays small
  const answers=async id=>{ try{ const c=new AbortController(), r=await fetch('/_blob/'+ids[id],{signal:c.signal}); const ok=r.ok; c.abort(); return ok; }catch(e){ return false; } };
  const ok=await Promise.all(layers.map(async k=>{ const li=document.createElement('li'); li.textContent=NAMES[k]+': loading'; list.append(li);
    const stored=Object.keys(ids).filter(id=>id.startsWith(k+'/')), town=await RPTiles.bundle(k+'/b'), got=(await Promise.all(stored.map(answers))).filter(Boolean).length;
    const good=!!town&&got===stored.length; li.textContent=`${NAMES[k]}: ${good?'OK':'missing files'}, ${got} of ${stored.length} stored`; return good; }));
  head.textContent=`${ok.filter(Boolean).length} of ${layers.length} map layers load`;
};
})();
/* ===== x/welcome.js ===== */
;(function(){
/* 12/22/26 First minute with the model.
   - Start here (top of Explore): the seven things worth trying first, as pictures. They were buried under Home, Layers and
     icon-only map buttons. The pictures are renders of this model, in one file (d/start.webp, 3 x 2 tiles of 240 x 150 plus the wide one on top).
   - Welcome card: people outside the household get a short hello after the opening flight instead of the Today card.
   - body.visitor: marks a view with no household records, so empty household cards ([data-own]) stay hidden.
   - Phones: the map buttons show the main six and a More button, so none are cut off by the panel. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), T3=window.__T3, phone=()=>!!(RP.PHONE&&RP.PHONE.matches);
const on=id=>{ const b=$(id); return !!b&&b.getAttribute('aria-pressed')==='true'; };
const press=(id,v)=>{ const b=$(id); if(b&&on(id)!==v) b.click(); };
const floor=k=>{ const b=document.querySelector(`.floors button[data-fl="${k}"]`); if(b&&b.getAttribute('aria-pressed')!=='true') b.click(); };
const splitOn=()=>{ const b=document.querySelector('.floors button[data-fl="split"]'); return !!b&&b.getAttribute('aria-pressed')==='true'; };
const TILES=[
  {k:'film',t:'Watch the film',s:'One minute, from the sky to lights on',run:()=>window.RPShowcase&&window.RPShowcase.start(),leave:1},
  {k:'walk',t:'Walk around',run:()=>RP.walkEnter(),leave:1},
  {k:'split',t:'Open it up',is:splitOn,run:v=>{ floor(v?'split':'all'); RP.go(v?'split':'hero'); }},
  {k:'xray',t:'See the pipes',is:()=>on('mc-xray'),run:v=>{ if(v) floor('all'); press('mc-xray',v); RP.go(v?'xray':'hero'); }},
  {k:'night',t:'Lights on',is:()=>on('mc-night'),run:v=>{ press('mc-night',v); if(v) RP.go('porchlight'); }},
  {k:'then',t:'Then and now',run:()=>window.RPThenNow&&window.RPThenNow.open(),leave:1},
  {k:'story',t:'Land story',run:()=>window.RPLandStory&&window.RPLandStory.open(0),leave:1}];
const ex=document.querySelector('section.tabp[data-tab="explore"]');
if(ex&&!$('start')){ const d=document.createElement('details'); d.className='acc start'; d.id='start'; d.open=true;
  d.innerHTML='<summary><h2>Start here</h2></summary><div class="st-g">'+TILES.map((t,i)=>`<button type="button" class="st-t st-${t.k}" data-k="${t.k}"${t.is?' aria-pressed="false"':''}><i style="--i:${i}"></i><span><b>${t.t}</b>${t.s?`<small>${t.s}</small>`:''}</span></button>`).join('')+'</div>';
  ex.prepend(d);
  const sync=()=>TILES.forEach(t=>{ if(t.is){ const b=d.querySelector(`[data-k="${t.k}"]`), v=String(!!t.is()); if(b.getAttribute('aria-pressed')!==v) b.setAttribute('aria-pressed',v); } });
  d.addEventListener('click',e=>{ const b=e.target.closest('.st-t'); if(!b) return; const t=TILES.find(x=>x.k===b.dataset.k); if(phone()&&window.__setSheet) window.__setSheet('peek');
    try{ t.run(t.is?!t.is():true); }catch(err){ console.warn('start',err); } setTimeout(sync,60); });
  document.addEventListener('click',()=>setTimeout(sync,80)); setTimeout(sync,1500); }

// ---- AR files: out of the main view row, into their own section
const ar=$('pro-ar'); if(ar&&ex&&!$('ar-acc')){ const a=document.createElement('details'); a.className='acc'; a.id='ar-acc'; a.innerHTML='<summary><h2>Take it outside in AR</h2></summary><div class="sec"></div>'; a.lastChild.appendChild(ar); ex.appendChild(a); }

// ---- expert tools: one closed drawer at the end of Explore and Layers, instead of a long list of sections
function drawer(tab,id,title,keep){ const s=document.querySelector(`section.tabp[data-tab="${tab}"]`); if(!s) return; let d=$(id);
  if(!d){ d=document.createElement('details'); d.className='acc moretools'; d.id=id; d.innerHTML=`<summary><h2>${title}</h2></summary><div class="mt-b"></div>`; }
  const b=d.lastElementChild; [...s.children].forEach(c=>{ if(c!==d&&c.matches('.sec,details.acc')&&!keep(c)) b.appendChild(c); });
  if(b.children.length&&!d.parentNode){ const tip=s.querySelector(':scope>.tip'); tip?tip.before(d):s.appendChild(d); } }
const drawers=()=>{ drawer('explore','more-tools','More tools',c=>c.id==='start'||c.id==='floors-sec'||!!c.querySelector('.views'));
  let k=0; drawer('layers','more-layers','More layers',c=>c.matches('.sec')&&k++<3); };
drawers(); [2500,7000].forEach(t=>setTimeout(drawers,t));   // some add-ons add their sections late

// ---- places: the closest ones, then the rest on request
const near=$('near'); if(near){ const N=8, b=document.createElement('button'); b.type='button'; b.className='areabtn near-all'; near.after(b);
  const say=()=>{ const all=near.classList.contains('all'); b.hidden=near.children.length<=N; b.textContent=all?'Show the closest 8':`Show all ${near.children.length} places`; };
  b.addEventListener('click',()=>{ near.classList.toggle('all'); say(); }); new MutationObserver(say).observe(near,{childList:true}); say(); }

// ---- who is looking: only someone who can write the records is household
const own=(async()=>{ try{ const u=await claude.use('user'); return !!u&&(await u.can('data.write'))===true; }catch(e){ return false; } })();
own.then(y=>{ document.body.classList.toggle('visitor',!y); });
window.RPVisitor=()=>document.body.classList.contains('visitor');
window.RPWelcome=()=>{ if($('hello')||RP.WALKING||document.querySelector('.sr-film,.ls-on')) return;
  const c=document.createElement('section'); c.id='hello'; c.className='today hello'; c.setAttribute('aria-label','Welcome');
  c.innerHTML='<header><b>Look around</b><button type="button" class="tx" aria-label="Close">×</button></header><p>A real house in Hampden, rebuilt in 3D<span class="more"> from its plans, aerial photos and laser-scanned ground</span>. Tap anything to see what it is.</p><nav><button type="button" data-t="film">Watch the film</button><button type="button" data-t="walk">Walk around</button></nav>';
  document.body.appendChild(c); let gone=false; const bye=()=>{ if(gone) return; gone=true; c.classList.add('out'); setTimeout(()=>c.remove(),500); };
  c.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; bye(); if(b.dataset.t==='film'&&window.RPShowcase) window.RPShowcase.start(); if(b.dataset.t==='walk') RP.walkEnter(); });
  let t=setTimeout(bye,20000); c.addEventListener('pointerenter',()=>clearTimeout(t)); c.addEventListener('focusin',()=>clearTimeout(t)); document.getElementById('panel').addEventListener('click',bye,{once:true}); RP.stage.addEventListener('pointerdown',bye,{once:true,passive:true}); };

// ---- phone map buttons: the main ones, then More
const mc=$('mapctl'); if(mc&&!$('mc-more')){ const b=document.createElement('button'); b.id='mc-more'; b.title='More map buttons'; b.setAttribute('aria-label','More map buttons'); b.setAttribute('aria-expanded','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>';
  b.addEventListener('click',()=>{ const v=mc.classList.toggle('all'); b.setAttribute('aria-expanded',String(v)); }); mc.appendChild(b); }
});

})();
/* ===== x/batch.js ===== */
;(function(){
/* 12/26/26 Fewer draw calls. The house is about 400 small boxes, and a phone pays for each one separately, two or three times a
   frame. This joins the still, solid pieces that share a paint into one mesh per level. The originals stay in the scene
   exactly where they were, moved to layer 1, which the camera does not draw: taps, walking and collisions still use them
   (their raycasters see every layer) and any other code can keep changing them. Each frame a cheap check compares every
   original with how it was joined; when one is hidden, moved, repainted or removed, its joined mesh goes away at once, the
   originals draw again, and the group is joined again after things have been still for a moment.
   Patterns drawn from a piece's own coordinates (brick, siding, boards: userData.xmat) are only joined when the piece sits at
   its level's origin, so they do not shift.
   It also stops drawing the rooms when the roof is on and the camera is too far away to see through a window. */
RPX.ready(RP=>{
const THREE=RP.THREE, LS=RPX.LS;
if(LS.get('rp-batch','1')==='0') return;
const LEVELS=[RP.f1,RP.f2,RP.roof,RP.base,RP.local], tops=new Set(LEVELS), WAIT=1200;
const box=new THREE.Group(); box.userData.noFade=true; RP.house.add(box);     // beside the levels, so code that walks a level never meets a joined mesh
const live=new Map(), moody=new WeakMap(); let due=performance.now()+2500;
const m4=new THREE.Matrix4(), inv=new THREE.Matrix4(), n3=new THREE.Matrix3(), v=new THREE.Vector3();

function chain(o,g){ const a=[]; for(let p=o;p&&p!==g;p=p.parent) a.push(p); return a; }
const flat=x=>{ const e=x.elements; return Math.abs(e[0]-1)+Math.abs(e[5]-1)+Math.abs(e[10]-1)+Math.abs(e[12])+Math.abs(e[13])+Math.abs(e[14])+Math.abs(e[1])+Math.abs(e[2])+Math.abs(e[6])<1e-6; };
function ok(o){ const m=o.material, G=o.geometry;
  if(o.isLineSegments) return !!m&&m.isLineBasicMaterial&&!m.isLineDashedMaterial&&!m.vertexColors&&!!G&&!!G.attributes.position&&!o.userData.noBatch&&o.layers.mask===1&&(moody.get(o)||0)<=3&&G.drawRange.count===Infinity;
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(m)||!m||!G||!G.attributes.position||!G.attributes.normal) return false;
  if(m.transparent||m.userData.xmat&&!flat(m4.multiplyMatrices(inv,o.matrixWorld))||m.isShaderMaterial||m.wireframe||o.userData.noBatch||o.layers.mask!==1||(moody.get(o)||0)>3) return false;
  if(o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||G.drawRange.count!==Infinity||G.morphAttributes.position||G.attributes.position.count>4000) return false;
  return Object.keys(G.attributes).every(k=>k==='position'||k==='normal'||k==='uv'); }
function scan(g){ const by=new Map(); g.updateWorldMatrix(true,true); inv.copy(g.matrixWorld).invert(); (function walk(o){ for(const c of o.children){ if(tops.has(c)||c===box||!c.visible||c.userData.interior) continue;   // the rooms are built one mesh per finish already
    if(ok(c)){ const uv=!c.isLine&&!!c.geometry.attributes.uv&&!!(c.material.map||c.material.alphaMap||c.material.normalMap||c.material.bumpMap||c.material.roughnessMap||c.material.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey);
      const k=[g.id,c.material.uuid,+c.castShadow,+c.receiveShadow,c.renderOrder,+!!c.isLine,c.customDepthMaterial?c.customDepthMaterial.uuid:'',+uv,+!!c.userData.noAO].join('|'); let b=by.get(k); if(!b) by.set(k,b={g,k,uv,list:[]}); b.list.push(c); }
    walk(c); } })(g); return by; }

function join(b){ const line=b.list[0].isLine; let nv=0, ni=0; b.list.forEach(o=>{ const G=o.geometry; nv+=G.attributes.position.count; ni+=G.index?G.index.count:G.attributes.position.count; });
  const P=new Float32Array(nv*3), N=line?null:new Float32Array(nv*3), U=b.uv?new Float32Array(nv*2):null, I=nv>65535?new Uint32Array(ni):new Uint16Array(ni); let vo=0, io=0;
  b.g.updateWorldMatrix(true,true); inv.copy(b.g.matrixWorld).invert();
  b.list.forEach(o=>{ const G=o.geometry, p=G.attributes.position, n=G.attributes.normal, u=G.attributes.uv; m4.multiplyMatrices(inv,o.matrixWorld); n3.getNormalMatrix(m4); const flip=m4.determinant()<0;
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m4).toArray(P,(vo+i)*3); if(N) v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize().toArray(N,(vo+i)*3); if(U&&u){ U[(vo+i)*2]=u.getX(i); U[(vo+i)*2+1]=u.getY(i); } }
    const c=G.index?G.index.count:p.count, at=G.index?i=>G.index.getX(i):i=>i;
    if(line) for(let i=0;i<c;i++) I[io++]=vo+at(i); else for(let i=0;i<c;i+=3){ I[io++]=vo+at(i); I[io++]=vo+at(i+(flip?2:1)); I[io++]=vo+at(i+(flip?1:2)); }
    vo+=p.count; });
  const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(P,3)); if(N) G.setAttribute('normal',new THREE.BufferAttribute(N,3)); if(U) G.setAttribute('uv',new THREE.BufferAttribute(U,2)); G.setIndex(new THREE.BufferAttribute(I,1));
  const o0=b.list[0], M=new (line?THREE.LineSegments:THREE.Mesh)(G,o0.material); M.castShadow=o0.castShadow; M.receiveShadow=o0.receiveShadow; M.renderOrder=o0.renderOrder; if(o0.customDepthMaterial) M.customDepthMaterial=o0.customDepthMaterial; M.raycast=()=>{}; M.matrixAutoUpdate=false;
  Object.assign(M.userData,{rpBatch:true,noEdge:true,noWalk:true,noAO:!!o0.userData.noAO});
  b.M=M; b.mat=o0.material; b.snap=b.list.map(o=>({o,G:o.geometry,pv:o.geometry.attributes.position.version,cs:o.castShadow,c:chain(o,b.g).map(x=>({x,p:x.parent,a:[...x.position.toArray(),x.quaternion.x,x.quaternion.y,x.quaternion.z,x.quaternion.w,...x.scale.toArray()]}))}));
  b.list.forEach(o=>o.layers.set(1)); box.add(M); live.set(b.k,b); }
function same(s,mat){ const o=s.o; if(o.material!==mat||o.geometry!==s.G||o.castShadow!==s.cs||s.G.attributes.position.version!==s.pv) return false;
  for(const {x,p,a} of s.c){ const P=x.position, Q=x.quaternion, S=x.scale; if(!x.visible||x.parent!==p||P.x!==a[0]||P.y!==a[1]||P.z!==a[2]||Q.x!==a[3]||Q.y!==a[4]||Q.z!==a[5]||Q.w!==a[6]||S.x!==a[7]||S.y!==a[8]||S.z!==a[9]) return false; }
  return true; }
function split(b){ b.list.forEach(o=>o.layers.set(0)); box.remove(b.M); b.M.geometry.dispose(); live.delete(b.k); due=performance.now()+WAIT; setTimeout(RP.requestRender,WAIT+30); }
function joinAll(){ LEVELS.forEach(g=>{ if(!g||!shown(g)) return; const by=scan(g); by.forEach((b,k)=>{ const old=live.get(k); if(old){ b.list=b.list.concat(old.list); if(b.list.length===old.list.length) return; split(old); } if(b.list.length>1) join(b); }); }); due=0;
  window.__shadowDirty&&window.__shadowDirty(); }
function shown(g){ for(let p=g;p&&p!==RP.house;p=p.parent) if(!p.visible) return false; return true; }

// rooms can't be made out through a window past this distance
const FAR=130, hp=new THREE.Vector3(), rooms=[RP.f1,RP.f2].flatMap(f=>f.children.filter(c=>c.userData.interior)); let roomsOff=false;
RPX.onFrame(()=>{ const now=performance.now();
  RP.house.getWorldPosition(hp); const far=!RP.WALKING&&RP.roof.visible&&RP.f2.visible&&RP.f1.visible&&RP.f2.position.y<9.2&&RP.camera.position.distanceTo(hp)>FAR;
  if(far!==roomsOff){ roomsOff=far; rooms.forEach(r=>r.traverse(o=>o.layers.set(far?1:0))); }
  for(const b of [...live.values()]){ let bad=null; for(const s of b.snap) if(!same(s,b.mat)){ bad=s.o; break; } if(bad){ if(!bad.userData.fadeOrig) moody.set(bad,(moody.get(bad)||0)+1); split(b); } }
  if(due&&now>due&&!document.hidden&&!document.body.classList.contains('arriving')) joinAll();
  RP.house.updateWorldMatrix(true,false); inv.copy(RP.house.matrixWorld).invert();
  live.forEach(b=>{ b.g.updateWorldMatrix(true,false); b.M.matrix.multiplyMatrices(inv,b.g.matrixWorld); b.M.matrixWorldNeedsUpdate=true; b.M.visible=shown(b.g); });
});
window.__batch={live,ok,scan,moody,joinAll,splitAll:()=>[...live.values()].forEach(split)};
setTimeout(RP.requestRender,2600);
});

})();
