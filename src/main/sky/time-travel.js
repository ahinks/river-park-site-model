// ======================= time travel =======================
const ERA=[{y:1857,k:'m1857',n:'Walling county map',f:'"D. A. Stebbins" at the Somers Road corner and the South Wilbraham village.'},
  {y:1870,k:'m1870',n:'Beers atlas',f:'"J. Towhig" by East Longmeadow Road and the dashed "Proposed Rail Road".'},
  {y:1893,k:'t1893',n:'USGS topo',f:'The "Scantic" village label at Somers Road and Main Street.'},
  {y:1894,k:'m1894',n:'Richards atlas',f:'"Mrs. Twohig" just south of the road, northeast of your lot.'},
  {y:1912,k:'m1912',n:'Richards atlas',f:'"Jas. Carmody, 7 A" and the Carmody grist and saw mill on Saw Mill Road.'},
  {y:1952,k:'a1952',n:'UMass aerial',f:'Open fields, and the sand pit and haul road north of the river.'},
  {y:1979,k:'topo79',n:'USGS topo',f:'River Park Drive and Mohawk Drive, built in the 1960s.'},
  {y:1995,k:'bw90',n:'MassGIS aerial',f:'Your house and its neighbors, about 30 years in.'},
  {y:2025,k:'aerial',n:'MassGIS aerial',f:'Today, in full color.'}];
function owner(y){ if(y<1861) return 'The Stebbins family (Stebbins land since at least 1793)'; if(y<1869) return 'Gilbert Rockwood (bought from the Stebbins heirs in 1861)';
  if(y<1887) return 'James Twohig (bought your strip from the Rockwood family in 1869)'; if(y<1938) return 'The Twohig family: Mary, then her children Nora Delehanty and John J. Twohig';
  if(y<1940) return 'John P. Delehanty'; if(y<1941) return 'Harold R. Bond'; if(y<1951) return 'Edward N. Christianson'; if(y<1966) return 'Edward N. Christianson, Inc. (subdivided in 1963)';
  if(y<2026) return 'James and Eileen Plante (house built 1966)'; return 'Your family'; }
const PINY=NBR.pois.map(p=>{ const m=String(p.n).match(/\((?:[^)]*?)(1857|1870|1893|1894|1912|1951|1952)/); return m?+m[1]:(/railroad/i.test(p.n)?1870:0); });
let fade=null, eraY=0;
async function goEra(i,quiet){ const E=ERA[clamp(i,0,ERA.length-1)]; eraY=E.y; const old=X.tmat.map, ox=X.town.visible;
  if(old&&ox&&!reduce){ if(!fade){ fade=new THREE.Mesh(X.town.geometry,X.patchTown(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,fog:true}))); fade.renderOrder=-9.8; fade.frustumCulled=false; scene.add(fade); }
    fade.geometry=X.town.geometry; fade.position.copy(X.town.position); fade.material.map=old; fade.material.opacity=1; fade.material.needsUpdate=true; fade.visible=true; }
  await X.setTown(E.k);
  if(fade&&fade.visible){ const t0=performance.now(); const tick=()=>{ const k=Math.min(1,(performance.now()-t0)/1100); fade.material.opacity=1-k; requestRender(); if(k<1) requestAnimationFrame(tick); else fade.visible=false; }; requestAnimationFrame(tick); }
  X.pins.forEach(P=>{ const y=PINY[P.i]; P.b.classList.toggle('era-out',!!y&&y>E.y+0.5); });
  const r=$('tt-range'); if(r) r.value=i; const c=$('tt-cap');
  if(c) c.innerHTML=`<div class="tt-y">${E.y===1995?'1990s':E.y}</div><div><b>${esc(E.n)}</b><span>Your land: ${esc(owner(E.y))}</span><span class="tt-f">Look for ${esc(E.f.charAt(0).toLowerCase()+E.f.slice(1))}</span></div>`;
  requestRender(); }
function eraClear(){ X.pins.forEach(P=>P.b.classList.remove('era-out')); eraY=0; }

