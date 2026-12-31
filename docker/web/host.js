/* Stands in for the claude.ai page runtime when the site model runs on the home server. claude.use(name) hands the page the same
   objects it gets there: db (the home book), assets (uploads), downloads, user and mcp (here: Home Assistant). sample is absent,
   so "Ask the house" hides itself. Loaded first, before any of the page's own scripts. */
(function(){
'use strict';
window.RP_HOST=true;
const err=(code,msg)=>Object.assign(new Error(msg||code),{code});
async function call(method,what,path,body,type){
  let r; try{ r=await fetch('/api/'+what+(path?'?path='+encodeURIComponent(path):''),{method,headers:Object.assign({'x-river-park':'1'},type?{'content-type':type}:{}),body}); }catch(e){ throw err('unavailable'); }
  const j=await r.json().catch(()=>null); if(!r.ok) throw err(j&&j.code||'internal'); return j; }
const send=(m,w,p,v)=>call(m,w,p,JSON.stringify(v),'application/json');

// ---- db ----
const watch=new Set();                                            // {hit(path), run()}
let es=null, dropped=false;
function listen(){ if(es) return; es=new EventSource('/api/events');
  es.onmessage=e=>watch.forEach(w=>{ if(w.hit(e.data)) w.run(); });
  es.onerror=()=>{ dropped=true; }; es.onopen=()=>{ if(dropped){ dropped=false; watch.forEach(w=>w.run()); } }; }   // catch up after the server restarts
const snap=(id,d)=>({id,exists:d!=null,data:()=>d==null?undefined:JSON.parse(JSON.stringify(d)),metadata:{fromCache:false}});
function follow(hit,get,cb,bad){ let live=true, n=0; const w={hit,run(){ const k=++n; get().then(s=>{ if(live&&k===n) cb(s); },e=>{ if(live&&bad) bad(e); }); }};
  watch.add(w); listen(); w.run(); return ()=>{ live=false; watch.delete(w); }; }
const doc=path=>{ const id=path.split('/').pop(), coll=path.slice(0,-id.length-1), get=()=>call('GET','doc',path).then(j=>snap(id,j.data));
  return {id,path,get,set:v=>send('PUT','doc',path,v).then(()=>{}),update:v=>send('PATCH','doc',path,v).then(()=>{}),delete:()=>call('DELETE','doc',path).then(()=>{}),
    onSnapshot:(cb,bad)=>follow(p=>p===path||p===coll+'/*',get,cb,bad)}; };
function query(path,o){ const get=async()=>{ let d=(await call('GET','coll',path)).docs.map(x=>snap(x.id,x.data));
    if(o.by){ const s=o.dir==='desc'?-1:1, v=x=>x.data()[o.by]; d=d.filter(x=>v(x)!=null).sort((a,b)=>v(a)<v(b)?-s:v(a)>v(b)?s:0); } if(o.n) d=d.slice(0,o.n);
    return {docs:d,empty:!d.length,size:d.length,forEach:f=>d.forEach(f),metadata:{fromCache:false}}; };
  return {get,orderBy:(by,dir)=>query(path,Object.assign({},o,{by,dir})),limit:n=>query(path,Object.assign({},o,{n})),
    onSnapshot:(cb,bad)=>follow(p=>p.slice(0,p.lastIndexOf('/'))===path,get,cb,bad)}; }
const db={doc,collection:path=>Object.assign(query(path,{}),{doc:id=>doc(path+'/'+id),add:async v=>doc(path+'/'+(await send('POST','coll',path,v)).id)})};

// ---- everything else ----
const assets={upload:async(blob,o)=>{ const j=await call('POST','files','',blob,(o&&o.type)||blob.type||'application/octet-stream'); return Object.assign(j,{url:'/_blob/'+j.id}); }};
const downloads={save:async({filename,data})=>{ const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])), a=document.createElement('a');
  a.href=u; a.download=filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000); return {status:'saved'}; }};
const ME='home', me={id:ME,name:'',isOwner:true};
const user={id:async()=>ME,me:async()=>me,isOwner:async()=>true,canEdit:async()=>true,can:async()=>true,profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{id:i,name:i===ME?'Home':''}])),search:async()=>[]};
const MSG={needs_reauth:'Home Assistant refused the token. Make a new one and put it in the stack settings (HA_TOKEN).',server_unavailable:'Home Assistant did not answer. It may be restarting.',
  bad_shape:'Home Assistant answered in a form this page does not know. It may have been updated.',unavailable:'The home server did not answer.'};
const mcp={callTool:async()=>{ throw err('server_not_connected'); },
  watchTool(server,tool,args,cb,o){ let live=true, t=0; if(server!=='Home Assistant'){ setTimeout(()=>live&&cb({type:'error',error:err('server_not_connected')}),0); return ()=>{ live=false; }; }
    const run=async()=>{ if(!document.hidden){ try{ const j=await call('GET','ha'); if(live) cb({type:'data',result:{payload:{entities:j.entities}}}); }catch(e){ if(live) cb({type:'error',error:err(e.code,MSG[e.code])}); } } if(live) t=setTimeout(run,o&&o.refetchInterval||60000); };
    const back=()=>{ if(!document.hidden){ clearTimeout(t); run(); } }; document.addEventListener('visibilitychange',back); run();
    return ()=>{ live=false; clearTimeout(t); document.removeEventListener('visibilitychange',back); }; }};
const HAVE={db,assets,downloads,user,mcp};
window.claude={use:async name=>HAVE[name]||null};
})();
