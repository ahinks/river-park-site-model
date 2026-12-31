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

