// ---- floors, rooms and stairs (house frame, from the listing floor plans) ----
const ROOMS={'1':[['Kitchen',0.2,15.6,0.3,12.0],['Bathroom',15.6,23.8,0.3,8.9],['Hall',15.6,23.8,8.9,12.2],['Stairs',17.0,23.5,12.2,20.1],['Front entry',17.0,23.8,20.1,24.1],['Dining area',0.2,17.0,12.2,24.1],['Living room',23.8,38.1,0.3,24.1]],
  '2':[['Hall',14.2,25.9,8.3,11.8],['Bathroom',23.8,27.6,0.3,8.3],['Primary bedroom',25.6,38.0,0.3,21.3],['Stairs',20.4,23.4,11.8,18.6],['Back bedroom',0,21.0,0,11.8],['Front bedroom',0,17.7,11.8,21.3]],
  'B':[['Bar area',0.7,14.5,0.7,12.3],['Laundry',14.85,23.4,0.7,12.3],['Family room',0.7,23.4,12.3,23.7],['Utility room',23.75,37.4,0.7,23.7]]};
const LVLN={out:'Outside','1':'1st floor','2':'2nd floor',B:'Basement',porch:'Screened porch',deck:'Back deck',pool:'Pool deck'};
function wLevel(){ const q=toL(WK.pos.x,WK.pos.y,WK.pos.z), u=q.x, v=q.z, y=q.y;
  if(u>0&&u<38.04&&v>0&&v<24.34) return y<-3?'B':y<5.5?'1':'2';
  if(u>-16&&u<0&&v>-2.86&&v<12.49&&y>-0.6) return 'porch';
  if(u>-3.2&&u<10&&v>-12.4&&v<0&&y>0.4) return 'deck';
  if(u>40&&u<60&&v>-50&&v<-9&&y>1.8) return 'pool';
  return 'out'; }
function wRoom(lv){ const R=ROOMS[lv]; if(!R) return ''; const q=toL(WK.pos.x,WK.pos.y,WK.pos.z); const r=R.find(r=>q.x>=r[1]&&q.x<=r[2]&&q.z>=r[3]&&q.z<=r[4]); return r?r[0]:''; }
const STAIRS=[{lv:'1',r:[17.6,23.4,18.2,20.6],d:[0,-1],to:'2'},{lv:'1',r:[20.6,23.2,11.4,14.2],d:[0,1],to:'B'},
              {lv:'2',r:[20.5,23.3,12.0,14.6],d:[0,1],to:'1'},{lv:'B',r:[20.4,23.4,15.0,21.4],d:[0,-1],to:'1b'}];
const ARRIVE={'2':[21.9,10.0,-1,0,'2'],'1':[19.5,21.5,0,1,'1'],B:[19.0,21.2,-0.5,-1,'B'],'1b':[21.9,10.4,0,-1,'1']};
const SPOTS=[['Outside',[['front','Front yard',18.9,54,0,-1,'out'],['street','Driveway at the street',-23.5,80,0,-1,'out'],['drive','Driveway by the porch',-26,5,1,0,'out'],
    ['yard','Back yard',20,-46,0,1,'out'],['deck','Back deck',4.5,-8,0,-1,'out'],['pooldeck','Pool deck',50,-12.5,0,-1,'out'],['shed','By the shed',38.8,-60,0,-1,'out']]],
  ['1st floor',[['entry','Front entry',23.0,22.9,-0.8,-0.45,'1'],['living','Living room',30.8,21,0,-1,'1'],['kitchen','Kitchen',8,9.5,0,-1,'1'],['dining','Dining area',6.5,14.5,0,1,'1'],['porch','Screened porch',-3,4.6,-1,0,'1']]],
  ['2nd floor',[['hall2','Upstairs hall',21.9,10.0,-1,0,'2'],['primary','Primary bedroom',31.6,18.4,0,-1,'2'],['bedback','Back bedroom',16,6,-1,0,'2'],['bedfront','Front bedroom',14,16.3,-1,0,'2']]],
  ['Basement',[['family','Family room',20,19.5,-0.5,-1,'B'],['utility','Utility room',27,13,1,0,'B']]]];
const SPOT={}; SPOTS.forEach(([g,l])=>l.forEach(s=>SPOT[s[0]]=s));
function needFloor(lv){ if(lv==='B') setLayer('l-base',true); if(lv==='1'||lv==='2') setLayer('l-f1',true); if(lv==='2') setLayer('l-f2',true); walkCollect(); }
// stand at (u,v) on a floor, facing (du,dv)
function wPlace(u,v,du,dv,lv){ local.updateMatrixWorld(true); const w=toW(u,0,v);
  const ref=lv==='B'?-7:lv==='1'?1.03:lv==='2'?f2.position.y+1.03:TH(w.x,w.z)+4.2;
  WK.pos.set(w.x,ref,w.z); const f=floorAt(w.x,w.z,ref); WK.pos.y=f; WK.floor=f; WK.vy=0; WK.glide=null; WK.turnTo=null;
  if(du!=null){ WK.yaw=yawOfLocal(du,dv); WK.pitch=-0.06; } pushOut(); WK.eye=WK.pos.y+eyeH(); WK.dirty=true; requestRender(); }
function blink(fn){ const el=$('wk-fade'); WK.glide=null; if(reduce){ fn(); return; } el.classList.add('on');
  setTimeout(()=>{ fn(); requestRender(); setTimeout(()=>el.classList.remove('on'),60); },170); }
function goSpot(k){ const s=SPOT[k]; if(!s) return; blink(()=>{ needFloor(s[6]); wPlace(s[2],s[3],s[4],s[5],s[6]); }); }
function takeStairs(to){ const a=ARRIVE[to]; if(!a) return; WK.keys={}; blink(()=>{ needFloor(a[4]); wPlace(a[0],a[1],a[2],a[3],a[4]); }); }
function wStairs(dx,dz){ const lv=wLevel(), q=toL(WK.pos.x,WK.pos.y,WK.pos.z), u=q.x, v=q.z, d=new THREE.Vector3(dx,0,dz).transformDirection(invLocal);
  for(const s of STAIRS) if(s.lv===lv&&u>s.r[0]&&u<s.r[1]&&v>s.r[2]&&v<s.r[3]&&d.x*s.d[0]+d.z*s.d[1]>0.35){ takeStairs(s.to); return; } }
function stairBtn(dir){ const lv=wLevel(); const to=dir>0?{B:'1b','1':'2'}[lv]:{'2':'1','1':'B'}[lv]; if(to) takeStairs(to); }

