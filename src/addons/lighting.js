/* ===== x/lighting.js ===== */
;(function(){
/* 12/8/26 Lighting test: Layers > Display > Lighting, Classic (default, unchanged) or Natural.
   Natural:
   - Khronos PBR Neutral tone mapping (as THREE.CustomToneMapping; r128 has no built-in Neutral). Only lit surfaces (house,
     trees, decks, neighbors) are tone mapped; photos, maps and labels are already display colors and are left alone,
     so the aerials and paint swatches keep their true colors.
   - Stronger, warmer sun and a softer sky fill for real contrast; the tone mapper rolls off highlights instead of
     clipping white siding.
   - Contact shading: soft darkening under every tree crown and a band around the house, porch and decks where they
     meet the ground (what ambient occlusion would add), sized from the LiDAR crowns and the model's footprints.
   Why not a three.js upgrade: the page is on r128 and its 1.4 MB of code and shader patches rely on r128 internals
   (vUv, chunk names, light units). Moving to r16x is a rewrite that can't be checked from the cloud (no WebGL there),
   so this gets the visible wins on the current engine. */
RPX.ready(RP=>{
if(RP.NEXT) return;   // the new engine has its own tone mapping and real AO (n/boot.js)
const THREE=RP.THREE, LS=RPX.LS, $=id=>document.getElementById(id);
const NEUTRAL=`vec3 CustomToneMapping( vec3 color ) {
  const float StartCompression=0.8-0.04; const float Desaturation=0.15;
  color*=toneMappingExposure;
  float x=min(color.r,min(color.g,color.b)); float offset=x<0.08?x-6.25*x*x:0.04; color-=offset;
  float peak=max(color.r,max(color.g,color.b)); if(peak<StartCompression) return color;
  const float d=1.0-StartCompression; float newPeak=1.0-d*d/(peak+d-StartCompression); color*=newPeak/peak;
  float g=1.0-1.0/(Desaturation*(peak-newPeak)+1.0); return mix(color,vec3(newPeak),g); }`;
const chunk=THREE.ShaderChunk.tonemapping_pars_fragment, re=/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/;
const canTM=re.test(chunk); if(canTM) THREE.ShaderChunk.tonemapping_pars_fragment=chunk.replace(re,NEUTRAL);
const st={on:false,ao:null,sunW:null,hemiW:null,sunB:0,hemiB:0};
const hemi=(()=>{ let h=null; RP.scene.traverse(o=>{ if(!h&&o.isHemisphereLight) h=o; }); return h; })();
function eachMat(f){ RP.scene.traverse(o=>{ const m=o.material; if(!m) return; (Array.isArray(m)?m:[m]).forEach(f); }); }
function flat(m){ return m.isMeshBasicMaterial||m.isSpriteMaterial||m.isLineBasicMaterial||m.isShaderMaterial||m.isPointsMaterial||m.isShadowMaterial; }
// ---- contact shading ----
const blob=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,1)'); r.addColorStop(0.55,'rgba(0,0,0,0.6)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })();
function buildAO(){ const G=new THREE.Group(); G.renderOrder=-0.5;
  const T=(RP.TREES||[]).filter(t=>!t.cut&&t.h>12);
  if(T.length){ const geo=new THREE.PlaneGeometry(2,2); geo.rotateX(-Math.PI/2);
    const mat=new THREE.MeshBasicMaterial({map:blob,transparent:true,opacity:0.38,depthWrite:false,toneMapped:false,color:0x000000});
    const im=new THREE.InstancedMesh(geo,mat,T.length), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3();
    T.forEach((t,i)=>{ const r=Math.max(4,Math.min(t.r,t.h*0.45))*0.85; P.set(t.x,RP.TH(t.x,t.z)+0.12,t.z); S.set(r,1,r); M.compose(P,Q,S); im.setMatrixAt(i,M); });
    im.frustumCulled=false; im.raycast=()=>{}; im.renderOrder=-0.5; im.userData.trees=mat; G.add(im); }
  // band around each footprint: dark at the wall, clear 5 ft out
  const rects=[RP.HOUSE_R,RP.PORCH_R,[38.04,40.6,10,14.7]], W=5, pos=[], al=[], v3=new THREE.Vector3();
  const wpt=(u,v)=>{ RP.local.updateMatrixWorld(true); v3.set(u,0,v); RP.local.localToWorld(v3); return [v3.x,RP.TH(v3.x,v3.z)+0.1,v3.z]; };
  rects.forEach(([u0,u1,v0,v1])=>{ const inner=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]], outer=[[u0-W,v0-W],[u1+W,v0-W],[u1+W,v1+W],[u0-W,v1+W]];
    for(let k=0;k<4;k++){ const a=inner[k], b=inner[(k+1)%4], A=outer[k], B=outer[(k+1)%4];
      [[a,1],[b,1],[B,0],[a,1],[B,0],[A,0]].forEach(([p,o])=>{ pos.push(...wpt(p[0],p[1])); al.push(o); }); } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('ao',new THREE.Float32BufferAttribute(al,1));
  const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uOp:{value:0.42}},
    vertexShader:'attribute float ao; varying float vA; void main(){ vA=ao; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'uniform float uOp; varying float vA; void main(){ gl_FragColor=vec4(0.0,0.0,0.0,vA*vA*uOp); }'});
  const band=new THREE.Mesh(g,sm); band.renderOrder=-0.5; band.raycast=()=>{}; G.add(band);
  RP.site.add(G); return G; }
