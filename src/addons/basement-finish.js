/* ===== x/basement-finish.js ===== */
;(function(){
/* 12/25/26 Basement surfaces, from Hinksy's 40 photos (12/10/26). The layout stays in main/house/basement.js; this file dresses it:
   dark gray loop carpet, white textured walls over blue gray with a white chair rail and base, drop ceiling with light panels,
   oak bar, white accordion doors, carpeted stair with a wood rail; bare joists, center beam and stained concrete on the utility side.
   Estimates: rail height, ceiling grid and light spots, joist spacing (16 in.). */
RPX.ready(RP=>{ const I=window.RPInterior; if(!I) return;
const THREE=RP.THREE, {level,canvasTex,std,patch,M}=I, BF=RP.BF, W=0.7, FV=23.64, DW=12.65, CY=-1.55, B=level(RP.base), p=B.put;
let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const dots=(g,S,n,f)=>{ for(let k=0;k<n;k++){ const w=f(g); g.fillRect(rnd()*S,rnd()*S,w,w); } };
const carpet=std('cp',{map:canvasTex(512,1.6,(g,S)=>{ g.fillStyle='#4b4947'; g.fillRect(0,0,S,S); dots(g,S,26000,c=>{ const v=rnd(); c.fillStyle=v<0.5?'rgb(27 26 25 / .5)':v<0.9?'rgb(128 126 124 / .4)':'rgb(160 150 140 / .4)'; return 1.5+rnd()*2; }); })});
const plaster=std('pl',{map:canvasTex(512,4,(g,S)=>{ g.fillStyle='#e6e1df'; g.fillRect(0,0,S,S); g.lineCap='round'; for(let k=0;k<900;k++){ const x=rnd()*S, y=rnd()*S, a=rnd()*6.28; g.strokeStyle=rnd()<0.5?'rgb(255 255 255 / .22)':'rgb(176 166 166 / .16)'; g.lineWidth=3+rnd()*8; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*24,y+Math.sin(a)*24); g.stroke(); } })});
const tile=std('dc',{map:canvasTex(1024,4,(g,S)=>{ g.fillStyle='#dcd9d1'; g.fillRect(0,0,S,S); dots(g,S,2600,c=>{ c.fillStyle='rgb(92 88 80 / .5)'; return 1.5+rnd()*4; }); g.fillStyle='#f1f0ec'; [0,S/2].forEach(x=>g.fillRect(x,0,20,S)); g.fillRect(0,0,S,20); g.fillStyle='rgb(60 58 54 / .35)'; [20,S/2+20].forEach(x=>g.fillRect(x,0,3,S)); g.fillRect(0,20,S,3); })});
const blue=std('p',{color:0x9aa2ad}), wood=std('p',{color:0xb18d63}), under=std('p',{color:0xa27a4e}), panel=new THREE.MeshBasicMaterial({color:0xfdfdf6});

// ---------- finished side ----------
B.flat(carpet,W,14.5,W,DW-0.35,BF+0.07); B.flat(carpet,W,20.35,DW-0.35,FV,BF+0.07); B.flat(carpet,20.35,23.4,DW-0.35,FV,BF+0.07);
// a wall skin along u or v at c, facing dir s: blue gray below the rail, textured white above. low=false: white all the way (stairwell, over the door)
function wall(ax,a,b,c,s,y0=BF,low=true){ const q=(m,z,y1,y2)=>{ const c0=Math.min(c,c+s*z), c1=Math.max(c,c+s*z); ax==='u'?p(m,a,b,c0,c1,y1,y2,true):p(m,c0,c1,a,b,y1,y2,true); };
  if(!low){ q(plaster,0.03,y0,CY); return; } q(blue,0.03,BF,BF+2.75); q(plaster,0.03,BF+2.75,CY); q(M.white,0.09,BF+2.7,BF+2.82); q(M.white,0.06,BF+2.62,BF+2.92); q(M.white,0.06,BF,BF+0.42); }
wall('v',W,FV,W,1); wall('u',W,23.4,FV,-1); wall('u',W,10.5,W,1); wall('u',12.9,14.5,W,1); wall('u',10.5,12.9,W,1,BF,true); wall('v',W,DW,14.5,-1); wall('u',14.5,16.35,DW,1); wall('u',19.65,20.35,DW,1); wall('u',16.35,19.65,DW,1,BF+6.8,false); wall('v',DW-0.35,FV,23.4,-1,BF,false);
// drop ceiling, left open over the stair, with a white edge around the opening
[[W,14.5,W,DW-0.35],[W,20.35,DW-0.35,FV],[20.35,23.4,20.6,FV]].forEach(r=>B.flat(tile,...r,CY,true));
p(M.white,20.3,20.4,DW,20.6,CY-0.03,-0.95,true); p(M.white,20.35,23.4,20.55,20.65,CY-0.03,-0.95,true);
[[4,17.5],[12,17.5],[4,7.5],[17,20],[10,9.5]].forEach(([u,v])=>{ const o=B.flat(panel,u-0.92,u+0.92,v-1.9,v+1.9,CY-0.01,true); o.receiveShadow=false; });
// casing and the accordion doors, folded back to each side
[[16.35,16.6],[19.4,19.65]].forEach(([a,b])=>p(M.white,a,b,DW-0.4,DW+0.08,BF,BF+7,true)); p(M.white,16.35,19.65,DW-0.4,DW+0.08,BF+6.75,BF+7,true);
for(let i=0;i<5;i++){ p(M.white,16.62+i*0.09,16.66+i*0.09,DW-0.33,DW-0.02,BF+0.08,BF+6.7,true); p(M.white,18.93+i*0.09,18.97+i*0.09,DW-0.33,DW-0.02,BF+0.08,BF+6.7,true); }
p(M.white,15.4,15.75,DW+0.03,DW+0.09,BF+4.7,BF+4.95,true); p(M.toe,15.46,15.6,DW+0.09,DW+0.095,BF+4.8,BF+4.9,true);   // thermostat
// stair: carpet over every tread and riser, white stringer on the room side, wood rail on the wall
{ const n=12, v0=12.3, run=0.85, rise=-BF/n; for(let i=0;i<n;i++){ const y=-(i+1)*rise; if(y<BF+0.1) break; p(carpet,20.3,23.38,v0+i*run-0.02,v0+(i+1)*run+0.1,y-0.13,y+0.07,true); p(carpet,20.36,23.38,v0+(i+1)*run-0.02,v0+(i+1)*run+0.03,y-rise,y-0.05,true); if(v0+i*run>=DW) p(M.white,20.3,20.36,v0+i*run,v0+(i+1)*run+0.1,y-0.35,y-0.13,true); }
  B.beam(wood,[23.2,-0.55+2.9,12.5],[23.2,BF+3.3,22.0],0.14,0.12); }
// oak bar: framed panels under the dark top, black foot rail
{ const z=6.4; p(M.cab,7.28,14.32,4.58,z+0.02,BF+0.05,BF+3.59,true); for(let i=0;i<5;i++){ const a=7.35+i*1.39, b=a+1.32; p(M.groove,a+0.17,b-0.17,z+0.02,z+0.03,BF+0.75,BF+3.3,true); p(M.cab,a+0.23,b-0.23,z+0.03,z+0.07,BF+0.81,BF+3.24,true); }
  p(M.cab,7.28,14.32,z+0.02,z+0.1,BF+0.05,BF+0.4,true); B.round(M.black,10.8,BF+0.55,z+0.4,0.05,0.05,6.9,'u'); [7.6,10.8,14.0].forEach(u=>p(M.black,u-0.03,u+0.03,z+0.05,z+0.42,BF+0.5,BF+0.58,true)); }
B.build();

// ---------- utility side: framing overhead. Only while walking, or it would hide the basement from above ----------
const T=level(RP.base); [[14.9,20.3,W,12.0],[23.8,37.3,W,12.0],[23.8,37.3,12.5,FV]].forEach(([a,b,v0,v1])=>{ for(let u=a+0.2;u<b;u+=1.333) T.put(wood,u,u+0.13,v0,v1,-1.72,-0.93,true); T.flat(under,a,b,v0,v1,-0.925,true); });
T.put(wood,14.9,20.3,12.0,12.3,-1.95,-0.95,true); T.put(wood,23.8,37.3,12.0,12.45,-1.95,-0.95,true); T.build();
RPX.onFrame(()=>{ if(T.G.visible!==RP.WALKING) T.G.visible=RP.WALKING; });

// ---------- everything else down here gets the same indoor bounce light as the rooms ----------
const outside=new Set(RP.glassMats); RP.local.traverse(o=>{ let q=o; while(q&&q!==RP.base) q=q.parent; if(!q&&o.material) [].concat(o.material).forEach(m=>outside.add(m)); });
const seen=new Set(); RP.base.traverse(o=>{ if(o.isMesh) o.receiveShadow=false;   // no sun gets down here; the shadow map only drew bands on the walls
  const m=o.material; if(!o.isMesh||!m||!m.isMeshLambertMaterial||m.transparent||seen.has(m)||outside.has(m)||m.userData.inside) return; seen.add(m); patch(m,'bf'); });
window.__shadowDirty&&window.__shadowDirty(); RP.requestRender();
});
})();
