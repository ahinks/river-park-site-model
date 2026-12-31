// ======================= per frame =======================
let fc=0;
{ const _fh=window.__fh; window.__fh=d=>{ _fh&&_fh(d); sky.position.copy(camera.position); skyU.uTime.value=NOW(); fc++; skyUpdate();
    if(scene.fog&&!WALKING&&X.DEM.ok&&d>2500){ scene.fog.near=Math.max(scene.fog.near,d*1.2); scene.fog.far=Math.min(scene.fog.far,Math.max(9000,d*4.2)); }
    if(WATER.on&&WATER.anim){ const t=NOW(); WATER.meshes.forEach(m=>{ m.material.uniforms.uTime.value=t; }); requestRender(); }
    precipTick(d); if(LIVE.fog&&scene.fog&&!WALKING){ scene.fog.near=Math.min(scene.fog.near,d*0.4+150); scene.fog.far=Math.min(scene.fog.far,d*1.6+900); }
    if(fc%10===0) patchGrounds(); if(fc%15===0) seasonU(); { const n=clamp((1.5-skyEl)/9,0,1)*(($('l-sun')&&$('l-sun').checked)?0.85:0.6); if(Math.abs(n-X.U.night.value)>0.005){ X.U.night.value=n; requestRender(); } } audioTick(d); }; }

