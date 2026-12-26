/* ===== x/night.js ===== */
;(function(){
/* 12/10/26 Night mode. The sky, stars and darkening already follow the Sun & shade time; this adds what a house does at night.
   - Night button (moon, in the map controls): jumps the time to 11 PM, the slider's latest; press again to go back.
   - Windows glow warm as it gets dark (the window glass picks up an emissive tint that follows the page's own night level).
   - Lights by the front door, the back door to the deck and in the screened porch, each with a soft pool on the ground.
     Fixture spots are assumed (by the doors), not taken from photos.
   No images: the glow is a small canvas gradient. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, $=id=>document.getElementById(id); if(!X||!X.U) return;
const NIGHT=X.U.night, GY=RP.GY;
const glowTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,236,190,1)'); g.addColorStop(0.25,'rgba(255,200,120,0.55)'); g.addColorStop(1,'rgba(255,170,80,0)'); x.fillStyle=g; x.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c); })();
const grp=new THREE.Group(); RP.local.add(grp); grp.visible=false;
const halo=new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
const pool=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.8});
[[17.9,24.7,6.9,11],[6.2,-0.3,6.9,10],[-8,4.8,8.0,12]].forEach(([u,v,y,r])=>{
  const s=new THREE.Sprite(halo); s.scale.set(3.2,3.2,1); s.position.set(u,y,v); s.raycast=()=>{}; grp.add(s);
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.7,0.35),new THREE.MeshBasicMaterial({color:0xfff1c8})); b.position.set(u,y,v); grp.add(b);
  const p=new THREE.Mesh(new THREE.CircleGeometry(r,32),pool); p.rotation.x=-Math.PI/2; p.position.set(u,GY+0.25,v+(v>20?r*0.5:v<0?-r*0.5:0)); p.renderOrder=8; p.raycast=()=>{}; grp.add(p); });
// window glass glows from inside
const glassMats=new Set(); RP.house.traverse(o=>{ if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.transparent&&o.material.emissive&&o.material.opacity<0.6&&o.material.color&&o.material.color.b>o.material.color.r) glassMats.add(o.material); });
const base=new Map(); glassMats.forEach(m=>base.set(m,m.opacity));
const warm=new THREE.Color(1.0,0.74,0.42); let lastK=-1;
RPX.onFrame(()=>{ const k=Math.min(1,NIGHT.value/0.6); if(Math.abs(k-lastK)<0.01) return; lastK=k;
  glassMats.forEach(m=>{ m.emissive.copy(warm).multiplyScalar(0.95*k); m.opacity=base.get(m)+((m.side===THREE.DoubleSide?0.5:0.9)-base.get(m))*k; });
  grp.visible=k>0.25; halo.opacity=pool.opacity=Math.min(1,(k-0.25)/0.5); });
// the Night button
const bar=$('mapctl'), st=$('stime'), sun=$('l-sun');
if(bar&&st&&sun&&!$('mc-night')){ const b=document.createElement('button'); b.id='mc-night'; b.title='Night: jump to 11 PM (press again to go back)'; b.setAttribute('aria-label','Night view'); b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/></svg>';
  let prev=null; const set=v=>{ st.value=v; st.dispatchEvent(new Event('input',{bubbles:true})); };
  b.addEventListener('click',()=>{ if(prev==null){ prev={v:st.value,sun:sun.checked}; if(!sun.checked){ sun.checked=true; sun.dispatchEvent(new Event('change',{bubbles:true})); } set(st.max); b.setAttribute('aria-pressed','true'); }
    else { set(prev.v); if(!prev.sun){ sun.checked=false; sun.dispatchEvent(new Event('change',{bubbles:true})); } prev=null; b.setAttribute('aria-pressed','false'); } RP.requestRender(); });
  const t=$('mc-trees')||$('mc-town'); t?bar.insertBefore(b,t):bar.appendChild(b); }
RP.requestRender();
});

})();

