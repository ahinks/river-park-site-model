/* ===== x/interior.js ===== */
;(function(){
/* 12/24/26 Inside the house: finished, empty rooms ready for furniture.
   From Hinksy: wood floors in every room; tile in the kitchen that runs through the hall into the bathroom and up to the basement
   door, stopping at the dining and living rooms; a small tile patch inside the front door, as wide as the staircase;
   polished marble look vinyl in the upstairs bathroom.
   From the listing floor plan: kitchen layout, bathroom fixtures, stairs, doors and closets, at their drawn spots and sizes.
   From photos (inspection report 10/2026, Hinksy's 12/10/26 photos, the listing), 12/25/26: honey oak kitchen with speckled laminate, the
   range, gray white tile with dark grout, stained six panel doors and trim, louvered closets, hall, living room, primary bedroom, stair
   hall and bathroom wall colors, the downstairs bath's wainscot and wallpaper, ceiling beams, fireplace and stained stairs.
   Estimates: dining room and the two smaller bedrooms' walls (taken as off white), where the baseboard heaters run, trim widths, fridge,
   dishwasher and microwave finish, louvers on the closets not in a photo.
   To furnish a room, add boxes to F1 or F2 below with put(). Coordinates are house feet: u north, v toward the road, y up. */
RPX.ready(RP=>{
const THREE=RP.THREE, X=window.__T3, NIGHT=X&&X.U?X.U.night:{value:0}, {wallMat1,wallMat2,wall2}=RP.interior;

// ---------- light ----------
// The page has one sun and one sky and no lamps, so indoor surfaces get a little bounce light: daylight by day, lamps at night.
const uFill={value:new THREE.Color()}, DAY=new THREE.Color(0.40,0.395,0.38), LAMP=new THREE.Color(0.80,0.62,0.42); let lastN=-1;
RPX.onFrame(()=>{ const k=Math.min(1,NIGHT.value/0.6); if(Math.abs(k-lastN)<0.01) return; lastN=k; uFill.value.copy(DAY).lerp(LAMP,k); });
uFill.value.copy(DAY);
function patch(m,tag,frag,shine=''){ const prev=m.onBeforeCompile, pk=m.customProgramCacheKey;
  m.onBeforeCompile=(sh,r)=>{ if(prev&&prev!==THREE.Material.prototype.onBeforeCompile) prev.call(m,sh,r); Object.assign(sh.uniforms,{uFill,uInv1,uInv2,uRC,uPaper});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIW=(modelMatrix*vec4(transformed,1.0)).xyz; vIN=mat3(modelMatrix)*normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vIW,vIN; uniform vec3 uFill; uniform mat4 uInv1,uInv2; uniform vec3 uRC[8]; uniform sampler2D uPaper; float fillK=1.0;');
    if(frag) f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+frag);
    const add='outgoingLight+=diffuseColor.rgb*uFill*fillK;\n', end=/#include <opaque_fragment>|gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);/;
    sh.fragmentShader=f.replace(end,s=>add+shine+s); };
  const own=pk&&pk!==THREE.Material.prototype.customProgramCacheKey?pk.bind(m):null;
  m.customProgramCacheKey=()=>(own?own():'')+'|in'+tag; m.needsUpdate=true; return m; }
const uInv1={value:new THREE.Matrix4()}, uInv2={value:new THREE.Matrix4()};
RPX.onFrame(()=>{ uInv1.value.copy(RP.f1.matrixWorld).invert(); uInv2.value.copy(RP.f2.matrixWorld).invert(); });

// ---------- textures, drawn here so nothing extra has to load ----------
function canvasTex(px,ft,draw){ const c=document.createElement('canvas'); c.width=c.height=px; draw(c.getContext('2d'),px); const t=new THREE.CanvasTexture(c);
  t.encoding=THREE.sRGBEncoding; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(1/ft,1/ft); t.anisotropy=Math.min(8,RP.renderer.capabilities.getMaxAnisotropy()); return t; }
let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
// 2 1/4 in. oak strips, 32 to a 6 ft tile
const woodTex=canvasTex(1024,6,(g,S)=>{ const n=32, h=S/n;
  for(let r=0;r<n;r++){ let x=-rnd()*S*0.5; const x0=x, joints=[]; while(x<S){ joints.push(x); x+=S*(0.32+rnd()*0.4); }
    joints.forEach((a,i)=>{ const b=i+1<joints.length?joints[i+1]:S+x0, l=46+rnd()*12, hu=24+rnd()*7, y=r*h;
      const plank=ox=>{ g.save(); g.beginPath(); g.rect(a+ox,y,b-a,h); g.clip(); g.fillStyle=`hsl(${hu} 50% ${l}%)`; g.fillRect(a+ox,y,b-a,h);
        for(let k=0;k<9;k++){ const yy=y+gr[k]*h; g.strokeStyle=`hsl(${hu-4} 46% ${l-9-ga[k]*8}% / ${0.18+ga[k]*0.3})`; g.lineWidth=0.6+ga[k]*1.6; g.beginPath(); g.moveTo(a+ox,yy); g.bezierCurveTo(a+ox+(b-a)*0.3,yy+(ga[k]-0.5)*8,a+ox+(b-a)*0.7,yy-(ga[k]-0.5)*8,b+ox,yy); g.stroke(); }
        g.fillStyle='rgb(50 28 12 / .55)'; g.fillRect(a+ox,y,1.4,h); g.restore(); };
      const gr=[], ga=[]; for(let k=0;k<9;k++){ gr.push(rnd()); ga.push(rnd()); } plank(0); if(a<0) plank(S); if(b>S) plank(-S); });
    g.fillStyle='rgb(50 28 12 / .5)'; g.fillRect(0,r*h,S,1.3); } });
// 12 in. tile, 4 to a side: gray white with dark brown grout
const tileTex=canvasTex(1024,4,(g,S)=>{ const n=4, h=S/n; g.fillStyle='#2e2723'; g.fillRect(0,0,S,S);
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const l=80+rnd()*4; g.fillStyle=`hsl(220 7% ${l}%)`; g.fillRect(i*h+3,j*h+3,h-6,h-6);
    g.save(); g.beginPath(); g.rect(i*h+3,j*h+3,h-6,h-6); g.clip();
    for(let k=0;k<26;k++){ const x=i*h+rnd()*h, y=j*h+rnd()*h, r=14+rnd()*52, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${210+rnd()*20} 6% ${l+(rnd()-0.6)*9}% / .3)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
    g.restore(); g.fillStyle='rgb(255 255 255 / .35)'; g.fillRect(i*h+3,j*h+3,h-6,2); g.fillRect(i*h+3,j*h+3,2,h-6); } });
const brickTex=canvasTex(512,2.667,(g,S)=>{ g.fillStyle='#a79c8f'; g.fillRect(0,0,S,S); const rows=12, h=S/rows, w=S/4;
  for(let r=0;r<rows;r++) for(let i=-1;i<4;i++){ const a=[rnd(),rnd()], x=i*w+(r%2)*w/2, d=ox=>{ g.fillStyle=a[1]<0.62?`hsl(${8+a[0]*8} ${34+a[1]*14}% ${32+a[0]*13}%)`:a[1]<0.86?`hsl(${18+a[0]*8} 26% ${50+a[0]*12}%)`:`hsl(${28+a[0]*8} 20% ${66+a[0]*9}%)`; g.fillRect(x+ox+2.5,r*h+2.5,w-5,h-5); }; if(i===-1&&!(r%2)) continue; if(i===-1) continue; d(0); if(x+w>S) d(-S); } });
const boardTex=canvasTex(512,2,(g,S)=>{ for(let i=0;i<4;i++){ const l=55+rnd()*4; g.fillStyle=`hsl(200 5% ${l}%)`; g.fillRect(0,i*S/4,S,S/4); g.fillStyle='rgb(30 34 36 / .7)'; g.fillRect(0,i*S/4,S,4); } });
// sheet vinyl printed as white marble, 8 ft to a side so the bathroom never shows a repeat
const marbleTex=canvasTex(1024,8,(g,S)=>{ g.fillStyle='#eeedea'; g.fillRect(0,0,S,S);
  for(let k=0;k<70;k++){ const x=rnd()*S, y=rnd()*S, r=50+rnd()*150, q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,`hsl(${210+rnd()*20} 5% ${rnd()<0.5?80:97}% / .28)`); q.addColorStop(1,'transparent'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
  // a vein wanders, thins out and sometimes forks; a wide faint pass under a thin dark one gives it depth
  const vein=(x,y,dir,len,w,a)=>{ let d=dir; for(let i=0;i<len;i++){ d+=(rnd()-0.5)*0.75+(dir-d)*0.14; const st=7+rnd()*9, nx=x+Math.cos(d)*st, ny=y+Math.sin(d)*st, f=1-i/len*0.75;
      [[9,0.07],[3.6,0.16],[1,0.6]].forEach(([m,o])=>{ g.strokeStyle=`rgb(98 102 110 / ${o*a*f})`; g.lineWidth=w*m*f*(0.7+rnd()*0.6); g.beginPath(); g.moveTo(x,y); g.lineTo(nx,ny); g.stroke(); });
      x=nx; y=ny; if(w>0.9&&rnd()<0.07) vein(x,y,d+(rnd()<0.5?-1:1)*(0.45+rnd()*0.5),len*0.4,w*0.55,a*0.8); } };
  g.lineCap='round'; for(let k=0;k<9;k++) vein(-60+rnd()*S*0.9,-40+k*S/8+rnd()*50,0.75+(rnd()-0.5)*0.35,95,1.1+rnd()*1.1,0.75); for(let k=0;k<22;k++) vein(rnd()*S,rnd()*S,0.75+(rnd()-0.5)*1.5,28,0.6,0.5); });

// wood grain for cabinets, doors and trim, running up the board: fine pores plus the wavy cathedral figure
function grain(hu,sa,li,amt){ return canvasTex(512,2,(g,S)=>{ g.fillStyle=`hsl(${hu} ${sa}% ${li}%)`; g.fillRect(0,0,S,S);
  for(let k=0;k<26;k++){ const x=rnd()*S, w=10+rnd()*40; g.fillStyle=`hsl(${hu-3+rnd()*6} ${sa}% ${li+(rnd()-0.5)*amt}% / .35)`; [0,-S,S].forEach(o=>g.fillRect(x+o,0,w,S)); }
  for(let k=0;k<150;k++){ const x=rnd()*S, a=2+rnd()*7, f=1+Math.floor(rnd()*2), ph=rnd()*6.28, dk=li-amt*(0.5+rnd()*0.7); g.strokeStyle=`hsl(${hu-5} ${sa+4}% ${dk}% / ${0.15+rnd()*0.35})`; g.lineWidth=0.5+rnd()*1.5;
    [0,-S,S].forEach(o=>{ g.beginPath(); for(let y=0;y<=S;y+=16){ const xx=x+o+a*Math.sin(y/S*6.2832*f+ph); y?g.lineTo(xx,y):g.moveTo(xx,y); } g.stroke(); }); } }); }
const oakTex=grain(28,50,44,15), stainTex=grain(18,40,31,10), stairTex=grain(16,46,32,9);
// louvered closet doors: a slat every 2 in. with its own shadow
const louvTex=canvasTex(256,1.333,(g,S)=>{ const n=8, h=S/n; for(let i=0;i<n;i++){ const q=g.createLinearGradient(0,i*h,0,(i+1)*h); q.addColorStop(0,'hsl(20 46% 37%)'); q.addColorStop(0.55,'hsl(18 46% 29%)'); q.addColorStop(0.8,'hsl(15 50% 15%)'); q.addColorStop(1,'hsl(15 50% 9%)'); g.fillStyle=q; g.fillRect(0,i*h,S,h+1); } });
// speckled laminate counter
const lamTex=canvasTex(512,1.5,(g,S)=>{ g.fillStyle='#d3cfc8'; g.fillRect(0,0,S,S); for(let k=0;k<15000;k++){ const v=rnd(); g.fillStyle=v<0.45?`rgb(120 113 104 / ${0.25+rnd()*0.4})`:v<0.6?'rgb(84 76 68 / .45)':'rgb(250 249 246 / .6)'; const w=0.8+rnd()*1.6; g.fillRect(rnd()*S,rnd()*S,w,w); } });
// downstairs bath wallpaper: cream with trailing magnolias
const paperTex=canvasTex(1024,2.5,(g,S)=>{ g.fillStyle='#ece4cf'; g.fillRect(0,0,S,S); const at=(x,y,d)=>{ [-S,0,S].forEach(a=>[-S,0,S].forEach(b=>{ if(x+a>-150&&x+a<S+150&&y+b>-150&&y+b<S+150){ g.save(); g.translate(x+a,y+b); d(); g.restore(); } })); };
  const petal=(an,l,w,c)=>{ g.save(); g.rotate(an); g.fillStyle=c; g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(l*0.35,-w,l*0.8,-w*0.8,l,0); g.bezierCurveTo(l*0.8,w*0.8,l*0.35,w,0,0); g.fill(); g.restore(); };
  for(let i=0;i<6;i++) for(let j=0;j<6;j++){ const x=(i+(j%2)*0.5+0.12+rnd()*0.3)*S/6, y=(j+0.2+rnd()*0.4)*S/6, t=rnd()*6.28, sd=[...Array(16)].map(rnd);
    at(x,y,()=>{ g.rotate(t); g.strokeStyle='rgb(110 104 78 / .7)'; g.lineWidth=3; g.beginPath(); g.moveTo(-95,14); g.quadraticCurveTo(-20,-22,88,8); g.stroke();
      for(let k=0;k<8;k++) petal(k*0.8+sd[k]*0.6,52+sd[k+8]*26,13+sd[k]*5,`hsl(${88+sd[k]*22} ${16+sd[k+8]*10}% ${34+sd[k]*17}% / .9)`);
      for(let k=0;k<5;k++) petal(k*1.257+sd[k],32+sd[k+4]*8,14,`hsl(${42+sd[k]*8} 52% ${76+sd[k+5]*10}%)`); g.fillStyle='#b99a4e'; g.beginPath(); g.arc(0,0,6,0,7); g.fill(); petal(2.5+sd[1],74,8,'hsl(330 12% 58% / .7)'); }); } });

// ---------- walls: each room's own color, baseboard and, in the downstairs bath, wainscot and wallpaper ----------
// uRC: 0 off white (living, dining, small bedrooms), 1 kitchen, 2 hall cream, 3 stained baseboard, 4 primary bedroom yellow, 5 upstairs bath yellow, 6 stair hall green, 7 white woodwork
const uRC={value:[0xeee9e2,0xefe9da,0xefe5c6,0x6e4630,0xefe4bd,0xecd98f,0xccd0b4,0xf4f2ea].map(c=>new THREE.Color(c))}, uPaper={value:paperTex};
// The outer third of an outside wall is siding, not paint: the walls are built in pieces, and a bright inside color there showed as cracks from the yard.
const WALL=(inv,rooms,front)=>`{ vec3 q=(${inv}*vec4(vIW,1.0)).xyz, nn=normalize(mat3(${inv})*vIN); if(q.x<0.3||q.x>37.68||q.z<0.3||q.z>${front}){ fillK=0.0; diffuseColor.rgb=uRC[7]; } else if(abs(nn.y)<0.5){ vec2 r=q.xz+nn.xz*0.25; float h=q.y, s=abs(nn.x)>0.5?q.z:q.x; vec3 c=uRC[0], bb=uRC[3]; bool wains=false;
  ${rooms}
  if(wains){ if(h<4.02){ float t=abs(fract(s/1.15)-0.5)*1.15; c=uRC[7]*(1.0-0.26*smoothstep(0.02,0.0,abs(t-0.13)))*(1.0-0.3*smoothstep(3.72,3.84,h)*step(h,3.84)); } else c=texture2D(uPaper,vec2(s,h)/2.5).rgb; bb=uRC[7]; }
  diffuseColor.rgb=c; if(h>-0.05&&h<0.46) diffuseColor.rgb=bb*mix(1.0,0.6,smoothstep(0.425,0.45,h))*mix(0.7,1.0,smoothstep(0.03,0.06,h)); } }`;
const R1=`if(r.y<12.14&&r.x<15.66) c=uRC[1]; else if(r.y<8.78&&r.x>15.66&&r.x<23.68) wains=true; else if(r.y<12.14&&r.x>15.66&&r.x<23.68) c=uRC[2];`;
const R2=`if(r.x>23.7&&r.x<27.8&&r.y<8.4) c=uRC[5]; else if(r.x>25.75) c=uRC[4]; else if(r.y>8.35&&r.y<11.95&&r.x>14.0) c=uRC[6];`;
patch(wallMat1,'w1',WALL('uInv1',R1,'24.04')); patch(wallMat2,'w2',WALL('uInv2',R2,'20.93')); patch(wall2,'w2c',WALL('uInv2',R2,'20.93'));

// ---------- materials ----------
const std=(tag,o)=>{ const m=patch(new THREE.MeshLambertMaterial(o),tag); m.userData.inside=true; return m; };
// the polish: follow the reflected sight line to the bathroom's back wall and show its window there, pale walls everywhere else
const POLISH=`{ vec3 q=(uInv2*vec4(vIW,1.0)).xyz, e=normalize((uInv2*vec4(vIW-cameraPosition,0.0)).xyz); vec3 rr=vec3(e.x,abs(e.y),e.z);
  float t=(0.45-q.z)/min(rr.z,-0.001); vec2 w=q.xy+rr.xy*t; float b=0.05+t*0.02;
  float win=step(rr.z,-0.001)*smoothstep(24.28-b,24.28+b,w.x)*smoothstep(26.83+b,26.83-b,w.x)*smoothstep(2.6-b,2.6+b,w.y)*smoothstep(6.8+b,6.8-b,w.y)*(1.0-0.5*smoothstep(0.1+b,0.1,abs(w.y-4.7)));
  float day=smoothstep(0.16,0.0,uFill.r-uFill.b), fr=0.17+0.6*pow(1.0-clamp(-e.y,0.0,1.0),4.0);
  outgoingLight=mix(outgoingLight,mix(uFill*1.5,mix(vec3(0.02,0.025,0.04),vec3(0.95,1.0,1.06),day),win),fr); }
`;
const M={marble:patch(new THREE.MeshLambertMaterial({map:marbleTex}),'mb','',POLISH),wood:std('wd',{map:woodTex}),tile:std('tl',{map:tileTex}),brick:std('bk',{map:brickTex}),board:std('bd',{map:boardTex}),ceil:std('p',{color:0xf6f3ec}),
  white:std('p',{color:0xf7f6f1}),cab:std('ok',{map:oakTex}),groove:std('p',{color:0x5b3414}),groove2:std('p',{color:0x3a2014}),stain:std('st',{map:stainTex}),stair:std('sr',{map:stairTex}),louv:std('lv',{map:louvTex}),lam:std('lm',{map:lamTex}),edge:std('p',{color:0xa9a79f}),shade:std('p',{color:0xe3dfd6}),brass:std('p',{color:0xb08d4a}),mirror:std('p',{color:0xd3dcde}),chrome:std('p',{color:0xd4d8da}),live:std('p',{color:0xeee9e2}),bed:std('p',{color:0xefe4bd}),lamp:std('p',{color:0xfff3da}),vinyl:new THREE.MeshLambertMaterial({color:0xf6f7f5}),toe:std('p',{color:0x3b3a37}),steel:std('p',{color:0xb9bdc0}),black:std('p',{color:0x1e2022}),
  knob:std('p',{color:0x8d8a84}),stone:std('p',{color:0x4d5356}),por:std('p',{color:0xfcfcfa}),glass:new THREE.MeshLambertMaterial({color:0xcfe3ea,transparent:true,opacity:0.22,depthWrite:false})};

// ---------- builder: boxes gather by material and become one mesh each, so the whole interior is a couple dozen draw calls ----------
function level(parent){ const G=new THREE.Group(); G.userData.interior=true; parent.add(G); const bags=new Map();
  const bag=(m,ghost)=>{ const k=m.uuid+(ghost?'g':''); if(!bags.has(k)) bags.set(k,{m,ghost,p:[],n:[],t:[]}); return bags.get(k); };
  return {G,
    // solid box; ghost: you can walk through it (doors you pass, stairs that move you to the next floor)
    put(m,u0,u1,v0,v1,y0,y1,ghost){ const g=new THREE.BoxGeometry(Math.abs(u1-u0),y1-y0,Math.abs(v1-v0)).toNonIndexed(), P=g.attributes.position, N=g.attributes.normal, b=bag(m,ghost), cu=(u0+u1)/2, cy=(y0+y1)/2, cv=(v0+v1)/2;
      for(let i=0;i<P.count;i++){ const x=P.getX(i)+cu, y=P.getY(i)+cy, z=P.getZ(i)+cv, nx=N.getX(i), ny=N.getY(i); b.p.push(x,y,z); b.n.push(nx,ny,N.getZ(i)); if(Math.abs(ny)>0.5) b.t.push(x,z); else if(Math.abs(nx)>0.5) b.t.push(z,y); else b.t.push(x,y); } g.dispose(); },
    // a round part (knobs, lamps, faucets): r0 at the bottom, r1 at the top, standing on y or lying along u or v
    round(m,u,y,v,r0,r1,h,ax,ghost=true){ const g=new THREE.CylinderGeometry(r1,r0,h,16).toNonIndexed(); if(ax==='u') g.rotateZ(Math.PI/2); if(ax==='v') g.rotateX(Math.PI/2); const P=g.attributes.position, N=g.attributes.normal, b=bag(m,ghost);
      for(let i=0;i<P.count;i++){ b.p.push(P.getX(i)+u,P.getY(i)+y,P.getZ(i)+v); b.n.push(N.getX(i),N.getY(i),N.getZ(i)); b.t.push(P.getX(i)+P.getZ(i),P.getY(i)); } g.dispose(); },
    // flat finish facing up (floor) or down (ceiling, so it never hides a room from above). Not solid: the slabs carry you.
    flat(m,u0,u1,v0,v1,y,down){ const g=new THREE.PlaneGeometry(u1-u0,v1-v0); g.rotateX(down?Math.PI/2:-Math.PI/2); g.translate((u0+u1)/2,y,(v0+v1)/2);
      const P=g.attributes.position, T=g.attributes.uv; for(let i=0;i<P.count;i++) T.setXY(i,P.getX(i),P.getZ(i)); const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.userData.noEdge=true; G.add(o); return o; },
    // a handrail: a box stretched from a to b, each [u,y,v]
    beam(m,a,b,h,w){ const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), g=new THREE.BoxGeometry(d.length(),h,w), o=new THREE.Mesh(g,m); o.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),d.clone().normalize()); o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); o.castShadow=o.receiveShadow=true; o.userData.noEdge=o.userData.noWalk=true; o.raycast=()=>{}; G.add(o); },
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
  const leaf=(x0,x1,z,g)=>{ put(trim,x0,x1,z-0.06,z+0.06,0.05,H-0.05,g); const w=x1-x0, n=w>1.9?2:1, pw=(w-0.35*(n+1))/n;   // six panels: a dark groove around each raised field
    for(let i=0;i<n;i++) [[0.75,2.75],[3.35,5.45],[5.8,6.4]].forEach(([y0,y1])=>{ const p0=x0+0.35+i*(pw+0.35); put(M.groove2,p0-0.03,p0+pw+0.03,z-0.064,z+0.064,y0-0.03,y1+0.03,true); put(trim,p0+0.03,p0+pw-0.03,z-0.085,z+0.085,y0+0.03,y1-0.03,g); }); };
  const louver=(x0,x1,z,g)=>{ put(trim,x0,x1,z-0.05,z+0.05,0.05,H-0.05,g); [[0.65,2.75],[3.15,6.3]].forEach(([y0,y1])=>put(M.louv,x0+0.32,x1-0.32,z-0.054,z+0.054,y0,y1,true)); };
  const knob=(m,x,z,rr,h)=>ax==='u'?F.round(m,x,3.05,z,rr,rr,h,'v'):F.round(m,z,3.05,x,rr,rr,h,'u');
  if(kind==='door'){ leaf(a+0.05,b-0.05,mid,ghost); knob(M.black,b-0.34,mid,0.1,0.44); knob(M.black,b-0.34,mid,0.14,0.15); }
  if(kind==='slide'){ const m=(a+b)/2; louver(a+0.03,m+0.1,mid-0.07,ghost); louver(m-0.1,b-0.03,mid+0.07,ghost); [a+0.2,b-0.2].forEach((x,i)=>knob(M.por,x,mid+(i?0.07:-0.07),0.07,0.16)); } }
