// ---- 10/23/26: exterior paint picker. Colors are the paint makers' published values; the roof and brick stay as they are ----
const PAINT_PARTS=[['side','Siding'],['trim','Trim'],['shutter','Shutters'],['door','Front door']];
const PAINTS={
  current:{n:'Current',d:'Listing photos',c:{side:'#eef0ed',trim:'#fbfaf6',shutter:'#6e2c36',door:'#4a2128'},
    l:{side:'White vinyl, existing',trim:'White, existing',shutter:'Burgundy, existing',door:'Burgundy, existing'}},
  sage:{n:'Sage',d:'Fits the wooded lot',c:{side:'#95978a',trim:'#edeae0',shutter:'#6e2c36',door:'#4a2128'},
    l:{side:'Evergreen Fog · SW 9130',trim:'Alabaster · SW 7008',shutter:'Keep the burgundy',door:'Keep the burgundy'}},
  sageblk:{n:'Sage, black',d:'Black shutters',c:{side:'#95978a',trim:'#edeae0',shutter:'#2f2f30',door:'#2f2f30'},
    l:{side:'Evergreen Fog · SW 9130',trim:'Alabaster · SW 7008',shutter:'Tricorn Black · SW 6258',door:'Tricorn Black · SW 6258'}},
  greige:{n:'Warm greige',d:'Lightest on vinyl',c:{side:'#ccc7b9',trim:'#efede4',shutter:'#54504a',door:'#54504a'},
    l:{side:'Revere Pewter · BM HC-172',trim:'White Dove · BM OC-17',shutter:'Urbane Bronze · SW 7048',door:'Urbane Bronze · SW 7048'}},
  white:{n:'Keep the white',d:'Green shutters',c:{side:'#eef0ed',trim:'#fbfaf6',shutter:'#2c3b34',door:'#a4343a'},
    l:{side:'White vinyl, existing',trim:'White, existing',shutter:'Essex Green · BM',door:'Caliente · BM AF-290'}}
};
let PAINT={p:'current',custom:null};
try{ const s=JSON.parse(localStorage.getItem('rp-paint')||'null'); if(s&&typeof s==='object'){ if(PAINTS[s.p]||(s.p==='custom'&&s.custom)) PAINT.p=s.p; if(s.custom&&typeof s.custom==='object') PAINT.custom=s.custom; } }catch(e){}
const hexOk=h=>typeof h==='string'&&/^#[0-9a-f]{6}$/i.test(h);
function customCols(){ const base=PAINTS.current.c, o={}; PAINT_PARTS.forEach(([k])=>o[k]=hexOk(PAINT.custom&&PAINT.custom[k])?PAINT.custom[k]:base[k]); return o; }
function paintCols(){ return PAINT.p==='custom'?customCols():PAINTS[PAINT.p].c; }
function paintName(){ return PAINT.p==='custom'?'Custom':PAINTS[PAINT.p].n; }
function savePaint(){ try{ localStorage.setItem('rp-paint',JSON.stringify(PAINT)); }catch(e){} }
const strip=c=>`<span class="strip" aria-hidden="true">${PAINT_PARTS.map(([k])=>`<i style="background:${c[k]}"></i>`).join('')}</span>`;
// chips and status only; the color inputs are left alone so an open color picker stays open
function palUI(){ const c=paintCols(), keys=Object.keys(PAINTS).concat(PAINT.custom?['custom']:[]);
  $('pal').innerHTML=keys.map(k=>{ const P=k==='custom'?{n:'Custom',d:'Your colors',c:customCols()}:PAINTS[k];
    return `<button data-pal="${k}" aria-pressed="${PAINT.p===k}">${strip(P.c)}<span>${P.n}</span><small>${P.d}</small></button>`; }).join('');
  $('accv-paint').textContent=PAINT.p==='current'?'':paintName();
  ['l-f1','l-f2'].forEach(id=>{ const s=$(id).parentElement.querySelector('.sw'); if(s) s.style.background=c.side; }); }
function paintUI(){ palUI(); const c=paintCols();
  $('prows').innerHTML=PAINT_PARTS.map(([k,t])=>{ const lab=PAINT.p==='custom'?`Custom · ${c[k].toUpperCase()}`:PAINTS[PAINT.p].l[k];
    return `<label class="prow"><input type="color" data-part="${k}" value="${c[k]}" aria-label="${t} color"><span><b>${t}</b><small>${lab}</small></span></label>`; }).join(''); }
function applyPaint(ui){ const c=paintCols(); PAINT_PARTS.forEach(([k])=>PAINT_MATS[k].forEach(m=>m.color.set(c[k]))); if(ui!==false) paintUI(); requestRender(); }
function setPaint(k){ if(k!=='custom'&&!PAINTS[k]) return; if(k==='custom'&&!PAINT.custom) return; PAINT.p=k; savePaint(); applyPaint(); }
$('pal').addEventListener('click',e=>{ const b=e.target.closest('button[data-pal]'); if(b) setPaint(b.dataset.pal); });
$('prows').addEventListener('input',e=>{ const inp=e.target.closest('input[data-part]'); if(!inp||!hexOk(inp.value)) return;
  if(PAINT.p!=='custom'){ PAINT.custom={...paintCols()}; PAINT.p='custom'; }
  PAINT.custom[inp.dataset.part]=inp.value.toLowerCase(); savePaint(); applyPaint(false); palUI();
  const s=inp.parentElement.querySelector('small'); if(s) s.textContent=`Custom · ${inp.value.toUpperCase()}`; });
$('prows').addEventListener('change',()=>{ if(PAINT.p==='custom') paintUI(); });
$('paint-front').addEventListener('click',()=>{ if(PHONE.matches&&typeof setSheet==='function') setSheet('peek'); $('v-street').click(); });
$('paint-reset').addEventListener('click',()=>setPaint('current'));
const paintOpen=()=>{ setTab('explore'); reveal($('pal')); };
INFO.house.acts.push(['Try paint colors',paintOpen]);
{ const _hf=INFO.house.f; INFO.house.f=()=>{ const r=_hf(); if(PAINT.p!=='current') r.push(['Paint preview',paintName()]); return r; }; }
{ const _xs=window.__xSearch; window.__xSearch=add=>{ _xs&&_xs(add);
  add('tool','Tool','Paint colors','Try exterior palettes on the house','paint color colors colour siding shutters shutter trim door exterior palette sage greige white black burgundy',paintOpen,true); }; }
applyPaint();
window.__paint={get state(){ return PAINT; },PAINTS,setPaint,applyPaint,PAINT_MATS,PAINT_SPLIT};

