// ======================= who's here, and the arrival =======================
const HELLO={name:''};
(async()=>{ try{ const u=await claude.use('user'); if(!u) return; const me=await u.me(); HELLO.name=(me.name||'').split(' ')[0]; HELLO.owner=me.isOwner; homeHello(); }catch(e){} })();
function greet(){ const h=new Date().getHours(); return h<5?'Good evening':h<12?'Good morning':h<17?'Good afternoon':'Good evening'; }
// the household sees a greeting by name; anyone else sees what this page is
window.__hello={greet,HELLO};   // 12/15/26: the Today card lives in a later block and needs these
// The opening flight: one continuous move from high over the valley down to eye level with the house, once per session.
// It runs through `anim`, so any view button, drag or deep link takes over cleanly. The clock is capped per frame, so a slow
// machine sees the whole flight, and a tap or key on the way down fast-forwards it. `window.__landed(fn)` runs fn when it is over.
const LAND={done:false,q:[]};
window.__landed=fn=>{ LAND.done?fn():LAND.q.push(fn); };
function landed(){ window.__warm=true; if(LAND.done) return; LAND.done=true; document.body.classList.remove('arriving'); window.__noLabels=false; LAND.q.splice(0).forEach(f=>{ try{ f(); }catch(e){ console.warn('landed',e); } }); }
function arrival(){ let seen=false; try{ seen=!!sessionStorage.getItem('rp-arr'); sessionStorage.setItem('rp-arr','1'); }catch(e){ seen=true; }
  if(seen||reduce||location.hash||WALKING) return landed();
  const T=controls.target, V=fitView('hero'), t1=new THREE.Vector3(...V.tgt), off=new THREE.Vector3(...V.pos).sub(t1);
  const d1=off.length(), ph1=Math.acos(off.y/d1), a1=Math.atan2(off.x,off.z), d0=19000, ph0=0.86, a0=a1-1.5, t0=new THREE.Vector3(X.TC[0]*0.3,0,X.TC[1]*0.3);
  const DUR=6200, DRIFT=9000; let clock=0, prev=0, rate=1;
  const pose=(k,extra)=>{ // distance falls evenly in zoom levels; the camera only tips up to the horizon in the last stretch
    const s=k*k*k*(k*(k*6-15)+10), d=Math.exp(Math.log(d0)*(1-s)+Math.log(d1)*s), tip=Math.pow(s,2.6), ph=ph0+(ph1-ph0)*tip, a=a0+(a1-a0)*s+extra, m=1-Math.pow(1-s,3);
    T.lerpVectors(t0,t1,m); camera.position.set(T.x+d*Math.sin(ph)*Math.sin(a),T.y+d*Math.cos(ph),T.z+d*Math.sin(ph)*Math.cos(a)); controls.update(); };
  document.body.classList.add('arriving'); window.__noLabels=true; pose(0,0); requestRender();
  // while the loading screen still covers it, draw the last view once and come back: the shaders, pictures and map tiles the
  // flight ends on are then ready, instead of arriving halfway down (addons/premium.js lifts the screen after __warm)
  const warm=setInterval(()=>{ if(!P2.ready&&!P2.err) return; clearInterval(warm); if(!document.getElementById('rp-load')||anim||WALKING){ window.__warm=true; return; }
    pose(1,0); requestRender(); setTimeout(()=>{ pose(0,0); requestRender(); setTimeout(()=>{ window.__warm=true; },300); },700); },100);
  const o=document.createElement('div'); o.className='arrive'; o.innerHTML='<small>Hampden, Massachusetts</small><b>28 River Park Drive</b><span>Built in 1966 on 0.69 acres</span>';
  const skip=e=>{ if(LAND.done) return; rate=7; if(e.target===renderer.domElement||e.type==='wheel'){ e.stopImmediatePropagation(); if(e.cancelable) e.preventDefault(); } };
  const EV=['pointerdown','wheel','keydown'], on=f=>EV.forEach(n=>window[f](n,skip,{capture:true,passive:false}));
  const end=()=>{ on('removeEventListener'); o.classList.add('out'); setTimeout(()=>o.remove(),1000); landed(); };
  const fly=t=>{ clock+=prev?Math.min(180,t-prev)*rate:0; prev=t; const k=Math.min(1,clock/DUR);
    if(k>0.72) o.classList.add('out');
    if(k<1){ pose(k,0); return; }
    if(!LAND.done) end();
    const x=Math.min(1,(clock-DUR)/DRIFT); pose(1,0.16*(1-Math.pow(1-x,2.2)));   // a last slow drift around the house
    if(x>=1&&anim===fly) anim=null; };
  const begin=()=>{ if(anim||WALKING||T.distanceTo(t0)>1){ on('removeEventListener'); return landed(); } stage.appendChild(o); on('addEventListener'); anim=fly; requestRender();
    const watch=setInterval(()=>{ if(anim!==fly){ clearInterval(watch); if(!LAND.done) end(); } },250); };
  const hold=setInterval(()=>{ const L=document.getElementById('rp-load'); if(L&&!L.classList.contains('out')) return; clearInterval(hold); setTimeout(begin,250); },100); }