// an outside window from inside: stained casing and stool (oak in the kitchen, white in the bathrooms), white vinyl double hung sashes with
// 3 by 2 grids in each sash, the same grids on the outside, and a baseboard heater below where the room has one
function windows(F,H,sill,uMax,vMax,trimOf,heat){ H.openings.forEach(o=>{ if(o.kind!=='window') return; const au=o.b[0]-o.a[0]>o.b[1]-o.a[1], trim=trimOf(o), W=0.27, d=0.07, T=6.8, a=o.a[au?0:1], b=o.b[au?0:1], low=(au?o.a[1]:o.a[0])<1, max=au?vMax:uMax;
  const q=(m,x0,x1,z0,z1,y0,y1)=>{ const c0=low?z0:max-z1, c1=low?z1:max-z0; au?F.put(m,x0,x1,c0,c1,y0,y1,true):F.put(m,c0,c1,x0,x1,y0,y1,true); };   // z runs from the outside face inward
  [[a-W,a],[b,b+W]].forEach(([x0,x1])=>q(trim,x0,x1,0.47,0.47+d,sill,T+W)); q(trim,a,b,0.47,0.47+d,T,T+W); q(trim,a-W-0.08,b+W+0.08,0.42,0.66,sill-0.1,sill); q(trim,a-W,b+W,0.47,0.47+d,sill-0.38,sill-0.1);
  const n=Math.max(1,Math.round((b-a)/3.3)), my=(sill+T)/2; for(let i=1;i<n;i++){ const x=a+(b-a)*i/n; q(M.white,x-0.19,x+0.19,0.27,0.34,sill,T); }
  q(M.white,a,b,0.27,0.34,my-0.09,my+0.09); q(M.white,a,b,0.27,0.34,sill,sill+0.12); q(M.white,a,b,0.27,0.34,T-0.12,T);
  for(let i=0;i<n;i++){ const x0=a+(b-a)*i/n+(i?0.19:0), x1=a+(b-a)*(i+1)/n-(i<n-1?0.19:0); q(M.white,x0,x0+0.11,0.27,0.34,sill,T); q(M.white,x1-0.11,x1,0.27,0.34,sill,T);
    [[M.white,0.285,0.315],[M.vinyl,0.13,0.17]].forEach(([m,z0,z1])=>{ for(let k=1;k<3;k++){ const x=x0+(x1-x0)*k/3; q(m,x-0.035,x+0.035,z0,z1,sill,T); } [(sill+my)/2,(my+T)/2].forEach(y=>q(m,x0,x1,z0,z1,y-0.035,y+0.035)); }); }
  if(heat(o)){ q(M.white,a-0.9,b+0.9,0.47,0.7,0.12,0.68); q(M.toe,a-0.85,b+0.85,0.7,0.705,0.56,0.6); q(M.toe,a-0.85,b+0.85,0.48,0.66,0.05,0.12); } }); }

