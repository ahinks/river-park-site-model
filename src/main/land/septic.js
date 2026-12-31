// ---------- SEPTIC: proposed system, plan by L. McCool dated Aug 22, 2026 (sheets 1-4) ----------
// Laid out from the house the way the plan dimensions it: sewer leaves the back wall ~23-25' from the south end,
// 20' of SCH 40 to a new 1,500 gal 2-comp tank (10'6" x 5'8"), ~30' to the D-box, then a 9' x 33' Eljen B43 bed
// (2 rows x 8 modules, laterals 4.5' apart, 2.25' to the edge). Existing tank is pumped and filled.
const septic=new THREE.Group(); local.add(septic);
// sewer line set on the basement drain exit seen in the walkthrough (within ~2' of where the plan draws it)
const SEP={sewerU:24.8, tank:{u0:21.97,u1:27.63,v0:-30.5,v1:-20}, db:{u:24.8,v:-61}, field:{u0:30.1,u1:63.1,v0:-64.4,v1:-55.4},
           ip:[57.2,-59.9], oh1:[33.7,-60.2], p1:[36.8,-60.5], oh2:[6.8,-40.9], well:[35.7,51.3]};  // 12/8/26: 27 ft straight out from where the supply pipe leaves the front wall at the utility (north) end, on the 1966 driller's tie read from the north corner; the 2026 septic plan's spot near the porch end is the backup
