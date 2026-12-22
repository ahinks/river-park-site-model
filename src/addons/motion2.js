/* ===== x/motion2.js ===== */
;(function(){
/* 12/10/26 Richer motion.
   - Tab bar: the highlight slides between tabs with a little spring; the icon pops.
   - Story captions: the year counts up or down to the next stop, and the words fade in one after another.
   - Story camera: a slow push in while it drifts.
   - Lake Hitchcock stop: the glacial lake rises across the valley at about its real level (166 to 202 ft, USGS GQ-678),
     tilted the way the old shorelines are. Approximate.
   Reduced motion: none of this moves; captions and the lake just appear. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), THREE=RP.THREE, T3=window.__T3, C=RP.controls, cam=RP.camera;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- sliding tab highlight
const tb=$('tabbar');
if(tb&&!reduce){ const ind=document.createElement('span'); ind.className='xt-ind'; ind.setAttribute('aria-hidden','true'); tb.prepend(ind); tb.classList.add('xt-slide');
  const place=(anim)=>{ const b=tb.querySelector('button[aria-selected="true"]'); if(!b){ ind.style.opacity='0'; return; }
    ind.style.transition=anim?'':'none'; ind.style.opacity='1';
    Object.assign(ind.style,{left:b.offsetLeft+'px',top:b.offsetTop+'px',width:b.offsetWidth+'px',height:b.offsetHeight+'px'}); };
  new MutationObserver(m=>{ if(m.some(r=>r.attributeName==='aria-selected'&&r.target.getAttribute('aria-selected')==='true')){ place(true);
      const s=tb.querySelector('button[aria-selected="true"] svg'); if(s){ s.classList.remove('xt-pop'); void s.getBBox; requestAnimationFrame(()=>s.classList.add('xt-pop')); } } })
    .observe(tb,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
  addEventListener('resize',()=>place(false)); setTimeout(()=>place(false),300); }

// ---- story captions and camera
const Tour=window.__tour;
if(Tour){ let lastY=null, cnt=0;
  const go1=Tour.go.bind(Tour);
  Tour.go=function(i){ const r=go1(i); if(this.i<0) return r; const el=this.el, y=+el.dataset.y, ty=$('tour-y'), lab=ty&&ty.textContent;
    if(!reduce){
      // count the year when both ends are plain years
      cancelAnimationFrame(cnt);
      if(ty&&/^\d{4}$/.test(lab)&&lastY!=null&&lastY>1000&&Math.abs(y-lastY)>1){ const a=lastY, b=+lab, t0=performance.now(), D=Math.min(1400,300+Math.abs(b-a)*8);
        const f=t=>{ const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3); ty.textContent=Math.round(a+(b-a)*e); cnt=k<1?requestAnimationFrame(f):0; }; ty.textContent=a; cnt=requestAnimationFrame(f); }
      // words arrive one after another
      [$('tour-t'),$('tour-p')].forEach((n,j)=>{ if(!n) return; const w=n.textContent.split(/(\s+)/); n.textContent='';
        let k=0; w.forEach(s=>{ if(/^\s+$/.test(s)||!s){ n.appendChild(document.createTextNode(s)); return; } const sp=document.createElement('span'); sp.className='xw'; sp.textContent=s;
          sp.style.animationDelay=(j?250:0)+Math.min(k++,60)*22+'ms'; n.appendChild(sp); }); });
    }
    lastY=y; lake(/Hitchcock/.test(($('tour-t')||{}).textContent||''));
    return r; };
  const end1=Tour.end.bind(Tour); Tour.end=function(){ end1(); lastY=null; lake(false); };
  // slow push in while the tour camera drifts
  RPX.onFrame(()=>{ if(!C.autoRotate||!Tour.el||Tour.el.hidden||Tour.i<0) return; const off=cam.position.clone().sub(C.target); if(off.length()<200) return; cam.position.copy(C.target).add(off.multiplyScalar(0.99975)); });
}

// ---- Glacial Lake Hitchcock: a flat sheet at the old lake level, shown only where today's ground is lower (USGS 3DEP 1 arc-second grid)
let L=null, lk=0, D=null, dP=null;
function grid(){ if(!dP) dP=fetch('a/dem20.json').then(r=>r.json()).then(j=>{ const bs=atob(j.b), u=new Uint8Array(bs.length); for(let i=0;i<bs.length;i++) u[i]=bs.charCodeAt(i); j.h=new Int16Array(u.buffer); D=j; return j; }).catch(()=>null); return dP; }
async function lake(on){ cancelAnimationFrame(lk);
  if(!on){ if(L&&L.visible){ const m=L.material, o0=m.opacity, t0=performance.now(); const f=t=>{ const k=Math.min(1,(t-t0)/1500); m.opacity=o0*(1-k); RP.requestRender(); if(k<1) lk=requestAnimationFrame(f); else L.visible=false; }; lk=requestAnimationFrame(f); } return; }
  const k=T3&&T3.kT&&T3.kT(); if(!k||!T3.ll2w) return; if(!(await grid())) return;
  if(!Tour||Tour.i<0) return;
  const S=2, n=Math.floor((D.nx-1)/S), REF=D.ref_ft||233.48;
  if(!L){ const W=n*S*D.cell, g=new THREE.PlaneGeometry(W,W,n,n); g.rotateX(-Math.PI/2); g.translate(D.ext[0]+W/2,0,D.ext[2]+W/2);
    const c=new Float32Array((n+1)*(n+1)*4); for(let v=0;v<c.length;v+=4){ c[v]=0.18; c[v+1]=0.43; c[v+2]=0.62; } g.setAttribute('color',new THREE.BufferAttribute(c,4));
    L=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:true}));
    L.frustumCulled=false; L.renderOrder=5; L.raycast=()=>{}; L.userData.e=new Float32Array((n+1)*(n+1));
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const gi=Math.min(D.nx-1,i*S), gj=Math.min(D.nz-1,j*S); L.userData.e[j*(n+1)+i]=D.h[gj*D.nx+gi]/10+REF; }
    RP.scene.add(L); }
  // level in feet above sea level, USGS GQ-678: 166 ft at 42.000 N, 202 ft at 42.125 N, rising to the north
  const zA=T3.ll2w(42.0,-72.43)[1], zB=T3.ll2w(42.125,-72.43)[1], p=L.geometry.attributes.position, col=L.geometry.attributes.color, E=L.userData.e;
  const lvl=z=>166+(z-zA)/(zB-zA)*36;
  const set=dy=>{ for(let v=0;v<p.count;v++){ const z=p.getZ(v), w=lvl(z)+dy; p.setY(v,(w-REF)*k+1); col.array[v*4+3]=Math.max(0,Math.min(1,(w-E[v])/12)); } p.needsUpdate=true; col.needsUpdate=true; };
  L.visible=true;
  if(reduce){ set(0); L.material.opacity=0.74; RP.requestRender(); return; }
  const t0=performance.now()+1000, Dur=7000; let fr=0;
  const f=t=>{ const q=Math.max(0,Math.min(1,(t-t0)/Dur)), e=1-Math.pow(1-q,3); if(++fr%2===0||q>=1) set(-60*(1-e)); L.material.opacity=0.74*Math.min(1,q*4); RP.requestRender(); lk=q<1?requestAnimationFrame(f):0; };
  set(-60); lk=requestAnimationFrame(f); }
});

})();

