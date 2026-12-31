/* 12/9/26 Graphics engine (default since 12/9/26; the r128 one stays under Layers > Display > Previous). Loads three.js r170 as modules, makes it accept the r128-era main script, then runs
   the same main script and add-ons on it. Nothing here runs on the current engine.
   What r170 adds here:
   - Color management: colors and photos are converted properly between sRGB and linear light, so paint, roofs and grass hold
     their true color under the sun instead of washing out.
   - Khronos PBR Neutral tone mapping: highlights roll off instead of clipping, photo colors stay true.
   - Real ambient occlusion (GTAO, screen space): soft contact shadow where walls meet ground, under decks and eaves, between
     trees. Computers only (Graphics Auto on a computer, or High).
   - Sharper sun shadows: the shadow map follows the view, so a close look at the house gets up to 4x the shadow detail.
   - MSAA through the post chain, max anisotropic filtering.
   Not done: KTX2/Basis texture compression (needs an encoder we don't have here; the JPG/WebP files stay).
   Shims for r128 code: texture.encoding and renderer.outputEncoding map to colorSpace; light intensities are scaled by pi
   (r155+ dropped the legacy light units); see LIGHT below. If r170 can't load, the page falls back to the current engine. */
const say=(m,bad)=>{ const b=document.getElementById('nx-note'); if(b){ b.querySelector('span').textContent=m; b.dataset.bad=bad?'1':''; } };
const domReady=()=>document.readyState==='loading'?new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true})):Promise.resolve();
let T, OrbitControls, EffectComposer, RenderPass, GTAOPass, OutputPass, BokehPass;
// ask for everything at once (index.html preloads the same files), so a phone waits for one round trip, not seven in a row
const A='three/addons/', post=Promise.all(['EffectComposer','RenderPass','GTAOPass','OutputPass'].map(f=>import(A+'postprocessing/'+f+'.js'))).catch(e=>{ console.warn('nx: post chain unavailable',e); return null; });
const bokeh=matchMedia('(pointer: coarse)').matches?null:import(A+'postprocessing/BokehPass.js').catch(()=>null);
try{
  [T,{OrbitControls}]=await Promise.all([import('three'),import('three/addons/controls/OrbitControls.js')]);
  const P=await post; if(P) [{EffectComposer},{RenderPass},{GTAOPass},{OutputPass}]=P;
  const B=await bokeh; if(B) ({BokehPass}=B);
}catch(e){ console.warn('nx: three r170 did not load, using the previous engine',e); T=null; }

await domReady();
if(!T||!OrbitControls){ window.__NEXT=false; window.__NXFAIL=true; for(const u of window.RP128){ await new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=u; s.onload=ok; s.onerror=no; document.head.appendChild(s); }); } window.RPRUN(); }
else {
  // ---- shims so the r128 main script runs unchanged ----
  const THREE=Object.assign({},T,{OrbitControls,sRGBEncoding:3001,LinearEncoding:3000});
  Object.defineProperty(T.Texture.prototype,'encoding',{configurable:true,get(){ return this.colorSpace===T.SRGBColorSpace?3001:3000; },set(v){ this.colorSpace=v===3001?T.SRGBColorSpace:T.NoColorSpace; }});
  Object.defineProperty(T.WebGLRenderer.prototype,'outputEncoding',{configurable:true,get(){ return 3001; },set(){ this.outputColorSpace=T.SRGBColorSpace; }});
  // LIGHT: r128 lit with intensity x pi internally; r170 does not. The page sets intensities in r128 terms, so scale on read.
  const LIGHT=window.__NXL={sun:1.0,sky:1.0};
  const wrap=(B,key)=>class extends B{ constructor(...a){ super(...a); let v=this.intensity;
    Object.defineProperty(this,'intensity',{configurable:true,get:()=>v*Math.PI*LIGHT[key],set:x=>{ v=x; }}); } };
  THREE.DirectionalLight=wrap(T.DirectionalLight,'sun'); THREE.HemisphereLight=wrap(T.HemisphereLight,'sky'); THREE.AmbientLight=wrap(T.AmbientLight,'sky');
  window.THREE=THREE;
  window.RPRUN();
  enhance(THREE);
}

