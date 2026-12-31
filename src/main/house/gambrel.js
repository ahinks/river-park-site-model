// ---- Gambrel profile (v = depth from back wall, y = height above 1st floor). Lower slopes ~67 deg, upper ~5/12. ----
const G={eB:-0.7,eF:25.0,eY:8.3,bB:2.9,bF:21.4,bY:16.7,rV:12.15,rY:20.55,DU0:2.37,DU1:35.61};
const dormerY=v=>17.35+(v+0.5)*((G.rY-17.35)/(G.rV+0.5));

// 2nd-floor geometry is trimmed to the underside of the roof so the walls follow the gambrel.
const clipU={uInv:{value:new THREE.Matrix4()}};
const CLIP_GLSL=`
 float H=vL.y+9.0; float v=vL.z; float u=vL.x; float hr;
 if(v<${G.bB.toFixed(2)}) hr=${G.eY.toFixed(2)}+(v-(${G.eB.toFixed(2)}))*${((G.bY-G.eY)/(G.bB-G.eB)).toFixed(4)};
 else if(v<${G.rV.toFixed(2)}) hr=${G.bY.toFixed(2)}+(v-${G.bB.toFixed(2)})*${((G.rY-G.bY)/(G.rV-G.bB)).toFixed(4)};
 else if(v<${G.bF.toFixed(2)}) hr=${G.bY.toFixed(2)}+(${G.bF.toFixed(2)}-v)*${((G.rY-G.bY)/(G.bF-G.rV)).toFixed(4)};
 else hr=${G.eY.toFixed(2)}+(${G.eF.toFixed(2)}-v)*${((G.bY-G.eY)/(G.eF-G.bF)).toFixed(4)};
 if(u>${G.DU0}&&u<${G.DU1}&&v<${G.rV.toFixed(2)}) hr=max(hr,17.35+(v+0.5)*${((G.rY-17.35)/(G.rV+0.5)).toFixed(4)});
 if(H>hr-0.35) discard;`;
function clipped(mat){
  const m=mat.clone(); m.side=THREE.DoubleSide;
  m.onBeforeCompile=sh=>{
    sh.uniforms.uInv=clipU.uInv;
    sh.vertexShader='uniform mat4 uInv;\nvarying vec3 vL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vL=(uInv*modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='varying vec3 vL;\n'+sh.fragmentShader.replace('void main() {','void main() {'+CLIP_GLSL);
  };
  m.customProgramCacheKey=()=>'gambrelclip'; m.userData.clip=true;
  return m;
}
const clipDepth=(()=>{ const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}); const c=clipped(d); c.side=THREE.FrontSide; return c; })();
const glassSolid=new THREE.MeshLambertMaterial({color:0x4b6373});
const M1={wall:wallMat1,glass:glassMat,glassS:glassSolid,trim:trimMat,edge:edgeMat,shutter:shutterMat};
const M2={wall:clipped(wallMat2),glass:clipped(glassMat),glassS:clipped(glassSolid),trim:clipped(trimMat),edge:clipped(edgeMat),shutter:clipped(shutterMat)};

