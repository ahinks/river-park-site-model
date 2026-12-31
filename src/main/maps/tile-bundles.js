// ---------- FLAT MAP TILE BUNDLES, shared by the flat map and the sharp tiles under the 3D view ----------
// A bundle is one JSON file of map tiles, "layer/key" -> {"z/x/y": base64 webp}. The bundles sit in this artifact's
// upload storage (its own 1 GB allowance) instead of among its served files (capped at 512 files and 256 MiB).
// t/index.json gives the upload id of each one; tools/tile-index.py writes it.
let tileIndex=null;
const tileBundles=new Map();   // "layer/key" -> Promise<tiles|null>
const tileIds=()=>tileIndex||(tileIndex=fetch('t/index.json?b=0').then(r=>{ if(!r.ok) throw new Error('t/index.json '+r.status); return r.json(); }));
function tileBundle(id){
  if(!tileBundles.has(id)) tileBundles.set(id,tileIds().then(ix=>fetch(ix[id]?'/_blob/'+ix[id]:'t/'+id+'.json')).then(r=>{ if(!r.ok) throw new Error(String(r.status)); return r.json(); })
    .catch(e=>{ console.warn('map tiles',id,e); return null; }));
  return tileBundles.get(id); }
window.RPTiles={ids:tileIds,bundle:tileBundle};

