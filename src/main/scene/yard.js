// ---------- YARD (pool, decks, shed) placed from the aerials ----------
const Z = DATA.zoning;
const GY=-1; // ground level in the house frame (house sits on a 1 ft foundation)
const yard = new THREE.Group(); local.add(yard);
const poolWall=new THREE.MeshLambertMaterial({color:0xe9ebe8});
const poolWater=new THREE.MeshLambertMaterial({color:0x4aa3c8});
const deckMat=new THREE.MeshLambertMaterial({color:0x8b8a86});
// from the inspection photos: gray painted pool deck with a strip of newer bare boards, dark framing and rails, lattice skirt, green winter cover
const poolDeckMat=new THREE.MeshLambertMaterial({color:0xaeaba8}), latticeMat=new THREE.MeshLambertMaterial({color:0x4b4038,side:THREE.DoubleSide}), shedMat=new THREE.MeshLambertMaterial({color:0xb39f84}), bareWood=new THREE.MeshLambertMaterial({color:0xa98350}), deckRail=new THREE.MeshLambertMaterial({color:0xc9c8c2});
const poolCover=new THREE.Group();
const railMat=new THREE.MeshLambertMaterial({color:0x2e2c2d});
(function(){
  // Re-measured 10/19/26 on the MassGIS 2019, 2021, 2023 and 2025 flights (15 cm) plus 2011 and 2013: circle fit to the top ledge
  // gives a center within about 1 ft across years. Water about 26' across, ledge about 29', so the wall is taken as 27'.
  const pc=[46.9,-34.6], r=13.6, RL=14.6;
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(r,r,4,64,1,true),poolWall); wall.material.side=THREE.DoubleSide;
  wall.position.set(pc[0],GY+2,pc[1]); wall.castShadow=true; yard.add(wall);
  const water=new THREE.Mesh(new THREE.CircleGeometry(r-0.5,64),poolWater); water.rotation.x=-Math.PI/2; water.position.set(pc[0],GY+3.6,pc[1]); yard.add(water);
  const ledge=new THREE.Mesh(new THREE.RingGeometry(r-0.5,RL,64,1),new THREE.MeshLambertMaterial({color:0xd9dedf,side:THREE.DoubleSide}));
  ledge.rotation.x=-Math.PI/2; ledge.position.set(pc[0],GY+4,pc[1]); yard.add(ledge);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(RL,0.2,6,64),poolWall); rim.rotation.x=Math.PI/2; rim.position.set(pc[0],GY+3.9,pc[1]); yard.add(rim);
  // winter cover: sags a little toward the middle, its edge hangs over the wall. Shown October to April unless a season is picked.
  { const N=64, R=RL+0.12, pos=[], idx=[]; const rings=[[0,3.76],[0.35,3.8],[0.7,3.95],[0.88,4.12],[1,4.16],[1.014,3.8]]; rings.forEach(([k,y],i)=>{ for(let j=0;j<=N;j++){ const a=j/N*Math.PI*2, w=i<4?0.05*Math.sin(a*7+k*9)*k:0; pos.push(Math.cos(a)*R*k,GY+y+w-(i===5?0.3*Math.abs(Math.sin(a*9))+0.2:0),Math.sin(a)*R*k); } });
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<N;j++){ const a=i*(N+1)+j, b=a+N+1; idx.push(a,a+1,b,b,a+1,b+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0x1f8a62,side:THREE.DoubleSide})); m.position.set(pc[0],0,pc[1]); m.receiveShadow=true; poolCover.add(m); yard.add(poolCover); }
  // pool deck: about 19' wide on the house side, from 9.5' behind the house to the pool ledge; stairs off the south end
  (function(){
    const top=GY+3.85, R=RL+0.1, U0=40.5, U1=59.5, VE=-9.5, arcV=u=>pc[1]+Math.sqrt(R*R-(u-pc[0])**2);
    const pts=[[U0,VE],[U1,VE]];
    for(let i=0;i<=24;i++){ const u=U1-(U1-U0)*i/24; pts.push([u,arcV(u)]); }
    yard.add(extrudePoly(pts,[],GY,top-0.75-GY,latticeMat,null));                   // lattice skirt
    yard.add(extrudePoly(pts,[],top-0.75,0.65,railMat,null)); yard.add(extrudePoly(pts,[],top-0.1,0.1,poolDeckMat,null));                  // deck boards
    const rh=3, rt=0.25, y1=top+rh, vN=arcV(U1), vS=arcV(U0), s0=-12.5, s1=-15.5;
    yard.add(box(U1-rt,U1,vN,VE,y1-0.25,y1,railMat));                             // north rail (dark in every flight)
    yard.add(box(U0,U1,VE-rt,VE,y1-0.25,y1,railMat));                             // house-side rail
    yard.add(box(U0,U0+rt,s0,VE,y1-0.25,y1,railMat)); yard.add(box(U0,U0+rt,vS,s1,y1-0.25,y1,railMat));   // south rail, opening for the stairs
    [[U0+0.2,VE-0.25],[U1-0.25,VE-0.25],[U1-0.25,vN+0.3],[U0+0.2,vS+0.3],[U0+0.2,s0],[U0+0.2,s1]].forEach(([u,v])=>yard.add(box(u-0.2,u+0.2,v-0.2,v+0.2,GY,y1,railMat)));
    // a second rail at knee height, balusters on the stair side and one bare new post in the middle of the house side
    const bal=[]; for(let v=vS+0.5;v<s1;v+=0.42) bal.push([U0+0.05,U0+0.17,v,v+0.12,top,y1-0.25]); for(let v=s0+0.3;v<VE-0.3;v+=0.42) bal.push([U0+0.05,U0+0.17,v,v+0.12,top,y1-0.25]);
    yard.add(boxes([[U1-rt,U1,vN,VE,top+1.2,top+1.45],[U0,U1,VE-rt,VE,top+1.2,top+1.45],...bal],railMat)); yard.add(box((U0+U1)/2-0.17,(U0+U1)/2+0.17,VE-0.02,VE+0.3,top-0.7,y1,bareWood));
    for(let s=0;s<6;s++){ const h=top-(s+1)*(top-GY)/6.5; yard.add(box(U0-(s+1)*0.95,U0-s*0.95,s1+0.1,s0-0.1,GY,h,deckMat)); }   // stairs down toward the south
  })();
  // back deck off the rear wall, wrapping behind the porch corner: about 13' x 12' from the 2019-2023 aerials and the 8/22/26 septic plan
  yard.add(box(-3,9.8,-12.2,-2.86,GY,GY+2.2,deckMat)); yard.add(box(0.2,9.8,-2.86,-0.1,GY,GY+2.2,deckMat));
  // its rail, seen through the kitchen window: light gray caps, square balusters, posts with caps
  { const L=[], y=GY+2.2, rail=(ax,a,b,c)=>{ const q=(x0,x1,w,y0,y1)=>L.push(ax==='u'?[x0,x1,c-w,c+w,y0,y1]:[c-w,c+w,x0,x1,y0,y1]); q(a,b,0.23,y+2.85,y+3.0); q(a,b,0.08,y+2.6,y+2.85); q(a,b,0.08,y+0.25,y+0.45); const n=Math.round((b-a)/0.42); for(let i=1;i<n;i++){ const x=a+(b-a)*i/n; q(x-0.06,x+0.06,0.06,y+0.45,y+2.6); } const k=Math.max(1,Math.round((b-a)/6)); for(let i=0;i<=k;i++){ const x=Math.min(b-0.17,Math.max(a+0.17,a+(b-a)*i/k)); q(x-0.17,x+0.17,0.17,y,y+3.25); q(x-0.22,x+0.22,0.22,y+3.25,y+3.35); } };
    rail('u',-3,9.8,-12.03); rail('v',-12.2,-0.1,9.63); rail('v',-12.2,-2.9,-2.83); yard.add(boxes(L,deckRail)); }
  // the one shed on the lot: 10' x 16', ridge east-west, at the back of the yard just past the new leach field.
  // Same spot as the 2011 MassGIS roof outline; still there in 2021, 2023 and 2025. No shed shows near the north line on any flight (2011-2025).
  function shed(u,v,w,d,col,roofCol,rot){ const g=new THREE.Group(); g.position.set(u,GY,v); g.rotation.y=rot||0; yard.add(g);
    g.add(box(-d/2,d/2,-w/2,w/2,0,7,shedMat));
    const s=[[-w/2-0.4,7],[0,7+w/2*7/12],[w/2+0.4,7]]; const rm=new THREE.MeshLambertMaterial({color:roofCol});
    g.add(prism(s.concat(s.slice().reverse().map(p=>[p[0],p[1]-0.35])),-d/2-0.4,d/2+0.4,rm));
    g.add(prism([[-w/2,7],[0,7+w/2*7/12-0.3],[w/2,7]],-d/2,-d/2+0.2,shedMat));
    // tan doors to match, white rake boards and a white gable vent (inspection photos, taken from the house)
    g.add(box(-d/2-0.05,-d/2+0.05,-1.6,1.6,0,6.3,shedMat)); g.add(box(-d/2-0.12,-d/2,-0.55,0.55,8.55,8.95,trimMat));
    [-1,1].forEach(sd=>{ const len=Math.hypot(w/2+0.4,(w/2)*7/12+0.2), r=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.34,len),trimMat); r.position.set(-d/2-0.42,7+w/4*7/12-0.12,sd*(w/4+0.2)); r.rotation.x=sd*Math.atan2(7,12); g.add(r); });
    // 12/11/26 detail: double doors, corner boards, skid band, side window, fascia (style is an estimate from the aerials)
    const dk=new THREE.MeshLambertMaterial({color:0x3a2a20}), gl=new THREE.MeshLambertMaterial({color:0x3d5666}), X=-d/2-0.1;
    g.add(box(X-0.02,X+0.06,-0.04,0.04,0,6.3,dk));
    [-1,1].forEach(sd=>{
      g.add(box(X-0.16,X-0.04,sd*0.22-0.05,sd*0.22+0.05,3.0,3.7,dk)); });
    [[-d/2,-w/2],[-d/2,w/2],[d/2,-w/2],[d/2,w/2]].forEach(([x,z])=>g.add(box(x-0.2,x+0.2,z-0.2,z+0.2,0,7.05,trimMat)));
    g.add(box(-d/2-0.04,d/2+0.04,-w/2-0.04,w/2+0.04,0,0.35,dk));
    g.add(box(1.0,3.6,w/2-0.02,w/2+0.06,3.6,5.6,gl)); g.add(box(0.85,3.75,w/2+0.04,w/2+0.12,3.45,3.6,trimMat)); g.add(box(0.85,3.75,w/2+0.04,w/2+0.12,5.6,5.75,trimMat));
    g.add(box(0.85,1.0,w/2+0.04,w/2+0.12,3.45,5.75,trimMat)); g.add(box(3.6,3.75,w/2+0.04,w/2+0.12,3.45,5.75,trimMat)); g.add(box(2.25,2.35,w/2+0.06,w/2+0.1,3.6,5.6,trimMat));
    [-1,1].forEach(sd=>g.add(box(-d/2-0.4,d/2+0.4,sd*(w/2+0.35)-0.1,sd*(w/2+0.35)+0.1,6.75,7.05,trimMat))); }
  shed(38.8,-74.4,10,16,null,0x8d857a,Math.PI/2);   // gable end with the door faces the house
})();
const yardLabels=new THREE.Group(); local.add(yardLabels);