function shapeOf(outer,holes){
  const s=new THREE.Shape(outer.map(p=>new THREE.Vector2(p[0],p[1])));
  (holes||[]).forEach(h=>s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],p[1])))));
  return s;
}
// The walls are drawn in pieces between the openings. An outline along the join of two pieces reads as a crack in the siding, so
// outline segments lying flat on an outside wall face are dropped. a and b are in house coordinates; corners of the house stay.
const FACES=[['x',-0.1],['x',0],['x',37.97],['x',38.04],['x',38.14],['z',0],['z',21.24],['z',24.34]];
function onSeam(a,b){ let n=0; for(const [k,c] of FACES) if(Math.abs(a[k]-c)<0.065&&Math.abs(b[k]-c)<0.065) n++; return n>0; }
function wallEdges(g){ const e=new THREE.EdgesGeometry(g,30), P=e.attributes.position, out=[], a=new THREE.Vector3(), b=new THREE.Vector3();
  for(let i=0;i<P.count;i+=2){ a.fromBufferAttribute(P,i); b.fromBufferAttribute(P,i+1); if(!onSeam(a,b)) out.push(a.x,a.y,a.z,b.x,b.y,b.z); }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',new THREE.Float32BufferAttribute(out,3)); return o; }
function extrudePoly(outer,holes,y0,h,mat,edge){
  const g=new THREE.ExtrudeGeometry(shapeOf(outer,holes),{depth:h,bevelEnabled:false});
  g.rotateX(Math.PI/2); g.translate(0,y0+h,0);
  const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=true; if(mat.userData.clip) m.customDepthMaterial=clipDepth;
  const grp=new THREE.Group(); grp.add(m);
  if(edge){ grp.add(new THREE.LineSegments(wallEdges(g),edge)); }
  return grp;
}
function box(u0,u1,v0,v1,y0,y1,mat){
  const g=new THREE.BoxGeometry(Math.abs(u1-u0),y1-y0,Math.abs(v1-v0));
  const m=new THREE.Mesh(g,mat); m.position.set((u0+u1)/2,(y0+y1)/2,(v0+v1)/2); m.castShadow=!mat.transparent; m.receiveShadow=true; if(mat.userData.clip) m.customDepthMaterial=clipDepth; return m;
}
// many small boxes [u0,u1,v0,v1,y0,y1] as one mesh: railings, trim, steps
function boxes(list,mat){ const p=[], n=[]; list.forEach(([u0,u1,v0,v1,y0,y1])=>{ const g=new THREE.BoxGeometry(Math.abs(u1-u0),y1-y0,Math.abs(v1-v0)).toNonIndexed(), P=g.attributes.position, N=g.attributes.normal;
    for(let i=0;i<P.count;i++){ p.push(P.getX(i)+(u0+u1)/2,P.getY(i)+(y0+y1)/2,P.getZ(i)+(v0+v1)/2); n.push(N.getX(i),N.getY(i),N.getZ(i)); } g.dispose(); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); const m=new THREE.Mesh(g,mat); m.castShadow=m.receiveShadow=true; return m; }
// profile in (v,y), extruded along u from u0 to u1
function prism(pts,u0,u1,mat){
  const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
  const g=new THREE.ExtrudeGeometry(s,{depth:u1-u0,bevelEnabled:false}); g.rotateY(-Math.PI/2); g.translate(u1,0,0);
  const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=true; return m;
}
function planPlane(F,y){
  const a=F.texA,b=F.texB,w=b[0]-a[0],d=b[1]-a[1];
  const g=new THREE.PlaneGeometry(w,d); g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex(F.tex),transparent:true,alphaTest:0.5}));
  m.position.set(a[0]+w/2,y,a[1]+d/2); m.receiveShadow=true; return m;
}
function openings(F,grp,M,sill,uMax,vMax,shutterSides){
  F.openings.forEach(o=>{
    // the traced openings run up to 0.05 ft past the wall face; trim them flush so the panels above and below a window meet the siding
    const u0=Math.max(0,o.a[0]), v0=Math.max(0,o.a[1]), u1=Math.min(uMax,o.b[0]), v1=Math.min(F.walls[0].outer.reduce((m,p)=>Math.max(m,p[1]),0),o.b[1]);
    if(o.kind==='solid'){ grp.add(box(u0,u1,v0,v1,0,8,M.wall)); return; }
    // the panels above and below reach a little into the wall on each side, so the tracing's hairline gaps don't show as cracks
    const ov=0.08, along=(u1-u0)>(v1-v0), pu=along?ov:0, pv=along?0:ov, panel=(y0,y1)=>grp.add(box(u0-pu,u1+pu,v0-pv,v1+pv,y0,y1,M.wall));
    panel(6.8,8);
    const front=o.a[1]>vMax-1, south=u1<1, north=u0>uMax-1;
    const alongU=(u1-u0)>(v1-v0);                 // wall runs along u (front/back walls)
    if(o.kind==='window'){
      panel(0,sill);
      // solid glass set back in the wall, white casing proud of the outside face
      if(alongU){
        const out = v0<1 ? -1 : 1, face = out<0 ? v0 : v1, f0=face+out*0.02, f1=face+out*0.16;
        const vv=[Math.min(f0,f1),Math.max(f0,f1)], mid=(v0+v1)/2;
        grp.add(box(u0,u1,mid-0.05,mid+0.05,sill,6.8,M.glassS));
        grp.add(box(u0-0.3,u0+0.05,vv[0],vv[1],sill-0.2,7.05,M.trim)); grp.add(box(u1-0.05,u1+0.3,vv[0],vv[1],sill-0.2,7.05,M.trim));
        grp.add(box(u0-0.3,u1+0.3,vv[0],vv[1],6.75,7.05,M.trim)); grp.add(box(u0-0.4,u1+0.4,vv[0]-out*0.05,vv[1]+out*0.05,sill-0.25,sill,M.trim));
        grp.add(box(u0,u1,vv[0],vv[1],(sill+6.8)/2-0.08,(sill+6.8)/2+0.08,M.trim));
        const n=Math.max(1,Math.round((u1-u0)/3.3)); for(let i=1;i<n;i++){ const x=u0+(u1-u0)*i/n; grp.add(box(x-0.18,x+0.18,vv[0],vv[1],sill,6.8,M.trim)); }
      } else {
        const out = u0<1 ? -1 : 1, face = out<0 ? u0 : u1, f0=face+out*0.02, f1=face+out*0.16;
        const uu=[Math.min(f0,f1),Math.max(f0,f1)], mid=(u0+u1)/2;
        grp.add(box(mid-0.05,mid+0.05,v0,v1,sill,6.8,M.glassS));
        grp.add(box(uu[0],uu[1],v0-0.3,v0+0.05,sill-0.2,7.05,M.trim)); grp.add(box(uu[0],uu[1],v1-0.05,v1+0.3,sill-0.2,7.05,M.trim));
        grp.add(box(uu[0],uu[1],v0-0.3,v1+0.3,6.75,7.05,M.trim)); grp.add(box(uu[0]-out*0.05,uu[1]+out*0.05,v0-0.4,v1+0.4,sill-0.25,sill,M.trim));
        grp.add(box(uu[0],uu[1],v0,v1,(sill+6.8)/2-0.08,(sill+6.8)/2+0.08,M.trim));
        const n=Math.max(1,Math.round((v1-v0)/3.3)); for(let i=1;i<n;i++){ const x=v0+(v1-v0)*i/n; grp.add(box(uu[0],uu[1],x-0.18,x+0.18,sill,6.8,M.trim)); }
      }
      // 12/15/26: a shutter is skipped where it would land on a neighboring opening (the paired gable windows upstairs),
      // so the pair reads as one mulled unit instead of overlapping shutters fighting the next window's casing
      const free=(a0,a1,b0,b1)=>!F.openings.some(p=>p!==o&&p.a[0]<a1+0.3&&p.b[0]>a0-0.3&&p.a[1]<b1+0.3&&p.b[1]>b0-0.3);
      if(front&&shutterSides.front){ if(free(u0-1.6,u0-0.4,v0,v1)) grp.add(box(u0-1.6,u0-0.4,v1+0.02,v1+0.2,sill,6.8,M.shutter)); if(free(u1+0.4,u1+1.6,v0,v1)) grp.add(box(u1+0.4,u1+1.6,v1+0.02,v1+0.2,sill,6.8,M.shutter)); }
      if((south||north)&&shutterSides.ends){ const uu=south?[u0-0.2,u0-0.02]:[u1+0.02,u1+0.2];
        if(free(u0,u1,v0-1.6,v0-0.4)) grp.add(box(uu[0],uu[1],v0-1.6,v0-0.4,sill,6.8,M.shutter)); if(free(u0,u1,v1+0.4,v1+1.6)) grp.add(box(uu[0],uu[1],v1+0.4,v1+1.6,sill,6.8,M.shutter)); }
    } else if(front){ grp.add(box(u0+0.1,u1-0.1,v0+0.1,v1-0.15,0,6.8,doorMat)); }
  });
}

