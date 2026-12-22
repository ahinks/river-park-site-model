/* ===== x/xray.js ===== */
;(function(){
/* 12/10/26 X-ray utilities: the house's pipes and lines drawn at their depth and seen through walls and ground (toggle in the
   map controls, the eye button). Colors follow the APWA marking code: blue water, yellow gas, green sewer, red electric.
   Solid = from a record or a photo. Faded = estimated route (labelled ≈).
   Sources: sewer, tank, D-box and field from the Aug 22, 2026 septic plan (sewer set on the basement drain exit); well line exit
   confirmed on site 12/8/26 and the well 27' out per the 1966 driller's tie (likely, not confirmed); well depth 109 ft, bedrock
   57 ft (1966 record, likely); gas meter, boiler, water heater, softener and tanks from the basement photos; 100 A service and
   gas range from the inspection. Not known: whether the electric service is overhead or buried, the gas service route to the
   street, pipe runs inside the walls. */
RPX.ready(RP=>{
const THREE=RP.THREE, $=id=>document.getElementById(id), GY=RP.GY, BF=RP.BF, BC=RP.BC, SEP=RP.SEP;
const grp=new THREE.Group(); RP.local.add(grp); grp.visible=false; window.__xrayGrp=grp;
const C={water:0x3a8ee6,gas:0xf2c230,sewer:0x3fbf5a,elec:0xe04848};
// 12/10/26 flow: bright pulses travel along each line in the direction it carries (water and gas toward the fixtures,
// sewer away from the house, power out from the panel). Reduced motion: the lines stay still.
const uT={value:0}, SPEED={[C.water]:9,[C.gas]:6,[C.sewer]:3.5,[C.elec]:16};
function line(pts,col,r,est,still){ const path=new THREE.CurvePath(); for(let i=0;i<pts.length-1;i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]),new THREE.Vector3(...pts[i+1])));
  const seg=Math.max(8,pts.length*6), g=new THREE.TubeGeometry(path,seg,r,8,false), len=path.getLength();
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{uT,uC:{value:new THREE.Color(col)},uA:{value:est?0.5:0.95},uL:{value:len},uS:{value:still?0:(SPEED[col]||6)},uGap:{value:col===C.sewer?9:6}},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`varying vec2 vUv; uniform float uT,uA,uL,uS,uGap; uniform vec3 uC;
      void main(){ float s=fract((vUv.x*uL-uT*uS)/uGap), p=uS>0.0?smoothstep(0.0,0.12,s)*(1.0-smoothstep(0.12,0.55,s)):0.0;
        float rim=0.75+0.25*abs(sin(vUv.y*6.2832));
        vec3 c=uC*(0.62+0.38*rim)+mix(vec3(0.0),vec3(1.0)*0.55+uC*0.45,p);
        gl_FragColor=vec4(c,uA*(0.75+0.25*p)); }`});
  const mesh=new THREE.Mesh(g,m); mesh.renderOrder=30; mesh.raycast=()=>{}; grp.add(mesh); return mesh; }
