// ---------- sharper tiles near the view centre, streamed from the same bundles as the flat map ----------
const LCC=(()=>{ const a=6378137, f=1/298.257222101, e=Math.sqrt(2*f-f*f), r=Math.PI/180, p1=41.716666666666667*r, p2=42.683333333333333*r, p0=41*r, l0=-71.5*r;
  const m=p=>Math.cos(p)/Math.sqrt(1-e*e*Math.sin(p)**2), tt=p=>Math.tan(Math.PI/4-p/2)/((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2);
  const n=(Math.log(m(p1))-Math.log(m(p2)))/(Math.log(tt(p1))-Math.log(tt(p2))), F=m(p1)/(n*tt(p1)**n), rho0=a*F*tt(p0)**n;
  return (lat,lon)=>{ const rho=a*F*tt(lat*r)**n, th=n*(lon*r-l0); return [200000+rho*Math.sin(th), 750000+rho0-rho*Math.cos(th)]; }; })();
const XF=T3D.xf, D2=XF.c[0]*XF.c[0]+XF.c[1]*XF.c[1];
function ll2w(lat,lon){ const [E,N]=LCC(lat,lon), e=E-XF.mb[0], n=N-XF.mb[1], a=(e*XF.c[0]+n*XF.c[1])/D2, b=(n*XF.c[0]-e*XF.c[1])/D2; return [a+XF.ma[0],-(b+XF.ma[1])]; }
function w2ll(X,Z){ // inverse via two Newton steps on the near-linear map
  let lat=42.055, lon=-72.452; for(let i=0;i<4;i++){ const [x0,z0]=ll2w(lat,lon), [x1,z1]=ll2w(lat+1e-4,lon), [x2,z2]=ll2w(lat,lon+1e-4);
    const a=(x1-x0)/1e-4, b=(x2-x0)/1e-4, c=(z1-z0)/1e-4, d=(z2-z0)/1e-4, det=a*d-b*c, dx=X-x0, dz=Z-z0; lat+=(d*dx-b*dz)/det; lon+=(-c*dx+a*dz)/det; } return [lat,lon]; }
const t2ll=(x,y,z)=>{ const n=2**z; return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI, x/n*360-180]; };
const ll2t=(lat,lon,z)=>{ const n=2**z; return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n]; };
const BUN=new Map();
function bundle(k,key){ const L=T3D.tl[k], id=k+'/'+key; if(!L||!L.bundles.includes(key)) return Promise.resolve(null);
  if(!BUN.has(id)) BUN.set(id,fetch('t/'+id+'.json').then(r=>r.ok?r.json():null).catch(()=>null)); return BUN.get(id); }
async function tileImg(k,z,x,y){ const b=await bundle(k,z<=13?'b':(x>>(z-13))+'_'+(y>>(z-13))), v=b&&b[z+'/'+x+'/'+y]; if(!v) return null;
  try{ return await createImageBitmap(await (await fetch('data:image/webp;base64,'+v)).blob()); }catch(_){ return null; } }