// 1st floor
const f1 = new THREE.Group(); local.add(f1);
const H1=HS.fp1;
f1.add(extrudePoly(H1.footprint,[],-0.9,0.9,slabMat,null));
f1.add(planPlane(H1,0.03));
H1.walls.forEach(p=>f1.add(extrudePoly(p.outer,p.holes,0,8,wallMat1,edgeMat)));
openings(H1,f1,M1,3,38.04,24.34,{front:true,ends:true});
// white corner posts, as on any vinyl-sided house (their exact width is an estimate)
[[0,24.34],[38.04,24.34],[38.04,0]].forEach(([u,v])=>{ const x=u<1?[-0.09,0.36]:[37.68,38.13], z=v<1?[-0.09,0.36]:[23.98,24.43]; f1.add(box(x[0],x[1],z[0],z[1],-0.1,7.98,trimMat)); });
// porch
const P=HS.porch; const pu0=P.a[0],pu1=P.b[0],pv0=P.a[1],pv1=P.b[1];
f1.add(box(pu0,pu1,pv0,pv1,-0.9,0.0,slabMat));
// 12/15/26 z-fighting fix: posts stand 0.04 proud of the knee walls, screens sit 0.08 inside them and start on the knee wall cap, so no two faces share a plane
[[pu0,pv0],[pu0,pv1],[pu1-0.5,pv0],[pu1-0.5,pv1],[pu0,(pv0+pv1)/2]].forEach(([u,v])=>{ const v0=Math.min(v,pv1-0.5); f1.add(box(u-0.04,u+0.5+(u>pu0+1?-0.02:0.04),v0-(v0<=pv0+0.01?0.04:0),v0+0.5+(v0>=pv1-0.51?0.04:0),0,8,trimMat)); });
f1.add(box(pu0+0.08,pu0+0.2,pv0+0.08,pv1-0.08,2.42,7.98,screenMat));
f1.add(box(pu0+0.08,pu1-0.02,pv0+0.08,pv0+0.2,2.42,7.98,screenMat));
f1.add(box(pu0+0.08,pu1-0.02,pv1-0.2,pv1-0.08,2.42,7.98,screenMat));
f1.add(box(pu0,pu0+0.4,pv0,pv1,0,2.4,trimMat));
f1.add(box(pu0,pu1,pv0,pv0+0.4,0,2.4,trimMat));
f1.add(box(pu0,pu1,pv1-0.4,pv1,0,2.4,trimMat));
(function(){ const vm=(pv0+pv1)/2, run=(pv1-pv0)/2+0.8, rise=run*8/12;
  const top=[[pv0-0.8,8.3],[vm,8.3+rise],[pv1+0.8,8.3]];
  const slab=top.concat(top.slice().reverse().map(p=>[p[0],p[1]-0.45]));
  f1.add(prism(slab,pu0-0.6,0.12,roofMat));   // ends inside the house wall, so its end cap never meets the siding face
  f1.add(prism([[pv0,8],[vm,8+rise-0.3],[pv1,8]],pu0,pu0+0.4,wallMat1));   // south gable end
  f1.add(box(pu0-0.05,pu0+0.45,vm-0.9,vm+0.9,10.2,11.6,glassMat)); })();
