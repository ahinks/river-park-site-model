/* ===== x/engine.js ===== */
;(function(){
/* 12/9/26 Graphics engine switch (Layers > Display) and the "testing" note shown on the new engine.
   Current = three.js r128, the live model. New = three.js r170 (n/boot.js). The choice is kept in localStorage rp-engine;
   #next-engine or #current-engine in the link overrides it, so both can be open side by side. Switching reloads the page. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), NEXT=!!RP.NEXT;
function go(v){ LS.set('rp-engine',v); if(/^#(next|current)-engine$/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search); location.reload(); }
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab){ const d=document.createElement('div');
  d.innerHTML=`<div class="ds-lab">Graphics engine</div><div class="seg" role="radiogroup" aria-label="Graphics engine"><label><input type="radio" name="ds-eng" value="current"><span>Previous</span></label><label><input type="radio" name="ds-eng" value="next"><span>New</span></label></div><p class="small xe-why">New: true-to-life color, soft contact shadows, sharper sun shadows up close. Previous is lighter on old phones. Switching reloads the model.</p>`;
  lab.before(...d.children);
  document.querySelectorAll('input[name="ds-eng"]').forEach(r=>{ r.checked=(r.value==='next')===NEXT; r.addEventListener('change',()=>go(r.value==='next'?'next':'classic')); }); }
if(window.__NXFAIL){ const n=document.createElement('div'); n.id='nx-note'; n.setAttribute('role','status');
  n.innerHTML=`<span>The new graphics engine could not load here, so this is the previous one.</span><button type="button">Switch back</button>`;
  n.querySelector('button').remove(); document.body.appendChild(n); }
});

})();

