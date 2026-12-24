/* ===== x/finish.js ===== */
;(function(){
/* 12/22/26 House finish: the last details that make the house sit in its yard instead of on a photo.
   1. Lawn patch: the 2025 aerial still shows the real roof edge, gutters, back deck and the house's own shadow around the
      model, which read as a pale halo. Inside that outline the ground samples a clean stretch of the front lawn from the
      same photo instead, with a soft uneven edge. Only for the 2025 photo; the older maps are left alone.
   2. Driveway: solid asphalt with grain, so the car in the photo no longer shows through.
   3. Window glass: reflects the live sky, the treeline and the sun, darker straight on and brighter at an angle, and glows
      warm from inside at night. Room brightness varies by window. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, SKY=window.__hos&&window.__hos.skyU, NIGHT=X&&X.U?X.U.night:{value:0}, SNOW=X&&X.U?X.U.snow:{value:0};
const OLD=+THREE.REVISION.replace(/\D.*/,'')<152;
function chain(mat,fn,tag){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(mat,sh,r); fn(sh); };
  const pk=mat.customProgramCacheKey&&mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):null;
  mat.customProgramCacheKey=()=>(pk?pk():'')+'|'+tag; mat.needsUpdate=true; }
const NOISE=`float fH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float fN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(fH(i),fH(i+vec2(1,0)),f.x),mix(fH(i+vec2(0,1)),fH(i+vec2(1,1)),f.x),f.y); }`;

// ---------- 1. lawn patch ----------
const uLawn={value:new THREE.Vector2()}, uLawnOn={value:1}, uLInv={value:new THREE.Matrix4()};
{ RP.local.updateMatrixWorld(true); uLInv.value.copy(RP.local.matrixWorld).invert();
  const a=RP.local.localToWorld(new THREE.Vector3(0,0,0)), b=RP.local.localToWorld(new THREE.Vector3(57,0,54)); uLawn.value.set(b.x-a.x,b.z-a.z); }   // 57 ft north and 54 ft toward the road: open lawn on the 2025 photo
const LAWN=`
if(uLawnOn>0.5){ vec2 q=(uLInv*vec4(vDW,1.0)).xz; float w=(fN(q*0.45)-0.5)*3.0+(fN(q*1.7)-0.5)*1.2;
  vec2 e=min(q-vec2(-17.0,-14.0),vec2(57.5,27.6)-q); float in1=smoothstep(-0.8,2.4,min(e.x,e.y)+w*0.55);
  if(in1>0.001){ vec4 lt=texture2D(map,vec2((vDW.x+uLawn.x+610.0)/1220.0,1.0-(vDW.z+uLawn.y+610.0)/1220.0)); ${OLD?'lt=mapTexelToLinear(lt);':''}
    diffuseColor.rgb=mix(diffuseColor.rgb,lt.rgb,in1); } }`;