// exterior chimney on the fireplace bump, north gable end
const chim = new THREE.Group(); f1.add(chim);
chim.add(box(38.05,40.6,10.0,14.7,0,8,brickMat));
chim.add(box(38.04,39.96,9.56,15.06,7.97,8.1,roofMat));   // shingled cap on the fireplace bump, which was open at the top
chim.add(box(38.05,40.1,10.6,14.1,8,22.9,brickMat));
// from the inspection photo: two weathered courses stepping out at the top, then a cracked cement crown
chim.add(box(37.95,40.2,10.5,14.2,22.9,23.35,brickOldMat)); chim.add(box(37.99,40.16,10.54,14.16,23.35,23.8,brickOldMat)); chim.add(box(38.05,40.1,10.6,14.1,23.8,24.15,crownMat));
// front stoop (rough concrete) and the front door's casing, shutters and knob: street and inspection photos; stoop size by eye
f1.add(boxes([[16.2,21.5,24.36,28.0,-1.3,-0.22],[16.7,21.0,28.0,29.0,-1.3,-0.65]],stepMat));
f1.add(boxes([[16.95,17.4,24.3,24.5,-0.05,7.1],[20.3,20.75,24.3,24.5,-0.05,7.1],[16.95,20.75,24.3,24.5,6.8,7.15]],trimMat)); f1.add(boxes([[15.55,16.8,24.36,24.54,0,6.9],[20.9,22.15,24.36,24.54,0,6.9]],shutterMat));
f1.add(boxes([17.75,18.95].flatMap(u=>[[0.5,2.4],[2.9,4.9],[5.3,6.1]].map(([a,b])=>[u,u+0.95,24.1,24.24,a,b])),doorMat));
// porch, road side: the street photo shows siding at the far end and a white door with a barred lower half on two concrete steps
{ const z=pv1, d0=-13.7, d1=-11.0; f1.add(box(pu0-0.02,d0-0.2,z-0.1,z+0.06,0,8,wallMat1));
  f1.add(boxes([[d0-0.2,d0,z,z+0.12,0,7.0],[d1,d1+0.2,z,z+0.12,0,7.0],[d0-0.2,d1+0.2,z,z+0.12,6.8,7.1],[d0,d0+0.35,z-0.02,z+0.08,0.05,6.8],[d1-0.35,d1,z-0.02,z+0.08,0.05,6.8],[d0,d1,z-0.02,z+0.08,0.05,0.7],[d0,d1,z-0.02,z+0.08,3.0,3.35],[d0,d1,z-0.02,z+0.08,6.4,6.8],...[0.75,1.2,1.65].map(x=>[d0+x,d0+x+0.12,z-0.01,z+0.07,0.7,3.0]),[d0,d1,z-0.01,z+0.07,1.75,1.87]],trimMat));
  f1.add(box(d0+0.3,d1-0.3,z+0.005,z+0.02,0.6,6.5,glassSolid)); f1.add(boxes([[d0-0.7,d1+0.7,z+0.05,z+2.2,-1.3,-0.25],[d0-0.7,d1+0.7,z+2.2,z+3.2,-1.3,-0.65]],stepMat)); }

