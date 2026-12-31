/* ===== x/report.js (House report PDF; source addons/report-src.js) ===== */
/* 12/17/26 House report: a letter-size PDF for an insurer, an appraiser or a buyer.
   Page 1: a 3D render of the front of the house, the address and the headline facts.
   Then 3D views (back yard, overhead), property facts taken from the INFO cards (house, porch, deck,
   pool, shed, driveway, well, septic), and, for the signed-in household only, records from the home book:
   systems and appliances, maintenance status, improvements and receipts, documents on file.
   Contacts, shutoffs, breakers and notes are never included. Built with jsPDF 2.5.1 (cdnjs) and saved
   through the downloads capability. Open it from Home (button after #hos-tour), search "report", or #report. */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc, THREE=RP.THREE, L=RP.local;
const JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const INK=[28,36,32], MUTED=[91,103,97], RULE=[211,216,209], ACC=[226,180,0], BAND=[22,28,25];
const S={el:null,busy:false,blob:null,lib:null};
const css=`#rpr{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:rgba(10,14,12,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:var(--f-ui)}
#rpr .rpr-c{width:min(460px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:var(--panel);color:var(--fg);border:1px solid var(--line);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.35);padding:20px 20px 16px}
#rpr h2{margin:0;font:800 24px/1.1 var(--f-ui);letter-spacing:-.01em}#rpr .rpr-s{margin:6px 0 14px;color:var(--muted);font-size:14px;line-height:1.45}
#rpr label{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.35;cursor:pointer}
#rpr label input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--accent);flex:none}#rpr label small{display:block;color:var(--muted);font-size:13px}
#rpr label.off{opacity:.45;cursor:default}
#rpr .rpr-b{display:flex;gap:8px;margin-top:14px}#rpr .rpr-b button{flex:1;min-height:44px;border-radius:9px;border:1px solid var(--line);background:var(--chip);color:var(--fg);font:700 15px var(--f-ui);cursor:pointer}
#rpr .rpr-b .go{background:var(--accent);color:var(--accent-ink);border-color:transparent}#rpr .rpr-b button:disabled{opacity:.5;cursor:default}
#rpr .rpr-m{min-height:20px;margin-top:10px;font-size:13.5px;color:var(--muted)}#rpr .rpr-bar{height:3px;border-radius:2px;background:var(--line);overflow:hidden;margin-top:10px}#rpr .rpr-bar i{display:block;height:100%;width:0;background:var(--accent);transition:width .3s}
#rpr button:focus-visible,#rpr input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`;
if(!$('rpr-css')){ const st=document.createElement('style'); st.id='rpr-css'; st.textContent=css; document.head.appendChild(st); }

// ---------- data ----------
const book=()=>{ const B=RP.BOOK; return B&&B.live&&B.ready?B:null; };
const today=()=>{ const d=new Date(); return d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}); };
// jsPDF's standard fonts are WinAnsi: swap the symbols the INFO cards use for plain words.
const pl=s=>String(s==null?'':s).replace(/✓/g,'(meets)').replace(/✗/g,'(short)').replace(/≈/g,'~').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/×/g,'x').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g,'');
const facts=k=>{ const I=RP.INFO&&RP.INFO[k]; if(!I) return null; let f=[]; try{ f=typeof I.f==='function'?I.f():(I.f||[]); }catch(e){ f=[]; }
  const v=x=>typeof x==='function'?x():x; let note=''; try{ note=v(I.note)||''; }catch(e){}
  return {t:v(I.t),s:v(I.s),kick:I.kick,rows:f.filter(r=>r&&r[0]!=null).map(r=>[pl(r[0]),pl(r[1])]),note:pl(note)}; };
const FACT_KEYS=['house','porch','deck','chimney','pool','shed','drive','well','tank','dbox','leach'];
const fmtD=s=>{ if(!s) return ''; const d=new Date(String(s).length===10?s+'T12:00:00':s); return isNaN(d)?pl(s):d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); };
const money=n=>isFinite(+n)&&n!==''&&n!=null?'$'+(+n).toLocaleString('en-US',{maximumFractionDigits:0}):'';

