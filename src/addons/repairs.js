/* ===== x/repairs.js ===== */
;(function(){
/* 12/8/26 Plan > Repairs: the 10/21/26 inspection backlog as pins on the model, saved in the home book collection "fixes".
   Only people who can open the home book see it. Spots are house-frame feet; blank = spot not known.
   Priority: 1 safety, 2 soon, 3 when you can, 4 watch. */
RPX.ready(RP=>{
const {esc,LS}=RPX, $=id=>document.getElementById(id), THREE=RP.THREE;
// The list itself lives in the home book (collection fixes, seeded from the 10/21/26 inspection on 12/8/26), so public-link viewers never see it.
const PRI={'1':['Safety',0xd64545,'bad'],'2':['Soon',0xe0a000,'warn'],'3':['When you can',0x3f8fd8,'info'],'4':['Watch',0x8a918d,'info']};
const YF={Basement:-5.2,'1st floor':3.2,'2nd floor':12,Attic:19,Roof:25.5,Outside:2.5};
const isDone=r=>r.status==='Done'||r.status==='Fixed at closing';
const st={on:false,all:LS.get('rp-fx-all','0')==='1'};
const live=()=>!!RP.BOOK.live;
const rows=()=>RP.BOOK.data.fixes||[];
const rec=id=>rows().find(r=>r.id===id);
const hasSpot=r=>r.u!==null&&r.u!==''&&r.u!=null&&isFinite(+r.u)&&isFinite(+r.v);
const grp=new THREE.Group(); grp.visible=false; RP.local.add(grp);
const balls=[];
function draw(){ RPX.clear(grp); balls.length=0; if(!st.on){ RP.requestRender(); return; }
  rows().forEach(r=>{ if(!hasSpot(r)||(!st.all&&isDone(r))) return; const P=PRI[r.pri]||PRI['3'], y=YF[r.floor]??3, done=isDone(r);
    const m=new THREE.Mesh(new THREE.SphereGeometry(0.9,16,12),new THREE.MeshBasicMaterial({color:done?0x3ddc84:P[1],depthTest:false,transparent:true,opacity:done?0.55:0.95}));
    m.position.set(+r.u,y,+r.v); m.renderOrder=16; m.userData.fx=r.id; grp.add(m); balls.push(m);
    RPX.label(grp,r.item||'!',+r.u,+r.v,y+1.9,{h:2.4,size:34,color:'#ffffff',pri:6}); });
  RP.requestRender(); }
RPX.onPick(e=>{ if(!st.on||!balls.length) return null; RP.setNdc(e); const h=RP.ray.intersectObjects(balls,false)[0]; return h?{k:'fix',id:h.object.userData.fx}:null; });
RP.INFO.fix={kick:id=>{ const r=rec(id); return r?`Repair · ${(PRI[r.pri]||PRI['3'])[0]}${r.item?' · inspection '+r.item:''}`:'Repair'; },
  t:id=>{ const r=rec(id); return r?r.title:'Not found'; },
  s:id=>{ const r=rec(id); return r?[r.floor,r.area].filter(Boolean).join(' · '):''; },
  f:id=>{ const r=rec(id); if(!r) return []; const f=[['Status',r.status||'Open']]; if(r.cost) f.push(['Estimate or cost','$'+Number(r.cost).toLocaleString()]); if(r.who) f.push(['Who',r.who]); return f; },
  note:id=>{ const r=rec(id); return r?r.notes||'':''; },
  fly:id=>{ const r=rec(id); return r&&hasSpot(r)?[+r.u,+r.v,YF[r.floor]??3,r.floor==='Outside'||r.floor==='Roof'?60:45]:null; },
  acts:id=>{ const r=rec(id), a=[]; if(!r) return a;
    if(live()){ a.push(['Open in home book',()=>RP.BOOK.focus('fixes',id)]); if(RP.BOOK.canWrite&&!isDone(r)) a.push(['Mark done',async()=>{ try{ await RP.BOOK.update('fixes',id,{status:'Done'}); RP.INSPECT.refresh(); }catch(e){} }]); }
    return a; }};
const html=`<h2>Repairs from the inspection</h2>
  <p class="small" id="fx-sub"></p>
  <div class="bh-k" role="radiogroup" aria-label="Which repairs"><button type="button" role="radio" data-fa="0">Still open</button><button type="button" role="radio" data-fa="1">Everything</button></div>
  <div id="fx-list"></div>
  <div id="fx-save"></div>
  <p class="small">Pins show through walls. Tap one for details. Basement spots for the water heater, boiler and panel are approximate until the basement layout is fixed.</p>`;
const sec=RPX.addTool('fix','Repairs',html,on=>{ st.on=on; grp.visible=on; draw(); },'garage');
if(!sec) return;
function ui(){ const R=rows(), open=R.filter(r=>!isDone(r)), L=(st.all?R:open).slice().sort((a,b)=>(+a.pri||9)-(+b.pri||9)||isDone(a)-isDone(b));
  sec.querySelectorAll('[data-fa]').forEach(b=>b.setAttribute('aria-checked',String((b.dataset.fa==='1')===st.all)));
  const n1=open.filter(r=>r.pri==='1').length;
  $('fx-sub').textContent=!live()?'':`${open.length} open, ${n1} of them safety. ${R.length-open.length} done.`;
  let last=null; $('fx-list').innerHTML=L.map(r=>{ const P=PRI[r.pri]||PRI['3']; const head=r.pri!==last?`<h3 class="xfx-h">${esc(P[0])}</h3>`:''; last=r.pri;
    return head+`<button type="button" class="xfx-row${isDone(r)?' done':''}" data-fx="${esc(r.id)}"><span class="chip ${isDone(r)?'ok':P[2]}">${isDone(r)?'Done':esc(r.item||'New')}</span><span class="xfx-t">${esc(r.title)}<em>${esc(r.area||r.floor||'')}${hasSpot(r)?'':' · no pin yet'}</em></span></button>`; }).join('')||(live()&&RP.BOOK.ready?'<p class="small">Nothing open. Nice.</p>':'');
  $('fx-save').innerHTML=live()?(RP.BOOK.canWrite?'<p class="small">Add or edit repairs in Home book > Repairs.</p>':''):'<p class="small">The repair list is private to the home book. Open this page signed in as a household member to see it.</p>';
}
sec.addEventListener('click',e=>{ const a=e.target.closest('[data-fa]'); if(a){ st.all=a.dataset.fa==='1'; LS.set('rp-fx-all',st.all?'1':'0'); ui(); draw(); return; }
  const r=e.target.closest('[data-fx]'); if(r){ const x=rec(r.dataset.fx); if(x&&hasSpot(x)) RP.INSPECT.show('fix',{id:x.id,fly:true}); else if(x&&live()) RP.BOOK.focus('fixes',x.id); } });
RP.BOOK.onData&&RP.BOOK.onData(()=>{ ui(); if(st.on) draw(); });
ui();
});

})();