// ---------- 1st floor ----------
const Y=0.035, YT=0.055;
F1.flat(M.wood,0.2,37.9,0.2,24.1,Y);
F1.flat(M.tile,0.2,15.75,0.2,12.14,YT); F1.flat(M.tile,15.75,23.7,0.2,12.14,YT);        // kitchen, then the bathroom and the hall to the basement door
F1.flat(M.tile,17.1,23.68,20.3,24.1,YT);                                                   // inside the front door, as wide as the staircase
F1.flat(M.board,-15.9,0,-2.8,12.4,Y);
F1.put(M.stair,8.89,12.28,12.1,12.2,0.03,0.085,true); F1.put(M.stair,23.62,23.74,8.95,12.0,0.03,0.085,true);   // thresholds where tile meets wood
// ceiling, with the stair opening left out
[[0.1,20.42,0.1,24.2],[23.42,37.95,0.1,24.2],[20.42,23.42,0.1,12.2],[20.42,23.42,20.05,24.2]].forEach(r=>F1.flat(M.ceil,...r,7.97,true));
doorway(F1,wallMat1,M.stain,'u',8.889,12.275,12.011,12.275,'open');            // kitchen to dining
doorway(F1,wallMat1,M.stain,'u',13.704,19.259,12.011,12.275,'slide');          // hall closet
doorway(F1,wallMat1,M.stain,'u',20.529,23.333,12.011,12.275,'door',true);      // basement door
doorway(F1,wallMat1,M.stain,'v',8.942,12.011,23.545,23.81,'open');             // hall to living room
doorway(F1,wallMat1,M.stain,'u',19.048,21.376,8.624,8.942,'open');             // bathroom
doorway(F1,wallMat1,M.stain,'v',5.979,8.519,18.307,18.571,'slide');            // linen closet
doorway(F1,wallMat1,M.stain,'u',12.857,16.667,16.772,17.037,'slide');          // dining closet
F1.put(M.stain,19.08,19.2,6.35,8.6,0.05,6.75,true);                             // bathroom door, standing open
const kitchenWin=o=>o.a[1]<1&&o.a[0]<15, bathWin=o=>o.a[1]<1&&o.a[0]>15&&o.a[0]<23;
windows(F1,RP.HS.fp1,3,38.04,24.34,o=>kitchenWin(o)?M.cab:bathWin(o)?M.white:M.stain,o=>!kitchenWin(o));
// sliding door to the porch: one glass panel fixed, one open
{ const u0=0.16,u1=0.36; [[3.97,4.15],[6.95,7.13],[9.93,10.1]].forEach(([a,b])=>F1.put(M.white,u0,u1,a,b,0,6.8,true)); F1.put(M.white,u0,u1,3.97,7.1,0.03,0.3,true); F1.put(M.white,u0,u1,3.97,10.1,6.62,6.82,true); F1.put(M.glass,0.24,0.28,4.1,7.0,0.3,6.65,true); }

