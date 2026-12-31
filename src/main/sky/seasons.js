// ======================= seasons =======================
const SEAS={spring:{t:[1,1,1],s:1,w:0,leaf:0x5b7d38,off:false},summer:{t:[0.95,1.03,0.92],s:1.12,w:0,leaf:0x3d6b24,off:false},fall:{t:[1.07,0.98,0.85],s:1.04,w:0,leaf:0xb5652a,off:false},winter:{t:[0.97,0.99,1.04],s:0.6,w:0.6,leaf:0x8d8174,off:true}};
let SEASON=LS.get('rp-season','spring');
const PHOTO=new Set(['aerial','a1952','bw90','none']);
function seasonU(){ const S=SEAS[SEASON]||SEAS.spring, ph=PHOTO.has(X.getTk()); X.U.tint.value.set(...(ph?S.t:[1,1,1])); X.U.sat.value=ph?S.s:1; X.U.snow.value=ph?S.w:0; }
function applySeason(){ const S=SEAS[SEASON]||SEAS.spring; seasonU();
  try{ if(typeof setLeaves==='function') setLeaves(S.off); if(typeof decMat==='object'&&!S.off) { decMat.color.set(S.leaf); decMat.needsUpdate=true; } }catch(e){}
  patchGrounds(); requestRender(); }
function patchGrounds(){ try{ [typeof tNear!=='undefined'?tNear:null,typeof tFar!=='undefined'?tFar:null,typeof satMesh!=='undefined'?satMesh:null].forEach(m=>{ if(m&&m.material&&!m.material.userData.gp) X.patchGround(m.material); }); }catch(e){} }

