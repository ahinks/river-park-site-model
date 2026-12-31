// ---- sky, terrain depth and see-through windows while walking ----
let sky=null; const SKY_H=new THREE.Color(0xdde7ec).convertSRGBToLinear();
function skyMesh(){ if(sky) return sky; const R=4500, g=new THREE.SphereGeometry(R,32,16), P=g.attributes.position, col=new Float32Array(P.count*3);
  const zn=new THREE.Color(0x86aed8).convertSRGBToLinear(), gd=new THREE.Color(0xc8d0c6).convertSRGBToLinear(), c=new THREE.Color();
  for(let i=0;i<P.count;i++){ const y=P.getY(i)/R; if(y>=0) c.copy(SKY_H).lerp(zn,Math.pow(y,0.55)); else c.copy(SKY_H).lerp(gd,Math.min(1,-y*4)); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  sky=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false})); sky.renderOrder=-10; sky.frustumCulled=false; sky.visible=false; scene.add(sky); return sky; }
function walkTerrainDepth(on){ if(typeof tNear==='undefined'||!tNear) return; [tNear,tFar].forEach(m=>{ const M=m.material; if(M.depthWrite===on) return; M.depthWrite=on; M.polygonOffset=on; M.polygonOffsetFactor=on?2:0; M.polygonOffsetUnits=on?2:0; }); }
let glassMeshes=null;
function walkGlass(on){ if(!glassMeshes){ glassMeshes=[]; [f1,f2,base].forEach(g=>g.traverse(o=>{ if(o.isMesh&&(o.material===glassSolid||o.material===M2.glassS)) glassMeshes.push(o); })); }
  [glassSolid,M2.glassS].forEach(m=>{ m.transparent=on; m.opacity=on?0.2:1; m.depthWrite=!on; m.color.setHex(on?0x9cc3da:0x4b6373); m.needsUpdate=true; });
  glassMeshes.forEach(o=>o.castShadow=!on); }
function walkRails(on){ railMat.transparent=on; railMat.opacity=on?0.5:1; railMat.needsUpdate=true; }
function walkSkyFog(){ skyMesh(); scene.fog.color.copy(SKY_H); scene.fog.near=900; scene.fog.far=3600; }
// indoors the model has no lights, so ceilings only get the dark ground bounce: lift that bounce while walking.
// (No extra light: adding one rebuilds every shader at once, which stalls phones and can cost the WebGL context.)
const HEMI_G=hemi.groundColor.getHex();
let baseEdges=false;
function walkEdges(){ if(baseEdges) return; baseEdges=true; base.children.slice().forEach(o=>{ if(o.isMesh&&o.geometry&&/Box|Cylinder/.test(o.geometry.type)){ const l=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,35),edgeMat); l.position.copy(o.position); l.rotation.copy(o.rotation); l.scale.copy(o.scale); base.add(l); } }); }
function walkLight(on){ hemi.groundColor.setHex(on?0xb0ac9f:HEMI_G); }
const ROOF_C=roofMat.color.getHex(); let roofIn=false;
function roofInside(on){ if(on===roofIn) return; roofIn=on; roofMat.color.setHex(on?0xe2ded5:ROOF_C); }   // upstairs and on the porch the roof underside is your ceiling: show it as drywall, not shingles
function lampSync(lv){ roofInside(WALKING&&(lv==='2'||lv==='porch')); }
{ const _sbg=sceneBg; sceneBg=function(){ _sbg(); if(WALKING) walkSkyFog(); }; }

