/* 11/17/26 floor picker: drives the existing layer checkboxes, Separate floors slider and camera buttons */
(function(){
  const box=document.querySelector('.floors'); if(!box) return;
  const $=id=>document.getElementById(id);
  const setL=(id,on)=>{ const el=$(id); if(el&&el.checked!==on){ el.checked=on; el.dispatchEvent(new Event('change',{bubbles:true})); } };
  const setX=v=>{ const el=$('explode'); if(el&&+el.value!==v){ el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); } };
  const NOTE={all:'Roof off, one level at a time. Split pulls all levels apart.','2':'2nd floor, sitting on the 1st. Roof off.','1':'1st floor and porch. Roof and 2nd floor off.',B:'Basement only.',split:'Each level pulled apart so you can see inside. Tap Split again to put them back.'};
  let cur='all';
  function pick(fl){
    if(fl==='split'&&cur==='split') fl='all';
    if(fl==='B'){ $('v-base').click(); }
    else{
      setL('l-base',fl==='split');
      if(fl==='all'||fl==='split'){ setL('l-f1',true); setL('l-f2',true); setL('l-roof',true); }
      else if(fl==='2'){ setL('l-roof',false); setL('l-f1',true); setL('l-f2',true); }
      else if(fl==='1'){ setL('l-roof',false); setL('l-f2',false); setL('l-f1',true); }
      setX(fl==='split'?10:0);
      if(fl!=='all'){ const h=$('v-house'); if(h) h.click(); if(fl==='split'){ const z=document.querySelector('#mapctl button'); const zo=z&&z.nextElementSibling; setTimeout(()=>{ zo&&zo.click(); },900); } }
    }
    if(fl!=='split'&&fl!=='B') setX(0);
    cur=fl; sync();
  }
  function sync(){ box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fl===cur?'true':'false')); const n=$('floors-note'); if(n) n.textContent=NOTE[cur]||NOTE.all; }
  box.addEventListener('click',e=>{ const b=e.target.closest('button[data-fl]'); if(b) pick(b.dataset.fl); });
  // keep the picker honest when layers change some other way
  ['l-roof','l-f1','l-f2','l-base','explode'].forEach(id=>{ const el=$(id); if(el) el.addEventListener('change',()=>{ const r=$('l-roof').checked,f1=$('l-f1').checked,f2=$('l-f2').checked,b=$('l-base').checked,x=+($('explode')||{value:0}).value;
    const st= x>0&&r&&f1&&f2 ? 'split' : (!r&&!f1&&!f2&&b) ? 'B' : (!r&&f1&&!f2&&!b) ? '1' : (!r&&f1&&f2&&!b) ? '2' : (r&&f1&&f2&&!b&&x===0) ? 'all' : null;
    cur=st||cur; if(!st) box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false')); else sync(); }); });
})();
