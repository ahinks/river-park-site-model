/* ===== x/basement2.js ===== */
;(function(){
/* 12/10/26 Basement details from Hinksy's three clips and 40 photos. The room layout itself (cross wall with the bifold door
   west of the stair top, laundry straight through it, bar alcove, workshop, mechanicals) now lives in the main script.
   This file adds the smaller things the photos show: zone valves and expansion tank on the boiler, the whole-house filter and
   automatic shutoff, the CentriPro pump control, plastic shelving, a tool chest, the grow tent by the stair framing, and the
   network rack at the foot of the stair. Spots marked ≈ are by eye, within a few feet. */
RPX.ready(RP=>{
const THREE=RP.THREE, B=RP.base, BF=RP.BF; if(!B||BF==null) return;
const M=c=>new THREE.MeshLambertMaterial({color:c});
const gray=M(0x9aa0a6), dark=M(0x26292d), green=M(0x3fae8f), cream=M(0xe9e6dc), red=M(0xb33a3a);
const box=(u0,u1,v0,v1,y0,y1,m)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(u1-u0,y1-y0,v1-v0),m); o.position.set((u0+u1)/2,(y0+y1)/2,(v0+v1)/2); o.castShadow=o.receiveShadow=true; B.add(o); return o; };
const cyl=(u,v,r,y0,h,m)=>{ const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),m); o.position.set(u,y0+h/2,v); o.castShadow=true; B.add(o); return o; };
const tag=(t,u,v,y)=>{ const s=RP.sprite(t,{h:2.2,size:40,weight:700,color:'#ffffff',pri:5}); s.position.set(u,y,v); s.userData.small=true; B.add(s); RP.labelSprites.push(s); };
// boiler extras
box(33.6,34.2,11.6,12.2,BF+5.0,BF+5.7,cream); box(33.6,34.2,12.6,13.2,BF+5.0,BF+5.7,cream);
cyl(33.4,14.4,0.45,BF+4.6,1.1,gray); tag('Zone valves + expansion tank',33.4,13.2,BF+7.0);
// water entry by the well tank
cyl(32.2,23.25,0.28,BF+2.2,1.3,M(0x2f6fb4)); box(32.6,33.2,23.2,23.6,BF+3.9,BF+4.4,green);
box(35.0,35.9,23.56,23.64,BF+3.8,BF+5.2,gray);
tag('Gas meter + filter + auto shutoff ≈',32.8,22.6,BF+7.6); tag('Well pump control ≈',35.5,23.3,BF+6.0);
tag('Generac transfer switch ≈',36.9,16.2,BF+6.2);
// workshop extras
box(34.8,36.6,6.6,8.2,BF,BF+3.6,red); tag('L workbench + tool chest ≈',33,3.2,BF+7.6);
tag('Paneled wall + door ≈',27,1.4,BF+7.0);
box(27.4,29.2,10.4,11.8,BF,BF+5.6,cream); tag('Shelving ≈',28.3,11.1,BF+7.0);
box(24.2,27.0,19.4,22.4,BF,BF+6.6,M(0x1b1d1f)); tag('Grow tent ≈',25.6,20.9,BF+8.0);
// network rack at the foot of the stair, family room side
box(18.5,20.2,18.2,19.8,BF,BF+3.4,dark); tag('Network rack ≈',19.3,19,BF+5.0);
// bulkhead: the wood-paneled door on the back wall (photos 57, 60) is taken as the way out to it. The hatch is a standard
// steel cellar door (about 4' 3" wide, 6' long, 2' 6" high at the house); position and size are estimates.
{ const L=RP.local, GY=RP.GY, conc=M(0xa9a59c), steelG=M(0x5f6a63), stepM=M(0x8f8b83), dk=M(0x15171a);
  const U0=25.0, U1=29.3, D=-6.0, n=Math.ceil((GY-BF)/0.62), run=(-D-0.4)/n, rise=(GY-BF)/n;
  box(25.7,28.3,-0.02,0.01,BF,BF+6.4,dk); box(25.7,28.3,0.69,0.72,BF,BF+6.4,dk);              // opening through the foundation
  box(U0,U0+0.5,D,0,BF,GY+0.7,conc); box(U1-0.5,U1,D,0,BF,GY+0.7,conc); box(U0,U1,D,D+0.5,BF,GY+0.7,conc);   // areaway walls
  box(U0+0.5,U1-0.5,D+0.5,0,BF-0.3,BF,conc);
  for(let i=0;i<n;i++){ const v1=-0.4-i*run; box(U0+0.5,U1-0.5,v1-run,v1,BF,BF+(i+1)*rise,stepM); }       // steps up and out, away from the house
  tag('Bulkhead stairs ≈',(U0+U1)/2,D/2,GY+1.6);
  // the steel hatch stays outside with the house, so it shows in every view
  const g=new THREE.Group(); L.add(g); const hi=GY+2.5, lo=GY+0.75, len=Math.hypot(-D,hi-lo);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(U1-U0,0.12,len),steelG); lid.position.set((U0+U1)/2,(hi+lo)/2,D/2); lid.rotation.x=-Math.atan2(hi-lo,-D); lid.castShadow=lid.receiveShadow=true; g.add(lid);
  const side=(u)=>{ const sh=new THREE.Shape(); sh.moveTo(0,0); sh.lineTo(-D,0); sh.lineTo(0,hi-lo); sh.lineTo(0,0); const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.1,bevelEnabled:false}),steelG);
    m.rotation.y=Math.PI/2; m.position.set(u,lo,0); g.add(m); };
  side(U0); side(U1-0.1);
  }
RP.requestRender();
});

})();

