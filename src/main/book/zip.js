// ---- zip files: stored entries, CRC-32, UTF-8 names ----
const CRCT=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function crc32(b){ let c=0xFFFFFFFF; for(let i=0;i<b.length;i++) c=CRCT[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zipBlob(files){ const enc=new TextEncoder(), parts=[], cen=[]; let off=0, cs=0; const d=new Date();
  const tm=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dt=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  files.forEach(f=>{ const nm=enc.encode(f.name), data=f.data, crc=crc32(data), h=new DataView(new ArrayBuffer(30)), c=new DataView(new ArrayBuffer(46));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
    [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,n])=>n===4?c.setUint32(o,v,true):c.setUint16(o,v,true));
    parts.push(h.buffer,nm,data); cen.push(c.buffer,nm); off+=30+nm.length+data.length; cs+=46+nm.length; });
  const e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:'application/zip'}); }
const safeName=s=>String(s||'file').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'-').replace(/\s+/g,' ').trim().slice(0,90)||'file';
const dayStamp=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const DLP=(async()=>{ try{ return await claude.use('downloads'); }catch(e){ return null; } })();
const FRAME='Map spots (u, v) are feet in the house frame: u runs along the house toward the north end, v runs toward the road, and 0,0 is the back corner of the house at the porch (south) end.';
const saveErr=err=>err&&err.code==='declined'?'Not saved.':err&&err.code==='rate_limited'?'A save prompt is already open. Try again in a moment.':err&&err.code==='too_large'?'Too large to save here.':'Could not save the file here.';