// ---- switching ----
function apply(on){ st.on=on&&canTM; const R=RP.renderer;
  R.toneMapping=st.on?THREE.CustomToneMapping:THREE.NoToneMapping; R.toneMappingExposure=1.0;
  eachMat(m=>{ if(flat(m)) m.toneMapped=false; m.needsUpdate=true; });
  if(st.on&&!st.ao&&RP.P2.ready&&RP.TREES&&RP.TREES.length) st.ao=buildAO(); if(st.ao) st.ao.visible=st.on;
  RP.requestRender(); }
// the page sets light strengths itself (sun tool, night); scale whatever it last set
RPX.onFrame(()=>{ const s=RP.sun; if(!s) return;
  if(st.on){ if(st.sunW===null||Math.abs(s.intensity-st.sunW)>1e-6){ st.sunB=s.intensity; st.sunW=s.intensity=st.sunB*1.45; }
    if(hemi&&(st.hemiW===null||Math.abs(hemi.intensity-st.hemiW)>1e-6)){ st.hemiB=hemi.intensity; st.hemiW=hemi.intensity=st.hemiB*0.78; }
    if(st.ao){ const t=st.ao.children[0]; if(t&&t.userData.trees) t.userData.trees.opacity=RP.P2.leafOff?0.18:0.38; } }
  else if(st.sunW!==null){ if(Math.abs(s.intensity-st.sunW)<1e-6) s.intensity=st.sunB; if(hemi&&st.hemiW!==null&&Math.abs(hemi.intensity-st.hemiW)<1e-6) hemi.intensity=st.hemiB; st.sunW=st.hemiW=null; } });
// UI: a Lighting row in Layers > Display, above Live sky
const live=$('ds-live'); const lab=live&&live.closest('label');
if(lab&&canTM){ const d=document.createElement('div'); d.innerHTML=`<div class="ds-lab">Lighting (test)</div><div class="seg" role="radiogroup" aria-label="Lighting"><label><input type="radio" name="ds-light" value="classic"><span>Classic</span></label><label><input type="radio" name="ds-light" value="natural"><span>Natural</span></label></div>`;
  lab.before(...d.children);
  const cur=LS.get('rp-light','classic'); document.querySelectorAll('input[name="ds-light"]').forEach(r=>{ r.checked=r.value===cur; r.addEventListener('change',()=>{ LS.set('rp-light',r.value); apply(r.value==='natural'); }); }); }
// natural needs the trees for contact shading; wait for them if it was left on
if(LS.get('rp-light','classic')==='natural'){ let n=0; const t=setInterval(()=>{ n++; if((RP.P2.ready&&RP.TREES&&RP.TREES.length)||n>40){ clearInterval(t); apply(true); } },500); }
});

})();