(function(){
  const pipe=0x5a4a3a, concrete=new THREE.MeshLambertMaterial({color:0x9a958c}), riser=new THREE.MeshLambertMaterial({color:0x2f7d3a});
  const T=SEP.tank, Fd=SEP.field;
  // building sewer, tank, effluent line, D-box, header to the bed
  septic.add(ribbon([[SEP.sewerU,0],[SEP.sewerU,T.v1]],0.55,GY+0.4,pipe,1));
  septic.add(box(T.u0,T.u1,T.v0,T.v1,GY-0.1,GY+0.3,concrete));
  [T.v1-1.2,(T.v0+T.v1)/2,T.v0+1.2].forEach(v=>{ const r=new THREE.Mesh(new THREE.CylinderGeometry(1,1,0.5,20),riser); r.position.set(SEP.sewerU,GY+0.45,v); septic.add(r); });
  septic.add(ribbon([[SEP.sewerU,T.v0],[SEP.db.u,SEP.db.v]],0.55,GY+0.4,pipe,1));
  septic.add(box(SEP.db.u-0.9,SEP.db.u+0.9,SEP.db.v-0.55,SEP.db.v+0.55,GY-0.1,GY+0.4,concrete));
  septic.add(ribbon([[SEP.db.u,SEP.db.v],[Fd.u0,SEP.db.v]],0.45,GY+0.4,pipe,1));
  // Eljen bed: outline, sand bed, two rows of 8 modules
  const bed=[[Fd.u0,Fd.v0],[Fd.u1,Fd.v0],[Fd.u1,Fd.v1],[Fd.u0,Fd.v1]];
  septic.add(flat(bed,GY+0.22,0xe0b77a,0.45,5));
  septic.add(ribbon(bed.concat([bed[0]]),0.6,GY+0.5,0xe08a2e,1));
  const modMat=new THREE.MeshBasicMaterial({color:0xf2efe6,transparent:true,opacity:0.95,depthWrite:false});
  [Fd.v0+2.25,Fd.v0+6.75].forEach(lv=>{ for(let i=0;i<8;i++){ const u0=Fd.u0+0.5+i*4;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.8,3),modMat); m.rotation.x=-Math.PI/2; m.position.set(u0+1.95,GY+0.3,lv); m.renderOrder=6; septic.add(m); } });
  [Fd.v0+2.25,Fd.v0+6.75].forEach(lv=>septic.add(ribbon([[Fd.u0,lv],[Fd.u1,lv]],0.25,GY+0.45,0x6b4a2a,1)));   // laterals
  // inspection port, remote vent at the far end
  const ipm=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,1.2,12),new THREE.MeshLambertMaterial({color:0xf0f0f0})); ipm.position.set(SEP.ip[0],GY+0.6,SEP.ip[1]); septic.add(ipm);
  septic.add(box(Fd.u1+0.4,Fd.u1+0.9,(Fd.v0+Fd.v1)/2-0.25,(Fd.v0+Fd.v1)/2+0.25,GY,GY+3,new THREE.MeshLambertMaterial({color:0xf0f0f0})));
  // soil test pits and perc test (Aug 12, 2026)
  [[SEP.oh1,'OH1'],[SEP.oh2,'OH2'],[SEP.p1,'P-1']].forEach(([[u,v],t])=>{ const p=new THREE.Mesh(new THREE.CircleGeometry(t==='P-1'?1:2,16),new THREE.MeshBasicMaterial({color:0x8a5a2b,transparent:true,opacity:0.9,depthWrite:false}));
    p.rotation.x=-Math.PI/2; p.position.set(u,GY+0.32,v); p.renderOrder=7; septic.add(p);
    const s=sprite(t,{h:3,size:44,weight:700,color:'#ffe2c2'}); s.position.set(u,GY+3,v); s.userData.small=true; septic.add(s); labelSprites.push(s); });
  [['New 1,500 gal septic tank',SEP.sewerU,(T.v0+T.v1)/2,7],['D-box',SEP.db.u,SEP.db.v,5],['New leach field (Eljen B43)',(Fd.u0+Fd.u1)/2,(Fd.v0+Fd.v1)/2,7],
   ['Inspection port',SEP.ip[0],SEP.ip[1],4.5],['Vent',Fd.u1+0.6,(Fd.v0+Fd.v1)/2,5]]
   .forEach(([t,u,v,y])=>{ const s=sprite(t,{h:t.length>12?5.5:4,size:44,weight:700,color:'#ffd6a8',pri:3}); s.position.set(u,y,v); s.userData.small=true; septic.add(s); labelSprites.push(s); });
})();
// private well (front yard, from the plan) with the Title 5 setback rings: 50' to the tank, 100' to the leach field
const well=new THREE.Group(); local.add(well);
(function(){
  const [wu,wv]=SEP.well;
  const head=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,1.8,14),new THREE.MeshLambertMaterial({color:0x2d6fb8})); head.position.set(wu,GY+0.9,wv); well.add(head);
  const ring=r=>{ const pts=[]; for(let i=0;i<=72;i++){ const a=i/72*Math.PI*2; pts.push([wu+r*Math.cos(a), wv+r*Math.sin(a)]); } return pts; };
  well.add(ribbon(ring(50),0.5,GY+0.42,0x5aa9e6,0.9)); well.add(ribbon(ring(100),0.5,GY+0.42,0x2d6fb8,0.9));
  [["Well",wu,wv,5],["50' from well",wu+50*0.71,wv-50*0.71,4],["100' from well",wu+100*0.6,wv-100*0.8,4]]
    .forEach(([t,u,v,y])=>{ const s=sprite(t,{h:4.5,size:44,weight:700,color:'#cfe6ff',pri:t==='Well'?4:2}); s.position.set(u,y,v); s.userData.small=true; well.add(s); labelSprites.push(s); });
  // search areas: main spot straight out from where the supply pipe leaves the front wall at the utility (north) end; backup at the 2026 septic plan's spot near the porch end
  const box2=(u0,u1,v0,v1,op,lw)=>{ const Q=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]; well.add(flat(Q,GY+0.38,0x5aa9e6,op,5)); well.add(ribbon(Q.concat([Q[0]]),lw,GY+0.46,0xcfe6ff,0.95)); };
  box2(31.7,39.7,47.5,54.5,0.2,0.35); box2(-4.5,3.5,47.5,54.5,0.08,0.22);
  // the 1966 driller's two tapes, 27'1" and 44'9" from the front corners, read from the north corner
  const T=[35.7,51.3], dash=(a,b)=>{ const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/2)); for(let i=0;i<n;i+=2){ const p=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]; well.add(ribbon([p(i),p(Math.min(n,i+1))],0.3,GY+0.48,0xffe08a,0.95)); } };
  dash([38.04,24.34],T); dash([0,24.34],T);
  [["27'1\"",36.4,37.5],["44'9\"",17,37]].forEach(([t,u,v])=>{ const s=sprite(t,{h:3.4,size:40,weight:700,color:'#ffe9a6',pri:3}); s.position.set(u,3,v); s.userData.small=true; well.add(s); labelSprites.push(s); });
  [['Look here first',35.7,56.5],['Septic plan spot',-0.5,56.5]].forEach(([t,u,v])=>{ const s=sprite(t,{h:3.4,size:40,weight:600,color:'#cfe6ff',pri:2}); s.position.set(u,3,v); s.userData.small=true; well.add(s); labelSprites.push(s); });
  // where the supply line leaves the foundation: confirmed on site by Alex, 12/8/26 (front wall, utility end, by the pressure tank)
  { const m=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,1.2,12),new THREE.MeshLambertMaterial({color:0x2d6fb8})); m.rotation.x=Math.PI/2; m.position.set(34.8,GY+0.4,24.9); well.add(m);
    const r=[]; for(let i=0;i<=36;i++){ const a=i/36*Math.PI*2; r.push([34.8+1.6*Math.cos(a),25.6+1.6*Math.sin(a)]); } well.add(ribbon(r,0.3,GY+0.5,0xffffff,0.95));
    const s=sprite('Well line exits here (confirmed)',{h:3.2,size:40,weight:600,color:'#cfe6ff',pri:3}); s.position.set(34.8,4.5,27.5); s.userData.small=true; well.add(s); labelSprites.push(s); }

})();

function lbl(t,u,v,y,o){ const s=sprite(t,Object.assign({h:7,size:48,weight:600,pri:4},o||{})); s.position.set(u,y,v); s.userData.small=true; yardLabels.add(s); labelSprites.push(s); return s; }
lbl('Pool',46.9,-34.6,8); lbl('Shed',38.8,-74.4,13); lbl('Deck',3.4,-7,7);