function tag(t,u,y,v,col){ const s=RP.sprite(t,{h:2.6,size:40,weight:700,color:col||'#ffffff',pri:6}); s.position.set(u,y,v); s.userData.small=true; s.material.depthTest=false; s.renderOrder=31; grp.add(s); RP.labelSprites.push(s); }
const P=(u,y,v)=>[u,y,v], J=BC-0.5;              // J: just under the floor joists in the basement
// ---- water: well → front wall → pressure tank → filter → softener → up to the joists → water heater, kitchen and baths
const [wu,wv]=SEP.well, D=GY-5;                  // frost depth for a well line, about 5 ft (assumed)
line([P(wu,GY-109,wv),P(wu,GY+0.9,wv)],C.water,0.28,true); tag('Well ≈ 109 ft deep · bedrock 57 ft (1966 record, likely)',wu+4,GY-30,wv,'#cfe6ff');
line([P(wu,GY-57,wv-0.6),P(wu+1.6,GY-57,wv-0.6)],0x8a7a6a,0.12,true,true);
line([P(wu,D,wv),P(34.8,D,24.34),P(34.8,BF+2,23.9)],C.water,0.22,true); tag('Well line ≈ (straight route assumed)',(wu+34.8)/2+2,D+1.5,(wv+24.34)/2,'#cfe6ff');
line([P(34.8,BF+2,23.9),P(33.6,BF+2,22.4),P(32.2,BF+2.5,23.2),P(31.0,BF+3.5,22.6),P(31.0,J,22.6),P(35.9,J,12),P(35.9,J,9.6),P(35.9,BF+4.6,9.6)],C.water,0.12,true);
line([P(31.0,J,22.6),P(24.2,J,12),P(24.2,J,4),P(24.2,0,4)],C.water,0.12,true); line([P(24.2,J,8),P(10,J,8),P(10,0,8)],C.water,0.12,true);
tag('Supply inside ≈',28,J+0.8,17,'#cfe6ff');
// ---- gas: meter (inside, front wall) → boiler and water heater; branch to the kitchen range; service out to the street
const gm=[33.15,BF+4.2,V()];
function V(){ return 24.34-0.75; }
line([gm,P(33.15,J,V()),P(35.5,J,V()-4),P(35.5,J,12.7),P(35.5,BF+3.4,12.7)],C.gas,0.1,true);
line([P(35.5,J,12.7),P(35.5,J,9.6),P(35.9,BF+4.7,9.6)],C.gas,0.1,true);
line([P(33.15,J,V()),P(20,J,V()-6),P(8,J,10),P(8,0,10)],C.gas,0.1,true); tag('Gas to range ≈',9,0.8,10,'#ffe9a6');
line([P(33.15,GY-2.5,88),P(33.15,GY-2.5,24.5),P(33.15,BF+4.2,24.34)],C.gas,0.16,true); tag('Gas service ≈ (route to the street main assumed)',33.15,GY-0.5,60,'#ffe9a6');
tag('Gas meter + main shutoff',33.15,BF+6.2,23.2,'#ffe9a6');
// ---- sewer and septic (from the septic plan)
const T=SEP.tank, Fd=SEP.field, sw=SEP.sewerU;
line([P(24.85,0,2.85),P(24.85,BF+1.45,2.85),P(24.85,BF+1.45,0),P(sw,GY-4.6,T.v1)],C.sewer,0.24,false); tag('Building sewer (septic plan)',sw+2,GY-3,T.v1/2,'#c9f5d2');
line([P(sw,GY-5,T.v0),P(SEP.db.u,GY-3.6,SEP.db.v),P(Fd.u0,GY-2.6,SEP.db.v)],C.sewer,0.2,false); tag('Effluent to D-box and field',sw+3,GY-2.5,(T.v0+SEP.db.v)/2,'#c9f5d2');
const tk=new THREE.Mesh(new THREE.BoxGeometry(T.u1-T.u0,5,T.v1-T.v0),new THREE.MeshBasicMaterial({color:C.sewer,transparent:true,opacity:0.3,depthTest:false,depthWrite:false}));
tk.position.set((T.u0+T.u1)/2,GY-3.5,(T.v0+T.v1)/2); tk.renderOrder=29; grp.add(tk);
[Fd.v0+2.25,Fd.v0+6.75].forEach(lv=>line([P(Fd.u0,GY-2.4,lv),P(Fd.u1,GY-2.4,lv)],C.sewer,0.14,false));
// ---- electric: what's known
tag('Panel · 100 A service (overhead or buried not known)',37.0,BF+7.6,18.6,'#ffc9c9');
line([P(37.1,BF+5.6,18.6),P(37.1,J,18.6),P(30,J,18.6),P(30,0,18.6)],C.elec,0.08,true);
// ---- keep the pulses moving while X-ray is on
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!still) setInterval(()=>{ if(!grp.visible||document.hidden||(window.__active&&!window.__active())) return; uT.value=performance.now()/1000; RP.requestRender(); },33);
// ---- the toggle
const bar=$('mapctl');
if(bar&&!$('mc-xray')){ const b=document.createElement('button'); b.id='mc-xray'; b.title='X-ray utilities: pipes and lines through walls and ground'; b.setAttribute('aria-label','X-ray utilities'); b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2v2M12 20v2"/></svg>';
  b.addEventListener('click',()=>{ grp.visible=!grp.visible; b.setAttribute('aria-pressed',String(grp.visible)); RP.requestRender(); });
  const t=$('mc-night')||$('mc-trees')||$('mc-town'); t?bar.insertBefore(b,t):bar.appendChild(b); }
});

})();

