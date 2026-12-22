// ---------- BASEMENT (laid out from the listing photos and the walkthrough video; approximate) ----------
const base=new THREE.Group(); local.add(base); base.visible=false;
const BF=-8, BC=-0.95;                                   // basement floor and underside of the 1st-floor framing
const concMat=new THREE.MeshLambertMaterial({color:0xa9a59c,side:THREE.DoubleSide});
const carpetMat=new THREE.MeshLambertMaterial({color:0x5d6372});
const slabMatB=new THREE.MeshLambertMaterial({color:0x8f8b83});
const finMat=new THREE.MeshLambertMaterial({color:0xe7e1e6});
const oakMat=new THREE.MeshLambertMaterial({color:0xb27a35});
const whiteApp=new THREE.MeshLambertMaterial({color:0xf3f3ef});
const blueMat=new THREE.MeshLambertMaterial({color:0x1f8fb4});
const darkMat=new THREE.MeshLambertMaterial({color:0x22262a});
const studMat=new THREE.MeshLambertMaterial({color:0xc8a26a});
(function(){
  const W=0.7, U=38.04, V=24.34;
  // foundation walls (open top so you can look in)
  base.add(box(0,U,0,W,BF,BC,concMat)); base.add(box(0,U,V-W,V,BF,BC,concMat));
  base.add(box(0,W,0,V,BF,BC,concMat)); base.add(box(U-W,U,0,V,BF,BC,concMat));
  base.add(box(0,U,0,V,BF-0.4,BF,slabMatB));
  // 12/10/26 rebuilt from Hinksy's 40 photos, with the stair as the anchor. The stair comes down from the kitchen hall toward the
  // front wall. The bifold door sits in a short wall that runs ACROSS the room just west of the stair top (photos 47, 48, 49, 50, 83),
  // and the washer and dryer stand straight through it on the back wall under a window (53, 54). West of the laundry is the bar
  // alcove (bar, fridge, chest freezer, curtained window: 50, 51). The space under the stair top opens to the utility side (55, 78).
  const DW=12.3;                                               // the cross wall with the bifold door, on the centre beam line
  base.add(box(W,14.5,W,DW,BF,BF+0.06,carpetMat));             // bar alcove
  base.add(box(W,23.4,DW,V-W,BF,BF+0.06,carpetMat));           // main family room
  base.add(box(14.5,14.85,W,DW+0.35,BF,BC-0.6,finMat));        // alcove wall: finished on the bar side, bare studs on the laundry side
  base.add(box(14.85,16.6,DW,DW+0.35,BF,BC-0.6,finMat));       // cross wall west of the door (thermostat)
  base.add(box(19.4,20.35,DW,DW+0.35,BF,BC-0.6,finMat));       // cross wall east of the door, meets the stair
  base.add(box(16.6,19.4,DW,DW+0.35,BF+6.8,BC-0.6,finMat));    // over the door
  base.add(box(16.6,19.4,DW+0.1,DW+0.25,BF,BF+6.7,new THREE.MeshLambertMaterial({color:0xdfe6e2,transparent:true,opacity:0.55})));   // bifold, half open
  base.add(box(23.4,23.75,DW,V-W,BF,BC-0.6,finMat));           // stair's east wall (handrail side); bare studs face the utility side
  // stair down from the kitchen hall, landing near the front wall
  const n=12, v0=12.3, run=0.85, rise=(0-BF)/n;
  for(let i=0;i<n;i++){ const y=0-(i+1)*rise; base.add(box(20.35,23.4,v0+i*run,v0+(i+1)*run,y-0.12,y+0.05,darkMat));
    if(y>BF+0.3&&v0+i*run>=DW+0.35) base.add(box(20.35,20.5,v0+i*run,v0+(i+1)*run,BF,Math.min(y-0.12,BC-0.6),finMat)); }   // sawtooth skirt on the family side
  base.add(ribbon([[23.2,v0],[23.2,v0+n*run]],0.15,BF+3.2,0x6b4a2a,1));
  // lally columns on the centre beam: white in the family room, gray steel on the utility side
  const steelM=new THREE.MeshLambertMaterial({color:0x8d9399});
  [[9.6,DW+0.2,whiteApp],[20.9,11.8,steelM],[30.5,12.2,steelM]].forEach(([u,v,m])=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,BC-BF,12),m); c.position.set(u,(BF+BC)/2,v); base.add(c); });
  // bar alcove: chest freezer, fridge, oak bar, small curtained window
  base.add(box(1.0,4.4,0.9,3.2,BF,BF+2.9,whiteApp)); base.add(box(4.8,7.0,0.9,3.3,BF,BF+5.6,whiteApp));
  base.add(box(7.3,14.3,4.6,6.4,BF,BF+3.6,oakMat)); base.add(box(7.1,14.5,4.4,6.8,BF+3.6,BF+3.8,darkMat));
  base.add(box(10.6,12.8,0.05,0.75,BC-1.5,BC-0.3,glassSolid));
  base.add(box(W,20.35,V-W-0.3,V-W,BF,BF+0.7,whiteApp)); base.add(box(W,W+0.3,DW,V-W,BF,BF+0.7,whiteApp));   // baseboard heat
  // laundry, straight through the bifold: dryer (left), washer (right), window and dryer vent above
  base.add(box(16.3,19.0,0.9,3.5,BF,BF+3.1,whiteApp)); base.add(box(19.2,21.9,0.9,3.5,BF,BF+3.1,whiteApp));
  base.add(box(16.6,19.6,0.05,0.75,BC-1.5,BC-0.3,glassSolid));
  // workshop, back-east corner: wood-paneled wall with a door, L bench with pegboard, return under the east window
  const woodM=new THREE.MeshLambertMaterial({color:0x9c6b3a});
  base.add(box(25.3,34.0,W,W+0.12,BF,BC-0.3,woodM)); base.add(box(25.7,28.3,W+0.12,W+0.2,BF,BF+6.6,new THREE.MeshLambertMaterial({color:0x7a5230})));
  base.add(box(28.8,U-W,0.9,3.0,BF+2.8,BF+3.0,woodM)); base.add(box(U-W-2.2,U-W,3.0,6.2,BF+2.8,BF+3.0,woodM));
  base.add(box(29.0,33.8,W+0.12,W+0.2,BF+3.4,BF+5.8,new THREE.MeshLambertMaterial({color:0xa9764a})));   // pegboard
  base.add(box(U-0.75,U-0.05,3.0,5.8,BC-1.5,BC-0.3,glassSolid));                                       // window over the return
  // mechanicals along the east wall, then the front-east corner
  const cyl=(u,v,r,h,m)=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),m); c.position.set(u,BF+h/2,v); base.add(c); };
  cyl(35.9,9.6,1.0,4.6,whiteApp);                                                                   // water heater
  base.add(box(34.2,36.8,11.2,14.2,BF,BF+3.4,blueMat));                                             // boiler
  base.add(ribbon([[35.5,12.7],[37.3,12.7]],0.5,BF+5.2,0x8a8f94,1));                                // flue to the chimney
  const grayM=new THREE.MeshLambertMaterial({color:0x7c8288});
  base.add(box(U-W-0.25,U-W,15.4,17.0,BF+3.3,BF+5.4,new THREE.MeshLambertMaterial({color:0xd9dbd6})));   // Generac transfer switch
  base.add(box(U-W-0.25,U-W,17.4,19.8,BF+3.2,BF+5.6,grayM));                                        // electrical panel
  base.add(box(U-0.75,U-0.05,15.6,18.4,BC-1.5,BC-0.3,glassSolid));                                  // window above them
  base.add(box(32.6,33.7,V-W-0.28,V-W,BF+3.4,BF+4.9,grayM));                                        // gas meter (inside)
  cyl(33.6,21.6,1.1,4.8,blueMat);                                                                   // well pressure tank
  cyl(31.4,22.6,0.55,4.4,blueMat); cyl(30.2,22.6,0.55,4.4,blueMat);                                 // softener / filter tanks
  base.add(box(28.2,29.6,21.9,23.4,BF,BF+3,darkMat));                                               // brine tank
  // 12/11/26 fixture detail. Top-load pair (Hinksy confirmed 12/11/26), gauge and pipe spots placed by eye
  { const cu=new THREE.MeshLambertMaterial({color:0xb87333}), chrome=new THREE.MeshLambertMaterial({color:0xc9cdd1}), smoke=new THREE.MeshLambertMaterial({color:0x2c3440});
    const disc=(u,y,v,r,t,m,face)=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,t,28),m); if(face==='v') c.rotation.x=Math.PI/2; else c.rotation.z=Math.PI/2; c.position.set(u,y,v); base.add(c); return c; };
    const vc=(u,v,r,y0,y1,m)=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,y1-y0,12),m); c.position.set(u,(y0+y1)/2,v); base.add(c); };
    [[16.3,19.0,1],[19.2,21.9,0]].forEach(([u0,u1,dry])=>{ const uc=(u0+u1)/2;
      base.add(box(u0+0.05,u1-0.05,0.9,1.3,BF+3.1,BF+3.65,whiteApp));                                 // control backsplash
      base.add(box(u0+0.3,u0+1.2,1.3,1.33,BF+3.25,BF+3.5,smoke));                                     // display
      disc(u1-0.55,BF+3.38,1.36,0.17,0.12,chrome,'v');                                                // dial
      base.add(box(u0+0.2,u1-0.2,1.45,3.3,BF+3.1,BF+3.15,new THREE.MeshLambertMaterial({color:0xe6e6e1})));  // lid
      base.add(box(uc-0.45,uc+0.45,3.18,3.3,BF+3.13,BF+3.17,smoke));                                 // lid handle recess
      base.add(box(u0+0.12,u1-0.12,3.5,3.53,BF+2.7,BF+2.76,new THREE.MeshLambertMaterial({color:0xdcdcd6}))); // top front seam
      base.add(box(u0+0.15,u1-0.15,3.5,3.55,BF+0.05,BF+0.3,new THREE.MeshLambertMaterial({color:0xd8d8d2}))); // kick plate
    });
    vc(17.0,0.6,0.2,BF+2.0,BF+2.3,chrome);                                                            // dryer vent collar
    base.add(box(34.12,34.2,11.5,13.9,BF+0.4,BF+3.0,new THREE.MeshLambertMaterial({color:0x1a7c9c}))); // boiler jacket panel
    disc(34.08,BF+2.6,11.9,0.22,0.1,whiteApp,'u'); disc(34.02,BF+2.6,11.9,0.16,0.04,smoke,'u');        // pressure / temp gauge
    base.add(box(34.1,34.16,13.0,13.6,BF+1.4,BF+1.8,darkMat));                                       // burner sight panel
    vc(35.0,11.55,0.12,BF+3.4,BC-0.25,cu); vc(35.9,13.85,0.12,BF+3.4,BC-0.25,cu);                    // supply and return
    vc(34.6,14.5,0.45,BF+3.9,BF+5.1,blueMat); vc(34.6,14.5,0.08,BF+5.1,BC-0.25,cu);                  // expansion tank
    vc(35.9,9.6,1.04,BF+4.45,BF+4.65,chrome); vc(35.9,9.6,0.3,BF+4.65,BC-0.3,grayM);                 // heater top cap and vent
    vc(34.84,9.6,0.06,BF+0.5,BF+4.2,cu);                                                             // T&P relief line
    base.add(box(34.86,34.92,9.2,10.0,BF+0.3,BF+0.9,darkMat));                                       // burner access cover
    base.add(box(U-W-0.31,U-W-0.25,17.55,19.65,BF+3.35,BF+5.45,new THREE.MeshLambertMaterial({color:0x8d939a}))); // panel door
    base.add(box(U-W-0.36,U-W-0.3,19.3,19.45,BF+4.25,BF+4.6,darkMat));                               // latch
    base.add(box(U-W-0.2,U-W-0.05,18.4,18.8,BF+5.6,BC-0.25,grayM));                                  // conduit up
    base.add(box(U-W-0.3,U-W-0.27,15.6,16.8,BF+4.6,BF+5.1,smoke));                                   // transfer switch window
  }
  // cast-iron main drain by the paneled wall, out through the back wall toward the septic tank
  base.add(box(24.6,25.1,2.6,3.1,BF+1.2,BC,darkMat));
  base.add(box(24.6,25.1,0,3.1,BF+1.2,BF+1.7,darkMat));
  // labels (≈ = placed by eye from photos, within a few feet)
  [["Family room (finished)",8,18,BF+7.5],["Bar",10.8,5.5,BF+5],["Stair up",21.9,17,BF+6.5],["Bifold door",18,DW+0.2,BF+7.6],["Laundry",19.1,2.2,BF+5],
   ["Panel ≈",U-W-0.3,18.6,BF+7],["Boiler",35.5,12.7,BF+5.2],["Water heater",35.9,9.6,BF+6.4],["Well tank",33.6,21.6,BF+6.6],
   ["Softener",30.8,22.4,BF+6.2],["Main drain → septic",24.8,1.5,BF+2.6],["Utility (unfinished)",29,8.5,BF+7.4]]
   .forEach(([t,u,v,y])=>{ const s=sprite(t,{h:2.6,size:44,weight:700,color:'#ffffff',pri:6}); s.position.set(u,y,v); s.userData.small=true; base.add(s); labelSprites.push(s); });
  // overall size only; the room sizes inside are by eye
  dimLine([W,-2],[U-W,-2],BF+0.3,base); dimLine([-2,W],[-2,V-W],BF+0.3,base);
  sizeTag("Basement ≈37' x 23' inside · room lines by eye from photos",19,-4,BF+2,base);
})();
let baseOn=false;
let holeTex=null;
function makeHole(){                       // cut the aerial open over the foundation so the basement shows in place
  scene.updateMatrixWorld(true);
  const C=document.createElement('canvas'); C.width=1024; C.height=Math.round(1024*S.sat.h/S.sat.w);
  const x=C.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,C.width,C.height); x.fillStyle='#000'; x.beginPath();
  [[-0.6,-0.6],[24.8,-0.6],[24.8,-6.4],[29.5,-6.4],[29.5,-0.6],[38.6,-0.6],[38.6,24.9],[-0.6,24.9]].forEach(([u,v],i)=>{ const p=local.localToWorld(new THREE.Vector3(u,0,v));
    const cx=(p.x-(S.sat.cx-S.sat.w/2))/S.sat.w*C.width, cy=(p.z-(S.sat.cz-S.sat.h/2))/S.sat.h*C.height; i?x.lineTo(cx,cy):x.moveTo(cx,cy); });
  x.closePath(); x.fill(); holeTex=new THREE.CanvasTexture(C); return holeTex;
}
function setBasement(on){
  baseOn=on; base.visible=on;
  const m=satMesh.material; m.alphaMap=on?(holeTex||makeHole()):null; m.alphaTest=on?0.5:0; m.needsUpdate=true;
  ground.material.alphaMap=m.alphaMap; ground.material.alphaTest=m.alphaTest; ground.material.needsUpdate=true;
  shadowCatcher.visible=!on; fill.visible=!on && $('l-lines').checked;
  requestRender();
}

function setDims(on){ SHOW_DIMS=on; dimList.forEach(o=>o.visible=on); document.getElementById('sizes').hidden=!on; requestRender(); }

