// ---- phone bottom sheet: peek, half, full; drag the handle or the title ----
let sheet='half';
const probe=document.createElement('div'); probe.style.cssText='position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none'; document.body.appendChild(probe);
const satPx=()=>probe.offsetHeight||0;
function detents(){ const H=innerHeight, tb=tabbar.offsetHeight; const peek=$('grab').offsetHeight+$('phead').offsetHeight+document.querySelector('.search').offsetHeight;
  return {peek, half:Math.round(Math.max(peek+140,H*0.44)), full:Math.round(H-tb-satPx()-60)}; }
function sheetPx(h){ sheetc.style.setProperty('--sheet',h+'px'); document.documentElement.style.setProperty('--sheet-b',(h+tabbar.offsetHeight)+'px'); }
function setSheet(s){ if(s==='full') hide(); sheet=s; panel.dataset.sheet=s; if(PHONE.matches) sheetPx(detents()[s]); updateOffset(); } window.__setSheet=setSheet;
(function(){ let st=null;
  const start=e=>{ if(!PHONE.matches||e.target.closest('button')) return; st={y:e.clientY,h:sheetc.getBoundingClientRect().height,t:performance.now(),moved:false}; panel.classList.add('dragging'); try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){} };
  const move=e=>{ if(!st) return; const dy=e.clientY-st.y; if(Math.abs(dy)>5) st.moved=true; if(!st.moved) return; const d=detents(); sheetPx(Math.max(d.peek,Math.min(d.full,st.h-dy))); };
  const end=e=>{ if(!st) return; panel.classList.remove('dragging'); const d=detents(), h=sheetc.getBoundingClientRect().height, v=(e.clientY-st.y)/Math.max(1,performance.now()-st.t);
    if(!st.moved) setSheet(sheet==='peek'?'half':sheet==='half'?'peek':'half');
    else if(v<-0.45) setSheet(h<d.half?'half':'full'); else if(v>0.45) setSheet(h>d.half?'half':'peek');
    else setSheet(['peek','half','full'].reduce((a,b)=>Math.abs(d[b]-h)<Math.abs(d[a]-h)?b:a));
    st=null; };
  [$('grab'),$('phead')].forEach(el=>{ el.addEventListener('pointerdown',start); el.addEventListener('pointermove',move); el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end); });
})();
['hbook','pfile','area'].forEach(id=>new MutationObserver(()=>{ const any=['hbook','pfile','area'].some(x=>!$(x).hidden); document.body.classList.toggle('ovl',any); updateOffset(); }).observe($(id),{attributes:true,attributeFilter:['hidden']}));

// ---- keep the model centered in the part of the screen you can see ----
let viewOff={x:0,y:0}, viewOffT={x:0,y:0};
function updateOffset(){ const W=stage.clientWidth, H=stage.clientHeight; if(!W||!H) return;
  if(PHONE.matches){ const tb=tabbar.getBoundingClientRect().top, sh=parseFloat(sheetc.style.getPropertyValue('--sheet'))||detents()[sheet];
    let bottom=tb-sh; if(!card.hidden&&!document.body.classList.contains('ovl')) bottom=Math.min(bottom,card.getBoundingClientRect().top);
    const top=satPx()+8, cy=(top+bottom)/2; viewOffT={x:0,y:Math.max(0,Math.min(H*0.36,H/2-cy))}; }
  else if(document.body.classList.contains('pmin')) viewOffT={x:0,y:0};
  else { const r=panel.getBoundingClientRect(), cx=(r.right+12+W)/2; viewOffT={x:-(cx-W/2),y:0}; }
  requestRender(); }
function applyViewOffset(){ const W=stage.clientWidth, H=stage.clientHeight; if(!W||!H) return;
  if(Math.abs(viewOff.x)<0.5&&Math.abs(viewOff.y)<0.5){ if(camera.view&&camera.view.enabled) camera.clearViewOffset(); }
  else camera.setViewOffset(W,H,viewOff.x,viewOff.y,W,H); }
function stepViewOffset(){ const dx=viewOffT.x-viewOff.x, dy=viewOffT.y-viewOff.y; if(Math.abs(dx)<=0.5&&Math.abs(dy)<=0.5) return false;
  const k=reduce?1:0.22; viewOff.x+=dx*k; viewOff.y+=dy*k; if(Math.abs(viewOffT.x-viewOff.x)<=0.5&&Math.abs(viewOffT.y-viewOff.y)<=0.5){ viewOff.x=viewOffT.x; viewOff.y=viewOffT.y; } applyViewOffset(); return true; }

