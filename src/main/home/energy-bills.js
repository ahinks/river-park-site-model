// ======================= energy & bills =======================
// Daily heating degree-days (base 65°F) for each month, estimated from the NOAA 1991-2020 normal daily mean temperatures at Bradley
// (27.1 29.6 37.8 49.5 60.0 68.9 74.3 72.5 64.8 53.0 42.3 32.6 °F) with a normal spread of daily temperatures. About 5,800 a year.
const HDDN=[37.9,35.4,27.2,15.53,5.68,0.62,0.03,0.09,2.3,12.08,22.7,32.4];
const TAVG=[27.1,29.6,37.8,49.5,60.0,68.9,74.3,72.5,64.8,53.0,42.3,32.6];
const UNIT={Electric:'kWh',Gas:'therms',Other:'units'};
function bills(kind){ const B=BK(); const D=(B&&B.data&&B.data.bills)||[];
  return D.filter(r=>(!kind||r.util===kind)&&dOf(r.end)&&+r.days>0).map(r=>{ const end=dOf(r.end), days=+r.days, start=new Date(end.getTime()-days*864e5);
    let hdd=0,t=0; for(let i=0;i<days;i++){ const m=new Date(start.getTime()+(i+0.5)*864e5).getMonth(); hdd+=HDDN[m]; t+=TAVG[m]; }
    const mid=new Date(start.getTime()+days/2*864e5); return {r,end,start,mid,days,use:r.use===''||r.use==null?null:+r.use,cost:r.cost===''||r.cost==null?null:+r.cost,hdd,tavg:t/days}; }).sort((a,b)=>a.end-b.end); }
// therms = base x days + k x degree-days, least squares, both kept >= 0
function gasModel(G){ const P=G.filter(g=>g.use!=null); if(P.length<3) return null; const sp=Math.max(...P.map(p=>p.hdd/p.days))-Math.min(...P.map(p=>p.hdd/p.days)); if(sp<8) return null;
  let a11=0,a12=0,a22=0,b1=0,b2=0; P.forEach(p=>{ a11+=p.days*p.days; a12+=p.days*p.hdd; a22+=p.hdd*p.hdd; b1+=p.days*p.use; b2+=p.hdd*p.use; });
  const det=a11*a22-a12*a12; if(Math.abs(det)<1e-9) return null; let base=(b1*a22-b2*a12)/det, k=(a11*b2-a12*b1)/det;
  if(base<0){ base=0; k=b2/a22; } if(k<0){ k=0; base=b1/a11; } const n=P.length; return {base,k,n}; }
function chartSVG(rows,kind,model){ const R=rows.filter(x=>x.use!=null).slice(-13); if(!R.length) return '';
  const W=320,Hh=132,pl=30,pr=6,pt=8,pb=20, iw=W-pl-pr, ih=Hh-pt-pb, per=R.map(x=>x.use/x.days), exp=model?R.map(x=>(model.base*x.days+model.k*x.hdd)/x.days):null;
  const mx=Math.max(...per,...(exp||[0]))*1.12||1, step=[0.5,1,2,5,10,20,25,50,100].find(s=>mx/s<=4)||200, top=Math.ceil(mx/step)*step, y=v=>pt+ih-(v/top)*ih, bw=Math.min(18,iw/R.length-2);
  let g=''; for(let v=0;v<=top+1e-9;v+=step) g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="en-grid"/><text x="${pl-4}" y="${(y(v)+3.5).toFixed(1)}" class="en-ax" text-anchor="end">${v%1?v.toFixed(1):v}</text>`;
  const cx=i=>pl+iw*(i+0.5)/R.length;
  const bars=R.map((x,i)=>{ const h=Math.max(0,y(0)-y(per[i])), x0=cx(i)-bw/2, r=Math.min(4,bw/2,h); const y0=y(per[i]);
    const path=h>0?`M${x0},${y(0)}V${y0+r}Q${x0},${y0} ${x0+r},${y0}H${x0+bw-r}Q${x0+bw},${y0} ${x0+bw},${y0+r}V${y(0)}Z`:'';
    const e=exp?`<line x1="${(x0-2).toFixed(1)}" x2="${(x0+bw+2).toFixed(1)}" y1="${y(exp[i]).toFixed(1)}" y2="${y(exp[i]).toFixed(1)}" class="en-exp"/>`:'';
    const lab=(i===0||i===R.length-1||x.mid.getMonth()===0||R.length<=7)?`<text x="${cx(i).toFixed(1)}" y="${Hh-6}" class="en-ax" text-anchor="middle">${MON[x.mid.getMonth()]}${x.mid.getMonth()===0||i===0?` ’${String(x.mid.getFullYear()).slice(2)}`:''}</text>`:'';
    return `<path d="${path}" class="en-bar"/>${e}${lab}<rect x="${(cx(i)-iw/R.length/2).toFixed(1)}" y="${pt}" width="${(iw/R.length).toFixed(1)}" height="${ih}" class="en-hit" data-i="${i}"/>`; }).join('');
  const tip=R.map((x,i)=>({t:`${MON[x.start.getMonth()]} ${x.start.getDate()} – ${MON[x.end.getMonth()]} ${x.end.getDate()}, ${x.end.getFullYear()}`,
    l:[`${x.use.toLocaleString()} ${UNIT[kind]} over ${x.days} days`,`${per[i].toFixed(1)} ${UNIT[kind]} a day`+(exp?`, expected ${exp[i].toFixed(1)}`:''),x.cost!=null?`${usd(x.cost,1)}${x.use?` (${usd(x.cost/x.use,1)}/${kind==='Electric'?'kWh':'therm'})`:''}`:'',`Normal outdoor average about ${Math.round(x.tavg)}°F`].filter(Boolean)}));
  return {svg:`<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(kind)} use per day for the last ${R.length} bills">${g}${bars}</svg>`,tip}; }
