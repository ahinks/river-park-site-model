// ---- wiring ----
BOOK.onData(c=>{ if(!c||c==='shutoffs'||c==='systems') recBuild(); if(!c||c==='views') svUI(); if(!c||c==='meta'||c==='audit') bkUI(); });
{ const _xs=window.__xSearch; window.__xSearch=add=>{ _xs&&_xs(add);
  add('view','View','Emergency view','Shutoffs lit, basement open','emergency shutoff shut off water gas electric panel breaker valve well septic sos leak flood',()=>{ setTab('explore'); emergApply(); },true);
  (BOOK.data.views||[]).forEach(v=>add('view','Saved view',v.name||'View',v.note||'Saved view','saved view '+(v.name||''),()=>{ setTab('explore'); viewApply(v); },true));
  add('tool','Tool','Save this view','Camera, layers and spots','save view bookmark camera favorite',()=>{ setTab('explore'); reveal($('svrow')); svFormOpen(); },true);
  add('tool','Tool','Home book spots','Shutoffs and equipment on the map','spots map markers equipment appliances shutoffs badges where is',()=>{ setTab('explore'); setLayer('l-recs',true); },true);
  add('tool','Tool','Maintenance','What is due, and log what you did','maintenance upkeep chores due overdue schedule service filter tasks reminders',openMaint);
  add('tool','Tool','History','Who changed what, and undo','history undo changes log audit edits restore revert',()=>BOOK.open('history'));
  add('tool','Tool','Backup','Download everything as a .zip','backup export download zip json save copy archive',()=>BOOK.open('history'));
  add('tool','Tool','Home Assistant kit','Floor plans and a dashboard for HA','home assistant ha dashboard lovelace picture elements floor plan svg export areas',()=>{ setTab('plan','network'); reveal($('ha-kit')); },true); }; }
svUI(); bkUI(); recBuild();
window.__book=BOOK;
window.__recs={REC,recBuild,recMode,recShow,recPlace,walkToRec,emergApply,viewApply,viewCapture,zipBlob,crc32,backup,haKit,recIn,recOut};
