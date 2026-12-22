// ======================= start =======================
setInterval(()=>{ if(!document.hidden) wxLoad(); },10*60000); document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&LIVE.d&&Date.now()-Date.parse(LIVE.d.at)>(LIVE.d.v===2?10:65)*60000) wxLoad(); });
setInterval(()=>{ if(LIVE.on) skyUpdate(); },60000);
setTimeout(()=>{ applyQuality(); applySeason(); wxLoad(); skyUpdate(); if(LS.get('rp-snd','0')==='1'&&$('ds-snd')) $('ds-snd').checked=false; goEraCap(); arrival(); },1400);
function goEraCap(){ const c=$('tt-cap'); if(!c) return; const E=ERA[ERA.length-1]; c.innerHTML=`<div class="tt-y">Now</div><div><b>${esc(E.n)}</b><span>Slide back to see the old maps on the land, with who owned your lot each year.</span></div>`; }
window.__hos={skyU,manifest,setWater,goEra,Tour,applySeason,applyQuality,WATER,skyUpdate,LIVE,liveApply,wxLoad,wxIcon};
