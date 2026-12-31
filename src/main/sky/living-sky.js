// ======================= living sky =======================
const skyU={uTime:{value:0},uCloud:{value:0.42},uSun:{value:new THREE.Vector3(0,1,0)},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGnd:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uStar:{value:0},uSunVis:{value:1}};
const skyM=new THREE.ShaderMaterial({uniforms:skyU,depthTest:false,depthWrite:false,side:THREE.BackSide,fog:false,
  vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader:`uniform vec3 uSun,uZen,uHor,uGnd,uGlow; uniform float uStar,uSunVis,uTime,uCloud; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=0.5; } return s; }
    void main(){ vec3 d=normalize(vD); float y=d.y;
      vec3 c=y>0.0?mix(uHor,uZen,pow(clamp(y,0.0,1.0),0.55)):mix(uHor,uGnd,clamp(-y*4.0,0.0,1.0));
      float sd=max(dot(d,normalize(uSun)),0.0); c+=uGlow*(pow(sd,6.0)*0.28+pow(sd,90.0)*0.6)*uSunVis;
      c=mix(c,uGlow,pow(sd,3.0)*pow(1.0-clamp(abs(y),0.0,1.0),8.0)*0.45*uSunVis);
      if(y>0.0){ vec2 cp=d.xz/(y+0.08)*1.6+vec2(uTime*0.012,uTime*0.004); float n=fbm(cp), cov=1.0-uCloud;
        float a=smoothstep(cov-0.06,cov+0.28,n)*smoothstep(0.0,0.12,y)*0.92;
        float dl=clamp(dot(uZen,vec3(0.3,0.55,0.15))*2.6,0.06,1.0);
        vec3 cc=mix(uHor*0.82+vec3(0.12),vec3(1.0),0.55*dl)*dl; cc*=1.0-0.28*smoothstep(0.45,0.95,n); cc+=uGlow*pow(sd,4.0)*0.55*uSunVis;
        c=mix(c,cc,a); }
      c=mix(c,vec3(1.0,0.97,0.9),smoothstep(0.9994,0.9998,sd)*uSunVis);
      if(uStar>0.0&&y>0.02){ vec3 q=floor(d*380.0); float s=step(0.9978,h(q))*(0.5+0.5*h(q+7.0)); c+=vec3(s)*uStar*smoothstep(0.02,0.25,y); }
      gl_FragColor=vec4(c,1.0); }`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),skyM); sky.scale.setScalar(1000); sky.renderOrder=-1000; sky.frustumCulled=false; scene.add(sky);
// key colors by sun elevation (degrees), sRGB
const SKYK=[[-14,'#050a18','#141c33','#0b1020','#000000',1],[-6,'#111b38','#3f4468','#1a1f2e','#4a2a3a',.55],[0,'#2f4a86','#eea47a','#4b4a44','#ff9452',0],[6,'#4f7fc6','#f3cfa6','#7d806e','#ffc07a',0],[20,'#4a86d4','#d3e4f0','#a2ab9c','#fff2d8',0],[90,'#3a78cc','#cfe1ef','#a2ab9c','#fff2d8',0]];
const c1=new THREE.Color(), c2=new THREE.Color(), SUNW=new THREE.Color(0xfff3e0), SUNG=new THREE.Color(0xffb27a);
let skyEl=45, skyAz=225;
function sunState(){ const on=$('l-sun')&&$('l-sun').checked; if(on&&typeof sunAt==='function'){ const md=(document.querySelector('input[name="sday"]:checked')||{}).value||'6-21', t=+($('stime')||{}).value||720, p=sunAt(md,t); return p; }
  if(LIVE.on&&typeof sunPos==='function') return sunPos(Date.now());
  const v=DEFAULT_SUN.clone().normalize(); return {el:Math.asin(v.y)*180/Math.PI, az:(Math.atan2(v.x,-v.z)*180/Math.PI+360)%360}; }
function skyUpdate(){ const p=sunState(); const ch=Math.abs(p.el-skyEl)>0.05||Math.abs(p.az-skyAz)>0.05; skyEl=p.el; skyAz=p.az; const e=clamp(p.el,-14,90); let i=0; while(i<SKYK.length-2&&e>SKYK[i+1][0]) i++;
  const A=SKYK[i], B=SKYK[i+1], f=(e-A[0])/(B[0]-A[0]);
  ['uZen','uHor','uGnd','uGlow'].forEach((k,j)=>{ skyU[k].value.copy(c1.set(A[j+1])).lerp(c2.set(B[j+1]),f); });
  skyU.uCloud.value=0.42+0.5*LIVE.cloud;
  skyU.uStar.value=(A[5]+(B[5]-A[5])*f)*(1-LIVE.cloud*0.9); skyU.uSunVis.value=clamp((p.el+3)/6,0,1)*(1-LIVE.cloud*0.85);
  if(LIVE.cloud>0){ const k=LIVE.cloud*0.72; ['uZen','uHor'].forEach(n=>{ const c=skyU[n].value, l=c.r*0.3+c.g*0.55+c.b*0.15; c.lerp(c1.setRGB(l*0.92+0.05,l*0.94+0.05,l*0.98+0.06),k); }); }
  const ce=Math.cos(p.el*Math.PI/180); skyU.uSun.value.set(Math.sin(p.az*Math.PI/180)*ce,Math.sin(p.el*Math.PI/180),-Math.cos(p.az*Math.PI/180)*ce);
  if(scene.fog&&!WALKING) scene.fog.color.copy(skyU.uHor.value).convertSRGBToLinear();
  sun.color.copy(SUNW).lerp(SUNG,clamp(1-(p.el-2)/18,0,1));
  if(LIVE.on&&!($('l-sun')&&$('l-sun').checked)&&!WALKING){ const up=p.el>0, f=clamp(p.el/35,0,1), cl=1-0.6*LIVE.cloud; sun.visible=up; sun.position.set(skyU.uSun.value.x*440,Math.max(20,skyU.uSun.value.y*440),skyU.uSun.value.z*440);
    sun.intensity=up?(0.35+0.55*f)*cl:0; hemi.intensity=(up?0.55+0.25*f:0.38)*(1-0.15*LIVE.cloud); }
  if(ch) requestRender(); }

