// ---------- Layers tab: proxies for overlays that live in other sections ----------
const PX=[];
function proxy(id){ const o=$(id); if(!o) return null; const c=o.closest('label').cloneNode(true);
  c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  const inp=c.querySelector('input'); inp.id='px-'+id; inp.checked=o.checked;
  inp.addEventListener('change',()=>{ if(o.checked!==inp.checked){ o.checked=inp.checked; o.dispatchEvent(new Event('change',{bubbles:true})); } });
  o.addEventListener('change',()=>{ inp.checked=o.checked; }); PX.push([inp,o]); return c; }
[['lay-terr',['l-terr','l-trees','l-ftrees','l-nbr','l-cir']],['lay-land',['l-cont','l-wet','l-river','l-roofp','l-env']]].forEach(([box,ids])=>{
  const b=$(box); ids.forEach(id=>{ const c=proxy(id); if(c) b.appendChild(c); }); });
const sync=()=>PX.forEach(([i,o])=>{ i.checked=o.checked; });
tabbar.addEventListener('click',()=>setTimeout(sync,0)); sync();
// first visit to Places flies out over town; later visits keep the view
tabbar.addEventListener('click',e=>{ const b=e.target.closest('button[data-tab="around"]'); if(b) window.__t3places(); });
{ const tx=$('terrx'), lt=$('l-terr'); if(tx) tx.addEventListener('input',()=>setTimeout(terrainRefresh,0)); if(lt) lt.addEventListener('change',()=>setTimeout(terrainRefresh,0)); }
window.__T3={T3D,town,tmat,dmesh,dmat,setTown,getTk:()=>tk,flyTo,townView,ll2w,w2ll,pins,lay,rrLine,demAt,kT,U,patchTown,patchGround,TC,DEM,polar,
  // 12/8/26: x/terrain.js swaps in a finer LiDAR grid (same format as t3dem.json)
  reloadDEM:j=>{ const bs=atob(j.b), u8=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u8[i]=bs.charCodeAt(i); Object.assign(DEM,{h:new Int16Array(u8.buffer),e:j.ext,c:j.cell,nx:j.nx,nz:j.nz,ok:true}); const e=town.userData.ext; if(e){ town.geometry.dispose(); town.geometry=townGeom(e); town.position.set((e[0]+e[1])/2,0,(e[2]+e[3])/2); } terrainRefresh(); },
  setSeg:n=>{ if(SEG.max===n) return; SEG.max=n; const e=town.userData.ext; if(e&&DEM.ok){ town.geometry.dispose(); town.geometry=townGeom(e); town.userData.seg=n; requestRender(); } }};
requestRender();
