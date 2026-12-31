// ---------- places pins in 3D ----------
const lay=document.createElement('div'); lay.className='pins3d'; lay.hidden=true; stage.appendChild(lay);
const pins=NBR.pois.map((p,i)=>{ const b=document.createElement('button'); b.type='button'; b.className='p3';
  b.innerHTML=`<i class="c-${escH(p.c)}"></i><span>${escH(p.n)}</span>`; b.title=p.n+' · '+(CATN[p.c]||'')+' · '+distTxt(p.mi);
  b.addEventListener('click',e=>{ e.stopPropagation(); focus(i); }); lay.appendChild(b);
  const [x,z]=T3D.pois[i]; return {b,x,z,i,mi:p.mi,w:0}; });
const home=document.createElement('button'); home.type='button'; home.className='p3 home'; home.innerHTML='<i></i><span>Home</span>';
home.addEventListener('click',e=>{ e.stopPropagation(); closeCard(); go('lot'); }); lay.appendChild(home);
const card=document.createElement('div'); card.className='p3card'; card.hidden=true; lay.appendChild(card);
let sel=-1;
function closeCard(){ sel=-1; card.hidden=true; pins.forEach(p=>p.b.classList.remove('sel')); requestRender(); }
function focus(i){ const p=NBR.pois[i], P=pins[i]; if(!p) return; sel=i; pins.forEach(q=>q.b.classList.toggle('sel',q.i===i));
  card.innerHTML=`<button type="button" class="x" aria-label="Close">&times;</button><b>${escH(p.n)}</b><small>${escH(CATN[p.c]||'')} · ${distTxt(p.mi)}${p.a?' · '+escH(p.a):''}</small><p>${escH(p.d||'')}</p>`+
    `<div class="acts"><a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Directions</a><button type="button" data-flat>Flat map</button></div>`;
  card.querySelector('.x').onclick=e=>{ e.stopPropagation(); closeCard(); };
  card.querySelector('[data-flat]').onclick=e=>{ e.stopPropagation(); window.__areaPick(i); };
  card.hidden=false; if(!$('t3-pins').checked){ $('t3-pins').checked=true; }
  const t=controls.target, d=camera.position.distanceTo(t);
  flyTo(P.x,P.z,clamp(d,2200,6000),Math.min(polar(),1.0));
  if(PHONE.matches) setSheet('peek'); requestRender(); }
window.__t3focus=focus;
window.__t3places=()=>{ if(!$('t3-pins').checked) $('t3-pins').checked=true; if(camera.position.distanceTo(controls.target)<5000){ townView(); townTrip=true; } requestRender(); };
$('t3-pins').addEventListener('change',()=>{ if(!$('t3-pins').checked) closeCard(); requestRender(); });
let rrLine=null;
const RRP=[]; if(T3D.rr&&T3D.rr.length>1){ for(let i=0;i<T3D.rr.length-1;i++){ const a=T3D.rr[i], b=T3D.rr[i+1], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/120)); for(let k=0;k<n;k++) RRP.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]); } RRP.push(T3D.rr[T3D.rr.length-1]); }
function drapeRR(){ if(!rrLine) return; const p=rrLine.geometry.attributes.position; RRP.forEach((q,i)=>p.setY(i,TH(q[0],q[1])+8)); p.needsUpdate=true; rrLine.computeLineDistances(); }
if(RRP.length>1){ const g=new THREE.BufferGeometry().setFromPoints(RRP.map(p=>new THREE.Vector3(p[0],-6,p[1])));
  rrLine=new THREE.Line(g,new THREE.LineDashedMaterial({color:0x7a4a1c,dashSize:120,gapSize:80,depthTest:true,transparent:true,opacity:.95}));
  rrLine.computeLineDistances(); rrLine.renderOrder=5; rrLine.visible=false; rrLine.frustumCulled=false; scene.add(rrLine); }
const pv=new THREE.Vector3();
function placePins(d){
  const show=$('t3-pins').checked&&!WALKING&&d>1100; lay.hidden=!show; if(rrLine) rrLine.visible=show&&town.visible; if(!show) return;
  const W=el.clientWidth, H=el.clientHeight, boxes=[];
  const put=(b,x,z,y)=>{ pv.set(x,y,z).project(camera); if(pv.z>1||pv.x<-1.05||pv.x>1.05||pv.y<-1.05||pv.y>1.05){ b.style.display='none'; return null; }
    const sx=(pv.x+1)/2*W, sy=(1-pv.y)/2*H; b.style.display=''; b.style.transform=`translate(${sx-7}px,${sy-7}px)`; return [sx,sy]; };
  const hp=put(home,0,0,typeof TH==='function'?TH(0,0):0); if(hp) boxes.push([hp[0]-8,hp[1]-10,hp[0]+60,hp[1]+10]);
  const order=pins.slice().sort((a,b)=>(b.i===sel)-(a.i===sel)||a.mi-b.mi);
  order.forEach(P=>{ const s=put(P.b,P.x,P.z,typeof TH==='function'?TH(P.x,P.z):0); if(!s) return;
    if(!P.w) P.w=P.b.offsetWidth||120; const r=[s[0]-8,s[1]-10,s[0]+P.w-4,s[1]+10];
    const hit=boxes.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]); P.b.classList.toggle('nolab',hit&&P.i!==sel); if(!hit||P.i===sel) boxes.push(r); else boxes.push([s[0]-7,s[1]-7,s[0]+7,s[1]+7]); });
  if(sel>=0&&!card.hidden){ const P=pins[sel]; pv.set(P.x,typeof TH==='function'?TH(P.x,P.z):0,P.z).project(camera);
    if(pv.z>1){ card.style.display='none'; } else { card.style.display=''; card.style.left=((pv.x+1)/2*W)+'px'; card.style.top=((1-pv.y)/2*H)+'px'; } }
}