// ---------- 3D captures ----------
const W=(u,y,v)=>{ L.updateMatrixWorld(true); return L.localToWorld(new THREE.Vector3(u,y,v)); };
const VIEWS={front:{n:'Front of the house',pos:[58,30,88],tgt:[17,7,14]},back:{n:'Back yard, septic field and pool',pos:[-34,62,-104],tgt:[30,0,-36]},over:{n:'Lot from above',pos:[14,330,60],tgt:[16,0,-14]}};
const raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// read the canvas in the same frame the page renders (the drawing buffer is cleared after it is shown)
async function grab(tries){ RP.requestRender(); await raf();
  const src=RP.renderer.domElement, w=src.width, h=src.height, c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const a=x.getImageData(w>>1,h>>1,1,1).data, b=x.getImageData(w>>2,h>>2,1,1).data; if(a[3]===0&&b[3]===0&&tries>0) return grab(tries-1); return c; }
// crop to an aspect ratio and shrink to at most maxW px wide, as JPEG
function crop(c,ar,maxW){ let sw=c.width, sh=Math.round(sw/ar); if(sh>c.height){ sh=c.height; sw=Math.round(sh*ar); }
  const sx=(c.width-sw)>>1, sy=(c.height-sh)>>1, ow=Math.min(maxW,sw), oh=Math.round(ow/ar), o=document.createElement('canvas'); o.width=ow; o.height=oh;
  const x=o.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(c,sx,sy,sw,sh,0,0,ow,oh); return o.toDataURL('image/jpeg',0.86); }
// renders are taken in daylight: the live sky (real clock) and the night button are switched off for the shots and put back after
function daylight(){ const undo=[], live=$('ds-live'), nb=$('mc-night');
  if(live&&live.checked){ live.checked=false; live.dispatchEvent(new Event('change')); undo.push(()=>{ live.checked=true; live.dispatchEvent(new Event('change')); }); }
  if(nb&&nb.getAttribute('aria-pressed')==='true'){ nb.click(); undo.push(()=>nb.click()); }
  return ()=>undo.reverse().forEach(f=>{ try{ f(); }catch(e){} }); }
async function capture(keys,step){ const cam=RP.camera, C=RP.controls, p0=cam.position.clone(), t0=C.target.clone(), out={};
  const sel=document.querySelectorAll('.insp,.ph-thumb'); sel.forEach(n=>n.style.visibility='hidden'); const undo=daylight();
  try{ for(const k of keys){ const v=VIEWS[k]; cam.position.copy(W(...v.pos)); C.target.copy(W(...v.tgt)); C.update(); window.__shadowDirty&&window.__shadowDirty();
      for(let i=0;i<8;i++){ RP.requestRender(); await raf(); } await wait(700);
      const c=await grab(3); out[k]=crop(c,k==='front'?1.6:1.85,1800); step&&step(); } }
  finally{ undo(); cam.position.copy(p0); C.target.copy(t0); C.update(); window.__shadowDirty&&window.__shadowDirty(); RP.requestRender(); sel.forEach(n=>n.style.visibility=''); }
  return out; }

// ---------- PDF ----------
function loadLib(){ if(window.jspdf) return Promise.resolve(window.jspdf); if(S.lib) return S.lib;
  S.lib=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=JSPDF; s.onload=()=>window.jspdf?ok(window.jspdf):no(new Error('jsPDF missing')); s.onerror=()=>{ S.lib=null; no(new Error('jsPDF did not load')); }; document.head.appendChild(s); });
  return S.lib; }