function energyRender(){ const box=$('en'); if(!box) return; const B=BK(), E=bills('Electric'), G=bills('Gas'), all=bills();
  const can=!!(B&&B.canWrite), live=!!(B&&B.live);
  const gm=gasModel(G.slice(0,12));
  const yr=all.filter(x=>x.end>new Date(Date.now()-365*864e5)&&x.cost!=null), yc=yr.reduce((a,x)=>a+x.cost,0);
  const last=a=>a.filter(x=>x.use!=null).slice(-1)[0];
  const le=last(E), lg=last(G);
  const tile=(x,kind)=>x?`<div class="en-t"><b>${(x.use/x.days).toFixed(kind==='Gas'?1:0)} <small>${UNIT[kind]}/day</small></b><span>${kind}, bill ending ${MON[x.end.getMonth()]} ${x.end.getDate()}${x.cost!=null?` · ${usd(x.cost)}`:''}</span></div>`:`<div class="en-t none"><b>—</b><span>No ${kind.toLowerCase()} bills yet</span></div>`;
  $('en-sum').innerHTML=tile(le,'Electric')+tile(lg,'Gas')+`<div class="en-t"><b>${yr.length?usd(yc):'—'}</b><span>${yr.length?`Last 12 months, ${yr.length} bill${yr.length>1?'s':''}`:'Spent in the last 12 months'}</span></div>`;
  const ch=(id,rows,kind,model)=>{ const el=$(id), c=chartSVG(rows,kind,model); if(!c){ el.hidden=true; return; } el.hidden=false;
    el.innerHTML=`<div class="en-ch-h"><b>${kind}</b><span>${UNIT[kind]} per day</span>${model?'<span class="en-key"><i></i>expected for the weather</span>':''}</div>${c.svg}<div class="en-tip" hidden></div>`; el._tip=c.tip; };
  ch('en-el',E,'Electric',null); ch('en-gas',G,'Gas',gm);
  let m='';
  if(gm){ const winter=(gm.base*31+gm.k*HDDN[0]*31), heatShare=gm.k*HDDN[0]*31/winter;
    m=`Gas model from ${gm.n} bills: about <b>${gm.base.toFixed(2)} therms a day</b> for hot water and cooking, plus <b>${gm.k.toFixed(3)} therms per degree-day</b> for heat. A normal January works out to about ${Math.round(winter)} therms, ${Math.round(heatShare*100)}% of it heat. Bills that land under the tick used less than expected for the weather. That's your baseline for measuring upgrades.`; }
  else if(G.length) m='Add a few more gas bills, including a warm month and a cold one, and the page splits heating from hot water and starts tracking you against the weather.';
  $('en-model').innerHTML=m; $('en-model').hidden=!m;
  $('en-empty').hidden=!!all.length;
  $('en-add').hidden=!can; $('en-ro').hidden=can; $('en-ro').textContent=live?'Only people who can edit this page can add bills.':'Bills save in the signed-in page on claude.ai or in the Claude app.';
  enDefaults(); }
function enDefaults(){ const k=$('en-u').value, prev=bills(k).slice(-1)[0], e=$('en-end');
  if(!e.value){ const t=new Date(); e.value=t.toISOString().slice(0,10); }
  if(!$('en-days').dataset.touched){ const end=dOf(e.value); $('en-days').value=prev&&end&&end>prev.end?Math.round((end-prev.end)/864e5):30; }
  $('en-use').placeholder=k==='Electric'?'kWh':k==='Gas'?'therms':'amount'; }
