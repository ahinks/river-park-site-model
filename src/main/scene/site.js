// ---------- SITE ----------
const site = new THREE.Group(); scene.add(site);
const satMesh = new THREE.Mesh(new THREE.PlaneGeometry(S.sat.w, S.sat.h), new THREE.MeshBasicMaterial({map:tex(S.sat.src)}));
satMesh.rotation.x = -Math.PI/2; satMesh.position.set(S.sat.cx, 0, S.sat.cz); site.add(satMesh);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(S.sat.w, S.sat.h), new THREE.MeshBasicMaterial({color:0x6f7a68}));
ground.rotation.x=-Math.PI/2; ground.position.set(S.sat.cx,-0.05,S.sat.cz); ground.visible=false; site.add(ground);
const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(600,600), new THREE.ShadowMaterial({opacity:0.32}));
shadowCatcher.rotation.x=-Math.PI/2; shadowCatcher.renderOrder=0; shadowCatcher.position.y=0.06; shadowCatcher.receiveShadow=true; site.add(shadowCatcher);

const platMat = new THREE.MeshBasicMaterial({map:tex(S.plat.src), transparent:true, opacity:0.6, depthWrite:false});
const platMesh = new THREE.Mesh(new THREE.PlaneGeometry(S.plat.w, S.plat.h), platMat);
platMesh.rotation.x=-Math.PI/2; platMesh.renderOrder=1; platMesh.position.set(S.plat.cx, 0.12, S.plat.cz); platMesh.visible=false; site.add(platMesh);

function ribbon(pts, width, y, color, opacity){
  const pos=[], idx=[]; const hw=width/2;
  for(let i=0;i<pts.length-1;i++){
    const [x1,z1]=pts[i],[x2,z2]=pts[i+1]; let dx=x2-x1,dz=z2-z1; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
    const nx=-dz*hw, nz=dx*hw, ex=dx*hw, ez=dz*hw, b=pos.length/3;
    pos.push(x1-ex+nx,y,z1-ez+nz, x1-ex-nx,y,z1-ez-nz, x2+ex+nx,y,z2+ez+nz, x2+ex-nx,y,z2+ez-nz);
    idx.push(b,b+2,b+1, b+1,b+2,b+3);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color, transparent:true, opacity, depthWrite:false, side:THREE.DoubleSide}));
  m.renderOrder = opacity<1 ? 7 : 8; return m;
}
const lineGroup = new THREE.Group(); site.add(lineGroup);
const lineW = ()=>WALKING?0.6:Math.max(1.6, camera.position.distanceTo(controls.target)/260);
// Lot and street lines. They get wider as you zoom out, so the width is a number the graphics chip applies to each corner: the
// shapes are built and laid on the ground once. (They used to be rebuilt every few frames of a zoom, which stalled phones.)
const LINEW={value:2};
function groundLine(paths,k,y,color,opacity){ const pos=[], off=[], idx=[];
  paths.forEach(P=>{ for(let i=0;i<P.length-1;i++){ const [x1,z1]=P[i],[x2,z2]=P[i+1], L=Math.hypot(x2-x1,z2-z1); if(!L) continue; const dx=(x2-x1)/L/2, dz=(z2-z1)/L/2, n=Math.max(1,Math.ceil(L/12));
    for(let s=0;s<=n;s++){ const f=s/n, b=pos.length/3, e=s===0?-1:s===n?1:0; pos.push(x1+(x2-x1)*f,y,z1+(z2-z1)*f, x1+(x2-x1)*f,y,z1+(z2-z1)*f); off.push(dx*e-dz,dz*e+dx, dx*e+dz,dz*e-dx); if(s) idx.push(b-2,b,b-1, b-1,b,b+1); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aOff',new THREE.Float32BufferAttribute(off,2)); g.setIndex(idx);
  const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}); m.onBeforeCompile=sh=>{ sh.uniforms.uLineW=LINEW; sh.uniforms.uLineK={value:k};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aOff; uniform float uLineW, uLineK;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz+=aOff*uLineW*uLineK; transformed.y+=max(0.0,uLineW-2.0)*0.12;'); };   // wide lines ride a little higher so a slope can't cut into them
  m.customProgramCacheKey=()=>'groundline';
  const o=new THREE.Mesh(g,m); o.renderOrder=opacity<0.5?7:opacity<1?7.5:8; o.frustumCulled=false; o.raycast=()=>{}; o.userData.line=y; o.userData.noAO=true; return o; }
function buildLines(){ LINEW.value=lineW(); if(lineGroup.children.length) return;
  const all=[...S.lines,S.row], l59=S.lot59.concat([S.lot59[0]]);
  lineGroup.add(groundLine(all,1.5,0.2,0x111111,0.3),groundLine(S.lines,0.75,0.25,0xf2c400,0.85),groundLine([S.row],0.75,0.25,0xf5f5f0,0.85),
    groundLine([l59],2.0,0.22,0x111111,0.4),groundLine([l59],1.1,0.28,0xffd400,1)); }
const fillShape = new THREE.Shape(S.lot59.map(p=>new THREE.Vector2(p[0],-p[1])));
const fill = new THREE.Mesh(new THREE.ShapeGeometry(fillShape), new THREE.MeshBasicMaterial({color:0xffd400, transparent:true, opacity:0.07, depthWrite:false}));
fill.rotation.x=-Math.PI/2; fill.position.y=0.16; fill.renderOrder=2; lineGroup.parent.add(fill);

function sprite(text, opts){
  const o=Object.assign({size:56,color:'#ffffff',stroke:'rgba(0,0,0,.85)',h:18,weight:700},opts||{});
  const c=document.createElement('canvas'), x=c.getContext('2d');
  const font=`${o.weight} ${o.size}px "Barlow Semi Condensed", Arial, sans-serif`; x.font=font;
  const tw=Math.ceil(x.measureText(text).width)+o.size*0.6; c.width=tw; c.height=Math.ceil(o.size*1.4);
  x.font=font; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  x.lineWidth=o.size*0.18; x.strokeStyle=o.stroke; x.strokeText(text,tw/2,c.height/2);
  x.fillStyle=o.color; x.fillText(text,tw/2,c.height/2);
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthTest:false, depthWrite:false}));
  s.userData.aspect=c.width/c.height; s.userData.h=o.h; s.userData.pri=o.pri||1; s.renderOrder=10; if(s.userData.pri>=10) s.renderOrder=12;
  s.scale.set(o.h*s.userData.aspect,o.h,1); return s;
}
const labels = new THREE.Group(); site.add(labels);
const labelSprites=[];
Object.entries(S.labels).forEach(([k,p])=>{ const s=sprite(k,{h:11,size:48,weight:600,color:'#f6f3e8',stroke:'rgba(0,0,0,.6)',pri:6}); s.position.set(p[0],4,p[1]); labels.add(s); labelSprites.push(s); });
const l59=sprite('59',{h:15,size:52,color:'#ffd400',stroke:'rgba(0,0,0,.7)',pri:9}); l59.position.set(-92,6,42); labels.add(l59); labelSprites.push(l59);
S.dims.forEach(d=>{ const s=sprite(d.t,{h:10,size:44,weight:600,pri:5}); s.userData.dim=true; s.position.set(d.p[0],3,d.p[1]); labels.add(s); labelSprites.push(s); });