function enhance(THREE){
  const RP=window.RP; if(!RP){ console.warn('nx: main script did not finish'); return; }
  RP.NEXT=true; RP.THREE=THREE;
  const R=RP.renderer, S=RP.scene, C=RP.camera, sun=RP.sun;
  const q=(()=>{ try{ return localStorage.getItem('rp-q')||'auto'; }catch(e){ return 'auto'; } })();
  const coarse=matchMedia('(pointer: coarse)').matches||(RP.PHONE&&RP.PHONE.matches);
  const AO=location.hash!=='#next-engine-noao'&&!!(GTAOPass&&EffectComposer&&OutputPass)&&(q==='high'||q==='auto'); // 12/11/26: phones get a light AO too (8 samples)
  R.toneMapping=T.NeutralToneMapping; R.toneMappingExposure=1.0;
  // photos, maps, labels and lines are already display colors: keep them out of tone mapping (direct-render path)
  const flat=m=>m.isMeshBasicMaterial||m.isSpriteMaterial||m.isLineBasicMaterial||m.isLineDashedMaterial||m.isShaderMaterial||m.isPointsMaterial;
  const seen=new WeakSet();
  const flatPass=()=>S.traverse(o=>{ const m=o.material; if(!m) return; (Array.isArray(m)?m:[m]).forEach(x=>{ if(seen.has(x)) return; seen.add(x); if(flat(x)&&x.toneMapped){ x.toneMapped=false; x.needsUpdate=true; } }); });
  flatPass();
  sun.shadow.normalBias=0.04;

  // ---- sharper shadows: fit the shadow camera to what you're looking at ----
  const sc=sun.shadow.camera, lc=new T.OrthographicCamera(), tp=new T.Vector3(), lp=new T.Vector3(), p=new T.Vector3();
  let frames=0;
  const prevFh=window.__fh;
  window.__fh=d=>{ prevFh&&prevFh(d);
    if(++frames%40===0) flatPass();
    if(!(RP.P2&&RP.P2.ready)) return;
    const t=RP.controls.target, near=Math.hypot(t.x,t.z)<240&&!RP.WALKING;
    const r=near?Math.min(260,Math.max(60,d*0.7)):260;
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    lp.setFromMatrixPosition(sun.matrixWorld); tp.setFromMatrixPosition(sun.target.matrixWorld);
    lc.position.copy(lp); lc.lookAt(tp); lc.updateMatrixWorld();
    p.copy(r<260?t:tp).applyMatrix4(lc.matrixWorldInverse);
    const step=2*r/sun.shadow.mapSize.x, cx=Math.round(p.x/step)*step, cy=Math.round(p.y/step)*step;
    if(sc.left!==cx-r||sc.top!==cy+r){ sc.left=cx-r; sc.right=cx+r; sc.top=cy+r; sc.bottom=cy-r; sc.updateProjectionMatrix(); }
  };

  // ---- ambient occlusion through a post chain ----
  if(AO){ try{
    const size=new T.Vector2(); R.getSize(size); const pr=R.getPixelRatio();
    const lite=coarse&&q!=='high';
    const rt=new T.WebGLRenderTarget(size.x*pr,size.y*pr,{type:T.HalfFloatType,samples:lite?2:4});
    const comp=new EffectComposer(R,rt), rp=new RenderPass(S,C);
    const ao=new GTAOPass(S,C,size.x,size.y);
    ao.output=GTAOPass.OUTPUT.Default; ao.blendIntensity=1.0;
    ao.updateGtaoMaterial({radius:6,distanceExponent:1.6,thickness:3,scale:lite?1.0:1.15,samples:lite?8:16,distanceFallOff:1.0,screenSpaceRadius:false});
    ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:7,radiusExponent:1,rings:2,samples:lite?8:16});
    // labels, glass, overlays and cut-away walls must not cast AO
    if(typeof ao.overrideVisibility==='function'){ const ov=ao.overrideVisibility.bind(ao);
      ao.overrideVisibility=function(){ ov();
        // 12/25/26: this pass draws plain depth, so it can't see what the materials cut away. In the basement it saw the ground overhead and drew bands
        // on the walls; from the yard it saw the rooms through the clipped upstairs walls and left smears on the siding.
        const P0=C.position; if(RP.WALKING&&P0.y<0.5&&Math.hypot(P0.x,P0.z)<45) S.children.forEach(o=>{ if(o!==RP.house&&!o.isLight&&!o.isCamera) o.visible=false; });
        if(!RP.WALKING&&RP.roof.visible) [RP.f1,RP.f2].forEach(f=>f.children.forEach(o=>{ if(o.userData.interior) o.visible=false; }));
        S.traverse(o=>{ const m=o.material; if(!m||!o.visible) return; const mm=Array.isArray(m)?m[0]:m;
        if(o.isSprite||(mm.userData.clip&&!RP.WALKING)||o.userData.noAO||mm.isShadowMaterial){ o.visible=false; return; }
        // the AO pass needs normals; unlit ground meshes (photo terrain, town) were built without them
        const g=o.geometry, P=g&&g.attributes&&g.attributes.position; if(o.isMesh&&P&&(!g.attributes.normal||g.userData.nxPV!==P.version)){ g.computeVertexNormals(); g.userData.nxPV=P.version; } }); }; }
    comp.addPass(rp); comp.addPass(ao);
    // 12/11/26 depth of field for close-ups: computers only, off past ~150 ft, focus on the orbit target
    let dof=null; if(BokehPass&&!coarse){ try{ dof=new BokehPass(S,C,{focus:80,aperture:0.0001,maxblur:0.006}); dof.enabled=false; comp.addPass(dof); }catch(e){ dof=null; } }
    comp.addPass(new OutputPass());
    if(dof){ const prev=window.__fh, tv=new T.Vector3(); window.__fh=d=>{ prev&&prev(d);
      let on=true; try{ on=localStorage.getItem('rp-dof')!=='0'; }catch(e){}
      const dist=C.position.distanceTo(RP.controls.target), want=on&&!RP.WALKING&&dist<150&&dist>6;
      dof.enabled=want; if(want){ const k=1-dist/150; dof.uniforms.focus.value=dist; dof.uniforms.aperture.value=0.00001+0.00005*k*k; dof.uniforms.maxblur.value=0.0035*k+0.0008; } }; }
    window.__NXCOMP=comp; window.__NXDOF=dof;
    comp.setPixelRatio(pr); comp.setSize(size.x,size.y);
    const raw=R.render.bind(R); let inside=false;
    R.render=(s,c)=>{ if(inside||s!==S||c!==C) return raw(s,c); inside=true; try{ comp.render(); }catch(e){ console.warn('nx ao',e); window.__NXAOoff=true; } finally{ inside=false; } if(window.__NXAOoff) R.render=raw; };
    // the page always follows setPixelRatio with setSize, so rebuild the targets once, there, and only when the size really changed
    let was='';
    const ss=R.setSize.bind(R); R.setSize=(w,h,u)=>{ ss(w,h,u); const p=R.getPixelRatio(), key=w+'|'+h+'|'+p; if(key===was) return; was=key; comp._pixelRatio=p; comp.setSize(w,h); };
    window.__NXAO=ao;
  }catch(e){ console.warn('nx: AO off',e); } }
  RP.requestRender&&RP.requestRender();
}
