(function(){ var n=0;
  function show(m){ var b=document.getElementById('gl-err'); if(!b||!b.hidden||n++>4) return; /* keep the first message: it names the cause */ document.getElementById('gl-err-t').textContent=m; b.hidden=false; }
  window.__glErr=show;
  document.getElementById('gl-err-r').onclick=function(){ location.reload(); };
  document.getElementById('gl-err-x').onclick=function(){ document.getElementById('gl-err').hidden=true; };
  window.addEventListener('error',function(e){ var t=e&&e.target;
    if(t&&t!==window&&t.tagName==='SCRIPT'){ show('A 3D library did not load ('+(t.src||'script').replace(/^https?:\/\//,'')+'). Check the connection and reload.'); return; }
    if(e&&e.message&&!/ResizeObserver/.test(e.message)) show('The 3D view hit an error: '+e.message+(e.lineno?' (line '+e.lineno+')':'')); },true);
  try{ var c=document.createElement('canvas'); if(!(c.getContext('webgl2')||c.getContext('webgl'))) show('This browser has WebGL turned off, so the 3D view cannot draw.'); }catch(_){}
})();
