// ---------- UI ----------
let explode=0;
function layout(){
  f2.position.y=9+explode;
  roof.position.y=explode*(f2.visible?3.2:1.6);                 // gambrel eaves hang down over the 2nd floor, so lift the roof well clear
  base.position.y=-explode;                                  // 11/17/26: basement drops below the 1st floor when split
  chim.children[1].visible = roof.visible && explode===0;     // the tall chimney stack would bridge the gaps, so hide it while split
  scene.updateMatrixWorld(true); clipU.uInv.value.copy(f2.matrixWorld).invert();
  requestRender();
}
const $=id=>document.getElementById(id);
function bind(id,fn){ const el=$(id); el.addEventListener('change',()=>{fn(el.checked); layout();}); }
bind('l-roof',v=>{roof.visible=v;});
bind('l-f2',v=>{f2.visible=v;});
bind('l-f1',v=>{f1.visible=v;});
bind('l-sat',v=>{satMesh.visible=v; ground.visible=!v;});
bind('l-lines',v=>{lineGroup.visible=v; fill.visible=v;});
bind('l-labels',v=>{labels.visible=v;});
bind('l-plat',v=>{platMesh.visible=v;});
bind('l-yard',v=>{yard.visible=v; yardLabels.visible=v;});
bind('l-septic',v=>{septic.visible=v;});
bind('l-drive',v=>{drive.visible=v;});
bind('l-well',v=>{well.visible=v;});
bind('l-base',v=>{setBasement(v);});
$('v-base').addEventListener('click',()=>{
  [['l-roof',false],['l-f2',false],['l-f1',false],['l-base',true]].forEach(([id,val])=>{ const el=$(id); if(el.checked!==val){ el.checked=val; el.dispatchEvent(new Event('change')); } });
  go('base');
});
$('l-dims').addEventListener('change',e=>setDims(e.target.checked));
bind('l-env',v=>{zoneGrp.visible=v;});
bind('l-wet',v=>{wetGrp.visible=v;});
bind('l-cont',v=>{contGrp.visible=v;});
bind('l-river',v=>{riverGrp.visible=v;});
bind('l-roofp',v=>{roofpGrp.visible=v;});
$('l-sun').addEventListener('change',updateSun); $('stime').addEventListener('input',updateSun); document.querySelectorAll('input[name="sday"]').forEach(r=>r.addEventListener('change',()=>{ if(!$('l-sun').checked){ $('l-sun').checked=true; } updateSun(); }));
$('stime').addEventListener('input',()=>{ if(!$('l-sun').checked){ $('l-sun').checked=true; updateSun(); } });
(function(){ const h=elevL(19,12.17); if(h!=null) $('rec-ground').textContent=`≈ ${h.toFixed(0)} ft at the house (NAVD88)`; })();
document.querySelectorAll('input[name="dist"]').forEach(r=>r.addEventListener('change',()=>{ const D=DIST[r.value]; buildZone(r.value); buildGarage();
  $('dist-note').textContent=`Front ${D.front}' · side ${D.side}' · rear ${D.rear}' (Table 7.2).`+(r.value==='R-4'?' The assessor lists R-4.':' The assessor lists R-4, not R-6.'); requestRender(); }));
document.querySelectorAll('input[name="gar"]').forEach(r=>r.addEventListener('change',()=>{ setPreset(r.value); requestRender(); }));
function sizeInput(id,key){ $(id).addEventListener('change',e=>{ if(!GAR) return; let v=Math.round(+e.target.value); if(!(v>=10)) v=10; if(v>40) v=40; e.target.value=v;
  GAR[key]=v; buildGarage(); saveGar(); }); }
sizeInput('g-w','w'); sizeInput('g-d','d');
$('g-two').addEventListener('change',e=>{ if(!GAR) return; GAR.two=e.target.checked; if(!GAR.two) GAR.adu=false; syncGarUI(); buildGarage(); saveGar(); });
$('g-pitch').addEventListener('change',e=>{ if(!GAR) return; GAR.pitch=+e.target.value; buildGarage(); saveGar(); });
$('g-ridge').addEventListener('change',e=>{ if(!GAR) return; GAR.ridge=e.target.value; buildGarage(); saveGar(); });
$('g-adu').addEventListener('change',e=>{ if(!GAR) return; GAR.adu=e.target.checked; if(GAR.adu) GAR.two=true; syncGarUI(); buildGarage(); saveGar(); });
$('g-adubr').addEventListener('change',e=>{ if(!GAR) return; GAR.adubr=+e.target.value; buildGarage(); saveGar(); });
$('g-housebr').addEventListener('change',e=>{ if(!GAR) return; GAR.housebr=+e.target.value; buildGarage(); saveGar(); });
$('g-rot').addEventListener('click',()=>{ if(!GAR) return; const cu=GAR.u0+GAR.w/2, cv=GAR.v0+GAR.d/2; [GAR.w,GAR.d]=[GAR.d,GAR.w]; GAR.side=!GAR.side;
  GAR.u0=Math.round(cu-GAR.w/2); GAR.v0=Math.round(cv-GAR.d/2); syncGarUI(); buildGarage(); saveGar(); });