// kitchen, laid out as drawn on the floor plan
{ const p=F1.put, B=0.476, Yc=2.9, K=0.3, D=2.42, E=15.608;
  // base cabinets along the back wall and down the east side, with a dark toe kick
  const base=(u0,u1,v0,v1)=>p(M.cab,u0,u1,v0,v1,K,Yc);
  p(M.toe,3.98,15.5,B,D-0.25,0.05,K); p(M.toe,13.8,E,2.4,2.96,0.05,K); p(M.toe,13.8,E,5.55,8.6,0.05,K);
  base(3.98,5.19,B,D-0.06); base(7.2,7.93,B,D-0.06); base(10.07,E,B,D-0.06); p(M.cab,7.93,10.07,B,D-0.06,K,Yc-0.57); p(M.cab,7.93,10.07,2.17,D-0.06,Yc-0.57,Yc); base(13.62,E,D-0.06,2.96); base(13.62,E,5.52,8.6);
  // counters, cut around the sink
  p(M.lam,3.95,7.9,B,D+0.04,Yc,Yc+0.13); p(M.lam,10.1,E,B,D+0.04,Yc,Yc+0.13); p(M.lam,7.9,10.1,B,0.75,Yc,Yc+0.13); p(M.lam,7.9,10.1,2.15,D+0.04,Yc,Yc+0.13);
  p(M.lam,13.5,E,D+0.04,2.96,Yc,Yc+0.13); p(M.lam,13.5,E,5.52,8.66,Yc,Yc+0.13);
  // the same laminate runs up the wall to the uppers, with a dark seam at the counter; black outlet covers
  p(M.lam,3.95,7.1,B,B+0.05,Yc+0.13,4.5); p(M.lam,11.3,E,B,B+0.05,Yc+0.13,4.5); p(M.lam,E-0.05,E,B,8.66,Yc+0.13,4.5);
  p(M.black,3.95,7.1,B,B+0.065,Yc+0.13,Yc+0.15,true); p(M.black,11.3,E,B,B+0.065,Yc+0.13,Yc+0.15,true); p(M.black,E-0.065,E,B,2.99,Yc+0.13,Yc+0.15,true); p(M.black,E-0.065,E,5.49,8.66,Yc+0.13,Yc+0.15,true);
  p(M.groove,7.2,E,D-0.02,D+0.045,Yc-0.015,Yc,true); [[11.95,12.25],[4.6,4.8]].forEach(([a,b])=>p(M.black,a,b,B+0.05,B+0.065,3.6,3.98,true)); p(M.black,E-0.065,E-0.05,6.9,7.2,3.6,3.98,true);
  // two bowl sink under the window, white enamel (Kohler Lakefield)
  [[7.95,8.95],[9.05,10.05]].forEach(([a,b])=>{ p(M.por,a,b,0.75,2.15,Yc-0.55,Yc-0.5); p(M.por,a,a+0.04,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,b-0.04,b,0.75,2.15,Yc-0.5,Yc+0.12); p(M.por,a,b,0.75,0.79,Yc-0.5,Yc+0.12); p(M.por,a,b,2.11,2.15,Yc-0.5,Yc+0.12); });
  p(M.por,8.95,9.05,0.75,2.15,Yc-0.1,Yc+0.12); F1.round(M.chrome,9,Yc+0.15,0.6,0.42,0.42,0.03); F1.round(M.chrome,9,Yc+0.4,0.6,0.09,0.06,0.5); p(M.chrome,8.95,9.05,0.56,1.3,Yc+0.6,Yc+0.68,true); F1.round(M.chrome,9,Yc+0.56,1.27,0.05,0.05,0.14); p(M.chrome,8.97,9.03,0.35,0.6,Yc+0.7,Yc+0.75,true);
  [8.45,9.55].forEach(u=>F1.round(M.black,u,Yc-0.49,1.45,0.13,0.13,0.02));
  // doors and drawers: a raised frame per door
  const front=(ax,a,b,c,y0,y1,s)=>{ const q=(m,x0,x1,o0,o1,yy0,yy1)=>{ const z0=c+s*o0, z1=c+s*o1; ax==='u'?p(m,x0,x1,Math.min(z0,z1),Math.max(z0,z1),yy0,yy1,true):p(m,Math.min(z0,z1),Math.max(z0,z1),x0,x1,yy0,yy1,true); };
    const g=0.035, kn=(x,y)=>ax==='u'?F1.round(M.black,x,y,c+s*0.13,0.05,0.05,0.1,'v'):F1.round(M.black,c+s*0.13,y,x,0.05,0.05,0.1,'u');
    if(y1-y0>0.9){ const f=0.21; q(M.cab,a+g,b-g,0,0.04,y0,y1); q(M.groove,a+f-0.02,b-f+0.02,0.04,0.046,y0+f-0.02,y1-f+0.02);   // raised panel door
      q(M.cab,a+g,a+f,0.04,0.075,y0,y1); q(M.cab,b-f,b-g,0.04,0.075,y0,y1); q(M.cab,a+f,b-f,0.04,0.075,y1-f,y1); q(M.cab,a+f,b-f,0.04,0.075,y0,y0+f); q(M.cab,a+f+0.06,b-f-0.06,0.046,0.07,y0+f+0.06,y1-f-0.06);
      kn(b-0.12,y1>4?y0+0.3:y1-0.3); [y0+0.2,y1-0.35].forEach(y=>q(M.black,a+g-0.02,a+g+0.02,0.06,0.09,y,y+0.15)); }
    else { q(M.groove,a+g-0.012,b-g+0.012,0,0.01,y0-0.012,y1+0.012); q(M.cab,a+g,b-g,0,0.055,y0,y1); q(M.cab,a+g+0.05,b-g-0.05,0.055,0.075,y0+0.05,y1-0.05); kn((a+b)/2,(y0+y1)/2); } };
  const run=(ax,a,b,c,s,stack)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++){ const x0=a+(b-a)*i/n, x1=a+(b-a)*(i+1)/n;
    if(i===stack){ [[K+0.05,0.94],[0.99,1.57],[1.62,2.2],[2.26,Yc-0.05]].forEach(([y0,y1])=>front(ax,x0,x1,c,y0,y1,s)); continue; } front(ax,x0,x1,c,K+0.05,2.2,s); front(ax,x0,x1,c,2.26,Yc-0.05,s); } };
  run('u',3.98,5.19,D-0.06,1); run('u',7.22,13.5,D-0.06,1,2);   // drawers just right of the sink
  run('v',5.55,8.58,13.62,-1);
  // uppers from the dashed lines on the plan, kept clear of the window
  const up=(u0,u1,v0,v1,y0)=>p(M.cab,u0,u1,v0,v1,y0,7.1); up(3.98,6.95,B,1.5,4.5); up(11.35,E,B,1.5,4.5); up(14.58,E,1.5,2.96,4.5); up(14.58,E,2.96,5.52,5.9); up(14.58,E,5.52,8.6,4.5); up(0.62,3.95,B,1.5,6.1);
  const ups=(ax,a,b,c,s,y0)=>{ const n=Math.max(1,Math.round((b-a)/1.45)); for(let i=0;i<n;i++) front(ax,a+(b-a)*i/n,a+(b-a)*(i+1)/n,c,y0+0.04,7.06,s); };
  ups('u',3.98,6.95,1.5,1,4.5); ups('u',11.35,14.5,1.5,1,4.5); ups('v',5.55,8.58,14.58,-1,4.5); ups('v',2.98,5.5,14.58,-1,5.9); ups('u',0.62,3.95,1.5,1,6.1);
  // fridge, dishwasher and gas range (in the inspection report; finishes are a guess)
  p(M.steel,0.66,3.9,0.6,2.95,0.1,5.75); p(M.black,0.7,3.86,2.95,2.99,0.1,0.2,true); p(M.steel,0.68,3.88,2.98,3.12,0.25,3.95); p(M.steel,0.68,3.88,2.98,3.12,4.0,5.72); p(M.knob,3.55,3.65,3.12,3.24,1.9,3.7,true); p(M.knob,3.55,3.65,3.12,3.24,4.2,5.3,true);
  p(M.steel,5.22,7.17,0.6,2.45,0.3,2.86); p(M.black,5.22,7.17,2.45,2.47,2.5,2.84,true); p(M.knob,5.45,6.95,2.45,2.57,2.34,2.42,true); p(M.toe,5.22,7.17,0.6,2.2,0.05,0.3);
  // Frigidaire Gallery slide-in gas range: controls on the front, five burners, bowed handles, no backguard
  { const f=13.45, hb=(y,r)=>{ F1.round(M.chrome,f-0.17,y,4.24,r,r,1.7,'v'); [[3.22,0.62],[5.26,-0.62]].forEach(([v])=>F1.round(M.chrome,f-0.08,y,v,r*0.9,r*0.9,0.2,'u')); [3.31,5.17].forEach(v=>p(M.chrome,f-0.16,f-0.08,v-0.13,v+0.13,y-r*0.8,y+r*0.8,true)); };
    p(M.black,f+0.04,E,3.02,5.46,0.05,0.14); p(M.steel,f,E,2.99,5.49,0.14,3.0); p(M.steel,f-0.06,f+0.12,2.99,5.49,2.52,3.03); p(M.black,f-0.005,f,3.0,5.48,2.44,2.52,true);
    p(M.black,f-0.03,f,3.05,5.43,0.86,2.18,true); p(M.steel,f-0.03,f,3.0,5.48,2.18,2.44,true); p(M.steel,f-0.03,f,3.0,5.48,0.16,0.82,true); hb(2.3,0.045); hb(0.68,0.04);
    p(M.black,f-0.075,f-0.06,3.84,4.64,2.6,2.95,true); p(M.lamp,f-0.08,f-0.075,4.16,4.36,2.8,2.87,true); for(let i=0;i<2;i++) for(let j=0;j<5;j++) p(M.knob,f-0.08,f-0.075,4.08+j*0.08,4.1+j*0.08,2.66+i*0.06,2.68+i*0.06,true);
    [3.22,3.5,4.84,5.08,5.32].forEach(v=>{ F1.round(M.black,f-0.075,2.78,v,0.115,0.115,0.03,'u'); F1.round(M.chrome,f-0.15,2.78,v,0.085,0.1,0.14,'u'); p(M.steel,f-0.23,f-0.2,v-0.02,v+0.02,2.7,2.86,true); });
    p(M.black,f+0.12,E-0.06,3.0,5.48,3.0,3.05); p(M.black,E-0.27,E-0.06,3.0,5.48,3.05,3.2,true); p(M.black,E-0.3,E-0.06,3.9,4.58,3.2,3.27,true);
    [[14.0,3.42,0.17],[14.85,3.42,0.12],[14.0,5.06,0.2],[14.85,5.06,0.1]].forEach(([u,v,r])=>{ F1.round(M.knob,u,3.065,v,r+0.03,r+0.03,0.03); F1.round(M.toe,u,3.095,v,r,r,0.04); });
    p(M.toe,14.1,14.75,4.15,4.33,3.05,3.11,true);
    [[3.04,3.82],[3.86,4.62],[4.66,5.44]].forEach(([a,b],i)=>{ const u0=f+0.16,u1=E-0.32,m=(a+b)/2,y0=3.14,y1=3.19, g=(...z)=>p(M.toe,...z,y0,y1,true); g(u0,u1,a,a+0.04); g(u0,u1,b-0.04,b); g(u0,u0+0.04,a,b); g(u1-0.04,u1,a,b); g((u0+u1)/2-0.02,(u0+u1)/2+0.02,a,b);
      if(i===1){ g(u0,u1,m-0.09,m-0.06); g(u0,u1,m+0.06,m+0.09); g(u0+0.4,u0+0.43,a,b); g(u1-0.43,u1-0.4,a,b); } else { g(u0,u1,m-0.02,m+0.02); g(u0+0.38,u0+0.41,a,b); g(u1-0.41,u1-0.38,a,b); }
      [[u0+0.02,a+0.02],[u0+0.02,b-0.02],[u1-0.02,a+0.02],[u1-0.02,b-0.02]].forEach(([u,v])=>p(M.toe,u-0.02,u+0.02,v-0.02,v+0.02,3.05,y0,true)); }); }
  // over the range microwave (Frigidaire Gallery, replaced the hood 12/25/26): size, keypad side and stainless finish are a guess until the label is in
  { const f=E-1.25, y0=4.5, y1=5.88; p(M.steel,f,E,2.99,5.49,y0,y1); p(M.steel,f-0.06,f,3.0,4.86,y0+0.03,y1-0.13,true); p(M.black,f-0.075,f-0.06,3.14,4.6,y0+0.15,y1-0.25,true);
    p(M.black,f-0.06,f,4.88,5.48,y0+0.03,y1-0.13,true); p(M.knob,f-0.2,f-0.14,4.68,4.76,y0+0.14,y1-0.24,true); [y0+0.18,y1-0.34].forEach(y=>p(M.knob,f-0.15,f-0.06,4.69,4.75,y,y+0.06,true));
    p(M.steel,f-0.066,f-0.06,4.98,5.38,y1-0.36,y1-0.24,true); for(let i=0;i<4;i++) for(let j=0;j<3;j++) p(M.knob,f-0.066,f-0.06,5.0+j*0.13,5.09+j*0.13,y0+0.16+i*0.17,y0+0.25+i*0.17,true);
    for(let i=0;i<3;i++) p(M.black,f-0.01,f,3.1,5.38,y1-0.1+i*0.03,y1-0.085+i*0.03,true); } }
