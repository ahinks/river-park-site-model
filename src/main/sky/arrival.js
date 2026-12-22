// ======================= who's here, and the arrival =======================
const HELLO={name:''};
(async()=>{ try{ const u=await claude.use('user'); if(!u) return; const me=await u.me(); HELLO.name=(me.name||'').split(' ')[0]; HELLO.owner=me.isOwner; homeHello(); }catch(e){} })();
function greet(){ const h=new Date().getHours(); return h<5?'Good evening':h<12?'Good morning':h<17?'Good afternoon':'Good evening'; }
window.__hello={greet,HELLO};   // 12/15/26: the Today card lives in a later block and needs these
function arrival(){ let seen=false; try{ seen=!!sessionStorage.getItem('rp-arr'); sessionStorage.setItem('rp-arr','1'); }catch(e){ seen=true; }
  if(seen||reduce||location.hash||WALKING) return;
  const t=controls.target, off=camera.position.clone().sub(t); controls.target.set(X.TC[0]*0.3,0,X.TC[1]*0.3); camera.position.set(controls.target.x+6000,14000,controls.target.z+16000); controls.update(); requestRender();
  const o=document.createElement('div'); o.className='arrive'; o.innerHTML=`<small>Hampden, Massachusetts</small><b>28 River Park Drive</b><span id="arr-hi">${greet()}</span>`; stage.appendChild(o);
  setTimeout(()=>{ if(typeof go==='function') go('lot'); else X.flyTo(0,0,off.length(),0.9,0); },700);
  setTimeout(()=>o.classList.add('out'),3800); setTimeout(()=>o.remove(),4800); }

