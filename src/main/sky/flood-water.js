// ======================= flood water (bathtub view of your stretch of the Scantic) =======================
const WATER={on:false,lvl:+LS.get('rp-wl','228.6'),anim:true,meshes:[],lotIdx:null,minRiver:null};
const wU={uTime:{value:0},uSun:skyU.uSun,uInner:{value:0},uFade:{value:2880}};
const wVS='attribute float aD; varying float vD; varying vec3 vW; void main(){ vD=aD; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const wFS=`uniform float uTime,uInner,uFade; uniform vec3 uSun; varying float vD; varying vec3 vW;
  void main(){ if(vD<=0.0) discard; if(uInner>0.0&&abs(vW.x)<uInner&&abs(vW.z)<uInner) discard;
    float a=smoothstep(0.0,0.7,vD); vec3 deep=vec3(0.06,0.22,0.28), shal=vec3(0.32,0.50,0.47); vec3 c=mix(shal,deep,smoothstep(0.4,6.0,vD));
    float r=sin(vW.x*0.09+uTime*1.3)*sin(vW.z*0.11-uTime*1.05)+0.5*sin((vW.x+vW.z)*0.23+uTime*1.9);
    c+=0.03*r; c=mix(c,vec3(0.55,0.66,0.64),(1.0-smoothstep(0.0,0.35,vD))*0.35);
    c+=pow(clamp(r*0.33+0.5,0.0,1.0),18.0)*max(uSun.y,0.0)*0.12;
    float m=max(abs(vW.x),abs(vW.z)); float fade=1.0-smoothstep(uFade-380.0,uFade,m);
    gl_FragColor=vec4(c,(0.6+0.3*a)*fade); }`;
function waterBuild(){ if(WATER.meshes.length||typeof P2!=='object'||!P2.ready||!HM||!HMF) return !!WATER.meshes.length;
  const mk=(M,A,inner)=>{ const n=M.n, g=new THREE.PlaneGeometry(2*M.hw,2*M.hw,n-1,n-1); g.rotateX(-Math.PI/2);
    g.setAttribute('aD',new THREE.BufferAttribute(new Float32Array(n*n),1));
    const u={...wU,uInner:{value:inner}}, m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:wVS,fragmentShader:wFS,transparent:true,depthWrite:false}));
    m.renderOrder=3; m.frustumCulled=false; m.visible=false; m.userData={A,n}; scene.add(m); return m; };
  WATER.meshes=[mk(MN,HM,0),mk(MF,HMF,MN.hw-4)];
  let lo=1e9; for(let i=0;i<HM.length;i++) if(HM[i]<lo) lo=HM[i]; WATER.minRiver=lo+REF;
  try{ scene.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(local.matrixWorld).invert(), q=new THREE.Vector3(), idx=[];
    for(let j=0;j<MN.n;j++) for(let i=0;i<MN.n;i++){ q.set(-MN.hw+i*MN.cell,0,-MN.hw+j*MN.cell).applyMatrix4(inv); if(inPoly(q.x,q.z,Z.lot)) idx.push(j*MN.n+i); }
    WATER.lotIdx=idx; }catch(e){ WATER.lotIdx=null; }
  if($('fw-pre')) presets(); return true; }
function waterApply(){ if(!waterBuild()) return; const k=X.kT()||1, rel=WATER.lvl-REF;
  WATER.meshes.forEach(m=>{ const a=m.geometry.attributes.aD, A=m.userData.A; for(let i=0;i<A.length;i++) a.array[i]=rel-A[i]; a.needsUpdate=true; m.position.y=X.kT()?rel*k+0.25:0.3; m.visible=WATER.on; });
  const out=$('fw-read'); if(out){ let wet=0, tot=0; if(WATER.lotIdx){ tot=WATER.lotIdx.length; WATER.lotIdx.forEach(i=>{ if(HM[i]<rel) wet++; }); }
    const sf=wet*MN.cell*MN.cell, lotSf=tot*MN.cell*MN.cell, gap=REF-WATER.lvl;
    out.innerHTML=`<b>${WATER.lvl.toFixed(1)} ft</b><span>${gap>=0?`House ground is <b>${gap.toFixed(1)} ft</b> above this water.`:`Water is <b>${(-gap).toFixed(1)} ft</b> above the ground at the house.`} `+
      (WATER.lotIdx?`About <b>${Math.round(sf/100)*100>0?(Math.round(sf/100)*100).toLocaleString():'0'} sq ft</b> of your ${Math.round(lotSf/43560*100)/100}-acre lot is under water.`:'')+`</span>`; }
  $('fw-lvl')&&($('fw-lvl').value=WATER.lvl); requestRender(); }
function setWater(on,lvl){ if(lvl!=null){ WATER.lvl=clamp(+lvl,215,245); LS.set('rp-wl',String(WATER.lvl)); } WATER.on=on; if($('fw-on')) $('fw-on').checked=on;
  if(on&&!waterBuild()){ const w=setInterval(()=>{ if(waterBuild()){ clearInterval(w); waterApply(); } },600); } waterApply(); }