// bathroom fixtures from the plan
function toilet(F,u0,u1,v0,v1,back){ const m=(v0+v1)/2, n=back>0; F.put(M.por,n?u1-0.65:u0,n?u1:u0+0.65,v0,v1,1.25,2.45); F.put(M.por,n?u0+0.55:u0+0.6,n?u1-0.6:u1-0.55,m-0.4,m+0.4,0.05,1.2); F.put(M.por,n?u0:u0+0.6,n?u1-0.6:u1,m-0.62,m+0.62,1.15,1.38); }
{ const p=F1.put; [[15.9,16.15,0.5,5.42],[18.2,18.45,0.5,5.42],[16.15,18.2,0.5,0.8],[16.15,18.2,5.1,5.42]].forEach(r=>p(M.por,...r,0.05,1.65)); p(M.por,16.15,18.2,0.8,5.1,0.05,0.45);
  p(M.steel,17.1,17.25,0.5,0.95,2.1,2.25,true); p(M.steel,17.12,17.23,0.48,0.85,6.3,6.42,true); p(M.steel,17,17.35,0.75,1.05,6.1,6.3,true);
  toilet(F1,21.15,23.5,1.45,2.75,1);
  // white vanity with false fronts over two door pairs, a drawer between; cultured marble top with an oval bowl
  p(M.white,21.65,23.53,3.35,8.55,0.3,2.7); p(M.toe,21.85,23.53,3.35,8.55,0.05,0.3); p(M.por,21.55,23.53,3.3,8.6,2.7,2.83); p(M.por,23.45,23.53,3.3,8.6,2.83,3.1,true);
  { const fr=(v0,v1,y0,y1,kv)=>{ p(M.edge,21.635,21.65,v0,v1,y0,y1,true); p(M.white,21.6,21.64,v0+0.03,v1-0.03,y0+0.03,y1-0.03,true); if(kv){ F1.round(M.chrome,21.56,y1-y0>0.8?y1-0.3:(y0+y1)/2,kv,0.045,0.045,0.08,'u'); } };
    [[3.42,5.3],[6.6,8.48]].forEach(([a,b])=>{ const m=(a+b)/2; fr(a,b,2.15,2.62); fr(a,m,0.36,2.1,m-0.13); fr(m,b,0.36,2.1,m+0.13); }); fr(5.4,6.5,2.15,2.62,5.95); fr(5.4,6.5,0.36,2.1,6.3); }
  for(let k=0;k<3;k++){ F1.round(M.shade,22.5,2.834+k*0.001,4.7,0.62-k*0.16,0.62-k*0.16,0.004); } F1.round(M.chrome,22.5,2.84,4.7,0.06,0.06,0.006);
  F1.round(M.chrome,23.2,2.98,4.7,0.07,0.05,0.3); p(M.chrome,22.85,23.2,4.66,4.74,3.05,3.11,true); [4.35,5.05].forEach(v=>F1.round(M.chrome,23.2,2.92,v,0.09,0.07,0.18));
  p(M.mirror,23.49,23.53,3.6,7.9,4.12,6.35,true);
  p(M.chrome,23.4,23.53,5.0,7.0,6.62,6.78,true); [5.3,6.0,6.7].forEach(v=>{ F1.round(M.chrome,23.3,6.74,v,0.03,0.03,0.3,'u'); F1.round(M.lamp,23.15,6.55,v,0.24,0.1,0.42); });
  [[15.9,23.53,0.47,0.55],[23.46,23.54,0.5,8.6],[15.85,15.93,5.5,8.6]].forEach(r=>p(M.white,...r,3.96,4.1,true));                 // chair rail on top of the wainscot
  p(M.por,15.75,15.9,0.5,5.42,1.65,6.6,true); p(M.por,15.9,18.45,0.47,0.5,1.65,6.6,true);                                              // fiberglass surround
  // blinds in the window, half open
  for(let y=3.15;y<6.75;y+=0.17) p(M.white,18.5,21.5,0.36,0.44,y,y+0.03,true); }
