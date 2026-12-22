const $=id=>document.getElementById(id), H=window.__hos||{}, LIVE=H.LIVE||{};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};
const BK=()=>typeof BOOK==='object'?BOOK:null;
const usd=(v,c)=>'$'+Number(v).toLocaleString(undefined,{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dOf=s=>{ const t=new Date(String(s||'')+'T12:00'); return isNaN(t)?null:t; };

