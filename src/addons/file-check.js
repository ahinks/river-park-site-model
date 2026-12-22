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
