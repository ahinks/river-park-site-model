// ---------- PHASE 2: spring 2025 MassGIS imagery on USGS 3DEP terrain, trees and neighbor houses from USGS LiDAR ----------
// Data files (published next to this page): p2/near.jpg (15 cm, about 600 ft around the house), p2/far.jpg (about 0.85 m, 0.55 mi ring),
// p2/cir.jpg (color infrared, same flight), p2/grids.json (ground, canopy height and class grids, base64), p2/meta.json (trees, buildings).
// World frame: x east, -z north, units are the model's feet; heights are feet relative to the ground at the house (233.5 ft NAVD88).
const P2={ready:false,on:true,k:1,ver:1,leafOff:false,err:null};
let P2M=null, GN=null, GF=null, OBS=null, CLS=null, HM=null, HMF=null;
const MN={hw:600,cell:4}; MN.n=Math.round(2*MN.hw/MN.cell)+1;            // near terrain mesh grid (vertices)
const MF={hw:2900,cell:20}; MF.n=Math.round(2*MF.hw/MF.cell)+1;           // far terrain mesh grid
function bil(A,n,fx,fz){ if(fx<0||fz<0||fx>n-1||fz>n-1) return null; const i=Math.min(n-2,Math.floor(fx)), j=Math.min(n-2,Math.floor(fz)), tx=fx-i, tz=fz-j;
  return (A[j*n+i]*(1-tx)+A[j*n+i+1]*tx)*(1-tz)+(A[(j+1)*n+i]*(1-tx)+A[(j+1)*n+i+1]*tx)*tz; }
// true ground (ft, relative to the house) from the LiDAR-derived 3DEP grids
function G1(x,z){ if(!P2M) return 0; const N=P2M.near, a=bil(GN,N.n,(x+N.hw)/N.cell-0.5,(z+N.hw)/N.cell-0.5); if(a!=null) return a/10;
  const F=P2M.far, b=bil(GF,F.n,(x+F.hw)/F.cell,(z+F.hw)/F.cell); return b!=null?b/10:0; }
// displayed ground height (follows the terrain switch and the exaggeration), matched to the mesh triangles
function TH(x,z){ if(!P2.ready||!P2.on) return 0; let h=bil(HM,MN.n,(x+MN.hw)/MN.cell,(z+MN.hw)/MN.cell); if(h==null) h=bil(HMF,MF.n,(x+MF.hw)/MF.cell,(z+MF.hw)/MF.cell); return (h||0)*P2.k; }

// ---- terrain meshes ----
const p2Grp=new THREE.Group(); site.add(p2Grp);
function gridGeom(M,heights,uvHalf,skip){ const n=M.n, pos=new Float32Array(n*n*3), uv=new Float32Array(n*n*2), col=new Float32Array(n*n*3), idx=[];
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i, x=-M.hw+i*M.cell, z=-M.hw+j*M.cell; pos[k*3]=x; pos[k*3+2]=z;
    uv[k*2]=(x+uvHalf)/(2*uvHalf); uv[k*2+1]=1-(z+uvHalf)/(2*uvHalf); col[k*3]=col[k*3+1]=col[k*3+2]=1; }
  for(let j=0;j<n-1;j++) for(let i=0;i<n-1;i++){ if(skip&&skip(-M.hw+i*M.cell,-M.hw+j*M.cell,M.cell)) continue; const a=j*n+i, b=a+1, c=a+n, d=c+1; idx.push(a,c,b, b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.setIndex(idx); g.userData={M,heights}; return g; }
function shadeGeom(g,lift){ const {M,heights}=g.userData, n=M.n, pos=g.attributes.position.array, col=g.attributes.color.array, ke=P2.on?P2.k:0;
  const Lx=-0.55, Ly=0.63, Lz=-0.55;                                  // cartographic hillshade, light from the northwest
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const k=j*n+i; pos[k*3+1]=heights[k]*ke+(lift||0);
    const hx=(heights[j*n+Math.min(n-1,i+1)]-heights[j*n+Math.max(0,i-1)])*ke/(2*M.cell), hz=(heights[Math.min(n-1,j+1)*n+i]-heights[Math.max(0,j-1)*n+i])*ke/(2*M.cell);
    const l=Math.hypot(hx,1,hz), d=(-hx*Lx+Ly-hz*Lz)/l/Ly, s=Math.max(0.55,Math.min(1.25,1+1.1*(d-1))); col[k*3]=col[k*3+1]=col[k*3+2]=s; }
  g.attributes.position.needsUpdate=true; g.attributes.color.needsUpdate=true; if(g.userData.normals) g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); }
let tNear=null, tFar=null, tCatch=null, texNear=null, texCir=null, texFar=null, holeNear=null;
const plainCol=new THREE.Color(0x6f7a68);
// the ground draws first and writes no depth, so draped lines and markers never sink into it (relief here is gentle)
function terrMat(map){ return new THREE.MeshBasicMaterial({map,vertexColors:true,depthWrite:false}); }

