/* ===== x/calendar.js ===== */
;(function(){
/* 12/8/26 Maintenance on your calendar: one .ics file with every scheduled home book task as a repeating all-day event
   with a reminder the day before. Seasonal jobs land in their month (SEASON below) instead of drifting from whenever they
   were last done. Event ids are stable (rp-maint-<task id>), so importing a fresh file into Apple or Outlook updates the
   same events; Google Calendar adds copies, so delete the old ones there first (or ask Claude to sync Google directly). */
RPX.ready(RP=>{
const $=id=>document.getElementById(id), esc=RPX.esc;
// month (1-12) and day each seasonal job should land on; every-6-month jobs get a second date six months later
const SEASON={spigot:[11,1],gutters:[5,15],boiler:[9,1],chimney:[9,15],poolclose:[9,15],poolopen:[5,25],poolsafety:[5,25],poolelec:[5,25],
  deck:[4,15],driveway:[6,15],attic:[2,1],radon:[1,15],welltest:[4,1],septicfilter:[4,15],extinguisher:[1,5],dryervent:[10,1],tank:[10,15],wh:[3,1],brine:[3,15],hood:[2,15],anode:[3,1],alarms:[3,8],gfci:[3,8]};
const pad=n=>String(n).padStart(2,'0'), ymd=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
const fold=s=>{ const out=[]; while(s.length>73){ out.push(s.slice(0,73)); s=' '+s.slice(73); } out.push(s); return out.join('\r\n'); };
const txt=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function first(r,today){ const every=+r.every;
  if(r.last){ const d=new Date(r.last+'T12:00:00'); d.setMonth(d.getMonth()+every); if(d>=today) return d; }
  const s=SEASON[r.id]; if(s){ const d=new Date(today.getFullYear(),s[0]-1,s[1],12); while(d<today) d.setMonth(d.getMonth()+(every<12?every:12)); return d; }
  if(r.last){ const d=new Date(r.last+'T12:00:00'); while(d<today) d.setMonth(d.getMonth()+every); return d; }
  const d=new Date(today); d.setDate(d.getDate()+14); return d; }   // never done, no season: two weeks out
window.RPNext=(r,t)=>{ if(!(+r.every>0)) return null; if(!t){ t=new Date(); t.setHours(0,0,0,0); }
  // never logged and its season started within the last 4 months (spigot in Nov, boiler in Sep): due now, not next year
  const s=SEASON[r.id]; if(!r.last&&s){ const step=+r.every<12?+r.every:12; let d=new Date(t.getFullYear()+1,s[0]-1,s[1],12); while(d>t) d.setMonth(d.getMonth()-step); if(t-d<=122*864e5) return new Date(t); }
  return first(r,t); };   // 12/15/26 shared first-due date (dashboard, home book, House health)
function ics(){ const rows=(RP.BOOK.data.maint||[]).filter(r=>+r.every>0), today=new Date(); today.setHours(0,0,0,0);
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//28 River Park//Home book//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:House maintenance'];
  rows.forEach(r=>{ const d=first(r,today), e=new Date(d); e.setDate(e.getDate()+1);
    L.push('BEGIN:VEVENT','UID:rp-maint-'+r.id+'@28riverpark','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+ymd(d),'DTEND;VALUE=DATE:'+ymd(e),
      'RRULE:FREQ=MONTHLY;INTERVAL='+(+r.every),fold('SUMMARY:'+txt(r.task)),fold('DESCRIPTION:'+txt((r.notes?r.notes+'\n\n':'')+'Every '+r.every+' month'+(+r.every>1?'s':'')+'. Log it with "Done today" in the home book.')),
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+txt(r.task),'TRIGGER:-P1D','END:VALARM','END:VEVENT'); });
  L.push('END:VCALENDAR'); return {text:L.join('\r\n')+'\r\n',n:rows.length}; }
const hp=document.querySelector('section.tabp[data-tab="home"]'); if(!hp) return;
const s=document.createElement('div'); s.className='sec'; s.id='xcal';
s.innerHTML=`<h2>Maintenance on your calendar</h2>
  <p class="small">Every scheduled job from the home book as a repeating event, with a reminder the day before. Seasonal jobs land in their month (spigot in November, boiler in September, pool in May and September).</p>
  <button type="button" class="areabtn" id="xcal-go">Download calendar file (.ics)</button>
  <p class="small" id="xcal-msg" aria-live="polite"></p>
  <details class="more"><summary>How to add it</summary><ul class="rules">
    <li>iPhone or Mac: open the file and choose Add All.</li>
    <li>Google Calendar: Settings, Import & export, Import. Delete the old copies before importing a newer file, or Google shows doubles.</li>
    <li>The file is a snapshot. When you change a schedule here, download it again.</li></ul></details>`;
const acts=hp.querySelector('.hos-acts'); const box=acts&&acts.closest('.sec'); box?box.after(s):hp.appendChild(s);
const DL=(async()=>{ try{ return await claude.use('downloads'); }catch(e){ return null; } })();
$('xcal-go').addEventListener('click',async()=>{ const m=$('xcal-msg'), b=$('xcal-go');
  if(!RP.BOOK.live||!RP.BOOK.ready){ m.textContent='The schedule is in the home book. Open this page signed in as a household member.'; return; }
  const {text,n}=ics(); if(!n){ m.textContent='No scheduled jobs yet.'; return; }
  const dl=await DL; if(!dl){ m.textContent='This view can\'t save files. Open the page in Claude to download it.'; return; }
  b.disabled=true; m.textContent='Saving…';
  try{ const r=await dl.save({filename:'house-maintenance.ics',data:new Blob([text],{type:'text/calendar'})}); m.textContent=`${r&&r.status==='delivered'?'Sent':'Saved'}: ${n} repeating jobs.`; }
  catch(e){ m.textContent='Not saved.'; } b.disabled=false; });
window.__rpIcs=ics;   // for testing
});

})();

