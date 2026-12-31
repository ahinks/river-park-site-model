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