// hall wall by the bathroom: thermostat, black switch plate and the door chime
{ const p=F1.put; p(M.white,22.55,22.95,8.945,9.03,4.85,5.2,true); p(M.toe,22.6,22.78,9.03,9.035,4.98,5.14,true); p(M.black,23.05,23.3,8.945,8.965,4.45,4.85,true); p(M.por,22.2,22.5,8.945,9.12,6.45,7.35,true); }
// living room: exposed beams running to the fireplace wall and a thin wood strip where wall meets ceiling (two beams in the photo, the third by spacing)
{ const p=F1.put; [7.75,13.1,18.45].forEach(v=>{ p(M.stain,23.82,37.6,v-0.27,v+0.27,7.42,7.97,true); p(M.stain,23.82,37.6,v-0.31,v+0.31,7.88,7.97,true); });
  [[23.81,37.6,0.47,0.53],[23.81,37.6,23.82,23.88],[37.52,37.58,0.5,9.6],[37.52,37.58,15.0,23.85],[23.81,23.87,0.5,23.85]].forEach(r=>p(M.stain,...r,7.82,7.97,true)); }
// fireplace: brick face up to a stained mantel, white wall above, raised brick hearth with a slate top
{ const p=F1.put, x0=37.3, x1=38.2, h=0.72; p(M.brick,x0,x1,9.65,10.75,0.05,4.3); p(M.brick,x0,x1,13.85,14.95,0.05,4.3); p(M.brick,x0,x1,10.75,13.85,3.25,4.3); p(M.black,37.95,x1,10.75,13.85,0.05,3.25); p(M.black,37.36,37.97,10.72,10.77,h,3.25,true); p(M.black,37.36,37.97,13.83,13.88,h,3.25,true);
  p(M.brick,35.95,x0,9.65,14.95,0.05,h-0.1); p(M.stone,35.88,37.95,9.6,15.0,h-0.1,h); p(M.live,x0+0.05,x1,9.65,14.95,4.5,7.97); p(M.stain,36.8,x0+0.06,9.4,15.2,4.36,4.52); p(M.stain,36.98,x0+0.02,9.5,15.1,4.22,4.36);
  p(M.toe,37.45,37.9,11.5,13.1,h+0.12,h+0.18,true); for(let v=11.55;v<13.1;v+=0.25) p(M.toe,37.42,37.88,v,v+0.04,h,h+0.3,true); }
