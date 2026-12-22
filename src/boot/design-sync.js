/* Design sync. Startup writes before the first sync are ignored so a fresh device never pushes defaults.
    Paint, garden, solar, garage and tree choices used to live only in this browser.
   This keeps them in the page's database too (doc prefs/design), so they survive a cleared browser
   or a new phone and match on every signed-in device. View toggles (tabs, layers) stay per device. */
(function(){
  var KEYS=['rp-paint','rp-garden','rp-solar','rp-garage','rp-ftrees','rp-trgrow'];
  var PATH='prefs/design', STAMP='rp-sync-at', DEV='rp-dev', PREV='rp-sync-prev', RL='rp-sync-rl';
  var ls=null; try{ ls=window.localStorage; ls.getItem(STAMP); }catch(e){ ls=null; }
  var P=window.Storage&&Storage.prototype, oSet=P&&P.setItem, oRem=P&&P.removeItem;
  function g(k){ try{ return ls?ls.getItem(k):null; }catch(e){ return null; } }
  function raw(k,v){ try{ if(!ls) return; if(v==null) oRem.call(ls,k); else oSet.call(ls,k,String(v)); }catch(e){} }
  var dev=g(DEV); if(!dev){ dev=Math.random().toString(36).slice(2,10); raw(DEV,dev); }
  var t0=Date.now(), synced=false, last=null, pending=null, db=null, busy=false, again=false, timer=null, state='local';
  function snap(){ var o={}; KEYS.forEach(function(k){ var v=g(k); if(v!=null) o[k]=v; }); return o; }
  function same(a,b){ a=a||{}; b=b||{}; return KEYS.every(function(k){ return (a[k]==null?null:String(a[k]))===(b[k]==null?null:String(b[k])); }); }
  function apply(v,at){ v=v||{}; raw(PREV,JSON.stringify({at:Date.now(),v:snap()})); KEYS.forEach(function(k){ raw(k,v[k]==null?null:v[k]); }); raw(STAMP,at); }
  function touched(){ if(!synced) return; raw(STAMP,Date.now()); clearTimeout(timer); timer=setTimeout(push,1200); }
  if(ls&&oSet){
    P.setItem=function(k,v){ oSet.call(this,k,v); if(this===ls&&KEYS.indexOf(k)>=0) touched(); };
    P.removeItem=function(k){ oRem.call(this,k); if(this===ls&&KEYS.indexOf(k)>=0) touched(); };
  }
  async function push(){
    if(!db) return; if(busy){ again=true; return; } busy=true;
    var v=snap(); if(last&&same(last,v)){ busy=false; return; }
    try{ await db.doc(PATH).set({v:v,at:+g(STAMP)||Date.now(),dev:dev}); last=v; state='saved'; }catch(e){ state='error'; }
    busy=false; if(again){ again=false; push(); }
  }
  function read(d){ if(!d) return null; if(typeof d.data==='function') return d.exists===false?null:(d.data()||null); return d.v?d:null; }
  function banner(){
    if(document.getElementById('dsync-bar')) return;
    var b=document.createElement('div'); b.id='dsync-bar'; b.setAttribute('role','status');
    b.style.cssText='position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9999;display:flex;gap:10px;align-items:center;padding:10px 12px 10px 14px;border-radius:12px;background:#1f2a24;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.28);font:500 14px/1.3 "Instrument Sans",system-ui,sans-serif;max-width:calc(100vw - 24px)';
    var t=document.createElement('span'); t.textContent='Design changed on another device.';
    var r=document.createElement('button'); r.type='button'; r.textContent='Load it';
    r.style.cssText='border:0;border-radius:8px;padding:7px 12px;font:600 14px/1 inherit;background:var(--accent,#2f7d5b);color:#fff;cursor:pointer';
    var x=document.createElement('button'); x.type='button'; x.textContent='×'; x.setAttribute('aria-label','Dismiss');
    x.style.cssText='border:0;background:none;color:inherit;font:600 18px/1 inherit;cursor:pointer;opacity:.7';
    r.onclick=function(){ if(pending) apply(pending.v,pending.at); location.reload(); }; x.onclick=function(){ b.remove(); };
    b.append(t,r,x); document.body.appendChild(b);
  }
  function reloadSoon(){
    var last=0; try{ last=+sessionStorage.getItem(RL)||0; }catch(e){}
    if(Date.now()-last<15000||Date.now()-t0>6000){ banner(); return; }
    try{ sessionStorage.setItem(RL,String(Date.now())); }catch(e){}
    location.reload();
  }
  (async function(){
    if(!ls||!window.claude||!claude.use) return;
    try{ db=await claude.use('db'); }catch(e){ db=null; }
    if(!db) return;
    var r=null; try{ r=read(await db.doc(PATH).get()); }catch(e){ state='error'; return; }
    var la=+g(STAMP)||0, mine=snap(); synced=true;
    if(r) last=r.v;
    if(!r){ if(Object.keys(mine).length){ if(!la) raw(STAMP,Date.now()); push(); } state='saved'; }
    else if(same(r.v,mine)){ if(!la) raw(STAMP,r.at||Date.now()); state='saved'; }
    else if((r.at||0)>la){ apply(r.v,r.at||Date.now()); state='saved'; reloadSoon(); return; }
    else if(la>(r.at||0)) push();
    else state='saved'; // same version; the app only re-serialized it on startup
    try{ db.doc(PATH).onSnapshot(function(d){ var x=read(d); if(!x||x.dev===dev) return; if((x.at||0)>(+g(STAMP)||0)&&!same(x.v,snap())){ pending=x; banner(); } },function(){}); }catch(e){}
  })();
  window.__designSync={ keys:KEYS.slice(), snapshot:snap, get state(){ return state; }, get previous(){ try{ return JSON.parse(g(PREV)||'null'); }catch(e){ return null; } } };
})();