function build(J,o,img){ const doc=new J.jsPDF({unit:'pt',format:'letter',compress:true}); const PW=612, PH=792, M=48, CW=PW-2*M; let y=0, page=1;
  const col=c=>doc.setTextColor(c[0],c[1],c[2]), fill=c=>doc.setFillColor(c[0],c[1],c[2]), draw=c=>doc.setDrawColor(c[0],c[1],c[2]);
  const font=(w,s)=>{ doc.setFont('helvetica',w); doc.setFontSize(s); };
  const foot=()=>{ font('normal',8); col(MUTED); doc.text('28 River Park Drive, Hampden, MA  ·  House report  ·  '+today(),M,PH-26); doc.text(String(page),PW-M,PH-26,{align:'right'}); };
  const newPage=()=>{ foot(); doc.addPage(); page++; y=M; };
  const need=h=>{ if(y+h>PH-52) newPage(); };
  const h2=(t,sub)=>{ need(60); font('bold',17); col(INK); doc.text(pl(t),M,y+14); fill(ACC); doc.rect(M,y+21,26,2.5,'F'); y+=34; if(sub){ font('normal',9.5); col(MUTED); const L2=doc.splitTextToSize(pl(sub),CW); doc.text(L2,M,y); y+=L2.length*12+6; } };
  // table: cols [{h,w,align}], rows [[..]]
  const table=(cols,rows)=>{ const pad=5, lh=11.5; const head=()=>{ font('bold',8.5); col(MUTED); let x=M; cols.forEach(c=>{ doc.text(c.h.toUpperCase(),c.align==='right'?x+c.w-pad:x+pad,y+10,{align:c.align||'left'}); x+=c.w; }); y+=15; draw(INK); doc.setLineWidth(.8); doc.line(M,y,M+CW,y); y+=2; };
    need(40); head();
    rows.forEach(r=>{ font('normal',9.5); const cells=r.map((v,i)=>doc.splitTextToSize(pl(v),cols[i].w-2*pad)); const h=Math.max(...cells.map(c=>c.length))*lh+8;
      if(y+h>PH-52){ newPage(); head(); } let x=M; col(INK);
      cells.forEach((c,i)=>{ if(i===0) doc.setFont('helvetica','bold'); else doc.setFont('helvetica','normal'); doc.text(c,cols[i].align==='right'?x+cols[i].w-pad:x+pad,y+12,{align:cols[i].align||'left'}); x+=cols[i].w; });
      y+=h; draw(RULE); doc.setLineWidth(.5); doc.line(M,y,M+CW,y); });
    y+=16; };

  // ----- cover -----
  fill(BAND); doc.rect(0,0,PW,PH,'F');
  const hh=Math.round(PW/1.6); if(img.front) doc.addImage(img.front,'JPEG',0,0,PW,hh,undefined,'FAST');
  fill(ACC); doc.rect(M,hh+40,34,3.5,'F');
  font('bold',36); doc.setTextColor(255,255,255); doc.text('28 River Park Drive',M,hh+84);
  font('normal',14); doc.setTextColor(214,222,218); doc.text('Hampden, Massachusetts  ·  House report  ·  '+today(),M,hh+108);
  const H=facts('house'), lot=[['Built','1966'],['Living area','1,715 sf'],['Lot','0.69 ac'],['Bedrooms','3'],['Flood zone','X'],['Water','Private well']];
  const sw=CW/3; lot.forEach((s,i)=>{ const x=M+(i%3)*sw, yy=hh+150+Math.floor(i/3)*62; font('normal',9); doc.setTextColor(160,172,166); doc.text(s[0].toUpperCase(),x,yy); font('bold',22); doc.setTextColor(255,255,255); doc.text(s[1],x,yy+26); });
  font('normal',9); doc.setTextColor(150,162,156);
  const cov=doc.splitTextToSize('Gambrel colonial on a 150 x 200 ft lot (30,000 sf) beside the Scantic River. FEMA panel 25013C0440E (2013) maps the lot in Zone X, minimal flood hazard. Renders come from the interactive 3D site model, built from aerial photos, state LiDAR and the town and state records listed inside. Figures marked ~ are measured from aerials or LiDAR, not a survey.',CW);
  doc.text(cov,M,PH-64-cov.length*11+11);
  page++; doc.addPage(); y=M;

  // ----- views -----
  if(o.views&&(img.back||img.over)){ h2('The property in 3D','Rendered from the site model. Septic layout follows the design plan dated 8/22/26.');
    [['back',VIEWS.back.n],['over',VIEWS.over.n]].forEach(([k,n])=>{ if(!img[k]) return; const ih=CW/1.85; need(ih+30); doc.addImage(img[k],'JPEG',M,y,CW,ih,undefined,'FAST'); y+=ih+14; font('bold',9.5); col(MUTED); doc.text(n,M,y); y+=20; }); }

  // ----- facts -----
  if(o.facts){ if(y>M) newPage(); h2('Property facts','From the 1966 building permit, the MassDEP well record, the Title 5 septic design, FEMA and the assessor, as summarized in the site model.');
    FACT_KEYS.forEach(k=>{ const F=facts(k); if(!F||!F.rows.length) return; need(30+F.rows.length*14);
      font('bold',11.5); col(INK); doc.text(pl(F.t),M,y+10); font('normal',9); col(MUTED); doc.text(pl([F.kick,F.s].filter(Boolean).join('  ·  ')),M+150,y+10); y+=16;
      table([{h:'Item',w:150},{h:'Detail',w:CW-150}],F.rows); y-=6; if(F.note){ font('normal',8.5); col(MUTED); const n=doc.splitTextToSize(F.note,CW); need(n.length*11); doc.text(n,M,y); y+=n.length*11+12; } }); }

  // ----- home book (household only) -----
  const B=o.book&&book(), D=B?B.data:null;
  if(D&&o.sys&&(D.systems||[]).length){ newPage(); h2('Systems and appliances','From the household\'s home book. Serial numbers are left out.');
    const r=(D.systems||[]).slice().sort((a,b)=>String(a.category||'').localeCompare(String(b.category||''))||String(a.name||'').localeCompare(String(b.name||'')));
    table([{h:'Item',w:150},{h:'Category',w:90},{h:'Make and model',w:150},{h:'Installed',w:62},{h:'Warranty',w:CW-452}],r.map(s=>[s.name,s.category,[s.make,s.model].filter(Boolean).join(' '),fmtD(s.installed),fmtD(s.warranty)])); }
  if(D&&o.maint&&(D.maint||[]).length){ need(120); h2('Maintenance','Every recurring job, when it was last done and when it is next due.');
    const r=(D.maint||[]).slice().sort((a,b)=>B.dueInfo(a).k-B.dueInfo(b).k);
    table([{h:'Task',w:190},{h:'Every',w:60},{h:'Last done',w:90},{h:'Status',w:CW-340}],r.map(m=>[m.task,m.every?m.every+' mo':'',fmtD(m.last)||'Not logged',B.dueInfo(m).txt])); }
  if(D&&o.proj&&(D.projects||[]).length){ need(120); const P=(D.projects||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))), cap=P.filter(p=>p.capital).reduce((s,p)=>s+(+p.cost||0),0);
    h2('Improvements and receipts',cap?`Capital improvements on file: ${money(cap)}. Keep the receipts; they usually add to the cost basis when the house is sold.`:'');
    table([{h:'Project',w:190},{h:'Date',w:80},{h:'By',w:110},{h:'Capital',w:50},{h:'Cost',w:CW-430,align:'right'}],P.map(p=>[p.title,fmtD(p.date),p.who,p.capital?'Yes':'',money(p.cost)])); }
  if(D&&o.docs&&(D.docs||[]).length){ need(120); h2('Documents on file','Kept in the home book. Ask the owner for copies.');
    const r=(D.docs||[]).slice().sort((a,b)=>String(a.kind||'').localeCompare(String(b.kind||''))||String(a.title||'').localeCompare(String(b.title||'')));
    table([{h:'Document',w:260},{h:'Kind',w:120},{h:'Date',w:CW-380}],r.map(d=>[d.title,d.kind,fmtD(d.date)])); }
  need(40); font('normal',8.5); col(MUTED); const disc=doc.splitTextToSize('Prepared by the owner from public records and the household\'s own notes. It is not a survey, an appraisal or a home inspection. Measurements marked ~ are estimates from aerial photos and LiDAR.',CW); doc.text(disc,M,y+8);
  foot(); return doc.output('blob'); }