async function enAdd(ev){ ev.preventDefault(); const B=BK(), msg=$('en-msg'); if(!B||!B.canWrite){ msg.textContent='Saving needs edit access.'; return; }
  const r={util:$('en-u').value,end:$('en-end').value,days:+$('en-days').value||null,use:$('en-use').value===''?null:+$('en-use').value,cost:$('en-cost').value===''?null:+$('en-cost').value};
  if(!r.end||!r.days||r.days<5||r.days>100){ msg.textContent='Check the end date and the days in the period (5 to 100).'; return; }
  if(r.use==null&&r.cost==null){ msg.textContent='Add the usage, the cost, or both.'; return; }
  $('en-go').disabled=true; try{ await B.add('bills',r); msg.textContent='Saved.'; $('en-use').value=''; $('en-cost').value=''; $('en-end').value=''; delete $('en-days').dataset.touched; }catch(e){ msg.textContent='Could not save the bill.'; }
  $('en-go').disabled=false; setTimeout(()=>{ if(msg.textContent==='Saved.') msg.textContent=''; },3000); energyRender(); }
function energyInit(){ const hos=$('hos'); if(!hos||$('en')) return; const s=document.createElement('div'); s.className='sec en'; s.id='en';
  s.innerHTML=`<h2>Energy &amp; bills</h2>
    <div class="en-sum" id="en-sum"></div>
    <p class="small" id="en-empty">Add each electric and gas bill as it comes in. Two or three gives a start; a year gives a baseline that shows what any upgrade really saves, adjusted for the weather.</p>
    <div class="en-ch" id="en-el" hidden></div><div class="en-ch" id="en-gas" hidden></div>
    <p class="small en-model" id="en-model" hidden></p>
    <form class="en-add" id="en-add" autocomplete="off">
      <label>Utility<select id="en-u"><option>Electric</option><option>Gas</option><option>Other</option></select></label>
      <label>Period ends<input type="date" id="en-end"></label>
      <label>Days<input type="number" id="en-days" min="5" max="100" step="1" inputmode="numeric"></label>
      <label>Used<input type="number" id="en-use" min="0" step="any" inputmode="decimal"></label>
      <label>Total $<input type="number" id="en-cost" min="0" step="0.01" inputmode="decimal"></label>
      <button type="submit" id="en-go">Add bill</button></form>
    <p class="small" id="en-ro" hidden></p><p class="small" id="en-msg" aria-live="polite"></p>
    <div class="en-acts"><button type="button" class="areabtn" id="en-book">All bills, notes &amp; PDFs</button></div>
    <details class="more"><summary>How the weather adjustment works</summary><ul class="rules">
      <li>Usage is shown per day, because billing periods run 27 to 35 days.</li>
      <li>Gas: the page fits your bills to "a fixed amount a day (hot water, cooking) plus an amount per heating degree-day". A degree-day is each degree the day's average sits below 65°F.</li>
      <li>Degree-days come from the 30-year normals (NOAA 1991-2020) at Bradley airport, about 15 miles south and a little warmer than Hampden. So it compares you with a normal month, not the actual weather that month. Once there's a weather feed again, it can use the real temperatures.</li>
      <li>National Grid bills show kWh; Eversource gas bills show therms. Use the meter-read dates on the bill for the period.</li></ul></details>`;
  const plan=[...document.querySelectorAll('section.tabp[data-tab="home"] .sec')].find(x=>/Smart home plan/.test(x.textContent));
  if(plan) plan.before(s); else hos.after(s);
  $('en-add').addEventListener('submit',enAdd); $('en-u').addEventListener('change',()=>{ delete $('en-days').dataset.touched; enDefaults(); });
  $('en-end').addEventListener('change',enDefaults);
  $('en-days').addEventListener('input',e=>e.target.dataset.touched='1');
  $('en-book').addEventListener('click',()=>{ const B=BK(); if(B) B.open('bills'); });
  ['en-el','en-gas'].forEach(id=>{ const el=$(id); const show=e=>{ const h=e.target.closest('.en-hit'); const tp=el.querySelector('.en-tip'); if(!h||!el._tip){ if(tp) tp.hidden=true; return; } const T=el._tip[+h.dataset.i];
      tp.innerHTML=`<b>${esc(T.t)}</b>${T.l.map(x=>`<span>${esc(x)}</span>`).join('')}`; tp.hidden=false; const r=el.getBoundingClientRect(), hr=h.getBoundingClientRect(); let x=hr.left+hr.width/2-r.left; tp.style.left=Math.max(4,Math.min(r.width-tp.offsetWidth-4,x-tp.offsetWidth/2))+'px'; el.querySelectorAll('.en-hit').forEach(q=>q.classList.toggle('on',q===h)); };
    el.addEventListener('pointermove',show); el.addEventListener('click',show); el.addEventListener('pointerleave',()=>{ const tp=el.querySelector('.en-tip'); if(tp) tp.hidden=true; el.querySelectorAll('.en-hit').forEach(q=>q.classList.remove('on')); }); });
  const B=BK(); if(B) B.onData(c=>{ if(!c||c==='bills') energyRender(); }); energyRender(); }

