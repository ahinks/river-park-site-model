// ---------- SIZES (dimension lines + size labels, one toggle) ----------
let SHOW_DIMS=false; const dimList=[];
const fmtFt=x=>{ x=Math.abs(x); let f=Math.floor(x), i=Math.round((x-f)*12); if(i===12){f++;i=0;} return i? `${f}' ${i}"` : `${f}'`; };
function dimObj(o,grp){ o.userData.dim=true; o.visible=SHOW_DIMS; grp.add(o); dimList.push(o); return o; }
function dimLine(a,b,y,grp,text){
  const du=b[0]-a[0], dv=b[1]-a[1], L=Math.hypot(du,dv), nu=-dv/L*0.9, nv=du/L*0.9;
  dimObj(ribbon([a,b],0.28,y,0xffffff,1),grp);
  dimObj(ribbon([[a[0]-nu,a[1]-nv],[a[0]+nu,a[1]+nv]],0.28,y,0xffffff,1),grp);
  dimObj(ribbon([[b[0]-nu,b[1]-nv],[b[0]+nu,b[1]+nv]],0.28,y,0xffffff,1),grp);
  const s=sprite(text||fmtFt(L),{h:4.2,size:44,weight:700,color:'#ffffff',pri:7}); s.position.set((a[0]+b[0])/2,y+1.6,(a[1]+b[1])/2); s.userData.small=true; labelSprites.push(s); dimObj(s,grp);
}
function sizeTag(text,u,v,y,grp){ const s=sprite(text,{h:4.6,size:44,weight:700,color:'#fff1a8',pri:7}); s.position.set(u,y,v); s.userData.small=true; labelSprites.push(s); return dimObj(s,grp); }
// house
dimLine([0,27.5],[38.04,27.5],GY+0.6,f1); dimLine([43.5,0],[43.5,24.34],GY+0.6,f1);
sizeTag("House 38' x 24' 4\" · 924 + 791 sf",19,12,25,f1);
dimLine([-18.5,-2.86],[-18.5,12.49],GY+0.6,f1); sizeTag("Porch 16' x 15' 4\"",-8,5,13,f1);
// yard
dimLine([-3,-14],[9.8,-14],GY+0.6,yard); dimLine([11.6,-12.2],[11.6,-0.1],GY+0.6,yard); sizeTag("Deck ≈13' x 12'",3.4,-7,6.5,yard);
dimLine([32.3,-34.6],[61.5,-34.6],GY+4.4,yard,"29' over the ledge"); sizeTag("Pool ≈27' round",46.9,-38,9,yard);
dimLine([40.5,-7.7],[59.5,-7.7],GY+0.6,yard); sizeTag("Pool deck ≈19' wide · 4' high",50,-15,10,yard);
dimLine([33.8,-84.2],[43.8,-84.2],GY+0.6,yard); dimLine([32,-82.4],[32,-66.4],GY+0.6,yard); sizeTag("Shed ≈10' x 16' (≈160 sf)",38.8,-74.4,15,yard);

// septic
dimLine([SEP.field.u0,SEP.field.v0-2.5],[SEP.field.u1,SEP.field.v0-2.5],GY+0.6,septic); dimLine([SEP.field.u1+2.5,SEP.field.v0],[SEP.field.u1+2.5,SEP.field.v1],GY+0.6,septic);
dimLine([SEP.tank.u0-2,SEP.tank.v0],[SEP.tank.u0-2,SEP.tank.v1],GY+0.6,septic); dimLine([SEP.sewerU+3.5,0],[SEP.sewerU+3.5,SEP.tank.v1],GY+0.6,septic,"20' sewer");
dimLine([SEP.sewerU+3.5,SEP.tank.v0],[SEP.sewerU+3.5,SEP.db.v],GY+0.6,septic,"≈30' to D-box");
sizeTag("Tank 10' 6\" x 5' 8\" · 1,500 gal, 2-comp",SEP.sewerU,(SEP.tank.v0+SEP.tank.v1)/2,10,septic);
sizeTag("Field 9' x 33' · 297 sf · 16 Eljen B43",(SEP.field.u0+SEP.field.u1)/2,(SEP.field.v0+SEP.field.v1)/2,10,septic);
// driveway
dimLine([-35,-2],[-35,76.4],GY+0.6,drive,"78' to lot line"); dimLine([-13.8,40],[-33.1,40],GY+0.6,drive);
sizeTag("Driveway ≈19' wide · ≈90' to the road (≈1,700 sf)",-23.5,30,6,drive);

