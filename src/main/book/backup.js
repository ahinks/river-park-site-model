// ---- backup: readable text, full JSON, every attached file ----
let bkBusy=false;
function bkUI(){ const l=$('bk-last'); if(l) l.textContent=BOOK.live?BOOK.bkLine():'Backups need a signed-in view of this page in Claude.';
  const l2=document.getElementById('bk-last2'); if(l2) l2.textContent=BOOK.bkLine();
  const m=BOOK.meta.backup; if(m&&m.who) BOOK.fetchNames([m.who]); }
DLP.then(dl=>{ if(dl) return; ['bk-zip','bk-json','ha-kit'].forEach(id=>{ const b=$(id); if(b) b.disabled=true; });
  ['bk-msg','ha-msg'].forEach(id=>{ const m=$(id); if(m) m.textContent='Downloads work in the signed-in page on claude.ai or in the Claude app.'; }); });
function bkMarkdown(cols,paths){ const S=BOOK.SCHEMA, L=['# 28 River Park Drive · home book','',`Exported ${new Date().toLocaleString()} from the 28 River Park Site Model.`,''];
  BOOK.TABS.forEach(([,,colls])=>colls.forEach(c=>{ const rows=(cols[c]||[]).slice().sort(S[c].sort||((a,b)=>String(a[S[c].key]||'').localeCompare(String(b[S[c].key]||'')))); if(!rows.length) return;
    L.push(`## ${S[c].title}`,''); rows.forEach(r=>{ L.push(`### ${BOOK.recTitle(c,r)}`,'');
      S[c].fields.forEach(([k,lab,t,,o])=>{ if(k===S[c].key||t==='hidden'||t==='place') return; let v=r[k]; if(v==null||v===''||(Array.isArray(v)&&!v.length)) return;
        if(t==='refs') v=v.map(id=>BOOK.refName(o,id)||id).join(', ');
        else if(t==='links') v=v.map(x=>`[${x.l||x.u}](${x.u})`).join(', ');
        else if(t==='files') v=v.map(f=>paths[f.id]?`[${f.name}](${encodeURI(paths[f.id])})`:f.name).join(', ');
        else if(t==='check') v=v?'Yes':'No';
        else if(typeof v==='object') return;
        if(t==='pfloor'&&BOOK.hasSpot(r)) v=`${v} (map spot ${(+r.u).toFixed(1)}, ${(+r.v).toFixed(1)} ft)`;
        L.push(`- **${lab}:** ${String(v).replace(/\s*\n+\s*/g,' ')}`); });
      if(c==='maint'&&Array.isArray(r.history)&&r.history.length) L.push(`- **Done on:** ${r.history.join(', ')}`);
      L.push(''); }); }));
  L.push('---','',FRAME,''); return L.join('\n'); }
function bkReadme(nf,nm){ return ['28 River Park Drive · home book backup',`Made ${new Date().toLocaleString()} from the 28 River Park Site Model (claude.ai).`,'',
  'home-book.md       Everything in the home book as readable text. Opens in any text editor.',
  'home-book.json     The same records with their ids, plus the change history. Claude can rebuild the',
  '                   home book from this file and the files folder if the page is ever lost.',
  `files/             ${nf} attached photo${nf===1?'':'s'}, PDFs and manuals, in folders by section and record.`,
  nm?`files-missing.txt  ${nm} attachment${nm===1?'':'s'} could not be read when this was made.`:'',
  '',FRAME,''].filter(x=>x!=='').join('\n')+'\n'; }
async function backup(kind,msgEl){ const say=t=>{ [msgEl,$('bk-msg')].forEach(m=>{ if(m) m.textContent=t; }); };
  if(!BOOK.live){ say('Backups need a signed-in view of this page in Claude.'); return; }
  if(bkBusy) return; const dl=await DLP; if(!dl){ say('Downloads work in the signed-in page on claude.ai or in the Claude app.'); return; }
  bkBusy=true;
  try{ const S=BOOK.SCHEMA, D=BOOK.data, cols={}; Object.keys(S).forEach(c=>cols[c]=(D[c]||[]).map(r=>JSON.parse(JSON.stringify(r))));
    const nrec=Object.values(cols).reduce((a,x)=>a+x.length,0), files=[], paths={}, used=new Set();
    Object.entries(cols).forEach(([c,rows])=>rows.forEach(r=>(r.files||[]).forEach(f=>{ if(!f||!f.id||paths[f.id]) return;
      const base=`files/${safeName(S[c].title)}/${safeName(BOOK.recTitle(c,r))}/${safeName(f.name)}`; let p=base, n=2; while(used.has(p)){ p=base.replace(/(\.[^./]+)?$/,m=>` (${n})`+(m||'')); n++; }
      used.add(p); paths[f.id]=p; files.push({id:f.id,name:f.name||'file',type:f.type||'',path:p,collection:c,record:r.id}); })));
    const json={format:'river-park-home-book',version:1,exported:new Date().toISOString(),source:'28 River Park Site Model (claude.ai artifact)',frame:FRAME,collections:cols,history:BOOK.audit().map(({bid,i,...e})=>e),files,design:window.__designSync?window.__designSync.snapshot():null};
    let r;
    if(kind==='json'){ say('Saving…'); r=await dl.save({filename:`28-river-park-home-book-${dayStamp()}.json`,data:JSON.stringify(json,null,1)}); say(`${r&&r.status==='delivered'?'Sent':'Saved'}: ${nrec} records. Attachments are only in the full backup.`); return; }
    const enc=new TextEncoder(), out=[], missing=[];
    for(let i=0;i<files.length;i++){ const f=files[i]; say(`Packing file ${i+1} of ${files.length}…`);
      try{ const res=await fetch('/_blob/'+encodeURIComponent(f.id)); if(!res.ok) throw new Error(String(res.status)); out.push({name:f.path,data:new Uint8Array(await res.arrayBuffer())}); }
      catch(err){ missing.push(f); delete paths[f.id]; } }
    out.unshift({name:'README.txt',data:enc.encode(bkReadme(files.length-missing.length,missing.length))},{name:'home-book.md',data:enc.encode(bkMarkdown(cols,paths))},{name:'home-book.json',data:enc.encode(JSON.stringify(json,null,1))});
    if(missing.length) out.push({name:'files-missing.txt',data:enc.encode('These attachments could not be read when the backup was made:\n\n'+missing.map(f=>`${f.path}  (asset ${f.id})`).join('\n')+'\n')});
    say('Saving…'); r=await dl.save({filename:`28-river-park-backup-${dayStamp()}.zip`,data:zipBlob(out)});
    say(`${r&&r.status==='delivered'?'Sent':'Saved'}: ${nrec} records and ${files.length-missing.length} file${files.length-missing.length===1?'':'s'}${missing.length?`. ${missing.length} could not be read; see files-missing.txt`:''}.`);
    const db=BOOK.rawDb; if(db&&BOOK.canWrite){ try{ await db.doc('meta/backup').set({at:Date.now(),who:BOOK.uid||null,records:nrec,files:files.length-missing.length}); }catch(err){} }
  }catch(err){ say(saveErr(err)); }
  finally{ bkBusy=false; } }
window.__backup=backup;
$('bk-zip').addEventListener('click',()=>backup('zip',$('bk-msg')));
$('bk-json').addEventListener('click',()=>backup('json',$('bk-msg')));

