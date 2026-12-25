/* ===== x/interior.js ===== */
;(function(){
/* 12/24/26 Inside the house: finished, empty rooms ready for furniture.
   From Hinksy: wood floors in every room; tile in the kitchen that runs through the hall into the bathroom and up to the basement
   door, stopping at the dining and living rooms; a small tile patch inside the front door, as wide as the staircase;
   polished marble look vinyl in the upstairs bathroom.
   From the listing floor plan: kitchen layout, bathroom fixtures, stairs, doors and closets, at their drawn spots and sizes.
   Estimates: every color, the kitchen cabinet style, door and trim widths, the fireplace face.
   To furnish a room, add boxes to F1 or F2 below with put(). Coordinates are house feet: u north, v toward the road, y up. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, NIGHT=X&&X.U?X.U.night:{value:0}, {wallMat1,wallMat2,wall2}=RP.interior;

// ---------- light ----------
// The page has one sun and one sky and no lamps, so indoor surfaces get a little bounce light: daylight by day, lamps at night.
const uFill={value:new THREE.Color()}, DAY=new THREE.Color(0.40,0.395,0.38), LAMP=new THREE.Color(0.80,0.62,0.42); let lastN=-1;
RPX.onFrame(()=>{ const k=Math.min(1,NIGHT.value/0.6); if(Math.abs(k-lastN)<0.01) return; lastN=k; uFill.value.copy(DAY).lerp(LAMP,k); });
uFill.value.copy(DAY);
function patch(m,tag,frag,shine=''){ const prev=m.onBeforeCompile, pk=m.customProgramCacheKey;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r); Object.assign(sh.uniforms,{uFill,uInv1,uInv2});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIW=(modelMatrix*vec4(transformed,1.0)).xyz; vIN=mat3(modelMatrix)*normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN; uniform vec3 uFill; uniform mat4 uInv1,uInv2;');
    if(frag) f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+frag);
    const add='outgoingLight+=diffuseColor.rgb*uFill;\n', end=/#include <opaque_fragment>|gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);/;
    sh.fragmentShader=f.replace(end,s=>add+shine+s); };
  const own=pk&&pk!==THREE.Material.prototype.customProgramCacheKey?pk.bind(m):null;
  m.customProgramCacheKey=()=>(own?own():'')+'|in'+tag; m.needsUpdate=true; return m; }
const uInv1={value:new THREE.Matrix4()}, uInv2={value:new THREE.Matrix4()};
RPX.onFrame(()=>{ uInv1.value.copy(RP.f1.matrixWorld).invert(); uInv2.value.copy(RP.f2.matrixWorld).invert(); });

// ---------- painted walls with a baseboard ----------
const WALL=inv=>`{ float h=(${inv}*vec4(vIW,1.0)).y; if(abs(normalize(vIN).y)<0.5&&h>-0.05&&h<0.46){ diffuseColor.rgb=vec3(0.88,0.87,0.84)*mix(1.0,0.55,smoothstep(0.425,0.45,h))*mix(0.7,1.0,smoothstep(0.03,0.06,h)); } }`;
[wallMat1,wallMat2,wall2].forEach(m=>m.color.set(0xefebe1));
patch(wallMat1,'w1',WALL('uInv1')); patch(wallMat2,'w2',WALL('uInv2')); patch(wall2,'w2c',WALL('uInv2'));

// ---------- textures, drawn here so nothing extra has to load ----------
function canvasTex(px,ft,draw){ const c=document.createElement('canvas'); c.width=c.height=px; draw(c.getContext('2d'),px); const t=new THREE.CanvasTexture(c);
  t.encoding=THREE.sRGBEncoding; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1/ft,1/ft); t.anisotropy=Math.min(8,RP.renderer.capabilities.getMaxAnisotropy()); return t; }
let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
// 2 1/4 in. oak strips, 32 to a 6 ft tile
const woodTex=canvasTex(1024,6,(g,S)=>{ const n=32, h=S/n;
  for(let r=0;r<n;r++){ let x=-rnd()*S*0.5; const x0=x, joints=[]; while(x<S){ joints.push(x); x+=S*(0.32+rnd()*0.4); }
    joints.forEach((a,i)=>{ const b=i+1<joints.length?joints[i+1]:S+x0, l=47+rnd()*11, hu=28+rnd()*6, y=r*h;
      const plank=ox=>{ g.save(); g.beginPath(); g.rect(a+ox,y,b-a,h); g.clip(); g.fillStyle=`hsl(${hu} 36% ${l}%)`; g.fillRect(a+ox,y,b-a,h);
        for(let k=0;k<9;k++){ const yy=y+gr[k]*h; g.strokeStyle=`hsl(${hu-4} 46% ${l-9-ga[k]*8}% / ${0.18+ga[k]*0.3})`; g.lineWidth=0.6+ga[k]*1.6; g.beginPath(); g.moveTo(a+ox,yy); g.bezierCurveTo(a+ox+(b-a)*0.3,yy+(ga[k]-0.5)*8,a+ox+(b-a)*0.7,yy-(ga[k]-0.5)*8,b+ox,yy); g.stroke(); }
        g.fillStyle='rgb(50 28 12 / .55)'; g.fillRect(a+ox,y,1.4,h); g.restore(); };
      const gr=[], ga=[]; for(let k=0;k<9;k++){ gr.push(rnd()); ga.push(rnd()); } plank(0); if(a<0) plank(S); if(b>S) plank(-S); });
    g.fillStyle='rgb(50 28 12 / .5)'; g.fillRect(0,r*h,S,1.3); } });
// 12 in. tile, 4 to a side
const tileTex=canvasTex(1024,4,(g,S)=>{ const n=4, h=S/n; g.fillStyle='#a49c8e'; g.fillRect(0,0,S,S);
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const l=74+rnd()*5; g.fillStyle=`hsl(36 16% ${l}%)`; g.fillRect(i*h+3,j*h+3,h-6,h-6);
    g.save(); g.beginPath(); g.rect(i*h+3,j*h+3,h-6,h-6); g.clip();
    for(let k=0;k<26;k++){ const x=i*h+rnd()*h, y=j*h+rnd()*h, r=14+rnd()*52, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${30+rnd()*10} 18% ${l+(rnd()-0.6)*14}% / .32)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
    g.restore(); g.fillStyle='rgb(255 255 255 / .35)'; g.fillRect(i*h+3,j*h+3,h-6,2); g.fillRect(i*h+3,j*h+3,2,h-6); } });
const brickTex=canvasTex(512,2.667,(g,S)=>{ g.fillStyle='#a79c8f'; g.fillRect(0,0,S,S); const rows=12, h=S/rows, w=S/4;
  for(let r=0;r<rows;r++) for(let i=-1;i<4;i++){ const a=[rnd(),rnd()], x=i*w+(r%2)*w/2, d=ox=>{ g.fillStyle=`hsl(${11+a[0]*7} ${24+a[1]*9}% ${38+a[0]*10}%)`; g.fillRect(x+ox+2.5,r*h+2.5,w-5,h-5); }; if(i===-1&&!(r%2)) continue; if(i===-1) continue; d(0); if(x+w>S) d(-S); } });
const boardTex=canvasTex(512,2,(g,S)=>{ for(let i=0;i<4;i++){ const l=55+rnd()*4; g.fillStyle=`hsl(200 5% ${l}%)`; g.fillRect(0,i*S/4,S,S/4); g.fillStyle='rgb(30 34 36 / .7)'; g.fillRect(0,i*S/4,S,4); } });
// sheet vinyl printed as white marble, 8 ft to a side so the bathroom never shows a repeat
const marbleTex=canvasTex(1024,8,(g,S)=>{ g.fillStyle='#eeedea'; g.fillRect(0,0,S,S);
  for(let k=0;k<70;k++){ const x=rnd()*S, y=rnd()*S, r=50+rnd()*150, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${210+rnd()*20} 5% ${rnd()<0.5?80:97}% / .28)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
  // a vein wanders, thins out and sometimes forks; a wide faint pass under a thin dark one gives it depth
  const vein=(x,y,dir,len,w,a)=>{ let d=dir; for(let i=0;i<len;i++){ d+=(rnd()-0.5)*0.75+(dir-d)*0.14; const st=7+rnd()*9, nx=x+Math.cos(d)*st, ny=y+Math.sin(d)*st, f=1-i/len*0.75;
      [[9,0.07],[3.6,0.16],[1,0.6]].forEach(([m,o])=>{ g.strokeStyle=`rgb(98 102 110 / ${o*a*f})`; g.lineWidth=w*m*f*(0.7+rnd()*0.6); g.beginPath(); g.moveTo(x,y); g.lineTo(nx,ny); g.stroke(); });
      x=nx; y=ny; if(w>0.9&&rnd()<0.07) vein(x,y,d+(rnd()<0.5?-1:1)*(0.45+rnd()*0.5),len*0.4,w*0.55,a*0.8); } };
  g.lineCap='round'; for(let k=0;k<9;k++) vein(-60+rnd()*S*0.9,-40+k*S/8+rnd()*50,0.75+(rnd()-0.5)*0.35,95,1.1+rnd()*1.1,0.75); for(let k=0;k<22;k++) vein(rnd()*S,rnd()*S,0.75+(rnd()-0.5)*1.5,28,0.6,0.5); });

// ---------- materials ----------
const std=(tag,o)=>patch(new THREE.MeshLambertMaterial(o),tag);
// the polish: follow the reflected sight line to the bathroom's back wall and show its window there, pale walls everywhere else
const POLISH=`{ vec3 q=(uInv2*vec4(vIW,1.0)).xyz, e=normalize((uInv2*vec4(vIW-cameraPosition,0.0)).xyz); vec3 rr=vec3(e.x,abs(e.y),e.z);
  float t=(0.45-q.z)/min(rr.z,-0.001); vec2 w=q.xy+rr.xy*t; float b=0.05+t*0.02;
  float win=step(rr.z,-0.001)*smoothstep(24.28-b,24.28+b,w.x)*smoothstep(26.83+b,26.83-b,w.x)*smoothstep(2.6-b,2.6+b,w.y)*smoothstep(6.8+b,6.8-b,w.y)*(1.0-0.5*smoothstep(0.1+b,0.1,abs(w.y-4.7)));
  float day=smoothstep(0.16,0.0,uFill.r-uFill.b), fr=0.17+0.6*pow(1.0-clamp(-e.y,0.0,1.0),4.0);
  outgoingLight=mix(outgoingLight,mix(uFill*1.5,mix(vec3(0.02,0.025,0.04),vec3(0.95,1.0,1.06),day),win),fr); }
`;
const M={marble:patch(new THREE.MeshLambertMaterial({map:marbleTex}),'mb','',POLISH),wood:std('wd',{map:woodTex}),tile:std('tl',{map:tileTex}),brick:std('bk',{map:brickTex}),board:std('bd',{map:boardTex}),ceil:std('p',{color:0xf6f3ec}),
  white:std('p',{color:0xf7f6f1}),cab:std('p',{color:0xefece4}),toe:std('p',{color:0x3b3a37}),top:std('p',{color:0x6f6c67}),steel:std('p',{color:0xb9bdc0}),black:std('p',{color:0x1e2022}),
  knob:std('p',{color:0x8d8a84}),stone:std('p',{color:0x8c8b86}),por:std('p',{color:0xfcfcfa}),glass:new THREE.MeshLambertMaterial({color:0xcfe3ea,transparent:true,opacity:0.22,depthWrite:false})};

// ---------- builder: boxes gather by material and become one mesh each, so the whole interior is a couple dozen draw calls ----------
function level(parent){ const G=new THREE.Group(); G.userData.interior=true; parent.add(G); const bags=new Map();
  const bag=(m,ghost)=>{ const k=m.uuid+(ghost?'g':''); if(!bags.has(k)) bags.set(k,{m,ghost,p:[],n:[],t:[]}); return bags.get(k); };
  return {G,
    // solid box; ghost: you can walk through it (doors you pass, stairs that move you to the next floor)
    put(m,u0,u1,v0,v1,y0,y1,ghost){ const g=new THREE.BoxGeometry(Math.abs(u1-u0),y1-y0,Math.abs(v1-v0)).toNonIndexed(), P=g.attributes.position, N=g.attributes.normal, b=bag(m,ghost), cu=(u0+u1)/2, cy=(y0+y1)/2, cv=(v0+v1)/2;
      for(let i=0;i<P.count;i++){ const x=P.getX(i)+cu, y=P.getY(i)+cy, z=P.getZ(i)+cv, nx=N.getX(i), ny=N.getY(i); b.p.push(x,y,z); b.n.push(nx,ny,N.getZ(i)); if(Math.abs(ny)>0.5) b.t.push(x,z); else if(Math.abs(nx)>0.5) b.t.push(z,y); else b.t.push(x,y); } g.dispose(); },
    // flat finish facing up (floor) or down (ceiling, so it never hides a room from above). Not solid: the slabs carry you.
    flat(m,u0,u1,v0,v1,y,down){ const g=new THREE.PlaneGeometry(u1-u0,v1-v0); g.rotateX(down?Math.PI/2:-Math.PI/2); g.translate((u0+u1)/2,y,(v0+v1)/2);
      const P=g.attributes.position, T=g.attributes.uv; for(let i=0;i<P.count;i++) T.setXY(i,P.getX(i),P.getZ(i)); const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.userData.noEdge=true; G.add(o); return o; },
    // a handrail: a box stretched from a to b, each [u,y,v], in the plane along u
    beam(m,a,b,h,w){ const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), g=new THREE.BoxGeometry(d.length(),h,w), o=new THREE.Mesh(g,m); o.rotation.z=Math.atan2(d.y,d.x); o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); o.castShadow=o.receiveShadow=true; o.userData.noEdge=o.userData.noWalk=true; o.raycast=()=>{}; G.add(o); },
    build(){ bags.forEach(b=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.t,2));
      const o=new THREE.Mesh(g,b.m); o.castShadow=!b.m.transparent; o.receiveShadow=true; o.userData.noEdge=true; o.userData.noWalk=!!b.ghost; if(b.ghost||b.m.transparent) o.raycast=()=>{}; G.add(o); }); bags.clear(); } }; }
const F1=level(RP.f1), F2=level(RP.f2);
// the floor plan drawings stood in for floors until now
[RP.f1,RP.f2].forEach(f=>f.children.forEach(o=>{ if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.material.map) o.visible=false; }));

// a doorway in an inside wall: the wall above it, casing on both sides, and what hangs in it
// along 'u' or 'v'; a..b is the opening, c0..c1 the wall's thickness. kind: open, door (closed), slide (two sliding panels)
function doorway(F,wall,trim,ax,a,b,c0,c1,kind,ghost){ const H=6.8, W=0.26, e=0.045, put=(m,x0,x1,z0,z1,y0,y1,g)=>ax==='u'?F.put(m,x0,x1,z0,z1,y0,y1,g):F.put(m,z0,z1,x0,x1,y0,y1,g), mid=(c0+c1)/2;
  put(wall,a-0.03,b+0.03,c0+0.004,c1-0.004,H,8);
  [[a-W,a+0.03],[b-0.03,b+W]].forEach(([x0,x1])=>put(trim,x0,x1,c0-e,c1+e,0,H+W,true)); put(trim,a,b,c0-e,c1+e,H-0.03,H+W,true);
  const leaf=(x0,x1,z,g)=>{ put(trim,x0,x1,z-0.06,z+0.06,0.05,H-0.05,g); const w=x1-x0, n=w>1.9?2:1, pw=(w-0.35*(n+1))/n;   // raised panels
    for(let i=0;i<n;i++) [[0.7,2.9],[3.4,6.1]].forEach(([y0,y1])=>{ const p0=x0+0.35+i*(pw+0.35); put(trim,p0,p0+pw,z-0.095,z+0.095,y0,y1,g); }); };
  if(kind==='door'){ leaf(a+0.05,b-0.05,mid,ghost); [mid-0.17,mid+0.17].forEach(z=>put(M.knob,b-0.42,b-0.26,z-0.08,z+0.08,3.0,3.16,true)); }
  if(kind==='slide'){ const m=(a+b)/2; leaf(a+0.03,m+0.1,mid-0.08,ghost); leaf(m-0.1,b-0.03,mid+0.08,ghost); } }
// casing around the inside of an outside window
function windows(F,H,trim,sill,uMax,vMax){ H.openings.forEach(o=>{ if(o.kind!=='window') return; const u0=o.a[0],u1=o.b[0],v0=o.a[1],v1=o.b[1], W=0.27, d=0.07;
  if(u1-u0>v1-v0){ const f=v0<1?0.47:vMax-0.48-d, z0=f, z1=f+d; [[u0-W,u0],[u1,u1+W]].forEach(([a,b])=>F.put(trim,a,b,z0,z1,sill,6.8+W,true)); F.put(trim,u0,u1,z0,z1,6.8,6.8+W,true); F.put(trim,u0-W-0.08,u1+W+0.08,v0<1?0.42:vMax-0.64,v0<1?0.66:vMax-0.42,sill-0.1,sill,true); F.put(trim,u0-W,u1+W,z0,z1,sill-0.38,sill-0.1,true); const n=Math.max(1,Math.round((u1-u0)/3.3)), c=v0<1?0.31:vMax-0.32; for(let i=1;i<n;i++){ const x=u0+(u1-u0)*i/n; F.put(trim,x-0.19,x+0.19,c-0.03,c+0.03,sill,6.8,true); } F.put(trim,u0,u1,c-0.03,c+0.03,(sill+6.8)/2-0.09,(sill+6.8)/2+0.09,true); }
  else { const f=u0<1?0.47:uMax-0.48-d, x0=f, x1=f+d; [[v0-W,v0],[v1,v1+W]].forEach(([a,b])=>F.put(trim,x0,x1,a,b,sill,6.8+W,true)); F.put(trim,x0,x1,v0,v1,6.8,6.8+W,true); F.put(trim,u0<1?0.42:uMax-0.64,u0<1?0.66:uMax-0.42,v0-W-0.08,v1+W+0.08,sill-0.1,sill,true); F.put(trim,x0,x1,v0-W,v1+W,sill-0.38,sill-0.1,true); const n=Math.max(1,Math.round((v1-v0)/3.3)), c=u0<1?0.31:uMax-0.32; for(let i=1;i<n;i++){ const x=v0+(v1-v0)*i/n; F.put(trim,c-0.03,c+0.03,x-0.19,x+0.19,sill,6.8,true); } F.put(trim,c-0.03,c+0.03,v0,v1,(sill+6.8)/2-0.09,(sill+6.8)/2+0.09,true); } }); }

// ---------- 1st floor ----------
const Y=0.035, YT=0.055;
F1.flat(M.wood,0.2,37.9,0.2,24.1,Y);
F1.flat(M.tile,0.2,15.75,0.2,12.14,YT); F1.flat(M.tile,15.75,23.7,0.2,12.14,YT);        // kitchen, then the bathroom and the hall to the basement door
F1.flat(M.tile,17.1,23.68,20.3,24.1,YT);                                                   // inside the front door, as wide as the staircase
F1.flat(M.board,-15.9,0,-2.8,12.4,Y);
F1.put(M.white,8.89,12.28,12.1,12.2,0.03,0.085,true); F1.put(M.white,23.62,23.74,8.95,12.0,0.03,0.085,true);   // thresholds where tile meets wood
// ceiling, with the stair opening left out
[[0.1,20.42,0.1,24.2],[23.42,37.95,0.1,24.2],[20.42,23.42,0.1,12.2],[20.42,23.42,20.05,24.2]].forEach(r=>F1.flat(M.ceil,...r,7.97,true));
doorway(F1,wallMat1,M.white,'u',8.889,12.275,12.011,12.275,'open');            // kitchen to dining
doorway(F1,wallMat1,M.white,'u',13.704,19.259,12.011,12.275,'slide');          // hall closet
doorway(F1,wallMat1,M.white,'u',20.529,23.333,12.011,12.275,'door',true);      // basement door
doorway(F1,wallMat1,M.white,'v',8.942,12.011,23.545,23.81,'open');             // hall to living room
doorway(F1,wallMat1,M.white,'u',19.048,21.376,8.624,8.942,'open');             // bathroom
doorway(F1,wallMat1,M.white,'v',5.979,8.519,18.307,18.571,'slide');            // linen closet
doorway(F1,wallMat1,M.white,'u',12.857,16.667,16.772,17.037,'slide');          // dining closet
F1.put(M.white,19.08,19.2,6.35,8.6,0.05,6.75,true);                             // bathroom door, standing open
windows(F1,RP.HS.fp1,M.white,3,38.04,24.34);
// sliding door to the porch: one glass panel fixed, one open
{ const u0=0.16,u1=0.36; [[3.97,4.15],[6.95,7.13],[9.93,10.1]].forEach(([a,b])=>F1.put(M.white,u0,u1,a,b,0,6.8,true)); F1.put(M.white,u0,u1,3.97,7.1,0.03,0.3,true); F1.put(M.white,u0,u1,3.97,10.1,6.62,6.82,true); F1.put(M.glass,0.24,0.28,4.1,7.0,0.3,6.65,true); }

// kitchen, laid out as drawn on the floor plan
{ const p=F1.put, B=0.476, Yc=2.9, K=0.3, D=2.42, E=15.608;
  // base cabinets along the back wall and down the east side, with a dark toe kick
  const base=(u0,u1,v0,v1)=>p(M.cab,u0,u1,v0,v1,K,Yc);
  p(M.toe,3.98,15.5,B,D-0.25,0.05,K); p(M.toe,13.8,E,2.4,2.96,0.05,K); p(M.toe,13.8,E,5.55,8.6,0.05,K);
  base(3.98,5.19,B,D-0.06); base(7.2,E,B,D-0.06); base(13.62,E,D-0.06,2.96); base(13.62,E,5.52,8.6);
  // counters, cut around the sink
  p(M.top,3.95,7.9,B,D+0.04,Yc,Yc+0.13); p(M.top,10.1,E,B,D+0.04,Yc,Yc+0.13); p(M.top,7.9,10.1,B,0.75,Yc,Yc+0.13); p(M.top,7.9,10.1,2.15,D+0.04,Yc,Yc+0.13);
  p(M.top,13.5,E,D+0.04,2.96,Yc,Yc+0.13); p(M.top,13.5,E,5.52,8.66,Yc,Yc+0.13);
  p(M.top,3.95,7.35,B,B+0.06,Yc+0.13,Yc+0.45); p(M.top,11,E,B,B+0.06,Yc+0.13,Yc+0.45); p(M.top,E-0.06,E,B,8.6,Yc+0.13,Yc+0.45);
  // two bowl sink under the window, white enamel (Kohler Lakefield)
  [[7.95,8.95],[9.05,10.05]].forEach(([a,b])=>{ p(M.por,a,b,0.75,2.15,Yc-0.55,Yc-0.5); p(M.por,a,a+0.04,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,b-0.04,b,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,a,b,0.75,0.79,Yc-0.5,Yc+0.12); p(M.por,a,b,2.11,2.15,Yc-0.5,Yc+0.12); });
  p(M.por,8.95,9.05,0.75,2.15,Yc-0.1,Yc+0.12); p(M.steel,8.96,9.04,0.56,0.64,Yc+0.13,Yc+1.0); p(M.steel,8.96,9.04,0.56,1.25,Yc+0.95,Yc+1.02);
  // doors and drawers: a raised frame per door
  const front=(ax,a,b,c,y0,y1,s)=>{ const q=(m,x0,x1,o0,o1,yy0,yy1)=>{ const z0=c+s*o0, z1=c+s*o1; ax==='u'?p(m,x0,x1,Math.min(z0,z1),Math.max(z0,z1),yy0,yy1,true):p(m,Math.min(z0,z1),Math.max(z0,z1),x0,x1,yy0,yy1,true); };
    const g=0.03, f=0.2; q(M.cab,a+g,b-g,0,0.05,y0,y1); if(y1-y0>0.9){ q(M.white,a+g,a+f,0.05,0.085,y0,y1); q(M.white,b-f,b-g,0.05,0.085,y0,y1); q(M.white,a+f,b-f,0.05,0.085,y1-0.18,y1); q(M.white,a+f,b-f,0.05,0.085,y0,y0+0.18); q(M.knob,b-0.15,b-0.09,0.085,0.15,y1>4?y0+0.15:y1-0.6,y1>4?y0+0.6:y1-0.15); }
    else { q(M.white,a+g,b-g,0.05,0.075,y0,y1); q(M.knob,(a+b)/2-0.2,(a+b)/2+0.2,0.075,0.14,(y0+y1)/2-0.03,(y0+y1)/2+0.03); } };
  const run=(ax,a,b,c,s)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++){ const x0=a+(b-a)*i/n, x1=a+(b-a)*(i+1)/n; front(ax,x0,x1,c,K+0.05,2.2,s); front(ax,x0,x1,c,2.26,Yc-0.05,s); } };
  run('u',3.98,5.19,D-0.06,1); run('u',7.22,13.5,D-0.06,1); run('v',5.55,8.58,13.62,-1);
  // uppers from the dashed lines on the plan, kept clear of the window
  const up=(u0,u1,v0,v1,y0)=>p(M.cab,u0,u1,v0,v1,y0,7.1); up(3.98,6.95,B,1.5,4.5); up(11.35,E,B,1.5,4.5); up(14.58,E,1.5,2.96,4.5); up(14.58,E,2.96,5.52,5.9); up(14.58,E,5.52,8.6,4.5); up(0.62,3.95,B,1.5,6.1);
  const ups=(ax,a,b,c,s,y0)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++) front(ax,a+(b-a)*i/n,a+(b-a)*(i+1)/n,c,y0+0.04,7.06,s); };
  ups('u',3.98,6.95,1.5,1,4.5); ups('u',11.35,14.5,1.5,1,4.5); ups('v',5.55,8.58,14.58,-1,4.5); ups('v',2.98,5.5,14.58,-1,5.9); ups('u',0.62,3.95,1.5,1,6.1);
  // fridge, dishwasher and gas range (in the inspection report; finishes are a guess)
  p(M.steel,0.66,3.9,0.6,2.95,0.1,5.75); p(M.black,0.7,3.86,2.95,2.99,0.1,0.2,true); p(M.steel,0.68,3.88,2.98,3.12,0.25,3.95); p(M.steel,0.68,3.88,2.98,3.12,4.0,5.72); p(M.knob,3.55,3.65,3.12,3.24,1.9,3.7,true); p(M.knob,3.55,3.65,3.12,3.24,4.2,5.3,true);
  p(M.steel,5.22,7.17,0.6,2.45,0.3,2.86); p(M.black,5.22,7.17,2.45,2.47,2.5,2.84,true); p(M.knob,5.45,6.95,2.45,2.57,2.34,2.42,true); p(M.toe,5.22,7.17,0.6,2.2,0.05,0.3);
  p(M.steel,13.45,E,2.99,5.49,0.1,3.0); p(M.black,13.55,E-0.1,3.05,5.43,3.0,3.04); p(M.black,13.42,13.45,3.3,5.18,1.0,2.1,true); p(M.knob,13.32,13.42,3.2,5.28,2.3,2.38,true); p(M.steel,E-0.2,E,2.99,5.49,3.0,3.6);
  [[14.05,3.65],[14.05,4.83],[14.95,3.65],[14.95,4.83]].forEach(([u,v])=>{ p(M.black,u-0.34,u+0.34,v-0.03,v+0.03,3.04,3.11); p(M.black,u-0.03,u+0.03,v-0.34,v+0.34,3.04,3.11); });
  [3.35,3.8,4.24,4.68,5.13].forEach(v=>p(M.black,13.36,13.45,v-0.07,v+0.07,2.62,2.76,true));
  // over the range microwave (Frigidaire Gallery, replaced the hood 12/25/26): 30 x 16 1/2 x 15 in., door hinged left, keypad right; finish is a guess
  { const f=E-1.25, y0=4.5, y1=5.88; p(M.steel,f,E,2.99,5.49,y0,y1); p(M.steel,f-0.06,f,3.0,4.86,y0+0.03,y1-0.13,true); p(M.black,f-0.075,f-0.06,3.14,4.6,y0+0.15,y1-0.25,true);
    p(M.black,f-0.06,f,4.88,5.48,y0+0.03,y1-0.13,true); p(M.knob,f-0.2,f-0.14,4.68,4.76,y0+0.14,y1-0.24,true); [y0+0.18,y1-0.34].forEach(y=>p(M.knob,f-0.15,f-0.06,4.69,4.75,y,y+0.06,true));
    p(M.steel,f-0.066,f-0.06,4.98,5.38,y1-0.36,y1-0.24,true); for(let i=0;i<4;i++) for(let j=0;j<3;j++) p(M.knob,f-0.066,f-0.06,5.0+j*0.13,5.09+j*0.13,y0+0.16+i*0.17,y0+0.25+i*0.17,true);
    for(let i=0;i<3;i++) p(M.black,f-0.01,f,3.1,5.38,y1-0.1+i*0.03,y1-0.085+i*0.03,true); } }
// bathroom fixtures from the plan
function toilet(F,u0,u1,v0,v1,back){ const m=(v0+v1)/2, n=back>0; F.put(M.por,n?u1-0.65:u0,n?u1:u0+0.65,v0,v1,1.25,2.45); F.put(M.por,n?u0+0.55:u0+0.6,n?u1-0.6:u1-0.55,m-0.4,m+0.4,0.05,1.2); F.put(M.por,n?u0:u0+0.6,n?u1-0.6:u1,m-0.62,m+0.62,1.15,1.38); }
{ const p=F1.put; [[15.9,16.15,0.5,5.42],[18.2,18.45,0.5,5.42],[16.15,18.2,0.5,0.8],[16.15,18.2,5.1,5.42]].forEach(r=>p(M.por,...r,0.05,1.65)); p(M.por,16.15,18.2,0.8,5.1,0.05,0.45);
  p(M.steel,17.1,17.25,0.5,0.95,2.1,2.25,true); p(M.steel,17.12,17.23,0.48,0.85,6.3,6.42,true); p(M.steel,17,17.35,0.75,1.05,6.1,6.3,true);
  toilet(F1,21.15,23.5,1.45,2.75,1);
  p(M.cab,21.65,23.53,3.35,8.55,0.3,2.7); p(M.toe,21.85,23.53,3.35,8.55,0.05,0.3); p(M.por,21.55,23.53,3.3,8.6,2.7,2.83); p(M.knob,22.1,23.1,4.1,5.2,2.83,2.85); p(M.steel,23.2,23.28,4.6,4.7,2.83,3.5); p(M.steel,22.85,23.28,4.6,4.7,3.42,3.5);
  p(M.steel,23.49,23.53,3.6,7.9,3.6,6.4,true); }
// fireplace: brick face with a firebox where the plan shows the hearth
{ const p=F1.put, x0=37.3, x1=38.2; p(M.brick,x0,x1,9.65,10.7,0.05,7.97); p(M.brick,x0,x1,13.7,14.95,0.05,7.97); p(M.brick,x0,x1,10.7,13.7,2.6,7.97); p(M.black,37.95,38.2,10.7,13.7,0.05,2.6); p(M.stone,36.2,37.4,9.65,14.95,0.05,0.12); p(M.white,36.85,x0,9.45,15.15,4.3,4.6); p(M.black,37.32,38.0,10.72,13.68,0.05,0.1); }
// stairs up from the front entry: 4 steps, a landing, 6 more. You still ride them the way you did: walk in and you are upstairs.
{ const p=F1.put, R=0.75, tread=(u0,u1,v0,v1,y)=>{ p(M.white,u0,u1,v0,v1,0.05,y-0.1,true); p(M.wood,u0-0.07,u1+0.04,v0-0.02,v1+0.07,y-0.1,y,true); };
  for(let i=0;i<4;i++) tread(17.12+0.8*i,17.92+0.8*i,17.06,20.2,R*(i+1));
  tread(20.32,23.52,17.1,20.2,R*5);
  for(let j=1;j<=6;j++){ const v1=17.1-0.84*(j-1), v0=v1-0.84, y=R*(5+j); p(M.white,20.45,23.5,v0,v1,y-R-0.1,y-0.1,true); p(M.wood,20.45,23.5,v0,v1+0.08,y-0.1,y,true); }
  // railing on the open side
  const post=(u,y0,y1)=>p(M.white,u-0.15,u+0.15,19.98,20.28,y0,y1,true); post(17.3,0.05,4.0); post(20.5,3.75,7.0); post(23.3,3.75,7.0);
  for(let i=0;i<4;i++) for(const k of [0.25,0.75]){ const u=17.12+0.8*(i+k); if(u<17.6) continue; p(M.white,u-0.05,u+0.05,20.08,20.18,R*(i+1),3.0+(u-17.3)*0.9375+0.05,true); }
  F1.beam(M.wood,[17.3,3.15,20.13],[20.5,6.15,20.13],0.17,0.2);
  for(let u=20.95;u<23.2;u+=0.42) p(M.white,u-0.05,u+0.05,20.08,20.18,3.75,6.6,true); p(M.wood,20.5,23.4,20.03,20.23,6.6,6.75,true); }

// ---------- 2nd floor ----------
[[0.2,2.4,2.9,21.1],[2.4,20.45,0.2,21.1],[23.42,35.6,0.2,21.1],[35.6,37.8,2.9,21.1],[20.45,23.42,0.2,12.1]].forEach(r=>F2.flat(M.wood,...r,Y));
F2.flat(M.marble,23.85,27.8,0.2,8.3,YT); F2.put(M.steel,27.74,27.86,0.72,3.02,0.03,0.075,true);   // bathroom, with a metal strip where it meets the wood
[[0.2,2.6,2.9,21.1],[2.6,35.4,0.2,21.1],[35.4,37.8,2.9,21.1]].forEach(r=>F2.flat(M.ceil,...r,7.3,true));
doorway(F2,wall2,M.white,'u',15.0,17.662,8.201,8.525,'open');
doorway(F2,wall2,M.white,'u',14.784,17.41,11.763,12.05,'open');
doorway(F2,wall2,M.white,'u',18.129,19.928,11.763,12.05,'door');
doorway(F2,wall2,M.white,'v',8.669,11.439,25.827,26.115,'open');
doorway(F2,wall2,M.white,'v',0.719,3.022,27.662,27.95,'open');
doorway(F2,wall2,M.white,'v',2.086,7.302,20.863,21.151,'slide');
doorway(F2,wall2,M.white,'v',14.964,20.18,17.626,17.95,'slide');
doorway(F2,wall2,M.white,'v',14.029,19.245,25.396,25.719,'slide');
windows(F2,RP.HS.fp2,M.white,2.6,37.95,21.22);
toilet(F2,24.02,26.3,0.85,2.1,-1);
{ const p=F2.put; p(M.cab,24.02,25.85,2.7,4.6,0.05,2.65); p(M.por,24.0,25.95,2.62,4.68,2.65,2.78); p(M.knob,24.5,25.5,3.1,4.2,2.78,2.8); p(M.steel,24.15,24.23,3.6,3.7,2.78,3.4); p(M.steel,24.15,24.6,3.6,3.7,3.33,3.4); p(M.steel,24.01,24.04,2.8,4.5,3.5,6.0,true);
  p(M.por,24.84,27.64,5.3,8.18,0.05,0.4); p(M.glass,24.84,27.64,5.3,5.36,0.4,6.6,true); p(M.steel,24.84,27.64,5.27,5.39,6.55,6.65,true); p(M.steel,24.84,25.3,6.7,6.8,6.2,6.3,true); }
// the sill on top of the foundation, so no daylight shows between the basement wall and the floor above
[[0.03,38,0.03,0.72],[0.03,38,23.62,24.3],[0.03,0.72,0.72,23.62],[37.32,38,0.72,23.62]].forEach(r=>F1.put(M.white,...r,-1.1,-0.88,true));
F1.build(); F2.build();

// ---------- room names on the floor, for the views from above ----------
const names=[]; function name(F,t,u,v,w){ const c=document.createElement('canvas'); c.width=512; c.height=96; const g=c.getContext('2d'); g.font='600 52px Archivo, system-ui, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#2a2018'; g.fillText(t,256,50);
  const x=new THREE.CanvasTexture(c); x.encoding=THREE.sRGBEncoding; x.anisotropy=4; const geo=new THREE.PlaneGeometry(w,w*96/512); geo.rotateX(-Math.PI/2); const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:x,transparent:true,opacity:0.72,depthWrite:false})); o.position.set(u,0.09,v); o.raycast=()=>{}; o.userData.noEdge=true; o.renderOrder=2; F.G.add(o); names.push(o); }
name(F1,'Kitchen',7.6,7.6,8); name(F1,'Dining',7.6,18.3,8); name(F1,'Living room',30.6,12.2,10); name(F1,'Bath',20.1,3.4,3.6); name(F1,'Porch',-8,4.8,8);
name(F2,'Back bedroom',9,6.6,10); name(F2,'Front bedroom',8.6,16.4,10); name(F2,'Primary bedroom',31.8,11,10); name(F2,'Hall',19.6,10.2,5);
// walking: no names underfoot and no drafting lines on the walls
RPX.onFrame(()=>{ const w=RP.WALKING, open=!w&&(!RP.roof.visible||RP.f2.position.y>9.5); if(open!==names.open){ names.open=open; names.forEach(o=>{ o.visible=open; }); }
  if(w===names.w) return; names.w=w; RP.interior.edges.forEach(m=>{ m.visible=!w; }); if(window.__techEdge) window.__techEdge.visible=!w; });
window.RPInterior={F1,F2,M};
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});

})();
