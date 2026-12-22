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
function buildLines(){
  lineGroup.children.slice().forEach(m=>{m.geometry.dispose();m.material.dispose();lineGroup.remove(m);});
  const w=lineW();
  S.lines.forEach(l=>{ lineGroup.add(ribbon(l,w*1.5,0.2,0x111111,0.3)); lineGroup.add(ribbon(l,w*0.75,0.25,0xf2c400,0.85)); });
  lineGroup.add(ribbon(S.row,w*1.5,0.2,0x111111,0.3)); lineGroup.add(ribbon(S.row,w*0.75,0.25,0xf5f5f0,0.85));
  const l59=S.lot59.concat([S.lot59[0]]);
  lineGroup.add(ribbon(l59,w*2.0,0.22,0x111111,0.4)); lineGroup.add(ribbon(l59,w*1.1,0.28,0xffd400,1));
}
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
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false}));
  s.userData.aspect=c.width/c.height; s.userData.h=o.h; s.userData.pri=o.pri||1; s.renderOrder=10; if(s.userData.pri>=10){ s.material.depthTest=false; s.renderOrder=12; }
  s.scale.set(o.h*s.userData.aspect,o.h,1); return s;
}
const labels = new THREE.Group(); site.add(labels);
const labelSprites=[];
Object.entries(S.labels).forEach(([k,p])=>{ const s=sprite(k,{h:11,size:48,weight:600,color:'#f6f3e8',stroke:'rgba(0,0,0,.6)',pri:6}); s.position.set(p[0],4,p[1]); labels.add(s); labelSprites.push(s); });
const l59=sprite('59',{h:15,size:52,color:'#ffd400',stroke:'rgba(0,0,0,.7)',pri:9}); l59.position.set(-92,6,42); labels.add(l59); labelSprites.push(l59);
S.dims.forEach(d=>{ const s=sprite(d.t,{h:10,size:44,weight:600,pri:5}); s.userData.dim=true; s.position.set(d.p[0],3,d.p[1]); labels.add(s); labelSprites.push(s); });