// ---- compass: tap for north up; hint fades once you start moving ----
$('compass').addEventListener('click',()=>{ const off=camera.position.clone().sub(controls.target), r=Math.hypot(off.x,off.z);
  VIEWS._north={pos:[controls.target.x,controls.target.y+off.y,controls.target.z+r],tgt:controls.target.toArray()}; go('_north'); });
controls.addEventListener('start',()=>{ const h=$('hint'); if(h) h.classList.add('gone'); });

// ---- map controls: zoom, reset; desktop panel can hide; keys + - 0 \ ----
function zoomBy(k){ anim=null; const off=camera.position.clone().sub(controls.target); let d=off.length()*k;
  d=Math.max(controls.minDistance||1,Math.min(controls.maxDistance||1e6,d)); off.setLength(d);
  const p0=camera.position.clone(), p1=controls.target.clone().add(off), start=performance.now(), dur=reduce?0:260;
  document.querySelectorAll('.views button').forEach(b=>b.setAttribute('aria-pressed','false'));
  if(!dur){ camera.position.copy(p1); controls.update(); requestRender(); return; }
  anim=t=>{ let k2=Math.min(1,(t-start)/dur); k2=1-Math.pow(1-k2,3); camera.position.lerpVectors(p0,p1,k2); controls.update(); if(k2>=1) anim=null; }; requestRender(); }
$('mc-in').addEventListener('click',()=>zoomBy(0.7));
$('mc-out').addEventListener('click',()=>zoomBy(1/0.7));
$('mc-home').addEventListener('click',()=>go('lot'));
function setPanelMin(on){ document.body.classList.toggle('pmin',!!on); try{ localStorage.setItem('rp-pmin',on?'1':''); }catch(e){} updateOffset(); if(!on) $('pmin').focus({preventScroll:true}); else $('popen').focus({preventScroll:true}); }
$('pmin').addEventListener('click',()=>setPanelMin(true));
$('popen').addEventListener('click',()=>setPanelMin(false));
try{ if(localStorage.getItem('rp-pmin')==='1'&&!PHONE.matches) document.body.classList.add('pmin'); }catch(e){}
qIn.addEventListener('focus',()=>{ if(document.body.classList.contains('pmin')) setPanelMin(false); });
addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return; const tg=document.activeElement&&document.activeElement.tagName; if(/^(INPUT|TEXTAREA|SELECT)$/.test(tg)) return;
  if(e.key==='+'||e.key==='='){ e.preventDefault(); zoomBy(0.7); }
  else if(e.key==='-'||e.key==='_'){ e.preventDefault(); zoomBy(1/0.7); }
  else if(e.key==='0'){ e.preventDefault(); go('lot'); }
  else if(e.key==='\\'&&!PHONE.matches){ e.preventDefault(); setPanelMin(!document.body.classList.contains('pmin')); } });

const P1={
  init(){ let p='clean'; try{ p=localStorage.getItem('rp-preset')||'clean'; }catch(e){} if(!PRESETS[p]) p='clean'; setPresetView(p);
    let t='explore'; try{ t=localStorage.getItem('rp-tab1')||'explore'; }catch(e){} if(t==='around'||!['explore','plan','home'].includes(t)) t='explore'; setTab(t);
    const tip=document.querySelector('.tip'); if(tip) tip.textContent=PHONE.matches?'Tap anything for details. One finger moves, two fingers zoom, turn and tilt.':'Click anything in the model for details. Press / to search.';
    setPlanTool(planTool); gDesc(); accStatus();
    setSheet(PHONE.matches?'half':sheet); viewOff={...viewOffT}; applyViewOffset(); },
  relayout(){ if(PHONE.matches) sheetPx(detents()[sheet]); updateOffset(); },
};
(PHONE.addEventListener?PHONE.addEventListener('change',()=>P1.relayout()):null);
let booted=false;
function boot(){ if(booted) return; booted=true;
  [()=>resize(),()=>layout(),()=>P1.init(),()=>go('lot',true),()=>buildLines()].forEach(f=>{ try{ f(); }catch(e){ console.error(e); window.__glErr&&window.__glErr('Part of the model did not set up: '+(e&&e.message||e)); } });
  window.__rp={camera,controls,local,scene,labelSprites,requestRender}; requestAnimationFrame(frame); }
setTimeout(boot,0);   // runs only if something below throws before the normal start at the end