// stairs up from the front entry: 4 steps, a landing, 6 more. You still ride them the way you did: walk in and you are upstairs.
{ const p=F1.put, R=0.75, tread=(u0,u1,v0,v1,y)=>{ p(M.stair,u0,u1,v0,v1,0.05,y-0.1,true); p(M.stair,u0-0.07,u1+0.04,v0-0.02,v1+0.07,y-0.1,y,true); };
  for(let i=0;i<4;i++) tread(17.12+0.8*i,17.92+0.8*i,17.06,20.2,R*(i+1));
  tread(20.32,23.52,17.1,20.2,R*5);
  for(let j=1;j<=6;j++){ const v1=17.1-0.84*(j-1), v0=v1-0.84, y=R*(5+j); p(M.stair,20.45,23.5,v0,v1,y-R-0.1,y-0.1,true); p(M.stair,20.45,23.5,v0,v1+0.08,y-0.1,y,true); }
  // railing on the open side
  const post=(u,y0,y1)=>p(M.stain,u-0.15,u+0.15,19.98,20.28,y0,y1,true); post(17.3,0.05,4.0); post(20.5,3.75,7.0); post(23.3,3.75,7.0);
  for(let i=0;i<4;i++) for(const k of [0.25,0.75]){ const u=17.12+0.8*(i+k); if(u<17.6) continue; p(M.stain,u-0.05,u+0.05,20.08,20.18,R*(i+1),3.0+(u-17.3)*0.9375+0.05,true); }
  F1.beam(M.stair,[17.3,3.15,20.13],[20.5,6.15,20.13],0.17,0.2);
  for(let u=20.95;u<23.2;u+=0.42) p(M.stain,u-0.05,u+0.05,20.08,20.18,3.75,6.6,true); p(M.stair,20.5,23.4,20.03,20.23,6.6,6.75,true); }

