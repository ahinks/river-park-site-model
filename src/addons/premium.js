/* 12/11/26 premium details: hover highlight + name tag (mouse only), haptics on snaps and floor switches,
   depth-of-field toggle, loading screen hand-off. Icons and sound live in their own IIFEs. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), T=RP.THREE;
// ---------- loading screen hand-off ----------
// The heavy setup (terrain, trees, joining the house) happens behind it, so the opening flight has the phone to itself. At most 12 s.
{ const t0=performance.now(); let up=0; const w=setInterval(()=>{ const now=performance.now(), late=now-t0>12000; if(!up&&(RP.P2.ready||RP.P2.err)) up=now;
  if(!late&&!(window.__warm&&up&&now-up>900&&now-t0>1900)) return; clearInterval(w); try{ window.__batch&&window.__batch.joinAll(); }catch(e){ console.warn('batch',e); }
  RP.requestRender(); requestAnimationFrame(()=>requestAnimationFrame(()=>{ window.__rpLoad&&window.__rpLoad.done(); })); },100); }

// ---------- haptics (phones only; Android vibrates, iPhone Safari ignores it) ----------
const coarse=matchMedia('(pointer: coarse)').matches;
const buzz=ms=>{ if(coarse&&navigator.vibrate){ try{ navigator.vibrate(ms); }catch(e){} } };
addEventListener('rp:snap',()=>buzz(8));
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.floors button[data-fl],#mc-tilt,.views button'); if(b) buzz(b.dataset.fl==='split'?[6,40,10]:12); },true);

// ---------- depth of field toggle (Display) ----------
const glass=$('ds-glass');
if(glass&&!$('ds-dof')&&window.__NXDOF){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-dof"><span class="sw" style="background:radial-gradient(circle,#fff 30%,#9ab 100%)"></span><span class="n">Depth of field</span><span class="d">soft background in close-ups</span>';
  glass.closest('label').after(l); const c=$('ds-dof'); c.checked=RPX.LS.get('rp-dof','1')!=='0';
  c.addEventListener('change',()=>{ RPX.LS.set('rp-dof',c.checked?'1':'0'); RP.requestRender(); }); }

// ---------- hover highlight with a name tag (mouse and pen only) ----------
if(!matchMedia('(hover: hover) and (pointer: fine)').matches||!RP.hotHit) return;
const name=(k,id)=>{ const I=RP.INFO&&RP.INFO[k]; if(!I) return null; try{ const t=typeof I.t==='function'?I.t(id):I.t; return t?String(t):null; }catch(e){ return null; } };
const tag=document.createElement('div'); tag.className='rp-htag'; tag.setAttribute('aria-hidden','true'); document.body.appendChild(tag);
const st=document.createElement('style'); st.textContent=`.rp-htag{position:fixed;z-index:60;pointer-events:none;padding:4px 9px;border-radius:7px;font:600 12px var(--f-ui,system-ui);letter-spacing:.01em;
  color:#fff;background:rgba(18,28,36,.78);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,.18);
  opacity:0;transform:translate(-50%,-150%) scale(.96);transition:opacity .14s ease,transform .14s ease;white-space:nowrap}
.rp-htag.on{opacity:1;transform:translate(-50%,-170%) scale(1)}
@media (prefers-reduced-motion:reduce){.rp-htag{transition:none}}`; document.head.appendChild(st);
const fill=new T.MeshBasicMaterial({color:0xf2c400,transparent:true,opacity:0.12,depthWrite:false});
const edge=new T.LineBasicMaterial({color:0xf2c400,transparent:true,opacity:0.95,depthTest:false});
const hl=new T.Group(); hl.renderOrder=20; RP.scene.add(hl); hl.visible=false;
let cur=null, last=0, pend=null, busy=false;
function setHL(m){ if(m===cur) return; cur=m; hl.children.forEach(c=>{ if(c.isLineSegments) c.geometry.dispose(); }); hl.clear(); hl.visible=!!m;
  if(m){ const f=new T.Mesh(m.geometry,fill), l=new T.LineSegments(new T.EdgesGeometry(m.geometry,25),edge); l.renderOrder=20; hl.add(f,l);
    m.updateMatrixWorld(true); hl.matrixAutoUpdate=false; hl.matrix.copy(m.matrixWorld); hl.matrixWorldNeedsUpdate=true; }
  RP.stage.style.cursor=m?'pointer':''; RP.requestRender(); }
function probe(e){ busy=false; if(RP.WALKING||document.querySelector('.placing')){ setHL(null); tag.classList.remove('on'); return; }
  let m=null; try{ m=RP.hotHit(e); }catch(_){}
  const n=m&&name(m.userData.hot,m.userData.id);
  if(!n){ setHL(null); tag.classList.remove('on'); return; }
  setHL(m); tag.textContent=n; tag.style.left=e.clientX+'px'; tag.style.top=e.clientY+'px'; tag.classList.add('on'); }
RP.stage.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'&&e.pointerType!=='pen') return; if(e.buttons){ if(cur){ setHL(null); tag.classList.remove('on'); } return; }
  tag.style.left=e.clientX+'px'; tag.style.top=e.clientY+'px'; pend=e; const t=performance.now();
  if(!busy&&t-last>60){ last=t; busy=true; requestAnimationFrame(()=>probe(pend)); } },{passive:true});
RP.stage.addEventListener('pointerleave',()=>{ setHL(null); tag.classList.remove('on'); });
RP.stage.addEventListener('pointerdown',()=>{ tag.classList.remove('on'); },{passive:true});
});