const DS=3600;
const DWQ=()=>{ let q='auto'; try{ q=localStorage.getItem('rp-q')||'auto'; }catch(_){} const coarse=PHONE.matches||matchMedia('(pointer: coarse)').matches; return (q==='high'||(q==='auto'&&!coarse))&&renderer.capabilities.maxTextureSize>=4096?4096:2048; };
const dgeo=new THREE.PlaneGeometry(DS,DS,72,72); dgeo.rotateX(-Math.PI/2);
const dmat=patchTown(new THREE.MeshBasicMaterial({alphaTest:0.35,depthWrite:false,fog:true}));
const dmesh=new THREE.Mesh(dgeo,dmat); dmesh.position.y=0; dmesh.renderOrder=-9; dmesh.visible=false; dmesh.frustumCulled=false; scene.add(dmesh);
const DP={key:'',busy:false,ready:'',cx:0,cz:0};
async function buildPatch(k,cx,cz,key){ DP.busy=true;
  try{ const L=T3D.tl[k], z=Math.min(L.maxz,18), x0=cx-DS/2, z0=cz-DS/2, DW=DWQ(), sc=DW/DS;
    const c=[w2ll(x0,z0),w2ll(x0+DS,z0),w2ll(x0,z0+DS),w2ll(x0+DS,z0+DS)], la=c.map(p=>p[0]), lo=c.map(p=>p[1]);
    const [tx0,ty0]=ll2t(Math.max(...la),Math.min(...lo),z), [tx1,ty1]=ll2t(Math.min(...la),Math.max(...lo),z);
    const cv=document.createElement('canvas'); cv.width=cv.height=DW; const g=cv.getContext('2d');
    const draw=async(layer,zz,alpha)=>{ const [ax0,ay0]=ll2t(Math.max(...la),Math.min(...lo),zz), [ax1,ay1]=ll2t(Math.min(...la),Math.max(...lo),zz), jobs=[];
      const get=async(x,y)=>{ for(let k=0;k<4&&zz-k>=10;k++){ const s=2**k, im=await tileImg(layer,zz-k,x>>k,y>>k); if(im){ const w=im.width/s; return {im,sx:(x-((x>>k)<<k))*w,sy:(y-((y>>k)<<k))*w,sw:w}; } } return null; };
      for(let x=Math.floor(ax0);x<=Math.floor(ax1);x++) for(let y=Math.floor(ay0);y<=Math.floor(ay1);y++) jobs.push(get(x,y).then(r=>({r,x,y})));
      for(const {r,x,y} of await Promise.all(jobs)){ if(!r) continue;
        const p=(xx,yy)=>{ const [lt,ln]=t2ll(xx,yy,zz), [X,Z]=ll2w(lt,ln); return [(X-x0)*sc,(Z-z0)*sc]; };
        const q0=p(x,y), q1=p(x+1,y), q2=p(x,y+1); g.globalAlpha=alpha;
        g.setTransform((q1[0]-q0[0])/256,(q1[1]-q0[1])/256,(q2[0]-q0[0])/256,(q2[1]-q0[1])/256,q0[0],q0[1]); g.drawImage(r.im,r.sx,r.sy,r.sw,r.sw,0,0,256,256); } };
    await draw(k,z,1);
    if($('t3-flood').checked) await draw('fema',Math.min(18,T3D.tl.fema.maxz),0.5);
    if(DP.key!==key) return;
    const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy(); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    if(dmat.map) dmat.map.dispose(); dmat.map=t; dmat.needsUpdate=true; heightsTo(dgeo,cx,cz,-2); dmat.depthWrite=kT()>0; dmesh.position.x=cx; dmesh.position.z=cz; DP.ready=key; DP.cx=cx; DP.cz=cz; dmesh.visible=true; requestRender();
  } finally { DP.busy=false; } }
function patchTick(d){ const t=controls.target, far=Math.hypot(t.x,t.z)>2400;
  const want=!WALKING&&tk!=='none'&&far&&d<9000&&T3D.tl[tk];
  if(!want){ if(dmesh.visible){ dmesh.visible=false; } return; }
  const cx=Math.round(t.x/900)*900, cz=Math.round(t.z/900)*900, key=tk+'|'+($('t3-flood').checked?1:0)+'|'+cx+'|'+cz;
  dmesh.visible=DP.ready&&DP.ready.split('|')[0]===tk&&Math.abs(DP.cx-t.x)<DS/2&&Math.abs(DP.cz-t.z)<DS/2;
  if(DP.key!==key&&!DP.busy){ DP.key=key; buildPatch(tk,cx,cz,key); } }
$('t3-bg').innerHTML=T3D.layers.map(([k,l])=>`<button type="button" data-k="${k}" aria-pressed="false">${l}</button>`).join('');
$('t3-bg').addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(b) setTown(b.dataset.k); });
let saved='aerial'; try{ saved=localStorage.getItem('rp-t3')||'aerial'; }catch(_){}
let savedFl=false; try{ savedFl=localStorage.getItem('rp-t3fl')==='1'; }catch(_){}
$('t3-flood').checked=savedFl; $('t3-flood').addEventListener('change',()=>setFlood($('t3-flood').checked));
setTimeout(()=>{ setTown(T3D.layers.some(l=>l[0]===saved)?saved:'aerial'); if(savedFl) setFlood(true); },1200);
$('t3-fly').addEventListener('click',()=>{ townView(); if(PHONE.matches) setSheet('peek'); });

