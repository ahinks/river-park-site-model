/* ===== x/materials.js ===== */
;(function(){
/* 12/10/26 House materials, made in the shader (no image files):
   - Roof: 3-tab asphalt shingles, 12" tabs, staggered courses, a shadow line under each course and per-tab tone.
   - Siding: horizontal laps (4" exposure) with a soft shadow under each lap.
   - Deck: 5.5" boards with gaps, per-board tone and wood grain on the tops.
   - Sheen: a soft sun highlight on the siding and deck on the new engine (the previous engine lights per vertex, so it gets texture only).
   Patterns use the house's own coordinates in feet, so they line up with the walls. */
RPX.ready(RP=>{
const THREE=RP.THREE;
const COMMON=`varying vec3 vOP; varying vec3 vON;
float xh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float xn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(xh(i),xh(i+vec2(1,0)),f.x),mix(xh(i+vec2(0,1)),xh(i+vec2(1,1)),f.x),f.y); }`;
const PAT={
  roof:`{ vec3 n=normalize(vON); vec2 hz=vec2(n.x,n.z); float L=length(hz); vec2 t=L>0.2?vec2(-hz.y,hz.x)/L:vec2(1.0,0.0);
    float u=dot(vOP.xz,t), v=vOP.y/0.34, row=floor(v), fv=fract(v), uu=u+mod(row,2.0)*0.5, tab=floor(uu), fu=fract(uu);
    float k=0.9+0.16*xh(vec2(row,tab))+0.05*(xn(vOP.xz*9.0+vOP.y*9.0)-0.5);
    k*=mix(0.62,1.0,smoothstep(0.0,0.14,fv)); k*=mix(0.75,1.0,smoothstep(0.0,0.025,min(fu,1.0-fu)));
    xs=0.18; xp=24.0; diffuseColor.rgb*=k; }`,
  side:`{ float v=vOP.y/0.3333, fv=fract(v); float k=mix(0.8,1.0,smoothstep(0.0,0.2,fv))*(1.0-0.04*fv)*(0.985+0.03*xn(vOP.xz*0.7+vOP.y)); xs=0.32; xp=40.0; diffuseColor.rgb*=k; }`,
  deck:`{ if(normalize(vON).y>0.6){ float w=vOP.x/0.479, b=floor(w), fw=fract(w);
      float g=smoothstep(0.0,0.05,fw)*smoothstep(1.0,0.95,fw); float tone=0.88+0.2*xh(vec2(b,7.0));
      float grain=0.94+0.1*xn(vec2(vOP.x*40.0,vOP.z*1.4+b*13.0));
      diffuseColor.rgb*=mix(0.38,tone*grain,g); } xs=0.22; xp=18.0; }`,
  // gray paint worn to the grain, with the strip of newer bare boards seen in the inspection photos
  pdeck:`{ if(normalize(vON).y>0.6){ float w=vOP.x/0.479, b=floor(w), fw=fract(w); float g=smoothstep(0.0,0.05,fw)*smoothstep(1.0,0.95,fw), tone=0.9+0.16*xh(vec2(b,7.0)), gr=xn(vec2(vOP.x*40.0,vOP.z*1.4+b*13.0));
      float bare=step(106.0,b)*step(b,112.0); vec3 c=mix(diffuseColor.rgb*(0.93+0.1*gr),vec3(0.50,0.33,0.145)*(0.72+0.5*gr),bare); diffuseColor.rgb=c*mix(0.3,tone,g); } xs=0.18; xp=18.0; }`,
  // running bond, 8 by 2 1/4 in. brick, light mortar; mixed red, rose, tan and a few cream bricks like the real stack
  brick:`{ vec3 n=abs(normalize(vON)); vec2 p=n.y>0.6?vOP.xz:(n.x>0.6?vOP.zy:vOP.xy); p+=20.0; float row=floor(p.y/0.222); vec2 q=vec2(p.x/0.69+mod(row,2.0)*0.5,p.y/0.222), id=floor(q), f=fract(q);
      float m=smoothstep(0.02,0.045,min(f.x,1.0-f.x))*smoothstep(0.06,0.15,min(f.y,1.0-f.y)), k=xh(id), k2=xh(id+37.0);
      vec3 c=k<0.6?mix(vec3(0.23,0.070,0.052),vec3(0.36,0.125,0.090),k2):k<0.82?mix(vec3(0.38,0.21,0.155),vec3(0.46,0.29,0.22),k2):k<0.93?vec3(0.60,0.50,0.38):vec3(0.20,0.15,0.12);
      c*=0.85+0.3*xn(p*14.0); diffuseColor.rgb*=mix(vec3(0.42,0.39,0.34)*(0.85+0.2*xn(p*9.0)),c,m); }`,
  oldbrick:`{ vec3 n=abs(normalize(vON)); vec2 p=(n.x>0.6?vOP.zy:vOP.xy)+20.0; float row=floor(p.y/0.222); vec2 f=fract(vec2(p.x/0.69+mod(row,2.0)*0.5,p.y/0.222)); diffuseColor.rgb*=mix(0.6,1.0,smoothstep(0.02,0.05,min(f.x,1.0-f.x))*smoothstep(0.05,0.14,min(f.y,1.0-f.y)))*(0.55+0.8*xn(p*3.0)); }`,
  concrete:`{ vec2 p=vOP.xz+vOP.y*vec2(1.3,0.7); diffuseColor.rgb*=0.72+0.3*xn(p*1.4)+0.22*xn(p*22.0); }`,
  ribs:`{ float a=atan(vOP.x,vOP.z)*150.0; diffuseColor.rgb*=0.84+0.16*smoothstep(-0.5,0.6,sin(a)); }`,
  t111:`{ vec3 n=abs(normalize(vON)); float s=(n.x>0.6?vOP.z:vOP.x)/0.667, f=fract(s); if(n.y<0.6) diffuseColor.rgb*=mix(0.6,1.0,smoothstep(0.0,0.05,min(f,1.0-f)))*(0.9+0.16*xn(vec2(s*20.0,vOP.y*1.5))); }`,
  lattice:`{ vec3 n=abs(normalize(vON)); if(n.y<0.6){ float s=n.x>0.7?vOP.z:vOP.x; float a=fract((s+vOP.y)/0.42), b=fract((s-vOP.y)/0.42); if(a>0.36&&b>0.36) discard; diffuseColor.rgb*=a<=0.36?1.0:0.72; } else discard; }`};
function patch(m,kind){ if(!m||m.userData.xmat) return; m.userData.xmat=kind; const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position; vON=normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\n'+COMMON+'\nfloat xs=0.0, xp=20.0;')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+PAT[kind]);
    if(/vViewPosition/.test(f)&&f.includes('#include <normal_fragment_begin>')&&f.includes('#include <opaque_fragment>'))
      f=f.replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS > 0
      { vec3 V=normalize(vViewPosition), Hh=normalize(directionalLights[0].direction+V); float s=pow(max(dot(normalize(normal),Hh),0.0),xp)*xs;
        float lit=clamp(dot(outgoingLight,vec3(0.33))/max(dot(diffuseColor.rgb,vec3(0.33)),0.02)*0.6,0.0,1.0);
        outgoingLight+=directionalLights[0].color*s*lit; }
      #endif
      #include <opaque_fragment>`);
    sh.fragmentShader=f; };
  const pk=m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;
  m.customProgramCacheKey=()=>(pk?pk():'')+'|xmat'+kind; m.needsUpdate=true; }
patch(RP.roofMat,'roof'); patch(RP.sideMat,'side'); patch(RP.sideMatC,'side'); patch(RP.deckMat,'deck');
patch(RP.poolDeckMat,'pdeck'); patch(RP.brickMat,'brick'); patch(RP.brickOldMat,'oldbrick'); patch(RP.crownMat,'concrete'); patch(RP.stepMat,'concrete'); patch(RP.concMat,'concrete'); patch(RP.slabMatB,'concrete'); patch(RP.poolWall,'ribs'); patch(RP.shedMat,'t111'); patch(RP.latticeMat,'lattice');
RP.requestRender();
});

})();

