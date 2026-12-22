/* ===== x/sundate.js ===== */
;(function(){
/* 12/11/26 Sun study: any date. */
RPX.ready(RP=>{
  const first=document.querySelector('input[name="sday"]');
  const seg=first&&first.closest('.seg');
  if(!seg)return;
  const START=[0,31,59,90,120,151,181,212,243,273,304,334];
  const dayOf=md=>{const p=md.split('-');return START[+p[0]-1]+(+p[1])-1;};
  const fmt=n=>new Date(2027,0,1+n).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const row=document.createElement('div');
  row.className='range';
  row.id='sd-any';
  row.innerHTML='<label for="sd-date">Any date <b id="sd-date-v"></b></label><input type="range" id="sd-date" min="0" max="364" step="1">';
  seg.insertAdjacentElement('afterend',row);
  const hid=document.createElement('label');
  hid.hidden=true;
  hid.innerHTML='<input type="radio" name="sday" id="sd-any-r" value="6-21">';
  seg.appendChild(hid);
  const radio=document.getElementById('sd-any-r');
  const slider=document.getElementById('sd-date');
  const label=document.getElementById('sd-date-v');
  const show=n=>{slider.value=String(n);label.textContent=fmt(n);};
  slider.addEventListener('input',()=>{
    const n=+slider.value;
    const dt=new Date(2027,0,1+n);
    label.textContent=fmt(n);
    radio.value=(dt.getMonth()+1)+'-'+dt.getDate();
    radio.checked=true;
    const sun=document.getElementById('l-sun');
    if(sun&&!sun.checked){sun.checked=true;sun.dispatchEvent(new Event('change',{bubbles:true}));}
    radio.dispatchEvent(new Event('change',{bubbles:true}));
    const st=document.getElementById('stime');
    if(st)st.dispatchEvent(new Event('input',{bubbles:true}));
  });
  seg.addEventListener('change',e=>{
    const t=e.target;
    if(t===radio||t.name!=='sday')return;
    show(dayOf(t.value));
  });
  const cur=document.querySelector('input[name="sday"]:checked');
  show(dayOf(cur?cur.value:'6-21'));
});
})();


