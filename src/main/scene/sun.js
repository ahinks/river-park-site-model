// ---------- SUN: NOAA-style solar position for the site ----------
const LAT=42.0554, LON=-72.4526, DEFAULT_SUN=sun.position.clone();
function sunPos(ms){ const r=Math.PI/180, n=ms/86400000+2440587.5-2451545.0;
  const L=(280.460+0.9856474*n)%360, g=((357.528+0.9856003*n)%360)*r;
  const lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*r, eps=(23.439-0.0000004*n)*r;
  const ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)), dec=Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst=((18.697374558+24.06570982441908*n)%24+24)%24, H=(gmst*15+LON)*r-ra, f=LAT*r;
  const el=Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(f)-Math.sin(f)*Math.cos(H));
  return {az:((az/r)%360+360)%360, el:el/r}; }
// local clock time -> UTC, using Eastern daylight time for Mar–Sep and standard time for Dec (2027 dates)
function sunAt(md,mins){ const [m,d]=md.split('-').map(Number), off=(m>3&&m<11)||(m===3&&d>=14)||(m===11&&d<7)?4:5; return sunPos(Date.UTC(2027,m-1,d,0,0)+ (mins+off*60)*60000); }
const fmtClock=mins=>{ let h=Math.floor(mins/60), m=Math.round(mins%60); if(m===60){h++;m=0;} const ap=h>=12?'pm':'am'; const hh=((h+11)%12)+1; return `${hh}:${String(m).padStart(2,'0')} ${ap}`; };
const compassPt=a=>['N','NE','E','SE','S','SW','W','NW'][Math.round(a/45)%8];
function updateSun(){
  const on=$('l-sun').checked, md=document.querySelector('input[name="sday"]:checked').value, t=+$('stime').value;
  $('stime-v').textContent=fmtClock(t);
  if(!on){ sun.position.copy(DEFAULT_SUN); sun.intensity=0.75; hemi.intensity=0.75; sun.visible=true; $('sun-note').textContent="Turn on to cast shadows for a real date and time, trees included."; requestRender(); return; }
  const p=sunAt(md,t);
  let rise=null,set=null; for(let m=240;m<=1320;m+=2){ const e=sunAt(md,m).el; if(rise==null&&e>-0.833) rise=m; if(rise!=null&&e>-0.833) set=m; }
  if(p.el>0){ const ce=Math.cos(p.el*Math.PI/180), R=440;
    sun.position.set(Math.sin(p.az*Math.PI/180)*ce*R, Math.sin(p.el*Math.PI/180)*R, -Math.cos(p.az*Math.PI/180)*ce*R);
    sun.intensity=0.35+0.55*Math.min(1,p.el/35); hemi.intensity=0.55+0.25*Math.min(1,p.el/35); sun.visible=true;
    $('sun-note').textContent=`Sun ${p.el.toFixed(0)}° up in the ${compassPt(p.az)} (${p.az.toFixed(0)}°). Sunrise ${fmtClock(rise)}, sunset ${fmtClock(set)}.`;
  } else { sun.visible=false; hemi.intensity=0.35; $('sun-note').textContent=`The sun is down. Sunrise ${fmtClock(rise)}, sunset ${fmtClock(set)}.`; }
  requestRender();
}

