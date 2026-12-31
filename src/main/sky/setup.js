const $=id=>document.getElementById(id), X=window.__T3; if(!X) return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), REF=233.48, NOW=()=>performance.now()/1000;
const fmtT=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/\s?([AP])M/i,(m,a)=>a.toLowerCase());

