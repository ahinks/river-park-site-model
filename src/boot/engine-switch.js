/* 12/9/26 engine switch. Default = three.js r170 (n/boot.js). Previous = r128, chosen in
   Layers > Display or with #next-engine in the link (#current-engine forces the old one). The main script below is stored as
   text/rp-main and run by RPRUN: right away on the current engine, after r170 loads on the new one. */
(function(){ var h=location.hash, v=null; try{ v=localStorage.getItem('rp-engine'); }catch(e){}
  window.__NEXT=/^#next-engine/.test(h)||(!/^#current-engine/.test(h)&&v!=='classic');   // 12/9/26 new engine is the default
  window.RPRUN=function(){ if(window.__ran) return; window.__ran=true; document.querySelectorAll('script[type="text/rp-main"]').forEach(function(o){ var s=document.createElement('script'); s.text=o.textContent; o.after(s); }); };
  if(window.__NEXT){ var m=document.createElement('script'); m.type='module'; m.src='n/boot.js?b=2ca62ef18b'; document.head.appendChild(m); }
})();