buildZone('R-4');
(function(){ let g=null; try{ g=JSON.parse(localStorage.getItem('rp-garage')||'null'); }catch(e){}
  if(g&&OPT[g.k]&&[g.u0,g.v0,g.w,g.d].every(Number.isFinite)){ GAR=g; GAR.pitch=GAR.pitch||8; GAR.ridge=GAR.ridge||'ew'; GAR.two=!!GAR.two; GAR.adu=!!(GAR.adu&&GAR.two); GAR.adubr=GAR.adubr||0; GAR.housebr=GAR.housebr||3; const el=$('g-'+g.k); if(el) el.checked=true; syncGarUI(); buildGarage(); }
  else setPreset('B'); })();
$('explode').addEventListener('input',e=>{explode=+e.target.value; $('explode-v').textContent=explode+' ft'; layout();});
$('platop').addEventListener('input',e=>{platMat.opacity=e.target.value/100; $('platop-v').textContent=e.target.value+'%'; if(!platMesh.visible){platMesh.visible=true;$('l-plat').checked=true;} requestRender();});
$('collapse').addEventListener('click',()=>{const p=$('panel'); const min=p.classList.toggle('min'); $('collapse').setAttribute('aria-expanded',String(!min)); $('collapse').innerHTML=min?'+':'&#8211;';});

const RX=S.roadX;
const VIEWS={
  site:{pos:[60,1150,260],tgt:[-20,0,40]},
  lot:{pos:[150,190,250],tgt:[-20,4,25]},
  house:{pos:[70,48,78],tgt:[0,9,0]},
  street:{pos:[RX,5.5,26],tgt:[0,10,-4]},
  base:{pos:[38,46,58],tgt:[0,-6,0]},
  split:{pos:[116,88,96],tgt:[0,16,4]},
  xray:{pos:[128,104,92],tgt:[-4,0,10]},
  porchlight:{pos:[92,17,58],tgt:[-2,8,6]},
  hero:{pos:[104,27,90],tgt:[-2,8,6]},     // where the opening flight lands: the front and the porch, with the horizon behind
};
// The views above are framed for a wide window. On a narrow or short one, step back along the same line until the subject fits.
function fitView(name){ const v=VIEWS[name], W=stage.clientWidth, H=stage.clientHeight; if(!W||!H||name[0]==='_') return v;
  const phone=PHONE.matches, w=phone?W:document.body.classList.contains('pmin')?W:W-350; let k=Math.min(2.4,Math.max(1,1.06*H/Math.max(1,w)));
  if(k<=1) return v; if(name==='street') k=Math.min(k,1.65);   // any further back is the neighbor's yard
  const p=v.pos.map((c,i)=>v.tgt[i]+(c-v.tgt[i])*k); if(name==='street'||name==='hero') p[1]=v.pos[1]+(name==='hero'?10*(k-1):0); return {pos:p,tgt:v.tgt}; }
let anim=null;
function go(name,instant){
  const v=fitView(name); document.querySelectorAll('.views button').forEach(b=>b.setAttribute('aria-pressed',String(b.id==='v-'+name)));
  const p0=camera.position.clone(), t0=controls.target.clone(), p1=new THREE.Vector3(...v.pos), t1=new THREE.Vector3(...v.tgt);
  if(instant||reduce){ camera.position.copy(p1); controls.target.copy(t1); controls.update(); requestRender(); return; }
  // 12/11/26 spring easing: critically damped curve, time scales with distance, a slight lift mid-flight
  const dist=p0.distanceTo(p1)+t0.distanceTo(t1), start=performance.now(), dur=Math.min(1600,Math.max(650,520+Math.sqrt(dist)*38)), lift=Math.min(60,dist*0.08);
  try{ window.dispatchEvent(new CustomEvent('rp:fly')); }catch(e){}
  anim=t=>{ const x=Math.min(1,(t-start)/dur), w=7.2, k=x>=1?1:1-(1+w*x)*Math.exp(-w*x)*(1-x);
    camera.position.lerpVectors(p0,p1,k); camera.position.y+=Math.sin(Math.PI*k)*lift; controls.target.lerpVectors(t0,t1,k); controls.update(); if(x>=1) anim=null; };
  requestRender();
}
['site','lot','house','street','base'].forEach(n=>$('v-'+n).addEventListener('click',()=>go(n)));
controls.addEventListener('start',()=>{ anim=null; document.querySelectorAll('.views button').forEach(b=>b.setAttribute('aria-pressed','false')); });