// ---------- panel ----------
const OPT=[['views','3D views','Back yard and an overhead view of the lot',1],['facts','Property facts','House, porch, deck, pool, shed, driveway, well and septic',1],
  ['sys','Systems and appliances','Home book. Make, model, install date, warranty',0],['maint','Maintenance status','Home book. Last done and next due for each job',0],
  ['proj','Improvements and receipts','Home book. Dates, costs, capital improvements',0],['docs','Documents on file','Home book. Titles and dates only',0]];
function open(){ if(S.el) return; const B=book(); const el=document.createElement('div'); el.id='rpr'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','rpr-t');
  el.innerHTML=`<div class="rpr-c"><h2 id="rpr-t">House report</h2><p class="rpr-s">A PDF for an insurer, an appraiser or a buyer: a 3D cover of the house, the key facts, and the home book records you pick. Contacts, shutoff spots, breakers and notes are never included.</p>
    ${OPT.map(([k,t,s,pub])=>{ const ok=pub||!!B; return `<label class="${ok?'':'off'}"><input type="checkbox" id="rpr-${k}" ${ok?'checked':'disabled'}><span>${esc(t)}<small>${esc(ok||pub?s:'Shows in the signed-in household view')}</small></span></label>`; }).join('')}
    <div class="rpr-bar" hidden><i></i></div><div class="rpr-m" id="rpr-m" aria-live="polite"></div>
    <div class="rpr-b"><button type="button" data-a="x">Close</button><button type="button" class="go" data-a="go" id="rpr-go">Make the PDF</button></div></div>`;
  document.body.appendChild(el); S.el=el; S.blob=null;
  el.addEventListener('click',e=>{ if(e.target===el) return close(); const b=e.target.closest('button'); if(!b) return; if(b.dataset.a==='x') close(); else if(b.dataset.a==='go') S.blob?save():make(); });
  el.addEventListener('change',()=>{ S.blob=null; $('rpr-go').textContent='Make the PDF'; });
  S.key=e=>{ if(e.key==='Escape') close(); }; addEventListener('keydown',S.key); setTimeout(()=>$('rpr-go')&&$('rpr-go').focus(),50);
}
function close(){ if(!S.el||S.busy) return; S.el.remove(); S.el=null; removeEventListener('keydown',S.key); }
const msg=t=>{ const m=$('rpr-m'); if(m) m.textContent=t; };
const bar=p=>{ const b=S.el&&S.el.querySelector('.rpr-bar'); if(!b) return; b.hidden=p==null; b.firstChild.style.width=Math.round((p||0)*100)+'%'; };
async function make(){ if(S.busy) return; S.busy=true; const go=$('rpr-go'); go.disabled=true; const o={}; OPT.forEach(([k])=>{ const c=$('rpr-'+k); o[k]=!!(c&&c.checked); }); o.book=o.sys||o.maint||o.proj||o.docs;
  const keys=['front'].concat(o.views?['back','over']:[]); let n=0; const step=()=>{ n++; bar(0.1+0.6*n/keys.length); };
  try{ msg('Loading the PDF maker…'); bar(0.05); const J=await loadLib();
    msg('Rendering the house…'); const img=await capture(keys,step);
    msg('Laying out the pages…'); bar(0.8); await wait(30); S.blob=build(J,o,img); bar(1);
    const kb=Math.round(S.blob.size/1024); msg(`Ready: ${kb>1024?(kb/1024).toFixed(1)+' MB':kb+' KB'}.`); go.textContent='Save the PDF'; window.__rprLast=S.blob; }
  catch(e){ console.warn('report',e); msg(/load/.test(e&&e.message)?'The PDF maker could not load. Check the connection and try again.':'Something went wrong making the PDF. Try again.'); bar(null); }
  finally{ S.busy=false; go.disabled=false; } }
async function save(){ let dl=null; try{ dl=await claude.use('downloads'); }catch(_){}
  if(!dl){ msg('Saving works in the signed-in page on claude.ai or in the Claude app.'); return; }
  const d=new Date(), n=`28-river-park-house-report-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.pdf`;
  try{ const r=await dl.save({filename:n,data:S.blob}); msg(r&&r.status==='delivered'?'PDF sent.':'PDF saved.'); }catch(e){ msg(e&&e.code==='declined'?'Not saved.':'Could not save the PDF here.'); } }

// ---------- entry points ----------
const add=(after,id,cls)=>{ const a=$(after); if(!a||$(id)) return; const b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls||a.className; b.textContent='House report (PDF)'; b.onclick=()=>open(); a.after(b); };
add('hos-tour','rpr-open','areabtn');
{ const _xs=window.__xSearch; window.__xSearch=a=>{ _xs&&_xs(a); a('tool','Home','House report (PDF)','A PDF for insurance, an appraisal or a sale: 3D cover, property facts, home book records','report pdf insurance appraisal sale buyer packet print export summary facts sheet listing',()=>open(),true); }; }
window.RPReport={open,close,_build:build,_capture:capture};
});
