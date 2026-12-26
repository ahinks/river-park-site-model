// ---------- WALK: first person at true scale (10/22/26) ----------
// Model units are feet. Eye height comes from the walker's height (eyes sit about 6.4% below the top of the head, 5' 7.4" on a 6' adult).
// Collision uses the model's own meshes (walls, glass, screens, rails, decks, stairs, neighbor houses) with short body rays,
// LiDAR tree trunks and the pool water as circles, and the USGS ground under everything outside the house.
// The listing floor plans show the stairs but the model has no stairwells, so walking into a stair (or the up/down buttons) moves you a floor.
const WK={h:6,fov:58,yaw:0,pitch:-0.05,pos:new THREE.Vector3(),eye:0,vy:0,floor:0,keys:{},joy:{x:0,y:0,id:null,over:0},ptrs:new Map(),pinch:null,
  glide:null,turnTo:null,last:0,cands:[],candT:0,saved:null,hoverE:null,dirty:true,hud:'',moved:0,hintT:null};
const W_SPEED=4.4, W_RUN=11, W_TURN=1.9, W_R=0.8, W_STEP=1.6, W_G=32.2;      // 3 mph walk, 7.5 mph jog, 19 in. max step
try{ const h=parseFloat(localStorage.getItem('rp-walk-h')); if(h>=2.5&&h<=7.5) WK.h=h; }catch(e){}
const eyeH=()=>WK.h*0.936;
const _wv=new THREE.Vector3(), _wd=new THREE.Vector3(), _wl=new THREE.Vector3(), DOWN=new THREE.Vector3(0,-1,0), wRay=new THREE.Raycaster(); wRay.layers.enableAll();   // pieces joined by addons/batch.js sit on layer 1

const toL=(x,y,z)=>local.worldToLocal(_wl.set(x,y,z));
const toW=(u,y,v)=>local.localToWorld(new THREE.Vector3(u,y,v));
const yawOfLocal=(du,dv)=>{ const d=new THREE.Vector3(du,0,dv).transformDirection(local.matrixWorld); return Math.atan2(-d.x,-d.z); };
const fmtIn=ft=>{ let f=Math.floor(ft+1e-6), i=Math.round((ft-f)*12); if(i===12){f++;i=0;} return `${f}' ${i}"`; };

// doorways that are drawn closed in the model (front door, the porch's two screen doors from the listing plan): body rays pass through them
const DOOR_GAPS=[[17.2,20.5,23.4,25.0],[-15.3,-11.7,11.7,13.3],[-4.6,-0.55,-3.5,-2.1]];
function inGap(p){ const q=toL(p.x,p.y,p.z); if(q.y>7.6) return false; return DOOR_GAPS.some(g=>q.x>g[0]&&q.x<g[1]&&q.z>g[2]&&q.z<g[3]); }
const inFootprint=(x,z,pad)=>{ const q=toL(x,0,z), p=pad||0; return (q.x>-p&&q.x<38.04+p&&q.z>-p&&q.z<24.34+p)||(q.x>-16-p&&q.x<0.5&&q.z>-2.86-p&&q.z<12.49+p); };
const inHouse=(x,z)=>inFootprint(x,z,0.6);

