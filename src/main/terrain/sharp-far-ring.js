// ======================= sharper far ring (2025 aerial, about 1.4 ft per pixel) on desktops and High graphics =======================
const FARHD={done:false};
function farHD(){ try{ if(FARHD.done||typeof P2!=='object'||!P2.ready||!tFar||!texFar) return; const q=LS.get('rp-q','auto'), coarse=(typeof PHONE==='object'&&PHONE.matches)||matchMedia('(pointer: coarse)').matches;
  if(!(q==='high'||(q==='auto'&&!coarse))||renderer.capabilities.maxTextureSize<4096){ return; } FARHD.done=true;
  new THREE.TextureLoader().load('p2/far4k.jpg',t=>{ t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy(); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    const old=texFar; if(tFar.material&&tFar.material.map===old){ tFar.material.map=t; tFar.material.needsUpdate=true; } texFar=t; if(old&&old!==t) old.dispose(); if(typeof requestRender==='function') requestRender(); },undefined,()=>{ FARHD.done=false; }); }catch(e){} }
setInterval(farHD,3000);