function lawn(){ const m=RP.tNear&&RP.tNear.material; if(!m||!m.userData.surf) return false; if(m.userData.lawn) return true; m.userData.lawn=1;
  chain(m,sh=>{ Object.assign(sh.uniforms,{uLawn,uLawnOn,uLInv});
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec2 uLawn; uniform float uLawnOn; uniform mat4 uLInv;\n'+NOISE)
      .replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP'+LAWN+'\n#endif'); },'lawn');
  RP.requestRender(); return true; }
let n=0; const wait=setInterval(()=>{ if(lawn()||++n>120) clearInterval(wait); },500);
RPX.onFrame(()=>{ if(RP.tNear) uLawnOn.value=RP.tNear.material.map===RP.texNear?1:0; });

// ---------- 2. driveway ----------
if(RP.driveMat){ RP.driveMat.opacity=1; RP.driveMat.color.set(0x5b5b5c);   // worn asphalt, not fresh black
  chain(RP.driveMat,sh=>{ Object.assign(sh.uniforms,{uDrN:NIGHT,uDrS:SNOW});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDP; uniform float uDrN,uDrS;\n'+NOISE)
      .replace('#include <map_fragment>',`#include <map_fragment>
      { vec2 p=vDP.xz; float d=distance(vDP,cameraPosition), k=1.0-smoothstep(90.0,320.0,d);
        float g=fN(p*17.0)*0.6+fN(p*47.0)*0.4, big=fN(p*0.16)*0.6+fN(p*0.5+7.0)*0.4;
        diffuseColor.rgb*=(0.86+0.3*big)*mix(1.0,0.8+0.42*g,k);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*0.72,uDrS*0.7);
        diffuseColor.rgb*=mix(vec3(1.0),vec3(0.16,0.19,0.30),uDrN); }`); },'drive'); }

// ---------- 3. window glass ----------
const GL=`
{ vec3 V=normalize(vGP-cameraPosition), N=normalize(vGN); if(dot(N,V)>0.0) N=-N;
  vec2 wob=vec2(fN(vec2(vGP.x+vGP.z,vGP.y)*0.8),fN(vec2(vGP.x-vGP.z,vGP.y)*0.8+9.0))-0.5; N=normalize(N+vec3(wob.x,wob.y*0.8,wob.x)*0.035);   // panes are never quite flat
  vec3 R=reflect(V,N); float y=R.y, up=smoothstep(0.0,0.035,y-0.05-0.10*fN(vec2(atan(R.x,R.z)*9.0,1.0))-0.05*fN(vec2(atan(R.x,R.z)*31.0,4.0)));
  vec3 skyc=mix(uGHor,uGZen,pow(clamp(y,0.0,1.0),0.55)); vec3 tree=mix(uGGnd*0.55,uGHor*0.62,0.5);
  float sd=max(dot(R,normalize(uGSun)),0.0); skyc+=uGGlow*(pow(sd,6.0)*0.3+pow(sd,60.0)*0.8)*uGVis;
  vec3 refl=mix(tree,skyc,up); refl=pow(max(refl,0.0),vec3(2.2)); refl+=pow(sd,900.0)*vec3(9.0,8.0,6.2)*uGVis;
  float F=0.30+0.70*pow(1.0-abs(dot(N,V)),4.0);
  vec2 room=floor(vec2(vGL.x/9.0,vGL.z/12.2)+0.5); float lit=0.45+0.75*fH(room+floor(vGP.y/9.0)*3.0);
  float g=clamp(uGNight/0.6,0.0,1.0); g*=g;
  vec3 inside=vec3(0.018,0.024,0.030)*(1.0-g)+vec3(1.0,0.56,0.23)*lit*g*(0.85+0.25*fN(vec2((vGP.x+vGP.z)*1.3,vGP.y*0.9)));
  float a=gl_FragColor.a; gl_FragColor.rgb=mix(mix(inside,refl,F*(1.0-0.75*g)),mix(gl_FragColor.rgb,refl,F),step(a,0.5)); }`;
if(SKY&&RP.glassMats) RP.glassMats.forEach((m,i)=>chain(m,sh=>{ Object.assign(sh.uniforms,{uGHor:SKY.uHor,uGZen:SKY.uZen,uGGnd:SKY.uGnd,uGGlow:SKY.uGlow,uGSun:SKY.uSun,uGVis:SKY.uSunVis,uGNight:NIGHT,uGInv:uLInv});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGN,vGL; uniform mat4 uGInv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGP=(modelMatrix*vec4(transformed,1.0)).xyz; vGN=mat3(modelMatrix)*normal; vGL=(uGInv*vec4(vGP,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGP,vGN,vGL; uniform vec3 uGHor,uGZen,uGGnd,uGGlow,uGSun; uniform float uGVis,uGNight;\n'+NOISE)
      .replace('#include <tonemapping_fragment>',GL+'\n#include <tonemapping_fragment>'); },'glass'+i));
RP.requestRender();
});

})();