// wall rail beside the upper run, in two parts so it splits with the floors
F1.beam(M.stair,[23.3,6.75,17.1],[23.3,7.9,15.82],0.16,0.16); F2.beam(M.stair,[23.3,-1.1,15.82],[23.3,2.25,12.1],0.16,0.16);

// ---------- 2nd floor ----------
[[0.2,2.4,2.9,21.1],[2.4,20.45,0.2,21.1],[23.42,35.6,0.2,21.1],[35.6,37.8,2.9,21.1],[20.45,23.42,0.2,12.1]].forEach(r=>F2.flat(M.wood,...r,Y));
F2.flat(M.marble,23.85,27.8,0.2,8.3,YT); F2.put(M.steel,27.74,27.86,0.72,3.02,0.03,0.075,true);   // bathroom, with a metal strip where it meets the wood
[[0.2,2.6,2.9,21.1],[2.6,35.4,0.2,21.1],[35.4,37.8,2.9,21.1]].forEach(r=>F2.flat(M.ceil,...r,7.3,true));
doorway(F2,wall2,M.stain,'u',15.0,17.662,8.201,8.525,'open');
doorway(F2,wall2,M.stain,'u',14.784,17.41,11.763,12.05,'open');
doorway(F2,wall2,M.stain,'u',18.129,19.928,11.763,12.05,'door');
doorway(F2,wall2,M.stain,'v',8.669,11.439,25.827,26.115,'open');
doorway(F2,wall2,M.stain,'v',0.719,3.022,27.662,27.95,'open');
doorway(F2,wall2,M.stain,'v',2.086,7.302,20.863,21.151,'slide');
doorway(F2,wall2,M.stain,'v',14.964,20.18,17.626,17.95,'slide');
doorway(F2,wall2,M.stain,'v',14.029,19.245,25.396,25.719,'slide');
windows(F2,RP.HS.fp2,2.6,37.95,21.22,()=>M.stain,o=>!(o.a[1]<1&&o.a[0]>23&&o.a[0]<28));
toilet(F2,24.02,26.3,0.85,2.1,-1);
{ const p=F2.put; p(M.white,24.02,25.85,2.7,4.6,0.05,2.65); p(M.por,24.0,25.95,2.62,4.68,2.65,2.78); p(M.knob,24.5,25.5,3.1,4.2,2.78,2.8); F2.round(M.chrome,24.2,2.95,3.65,0.07,0.05,0.34); p(M.chrome,24.2,24.6,3.61,3.69,3.05,3.12,true); p(M.mirror,24.01,24.04,2.8,4.5,3.5,6.0,true);
  p(M.por,24.84,27.64,5.3,8.18,0.05,0.4); p(M.glass,24.84,27.64,5.3,5.36,0.4,6.2,true);
  // white surround, yellow wall above it, chrome framed sliding doors, hand shower
  p(M.por,24.7,27.7,8.1,8.21,0.4,6.0,true); p(M.por,27.58,27.68,5.36,8.2,0.4,6.0,true); p(M.por,24.76,24.88,5.36,8.2,0.4,6.0,true);
  p(M.chrome,24.84,27.64,5.26,5.4,6.1,6.24,true); p(M.chrome,24.84,27.64,5.26,5.4,0.4,0.48,true); [24.84,26.18,27.58].forEach(u=>p(M.chrome,u,u+0.06,5.28,5.38,0.45,6.15,true)); p(M.chrome,25.1,26.0,5.22,5.26,3.2,3.26,true);
  F2.round(M.chrome,27.45,6.35,6.9,0.04,0.04,0.4,'u'); F2.round(M.chrome,27.2,6.25,6.9,0.16,0.08,0.12); p(M.chrome,27.42,27.45,6.94,6.98,3.6,6.3,true); F2.round(M.chrome,27.58,3.6,6.9,0.18,0.18,0.06,'u');
  F2.round(M.black,26.2,7.22,6.8,0.18,0.2,0.16); F2.round(M.lamp,26.2,6.95,6.8,0.13,0.13,0.4); }
// primary bedroom: the white ceiling fan with a brass hub in the listing photo
{ const u=31.8, v=10.6; F2.round(M.white,u,7.1,v,0.12,0.25,0.4); F2.round(M.brass,u,6.72,v,0.3,0.36,0.3); F2.round(M.lamp,u,6.42,v,0.2,0.3,0.28); for(let k=0;k<5;k++){ const a=k*1.2566, g=new THREE.BoxGeometry(1.75,0.03,0.45), o=new THREE.Mesh(g,M.white); g.translate(1.3,0,0); o.rotation.y=a; o.position.set(u,6.78,v); o.castShadow=true; o.userData.noEdge=o.userData.noWalk=true; o.raycast=()=>{}; F2.G.add(o); } }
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
window.RPInterior={F1,F2,M,level,canvasTex,std,patch};
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});

})();
