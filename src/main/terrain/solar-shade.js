// ---- solar: shade from trees, neighbor houses and the ground, for the planner ----
// Light through a crown follows Beer-Lambert along the ray (planning assumptions, see the notes): bare deciduous crowns about 0.06 per metre,
// in leaf about 0.2 per metre, evergreens about 0.3 per metre. Leaves on May through October.
var ENV={ok:false}; const K_OFF=0.06, K_ON=0.20, K_EV=0.30, MPU=0.3023;
function envInit(){ const N=P2M.near, n=N.n, surf=new Float32Array(n*n), cls=Uint8Array.from(CLS); let mx=0;
  scene.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(local.matrixWorld).invert(), B=shadeBoxes('garage'), q=new THREE.Vector3();
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const k=i*n+j, x=-N.hw+(j+0.5)*N.cell, z=-N.hw+(i+0.5)*N.cell; let s=GN[k]/10;
    if(cls[k]){ q.set(x,0,z).applyMatrix4(inv); if(B.some(b=>q.x>b[0]-1.5&&q.x<b[1]+1.5&&q.z>b[2]-1.5&&q.z<b[3]+1.5)||(FTREE_CUT&&cls[k]!==3&&q.z>HOUSE_R[3]&&inPoly(q.x,q.z,Z.lot))) cls[k]=0; else s+=OBS[k]*0.5; }
    surf[k]=s; if(s>mx) mx=s; }
  Object.assign(ENV,{ok:true,n,hw:N.hw,cell:N.cell,surf,cls,max:mx+1,M:local.matrixWorld.elements.slice()});
  const tw=v=>{ const w=toWorldDir(v).normalize(); return [w.x,w.y,w.z]; };
  STEPS.forEach(s=>{ s.w=tw(s.dv); s.on=s.m>=4&&s.m<=9; });
  const mk=(da,de)=>{ const out=[]; for(let el=de/2;el<90;el+=de) for(let az=0;az<360;az+=da){ const e=el*RAD, a=az*RAD, w=[Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)];
    const l=new V3(w[0],w[1],w[2]).transformDirection(invLocal); out.push({w,l:[l.x,l.z,l.y],c:Math.cos(e)}); } return out; };
  ENV.dirsF=mk(15,8); ENV.dirsC=mk(30,15); }
function envW(p,off){ const M=ENV.M, u=p[0], v=p[1], y=p[2]; const x=M[0]*u+M[4]*y+M[8]*v+M[12], wy=M[1]*u+M[5]*y+M[9]*v+M[13], z=M[2]*u+M[6]*y+M[10]*v+M[14]; return [x,wy+off,z]; }
function envT(o,w,on){ const dy=w[1]; if(dy<=0) return 0; const h=Math.hypot(w[0],w[2]); if(h<1e-4) return 1;
  const st=1.5, sx=w[0]/h*st, sz=w[2]/h*st, sy=dy/h*st, dl=st/h*MPU, n=ENV.n, hw=ENV.hw, c=ENV.cell, S=ENV.surf, C=ENV.cls, kd=on?K_ON:K_OFF, top=ENV.max;
  let x=o[0], y=o[1], z=o[2], od=0;
  for(let s=0;s<900;s++){ x+=sx; z+=sz; y+=sy; if(y>top) break; const j=Math.floor((x+hw)/c), i=Math.floor((z+hw)/c); if(i<0||j<0||i>=n||j>=n) break;
    const k=i*n+j; if(y<S[k]){ const cl=C[k]; if(cl===0||cl===3) return 0; od+=(cl===2?K_EV:kd)*dl; if(od>4.6) return 0; } }
  return Math.exp(-od); }
function envOff(lay){ if(lay.cfg.mount==='ground'&&lay.center){ const p=envW([lay.center.x,lay.center.z,0],0); return G1(p[0],p[2]); }
  if(lay.cfg.mount==='garage'&&GAR&&/^[AC]$/.test(GAR.k)){ const r=garRect(), p=envW([(r[0]+r[1])/2,(r[2]+r[3])/2,0],0); return G1(p[0],p[2]); } return 0; }
function skyView(pl,pw,nn,B,coarse){ let s0=0,s1=0,sw=0; (coarse?ENV.dirsC:ENV.dirsF).forEach(d=>{ const dt=d.l[0]*nn[0]+d.l[1]*nn[1]+d.l[2]*nn[2]; if(dt<=0) return; const w=d.c*dt; sw+=w;
    if(rayHits(pl,d.l,B)) return; s0+=w*envT(pw,d.w,false); s1+=w*envT(pw,d.w,true); }); return sw>0?[s0/sw,s1/sw]:[1,1]; }

