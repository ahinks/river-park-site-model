// ======================= start =======================
setTimeout(()=>{ try{ watchInit(); }catch(e){ console.warn('watch',e); } try{ energyInit(); }catch(e){ console.warn('energy',e); } try{ bhInit(); }catch(e){ console.warn('build',e); }
  if(LS.get('rp-ptool','')==='build'&&typeof setPlanTool==='function') setPlanTool('build'); },1600);