// 2nd floor (back wall flush with the 1st-floor back wall: full rear shed dormer)
const f2 = new THREE.Group(); local.add(f2); f2.position.y=9;
const H2=HS.fp2;
f2.add(extrudePoly(H2.footprint,[[[20.45,12.1],[23.42,12.1],[23.42,20.05],[20.45,20.05]]],-1,1,slabMat,edgeMat));   // the hole is the stairwell
f2.add(planPlane(H2,0.03));
H2.walls.forEach(p=>f2.add(extrudePoly(p.outer,p.holes,0,8,M2.wall,M2.edge)));
openings(H2,f2,M2,2.6,37.95,21.22,{front:false,ends:true});

// roof: gambrel front and gable ends, shed dormer across the back between the end notches
const roof = new THREE.Group(); local.add(roof);
(function(){
  const thick=p=>p.concat(p.slice().reverse().map(q=>[q[0],q[1]-0.5]));
  roof.add(prism(thick([[G.rV,G.rY],[G.bF,G.bY],[G.eF,G.eY]]),-0.45,38.5,roofMat));           // front gambrel, full length
  const back=thick([[G.eB,G.eY],[G.bB,G.bY],[G.rV,G.rY]]);
  roof.add(prism(back,-0.45,G.DU0,roofMat)); roof.add(prism(back,G.DU1,38.5,roofMat));            // back slopes only at the end notches
  const yAt=v=>v<G.bB?G.eY+(v-G.eB)*(G.bY-G.eY)/(G.bB-G.eB):v>G.bF?G.eY+(G.eF-v)*(G.bY-G.eY)/(G.eF-G.bF):0;
  const gable=[[0,8],[24.34,8],[24.34,yAt(24.34)-0.3],[G.bF,G.bY-0.3],[G.rV,G.rY-0.3],[G.bB,G.bY-0.3],[0,yAt(0)-0.3]];
  // 12/15/26: the gable infill starts at the top of the 2nd floor walls (y 17). It used to start at y 8 and covered the
  // upstairs gable windows with a flat white wall, leaving only their casings and shutters showing.
  const g17=(p,q)=>{ const t=(17-p[1])/(q[1]-p[1]); return [p[0]+(q[0]-p[0])*t,17]; };
  const gTop=[g17([G.bB,G.bY-0.3],[G.rV,G.rY-0.3]),g17([G.bF,G.bY-0.3],[G.rV,G.rY-0.3]),[G.rV,G.rY-0.3]];
  roof.add(prism(gTop,-0.1,0.4,wallMat1)); roof.add(prism(gTop,37.64,38.14,wallMat1));
  // the strip in front of the 2nd floor walls (v 21.2 to the eave) still needs the full-height infill under the lower slope
  const gFront=[[21.05,8],[24.34,8],[24.34,yAt(24.34)-0.3],[G.bF,G.bY-0.3],[21.05,16.47]];
  roof.add(prism(gFront,-0.1,0.4,wallMat1)); roof.add(prism(gFront,37.64,38.14,wallMat1));
  // and the strip behind them, under the back slope at the two end notches: it was open, so the bedrooms showed through from the yard
  const gBack=[[0,8],[3.1,8],[3.1,16.4],[G.bB,G.bY-0.3],[0,yAt(0)-0.3]];
  roof.add(prism(gBack,-0.1,0.4,wallMat1)); roof.add(prism(gBack,37.64,38.14,wallMat1));
  // gable-end windows sit on the 2nd floor walls; dormer pieces:
  const cheek=[[0,yAt(0)],[0,dormerY(0)],[G.rV,G.rY-0.1],[G.bB,G.bY]];
  roof.add(prism(cheek,G.DU0,G.DU0+0.4,wallMat2)); roof.add(prism(cheek,G.DU1-0.4,G.DU1,wallMat2));
  roof.add(prism([[-0.5,dormerY(-0.5)],[G.rV,G.rY+0.02],[G.rV,G.rY-0.45],[-0.5,dormerY(-0.5)-0.45]],G.DU0-0.25,G.DU1+0.25,roofMat));
  roof.add(box(G.DU0,G.DU1,-0.35,0.45,16.95,dormerY(0)-0.05,trimMat));
})();

