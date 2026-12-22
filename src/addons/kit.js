/* ===== x/kit.js ===== */
;(function(){
/* 12/8/26 extension kit. Each feature lives in its own file under x/ and talks to the main page only through window.RP
   (the bridge at the end of the main script). To add a feature: write x/<name>.js, call RPX.ready(fn), add a <script> tag
   after kit.js in index.html. Nothing here edits the main script. */
(function(){
const q=[]; let done=false;
const RPX=window.RPX={
  // run fn(RP) once the main page has finished booting
  ready(fn){ if(done) { try{ fn(window.RP); }catch(e){ console.warn('rpx',e); } } else q.push(fn); },
  esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  LS:{get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }},
  // feet to 27' 1" style, to the nearest inch
  ftin(f){ const n=Math.round(Math.abs(f)*12), ft=Math.floor(n/12), inch=n%12; return (f<0?'-':'')+ft+"'"+(inch?' '+inch+'"':''); },
  // add a Plan tab tool: a chip in the tool row and a section; onVis(on) runs when it is shown or hidden
  addTool(id,label,html,onVis,before){ const RP=window.RP, pt=document.getElementById('ptools'), g=document.querySelector('[data-ptp="garage"]');
    if(!pt||!g||document.getElementById('xt-'+id)) return null;
    if(!RP.PLAN_IDS.includes(id)) RP.PLAN_IDS.push(id);
    const b=document.createElement('button'); b.setAttribute('role','tab'); b.dataset.pt=id; b.setAttribute('aria-selected','false'); b.textContent=label;
    const ref=before&&pt.querySelector(`[data-pt="${before}"]`); ref?pt.insertBefore(b,ref):pt.appendChild(b);
    const s=document.createElement('div'); s.className='sec'; s.dataset.ptp=id; s.id='xt-'+id; s.hidden=true; s.innerHTML=html; g.before(s);
    const prev=window.__xVis; window.__xVis=p=>{ if(prev) prev(p); try{ onVis&&onVis(p===id); }catch(e){ console.warn(id,e); } };
    if(RP.curTab==='plan'&&RP.planTool===id) onVis&&onVis(true);
    if(RPX.LS.get('rp-ptool','')===id) RP.setPlanTool(id);
    return s; },
  // chain a per-frame hook (runs only on frames that render)
  onFrame(fn){ const prev=window.__fh; window.__fh=d=>{ prev&&prev(d); try{ fn(d); }catch(e){} }; },
  // chain a tap handler: fn(e) returns {k,id} for INFO cards, or null
  onPick(fn){ const prev=window.__xPick; window.__xPick=e=>{ const r=fn(e); return r||(prev?prev(e):null); }; },
  // a dashed ribbon between two house-frame points
  dash(grp,a,b,w,y,color,op){ const RP=window.RP, n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));
    for(let i=0;i<n;i+=2){ const p=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]; const r=RP.ribbon([p(i),p(Math.min(n,i+1))],w,y,color,op); r.material.depthTest=false; r.renderOrder=15; grp.add(r); } },
  ring(grp,u,v,r,w,y,color,op){ const RP=window.RP, c=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2; c.push([u+r*Math.cos(a),v+r*Math.sin(a)]); }
    const m=RP.ribbon(c,w,y,color,op); m.material.depthTest=false; m.renderOrder=15; grp.add(m); return m; },
  label(grp,t,u,v,y,o){ const RP=window.RP, s=RP.sprite(t,Object.assign({h:3.4,size:40,weight:700,color:'#ffe9a6',pri:5},o||{})); s.position.set(u,y,v); s.userData.small=true; grp.add(s); RP.labelSprites.push(s); return s; },
  clear(grp){ const RP=window.RP; grp.children.slice().forEach(c=>{ grp.remove(c); const i=RP.labelSprites.indexOf(c); if(i>=0) RP.labelSprites.splice(i,1);
    c.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }); }
};
// the main page boots on a timer; wait for the bridge and the Plan tool row
let n=0; const t=setInterval(()=>{ n++; if(window.RP&&document.getElementById('ptools')&&n>=4){ clearInterval(t); done=true; q.splice(0).forEach(f=>{ try{ f(window.RP); }catch(e){ console.warn('rpx',e); } }); } else if(n>200) clearInterval(t); },500);
})();

})();

